import type {
  CartItem,
  CategoryRecord,
  DrinkSize,
  MenuItemRecord,
  MenuSortOption,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  SalesReportSummary,
} from '../types/menu';

const SIZE_MULTIPLIERS: Record<DrinkSize, number> = {
  Kecil: 0.85,
  Reguler: 1,
  Besar: 1.25,
};

export function roundRupiah(amount: number): number {
  return Math.round(amount / 100) * 100;
}

export function getDiscountedPrice(price: number, discountPercent?: number): number {
  if (!discountPercent || discountPercent <= 0) {
    return Math.round(price);
  }
  const factor = Math.max(0, 1 - Math.min(discountPercent, 90) / 100);
  return Math.round(price * factor);
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function calculateVariantPrices(
  item: MenuItemRecord,
  size: DrinkSize
): { originalUnitPrice: number; unitPrice: number } {
  const isDessert = item.categoryId === 'dessert';
  const multiplier = isDessert ? 1 : SIZE_MULTIPLIERS[size];
  const originalUnitPrice = isDessert
    ? Math.round(item.price)
    : roundRupiah(item.price * multiplier);
  const unitPrice = getDiscountedPrice(originalUnitPrice, item.discountPercent);
  return {
    originalUnitPrice: Math.max(originalUnitPrice, unitPrice),
    unitPrice,
  };
}

export function getMaxActiveDiscount(items: MenuItemRecord[]): number {
  let max = 0;
  for (const item of items) {
    if (item.available && item.discountPercent > max) {
      max = item.discountPercent;
    }
  }
  return Math.min(90, Math.max(0, Math.round(max)));
}

export function reconcileCartWithCatalog(
  cart: CartItem[],
  liveItems: MenuItemRecord[]
): { cart: CartItem[]; hasUnavailable: boolean; priceChanged: boolean } {
  if (cart.length === 0 || liveItems.length === 0) {
    return { cart, hasUnavailable: false, priceChanged: false };
  }
  const byId = new Map(liveItems.map((item) => [item.id, item]));
  let anyUpdated = false;
  let hasUnavailable = false;
  let priceChanged = false;

  const nextCart = cart.map((entry) => {
    const live = byId.get(entry.item.id);
    if (!live) {
      if (entry.item.available) {
        anyUpdated = true;
        hasUnavailable = true;
        return { ...entry, item: { ...entry.item, available: false } };
      }
      hasUnavailable = true;
      return entry;
    }

    const { originalUnitPrice, unitPrice } = calculateVariantPrices(live, entry.size);
    const availabilityChanged = live.available !== entry.item.available;
    const itemPriceChanged =
      unitPrice !== entry.unitPrice || originalUnitPrice !== entry.originalUnitPrice;
    const metaChanged =
      live.name !== entry.item.name ||
      live.image !== entry.item.image ||
      live.discountPercent !== entry.item.discountPercent ||
      live.categoryId !== entry.item.categoryId;

    if (!live.available) {
      hasUnavailable = true;
    }
    if (itemPriceChanged) {
      priceChanged = true;
    }
    if (availabilityChanged || itemPriceChanged || metaChanged) {
      anyUpdated = true;
      return {
        ...entry,
        item: live,
        originalUnitPrice,
        unitPrice,
      };
    }
    return entry;
  });

  return {
    cart: anyUpdated ? nextCart : cart,
    hasUnavailable,
    priceChanged,
  };
}

export function getFriendlyErrorMessage(
  err: unknown,
  fallback = 'Terjadi kesalahan. Silakan coba kembali.'
): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  let message = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: unknown };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      message = parsed.error;
    }
  } catch {
    // Not JSON; keep raw message
  }

  const lower = message.toLowerCase();
  if (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied')
  ) {
    return 'Akses ditolak oleh aturan keamanan database. Pastikan Anda masuk dengan akun staf aktif.';
  }
  if (
    lower.includes('client is offline') ||
    lower.includes('could not reach cloud firestore') ||
    lower.includes('unavailable')
  ) {
    return 'Koneksi ke database sedang terganggu. Periksa jaringan lalu coba lagi.';
  }
  if (lower.includes('not-found') || lower.includes('no document to update')) {
    return 'Data yang dituju belum tersedia di database. Muat ulang halaman lalu coba kembali.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Kuota harian database tercapai. Silakan coba lagi besok.';
  }
  return message.trim() || fallback;
}

export function getPopularFlavorTags(
  items: MenuItemRecord[],
  max = 6
): string[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const rawTag of item.tags) {
      const tag = rawTag.trim();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([tag]) => tag);
}

