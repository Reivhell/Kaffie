import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
} from '../data/menuData';
import type {
  CartItem,
  CategoryIconKey,
  CategoryRecord,
  MenuItemRecord,
  OrderItemLine,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  StaffRole,
  StaffUserRecord,
} from '../types/menu';
import {
  authEmailToUsername,
  computeCartSummary,
  generateOrderCode,
  isValidOrderCode,
  mapFirebaseAuthError,
  normalizeUsername,
  sanitizeOrderCode,
  slugifyId,
  usernameToAuthEmail,
  validateStaffPassword,
  validateUsername,
} from '../utils/menuHelpers';
import {
  auth,
  db,
  getStaffCreatorAuth,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from './firebase';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function mapCategory(id: string, data: Record<string, unknown>): CategoryRecord {
  return {
    id,
    name: String(data.name ?? ''),
    iconKey: (data.iconKey as CategoryIconKey) || 'hot-coffee',
    sortOrder: Number(data.sortOrder ?? 0),
    active: Boolean(data.active ?? true),
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

function mapMenuItem(id: string, data: Record<string, unknown>): MenuItemRecord {
  return {
    id,
    name: String(data.name ?? ''),
    categoryId: String(data.categoryId ?? ''),
    description: String(data.description ?? ''),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    price: Number(data.price ?? 0),
    discountPercent: Number(data.discountPercent ?? 0),
    image: String(data.image ?? '/assets/kafiee/espresso.jpg'),
    available: Boolean(data.available ?? true),
    origin: typeof data.origin === 'string' ? data.origin : undefined,
    calories: typeof data.calories === 'number' ? data.calories : undefined,
    caffeine: typeof data.caffeine === 'string' ? data.caffeine : undefined,
    sortOrder: Number(data.sortOrder ?? 0),
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

function mapOrder(id: string, data: Record<string, unknown>): OrderRecord {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: OrderItemLine[] = rawItems.map((entry: Record<string, unknown>) => ({
    itemId: String(entry.itemId ?? ''),
    name: String(entry.name ?? ''),
    categoryId: String(entry.categoryId ?? ''),
    image: String(entry.image ?? ''),
    size: String(entry.size ?? 'Reguler'),
    milk: String(entry.milk ?? ''),
    quantity: Number(entry.quantity ?? 1),
    note: String(entry.note ?? ''),
    originalUnitPrice: Number(entry.originalUnitPrice ?? 0),
    unitPrice: Number(entry.unitPrice ?? 0),
    lineTotal: Number(entry.lineTotal ?? 0),
  }));

  return {
    id,
    orderCode: String(data.orderCode ?? id),
    customerName: String(data.customerName ?? ''),
    tableNumber: String(data.tableNumber ?? ''),
    items,
    note: String(data.note ?? ''),
    paymentMethod: data.paymentMethod === 'qris' ? 'qris' : 'tunai',
    paymentStatus: data.paymentStatus === 'paid' ? 'paid' : 'unpaid',
    orderStatus: (data.orderStatus as OrderStatus) || 'pending_payment',
    originalTotal: Number(data.originalTotal ?? 0),
    savings: Number(data.savings ?? 0),
    subtotal: Number(data.subtotal ?? 0),
    cancelReason:
      typeof data.cancelReason === 'string' ? data.cancelReason : undefined,
    handledByEmail:
      typeof data.handledByEmail === 'string' ? data.handledByEmail : undefined,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapStaffUser(id: string, data: Record<string, unknown>): StaffUserRecord {
  const authEmail = String(data.authEmail ?? '');
  return {
    id,
    uid: String(data.uid ?? id),
    username: String(data.username ?? authEmailToUsername(authEmail)),
    authEmail,
    displayName: String(data.displayName ?? ''),
    role: data.role === 'admin' ? 'admin' : 'cashier',
    active: Boolean(data.active ?? true),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

// ---------- Public Catalog Listeners ----------
export function subscribeCategories(
  onData: (cats: CategoryRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'categories';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapCategory(d.id, d.data()));
      onData(list);
    },
    (err) => {
      console.error('Gagal memuat kategori:', err);
      onError?.(err);
    }
  );
}

export function subscribeMenuItems(
  onData: (items: MenuItemRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'menu_items';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapMenuItem(d.id, d.data()));
      onData(list);
    },
    (err) => {
      console.error('Gagal memuat menu:', err);
      onError?.(err);
    }
  );
}

// ---------- Orders ----------
export async function createCustomerOrder(payload: {
  customerName: string;
  tableNumber: string;
  note: string;
  paymentMethod: PaymentMethod;
  cart: CartItem[];
}): Promise<OrderRecord> {
  const cleanName = payload.customerName.trim().slice(0, 60);
  const cleanTable = payload.tableNumber.trim().slice(0, 20);
  const cleanNote = payload.note.trim().slice(0, 240);

  if (cleanName.length < 2) {
    throw new Error('Nama pelanggan minimal 2 karakter.');
  }
  if (!cleanTable) {
    throw new Error('Nomor meja wajib diisi.');
  }
  if (payload.cart.length === 0) {
    throw new Error('Keranjang masih kosong.');
  }

  const unavailable = payload.cart.find((entry) => !entry.item.available);
  if (unavailable) {
    throw new Error(`Maaf, "${unavailable.item.name}" sedang habis. Hapus dari keranjang terlebih dahulu.`);
  }

  const orderCode = generateOrderCode();
  const { originalTotal, savings, subtotal } = computeCartSummary(payload.cart);
  const items: OrderItemLine[] = payload.cart.slice(0, 30).map((entry) => ({
    itemId: entry.item.id,
    name: entry.item.name.slice(0, 60),
    categoryId: entry.item.categoryId,
    image: (entry.item.image || '/assets/kafiee/espresso.jpg').slice(0, 300),
    size: entry.size,
    milk: entry.milk.slice(0, 40),
    quantity: entry.quantity,
    note: entry.note.trim().slice(0, 120),
    originalUnitPrice: Math.round(entry.originalUnitPrice),
    unitPrice: Math.round(entry.unitPrice),
    lineTotal: Math.round(entry.unitPrice * entry.quantity),
  }));

  const docRef = doc(db, 'orders', orderCode);
  try {
    await setDoc(docRef, {
      orderCode,
      customerName: cleanName,
      tableNumber: cleanTable,
      items,
      note: cleanNote,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'unpaid',
      orderStatus: 'pending_payment',
      originalTotal: Math.round(originalTotal),
      savings: Math.round(savings),
      subtotal: Math.round(subtotal),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderCode}`);
  }

  return {
    id: orderCode,
    orderCode,
    customerName: cleanName,
    tableNumber: cleanTable,
    items,
    note: cleanNote,
    paymentMethod: payload.paymentMethod,
    paymentStatus: 'unpaid',
    orderStatus: 'pending_payment',
    originalTotal: Math.round(originalTotal),
    savings: Math.round(savings),
    subtotal: Math.round(subtotal),
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export function subscribeOrderByCode(
  orderCode: string,
  onData: (order: OrderRecord | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const cleanCode = sanitizeOrderCode(orderCode);
  if (!isValidOrderCode(cleanCode)) {
    onData(null);
    return () => undefined;
  }
  return onSnapshot(
    doc(db, 'orders', cleanCode),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapOrder(snap.id, snap.data()));
    },
    (err) => {
      console.error('Gagal memantau status pesanan:', err);
      onError?.(err);
    }
  );
}

export function subscribeStaffOrders(
  onData: (orders: OrderRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapOrder(d.id, d.data())));
    },
    (err) => {
      console.error('Gagal memuat daftar pesanan:', err);
      onError?.(err);
    }
  );
}

function getCurrentStaffActor(): string {
  const email = auth.currentUser?.email;
  if (!email) throw new Error('Anda harus masuk sebagai staf.');
  return authEmailToUsername(email) || email.toLowerCase();
}

export async function confirmOrderPayment(orderId: string): Promise<void> {
  const actor = getCurrentStaffActor();
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      paymentStatus: 'paid',
      orderStatus: 'processing',
      handledByEmail: actor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function advanceOrderStatus(
  orderId: string,
  nextStatus: 'ready' | 'completed'
): Promise<void> {
  const actor = getCurrentStaffActor();
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: nextStatus,
      handledByEmail: actor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function cancelOrder(orderId: string, reason: string): Promise<void> {
  const actor = getCurrentStaffActor();
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: 'cancelled',
      cancelReason: reason.trim().slice(0, 160) || 'Dibatalkan oleh kasir',
      handledByEmail: actor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// ---------- Staff Auth (Username & Password) & RBAC ----------
export async function checkAdminBootstrapStatus(): Promise<{
  initialized: boolean;
  offline?: boolean;
}> {
  const ref = doc(db, 'meta_settings', 'admin_bootstrap');
  try {
    const snap = await getDoc(ref);
    return { initialized: snap.exists() && Boolean(snap.data().initialized) };
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      try {
        const retrySnap = await getDoc(ref);
        return {
          initialized: retrySnap.exists() && Boolean(retrySnap.data().initialized),
        };
      } catch (retryErr) {
        if (isFirestoreOfflineError(retryErr)) {
          return { initialized: true, offline: true };
        }
        console.error('Gagal memeriksa status inisialisasi admin:', retryErr);
        return { initialized: true };
      }
    }
    console.error('Gagal memeriksa status inisialisasi admin:', err);
    return { initialized: true };
  }
}

export async function bootstrapFirstAdmin(payload: {
  username: string;
  displayName: string;
  password: string;
}): Promise<void> {
  const cleanUsername = normalizeUsername(payload.username);
  const cleanName = payload.displayName.trim().slice(0, 60);

  const usernameErr = validateUsername(cleanUsername);
  if (usernameErr) throw new Error(usernameErr);
  if (cleanName.length < 2) throw new Error('Nama lengkap minimal 2 karakter.');
  const passwordErr = validateStaffPassword(payload.password);
  if (passwordErr) throw new Error(passwordErr);

  const authEmail = usernameToAuthEmail(cleanUsername);

  // Guard before attempting Auth signup so duplicate bootstrap calls fail gracefully
  const bootstrapStatus = await checkAdminBootstrapStatus();
  if (bootstrapStatus.initialized) {
    throw new Error('Akun Admin utama sudah pernah dibuat. Silakan login menggunakan username dan password.');
  }

  let uid = '';
  try {
    const cred = await createUserWithEmailAndPassword(auth, authEmail, payload.password);
    uid = cred.user.uid;
    await updateProfile(cred.user, { displayName: cleanName });
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'staff_users', uid), {
      uid,
      username: cleanUsername,
      authEmail,
      displayName: cleanName,
      role: 'admin',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'meta_settings', 'admin_bootstrap'), {
      initialized: true,
      adminUid: uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    await signOut(auth).catch(() => undefined);
    handleFirestoreError(err, OperationType.WRITE, 'meta_settings/admin_bootstrap');
  }
}

export async function signInStaffWithUsername(
  username: string,
  password: string
): Promise<void> {
  const cleanUsername = normalizeUsername(username);
  const usernameErr = validateUsername(cleanUsername);
  if (usernameErr) throw new Error(usernameErr);
  if (!password) throw new Error('Password wajib diisi.');

  const authEmail = usernameToAuthEmail(cleanUsername);
  try {
    await signInWithEmailAndPassword(auth, authEmail, password);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function resolveStaffProfile(
  uid: string | null | undefined
): Promise<{
  role: StaffRole | null;
  displayName: string;
  username: string;
  active: boolean;
  offline?: boolean;
}> {
  if (!uid) return { role: null, displayName: '', username: '', active: false };
  const ref = doc(db, 'staff_users', uid);

  const readProfile = async () => {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { role: null as StaffRole | null, displayName: '', username: '', active: false };
    }
    const data = snap.data();
    const active = Boolean(data.active);
    const username = String(data.username ?? authEmailToUsername(String(data.authEmail ?? '')));
    const displayName = String(data.displayName ?? username);
    if (!active) {
      return { role: null as StaffRole | null, displayName, username, active: false };
    }
    return {
      role: (data.role === 'admin' ? 'admin' : 'cashier') as StaffRole,
      displayName,
      username,
      active: true,
    };
  };

  try {
    return await readProfile();
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      try {
        return await readProfile();
      } catch (retryErr) {
        if (isFirestoreOfflineError(retryErr)) {
          return { role: null, displayName: '', username: '', active: false, offline: true };
        }
        console.error('Gagal memverifikasi peran staf:', retryErr);
        return { role: null, displayName: '', username: '', active: false };
      }
    }
    console.error('Gagal memverifikasi peran staf:', err);
    return { role: null, displayName: '', username: '', active: false };
  }
}

export function subscribeStaffUsers(
  onData: (staff: StaffUserRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'staff_users';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapStaffUser(d.id, d.data())));
    },
    (err) => {
      console.error('Gagal memuat daftar staf:', err);
      onError?.(err);
    }
  );
}

export async function createStaffAccount(payload: {
  username: string;
  displayName: string;
  role: StaffRole;
  password: string;
  active: boolean;
}): Promise<void> {
  const cleanUsername = normalizeUsername(payload.username);
  const cleanName = payload.displayName.trim().slice(0, 60);

  const usernameErr = validateUsername(cleanUsername);
  if (usernameErr) throw new Error(usernameErr);
  if (cleanName.length < 2) throw new Error('Nama staf minimal 2 karakter.');
  const passwordErr = validateStaffPassword(payload.password);
  if (passwordErr) throw new Error(passwordErr);

  const authEmail = usernameToAuthEmail(cleanUsername);
  const secondaryAuth = await getStaffCreatorAuth();

  let newUid = '';
  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      authEmail,
      payload.password
    );
    newUid = cred.user.uid;
    await updateProfile(cred.user, { displayName: cleanName });
    await signOut(secondaryAuth);
  } catch (err) {
    await signOut(secondaryAuth).catch(() => undefined);
    throw new Error(mapFirebaseAuthError(err));
  }

  try {
    await setDoc(doc(db, 'staff_users', newUid), {
      uid: newUid,
      username: cleanUsername,
      authEmail,
      displayName: cleanName,
      role: payload.role,
      active: payload.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `staff_users/${newUid}`);
  }
}

export async function updateStaffProfile(
  uid: string,
  payload: {
    displayName: string;
    role: StaffRole;
    active: boolean;
  }
): Promise<void> {
  const cleanName = payload.displayName.trim().slice(0, 60);
  if (cleanName.length < 2) {
    throw new Error('Nama staf minimal 2 karakter.');
  }
  try {
    await updateDoc(doc(db, 'staff_users', uid), {
      displayName: cleanName,
      role: payload.role,
      active: payload.active,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `staff_users/${uid}`);
  }
}

export async function deleteStaffUser(staffId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff_users', staffId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staff_users/${staffId}`);
  }
}

// ---------- Admin Category Management ----------
let inFlightSeedPromise: Promise<{ seeded: boolean; count: number }> | null = null;

function isDefaultCategoryId(id: string): boolean {
  return INITIAL_CATEGORIES.some((cat) => cat.id === id);
}

function isDefaultMenuItemId(id: string): boolean {
  return INITIAL_MENU_ITEMS.some((item) => item.id === id);
}

export async function saveCategory(payload: {
  id?: string;
  name: string;
  iconKey: CategoryIconKey;
  sortOrder: number;
  active: boolean;
}): Promise<void> {
  const cleanName = payload.name.trim().slice(0, 40);
  if (cleanName.length < 2) throw new Error('Nama kategori minimal 2 karakter.');
  const isNew = !payload.id;
  const docId = payload.id || slugifyId(cleanName);
  const ref = doc(db, 'categories', docId);
  try {
    if (isNew) {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        throw new Error(`Kategori "${cleanName}" sudah ada.`);
      }
      await setDoc(ref, {
        name: cleanName,
        iconKey: payload.iconKey,
        sortOrder: Number(payload.sortOrder) || 0,
        active: payload.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      let existing = await getDoc(ref);
      if (!existing.exists() && isDefaultCategoryId(docId)) {
        await seedInitialCatalogIfNeeded();
        existing = await getDoc(ref);
      }
      if (existing.exists()) {
        await updateDoc(ref, {
          name: cleanName,
          iconKey: payload.iconKey,
          sortOrder: Number(payload.sortOrder) || 0,
          active: payload.active,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          name: cleanName,
          iconKey: payload.iconKey,
          sortOrder: Number(payload.sortOrder) || 0,
          active: payload.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('sudah ada')) {
      throw err;
    }
    handleFirestoreError(
      err,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `categories/${docId}`
    );
  }
}

export async function removeCategory(categoryId: string): Promise<void> {
  const ref = doc(db, 'categories', categoryId);
  try {
    let existing = await getDoc(ref);
    if (!existing.exists() && isDefaultCategoryId(categoryId)) {
      await seedInitialCatalogIfNeeded();
      existing = await getDoc(ref);
    }
    if (!existing.exists()) return;
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// ---------- Admin Menu Management ----------
export async function saveMenuItem(payload: {
  id?: string;
  name: string;
  categoryId: string;
  description: string;
  tags: string[];
  price: number;
  discountPercent: number;
  image: string;
  available: boolean;
  origin?: string;
  calories?: number;
  caffeine?: string;
  sortOrder: number;
}): Promise<void> {
  const cleanName = payload.name.trim().slice(0, 60);
  const cleanDesc = payload.description.trim().slice(0, 240);
  const cleanTags = payload.tags
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5);
  const cleanPrice = Math.max(1000, Math.round(Number(payload.price) || 0));
  const cleanDiscount = Math.min(90, Math.max(0, Math.round(Number(payload.discountPercent) || 0)));

  if (cleanName.length < 2) throw new Error('Nama menu minimal 2 karakter.');
  if (cleanDesc.length < 4) throw new Error('Deskripsi menu minimal 4 karakter.');
  if (!payload.categoryId) throw new Error('Pilih kategori menu.');

  const isNew = !payload.id;
  const docId = payload.id || `${slugifyId(cleanName)}-${Date.now().toString(36).slice(-4)}`;
  const ref = doc(db, 'menu_items', docId);

  const fields: Record<string, unknown> = {
    name: cleanName,
    categoryId: payload.categoryId,
    description: cleanDesc,
    tags: cleanTags,
    price: cleanPrice,
    discountPercent: cleanDiscount,
    image: payload.image.trim().slice(0, 300) || '/assets/kafiee/espresso.jpg',
    available: payload.available,
    sortOrder: Math.max(0, Number(payload.sortOrder) || 0),
    updatedAt: serverTimestamp(),
  };

  if (payload.origin?.trim()) fields.origin = payload.origin.trim().slice(0, 80);
  if (typeof payload.calories === 'number' && payload.calories >= 0) {
    fields.calories = Math.round(payload.calories);
  }
  if (payload.caffeine?.trim()) fields.caffeine = payload.caffeine.trim().slice(0, 30);

  try {
    const catRef = doc(db, 'categories', payload.categoryId);
    let catSnap = await getDoc(catRef);
    if (!catSnap.exists() && isDefaultCategoryId(payload.categoryId)) {
      await seedInitialCatalogIfNeeded();
      catSnap = await getDoc(catRef);
    }
    if (!catSnap.exists()) {
      throw new Error('Kategori menu belum tersedia di database. Simpan kategori terlebih dahulu.');
    }

    if (isNew) {
      await setDoc(ref, { ...fields, createdAt: serverTimestamp() });
    } else {
      let existing = await getDoc(ref);
      if (!existing.exists() && isDefaultMenuItemId(docId)) {
        await seedInitialCatalogIfNeeded();
        existing = await getDoc(ref);
      }
      if (existing.exists()) {
        await updateDoc(ref, fields);
      } else {
        await setDoc(ref, { ...fields, createdAt: serverTimestamp() });
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Kategori menu belum tersedia')) {
      throw err;
    }
    handleFirestoreError(
      err,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `menu_items/${docId}`
    );
  }
}

export async function toggleMenuAvailability(
  itemId: string,
  available: boolean
): Promise<void> {
  const ref = doc(db, 'menu_items', itemId);
  try {
    let existing = await getDoc(ref);
    if (!existing.exists() && isDefaultMenuItemId(itemId)) {
      await seedInitialCatalogIfNeeded();
      existing = await getDoc(ref);
    }
    if (!existing.exists()) {
      throw new Error('Menu tidak ditemukan di database. Silakan simpan katalog awal terlebih dahulu.');
    }
    await updateDoc(ref, {
      available,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('Menu tidak ditemukan')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `menu_items/${itemId}`);
  }
}

export async function removeMenuItem(itemId: string): Promise<void> {
  const ref = doc(db, 'menu_items', itemId);
  try {
    let existing = await getDoc(ref);
    if (!existing.exists() && isDefaultMenuItemId(itemId)) {
      await seedInitialCatalogIfNeeded();
      existing = await getDoc(ref);
    }
    if (!existing.exists()) return;
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `menu_items/${itemId}`);
  }
}

// ---------- Explicit One-Time Catalog Seed (Admin Trigger / First Edit Only) ----------
export async function seedInitialCatalogIfNeeded(): Promise<{ seeded: boolean; count: number }> {
  if (inFlightSeedPromise) {
    return inFlightSeedPromise;
  }

  inFlightSeedPromise = (async () => {
    const sentinelRef = doc(db, 'meta_settings', 'seed_state');
    try {
      const [existingSentinel, existingCatsSnap, existingItemsSnap] = await Promise.all([
        getDoc(sentinelRef),
        getDocs(query(collection(db, 'categories'), limit(50))),
        getDocs(query(collection(db, 'menu_items'), limit(100))),
      ]);

      const existingCatIds = new Set(existingCatsSnap.docs.map((d) => d.id));
      const existingItemIds = new Set(existingItemsSnap.docs.map((d) => d.id));

      const hasAnyCats = existingCatsSnap.size > 0;
      const hasAnyItems = existingItemsSnap.size > 0;
      const isAlreadySeeded = existingSentinel.exists() && Boolean(existingSentinel.data().seeded);

      if (isAlreadySeeded && hasAnyCats && hasAnyItems) {
        return { seeded: false, count: 0 };
      }

      // Only add missing default categories first so menu_items create rules always see committed parents
      const missingCats = INITIAL_CATEGORIES.filter((cat) => !existingCatIds.has(cat.id));
      if (missingCats.length > 0) {
        const catBatch = writeBatch(db);
        for (const cat of missingCats) {
          catBatch.set(doc(db, 'categories', cat.id), {
            name: cat.name,
            iconKey: cat.iconKey,
            sortOrder: cat.sortOrder,
            active: cat.active,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await catBatch.commit();
      }

      // Add only missing default menu items (never overwriting Admin edits)
      const missingItems = INITIAL_MENU_ITEMS.filter((item) => !existingItemIds.has(item.id));
      const itemBatch = writeBatch(db);
      for (const item of missingItems) {
        itemBatch.set(doc(db, 'menu_items', item.id), {
          name: item.name,
          categoryId: item.categoryId,
          description: item.description,
          tags: item.tags,
          price: item.price,
          discountPercent: item.discountPercent,
          image: item.image,
          available: item.available,
          origin: item.origin ?? '',
          calories: item.calories ?? 0,
          caffeine: item.caffeine ?? '0 mg',
          sortOrder: item.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      itemBatch.set(sentinelRef, {
        seeded: true,
        storeName: 'Kafiee',
        updatedAt: serverTimestamp(),
      });

      await itemBatch.commit();
      return { seeded: missingCats.length > 0 || missingItems.length > 0 || !isAlreadySeeded, count: missingItems.length };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'meta_settings/seed_state');
    } finally {
      inFlightSeedPromise = null;
    }
  })();

  return inFlightSeedPromise;
}