export function filterMenuItems(
  items: MenuItemRecord[],
  options: {
    categoryId: string;
    searchQuery: string;
    discountOnly?: boolean;
    onlyAvailable?: boolean;
    flavorTag?: string;
    sortBy?: MenuSortOption;
  }
): MenuItemRecord[] {
  const normalizedQuery = options.searchQuery.trim().toLowerCase();
  const hasCategory = options.categoryId !== 'all';
  const normalizedFlavor = (options.flavorTag ?? 'all').trim().toLowerCase();
  const hasFlavor = normalizedFlavor.length > 0 && normalizedFlavor !== 'all';

  const filtered = items.filter((item) => {
    if (options.onlyAvailable && !item.available) {
      return false;
    }
    if (hasCategory && item.categoryId !== options.categoryId) {
      return false;
    }
    if (options.discountOnly && !(item.discountPercent > 0)) {
      return false;
    }
    if (hasFlavor && !item.tags.some((t) => t.trim().toLowerCase() === normalizedFlavor)) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const haystack = [item.name, item.description, ...item.tags]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  const sortBy = options.sortBy ?? 'default';
  if (sortBy === 'default') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    const aPrice = getDiscountedPrice(a.price, a.discountPercent);
    const bPrice = getDiscountedPrice(b.price, b.discountPercent);

    if (sortBy === 'price_asc') {
      return aPrice - bPrice || a.sortOrder - b.sortOrder;
    }
    if (sortBy === 'price_desc') {
      return bPrice - aPrice || a.sortOrder - b.sortOrder;
    }
    if (sortBy === 'discount_desc') {
      return (b.discountPercent - a.discountPercent) || aPrice - bPrice || a.sortOrder - b.sortOrder;
    }
    return a.sortOrder - b.sortOrder;
  });
}

export function computeCartSummary(cart: CartItem[]): {
  itemCount: number;
  subtotal: number;
  originalTotal: number;
  savings: number;
} {
  let itemCount = 0;
  let subtotal = 0;
  let originalTotal = 0;

  for (const entry of cart) {
    itemCount += entry.quantity;
    subtotal += entry.unitPrice * entry.quantity;
    originalTotal += entry.originalUnitPrice * entry.quantity;
  }

  subtotal = Math.round(subtotal);
  originalTotal = Math.round(originalTotal);
  const savings = Math.max(0, originalTotal - subtotal);

  return { itemCount, subtotal, originalTotal, savings };
}

export function makeCartKey(
  itemId: string,
  size: DrinkSize,
  milk: string,
  note: string
): string {
  return `${itemId}__${size}__${milk}__${note.trim().toLowerCase()}`;
}

const STAFF_AUTH_DOMAIN = 'staff.kafiee.app';

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function validateUsername(input: string): string | null {
  const clean = normalizeUsername(input);
  if (clean.length < 3) {
    return 'Username minimal 3 karakter.';
  }
  if (clean.length > 24) {
    return 'Username maksimal 24 karakter.';
  }
  if (!/^[a-z0-9._-]+$/.test(clean)) {
    return 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah (_), atau tanda hubung (-).';
  }
  return null;
}

export function validateStaffPassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password minimal 8 karakter.';
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password wajib mengandung kombinasi huruf dan angka.';
  }
  return null;
}

export function usernameToAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${STAFF_AUTH_DOMAIN}`;
}

export function authEmailToUsername(email: string | null | undefined): string {
  if (!email) return '';
  const suffix = `@${STAFF_AUTH_DOMAIN}`;
  const lower = email.trim().toLowerCase();
  return lower.endsWith(suffix) ? lower.slice(0, -suffix.length) : lower;
}

export function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const message = err instanceof Error ? err.message : String(err);

  if (code === 'auth/operation-not-allowed' || message.includes('operation-not-allowed')) {
    return 'Login Email/Password belum diaktifkan di Firebase Console. Buka Authentication → Sign-in method → aktifkan Email/Password.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Username atau password salah. Silakan periksa kembali.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Username sudah digunakan. Silakan pilih username lain.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan gagal. Tunggu beberapa saat lalu coba lagi.';
  }
  if (code === 'auth/weak-password') {
    return 'Password terlalu lemah. Gunakan minimal 8 karakter dengan huruf dan angka.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Periksa jaringan lalu coba lagi.';
  }
  return message || 'Terjadi kesalahan saat memproses autentikasi.';
}

export function sanitizeOrderCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidOrderCode(code: string): boolean {
  const clean = sanitizeOrderCode(code);
  return /^KF-[A-Z0-9-]{3,20}$/.test(clean);
}

export function generateOrderCode(randomFn: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(randomFn() * chars.length)];
  }
  return `KF-${suffix}`;
}

export function slugifyId(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return cleaned || `item-${Date.now()}`;
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending_payment':
      return 'Menunggu Pembayaran';
    case 'processing':
      return 'Sedang Diproses';
    case 'ready':
      return 'Siap Diambil';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  return method === 'qris' ? 'QRIS' : 'Tunai';
}

export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case 'pending_payment':
      return 'processing';
    case 'processing':
      return 'ready';
    case 'ready':
      return 'completed';
    default:
      return null;
  }
}

export function canCategoryBeDeleted(
  categoryId: string,
  items: MenuItemRecord[]
): boolean {
  return !items.some((item) => item.categoryId === categoryId);
}

export function getCategoryName(
  categoryId: string,
  categories: CategoryRecord[]
): string {
  return categories.find((c) => c.id === categoryId)?.name ?? categoryId;
}

export function formatDateTimeID(timestampMs: number): string {
  if (!timestampMs) return '-';
  return new Date(timestampMs).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDateID(timestampMs: number): string {
  const d = new Date(timestampMs);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

export function getDateKey(timestampMs: number): string {
  const d = new Date(timestampMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeSalesReport(orders: OrderRecord[]): SalesReportSummary {
  let totalRevenue = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let cashRevenue = 0;
  let cashCount = 0;
  let qrisRevenue = 0;
  let qrisCount = 0;

  const dailyMap = new Map<string, { label: string; revenue: number; orders: number }>();
  const itemMap = new Map<string, { name: string; quantity: number; revenue: number }>();

  for (const order of orders) {
    if (order.orderStatus === 'cancelled') {
      cancelledCount += 1;
      continue;
    }
    if (order.orderStatus !== 'completed' && order.paymentStatus !== 'paid') {
      continue;
    }

    completedCount += 1;
    totalRevenue += order.subtotal;

    if (order.paymentMethod === 'qris') {
      qrisRevenue += order.subtotal;
      qrisCount += 1;
    } else {
      cashRevenue += order.subtotal;
      cashCount += 1;
    }

    const dk = getDateKey(order.createdAtMs);
    const existingDay = dailyMap.get(dk);
    if (existingDay) {
      existingDay.revenue += order.subtotal;
      existingDay.orders += 1;
    } else {
      dailyMap.set(dk, {
        label: formatShortDateID(order.createdAtMs),
        revenue: order.subtotal,
        orders: 1,
      });
    }

    for (const line of order.items) {
      const prev = itemMap.get(line.itemId);
      if (prev) {
        prev.quantity += line.quantity;
        prev.revenue += line.lineTotal;
      } else {
        itemMap.set(line.itemId, {
          name: line.name,
          quantity: line.quantity,
          revenue: line.lineTotal,
        });
      }
    }
  }

  const dailySeries = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, stats]) => ({ date, ...stats }));

  const topItems = Array.from(itemMap.entries())
    .map(([itemId, stats]) => ({ itemId, ...stats }))
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 8);

  const averageOrderValue =
    completedCount > 0 ? Math.round(totalRevenue / completedCount) : 0;

  return {
    totalRevenue,
    completedCount,
    cancelledCount,
    averageOrderValue,
    cashRevenue,
    cashCount,
    qrisRevenue,
    qrisCount,
    dailySeries,
    topItems,
  };
}

export function buildSalesReportCsv(orders: OrderRecord[]): string {
  const header = [
    'Kode Pesanan',
    'Tanggal',
    'Pelanggan',
    'Meja',
    'Metode Bayar',
    'Status Bayar',
    'Status Pesanan',
    'Diskon (Rp)',
    'Total (Rp)',
  ];

  const escapeCsv = (val: string | number) => {
    const raw = String(val);
    const safe =
      typeof val === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const rows = orders.map((order) => [
    order.orderCode,
    formatDateTimeID(order.createdAtMs),
    order.customerName,
    order.tableNumber,
    getPaymentMethodLabel(order.paymentMethod),
    order.paymentStatus === 'paid' ? 'Lunas' : 'Belum Bayar',
    getOrderStatusLabel(order.orderStatus),
    order.savings,
    order.subtotal,
  ]);

  return [header, ...rows]
    .map((cols) => cols.map(escapeCsv).join(','))
    .join('\n');
}
