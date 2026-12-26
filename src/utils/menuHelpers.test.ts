import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_MENU_ITEMS } from '../data/menuData';
import type { OrderRecord } from '../types/menu';
import {
  buildSalesReportCsv,
  calculateVariantPrices,
  canCategoryBeDeleted,
  computeCartSummary,
  computeSalesReport,
  filterMenuItems,
  formatRupiah,
  generateOrderCode,
  getDiscountedPrice,
  getFriendlyErrorMessage,
  getMaxActiveDiscount,
  getNextOrderStatus,
  getPopularFlavorTags,
  authEmailToUsername,
  isValidOrderCode,
  makeCartKey,
  mapFirebaseAuthError,
  normalizeUsername,
  reconcileCartWithCatalog,
  sanitizeOrderCode,
  usernameToAuthEmail,
  validateStaffPassword,
  validateUsername,
} from './menuHelpers';

test('formatRupiah and discount math work accurately', () => {
  assert.equal(getDiscountedPrice(30000, 50), 15000);
  assert.equal(getDiscountedPrice(36000, 50), 18000);
  assert.equal(getDiscountedPrice(28000, 0), 28000);
  assert.equal(formatRupiah(15000), 'Rp 15.000');
  assert.equal(formatRupiah(125500), 'Rp 125.500');
});

test('filterMenuItems filters by category, availability, discount, and query', () => {
  const cold = filterMenuItems(INITIAL_MENU_ITEMS, {
    categoryId: 'kopi-dingin',
    searchQuery: '',
  });
  assert.equal(cold.length, 2);

  const discounted = filterMenuItems(INITIAL_MENU_ITEMS, {
    categoryId: 'all',
    searchQuery: '',
    discountOnly: true,
  });
  assert.equal(discounted.length, 3);

  const matcha = filterMenuItems(INITIAL_MENU_ITEMS, {
    categoryId: 'all',
    searchQuery: 'Matcha',
  });
  assert.equal(matcha.length, 1);
  assert.equal(matcha[0].name, 'Matcha Green Tea');
});

test('calculateVariantPrices keeps desserts flat and scales drinks cleanly', () => {
  const espresso = INITIAL_MENU_ITEMS.find((i) => i.id === 'espresso-delight')!;
  const cake = INITIAL_MENU_ITEMS.find((i) => i.id === 'chocolate-lava-cake')!;

  assert.deepEqual(calculateVariantPrices(espresso, 'Reguler'), {
    originalUnitPrice: 30000,
    unitPrice: 15000,
  });
  assert.deepEqual(calculateVariantPrices(espresso, 'Besar'), {
    originalUnitPrice: 37500,
    unitPrice: 18750,
  });
  assert.deepEqual(calculateVariantPrices(cake, 'Besar'), {
    originalUnitPrice: 38000,
    unitPrice: 38000,
  });
});

test('computeCartSummary calculates totals and savings accurately', () => {
  const espresso = INITIAL_MENU_ITEMS.find((i) => i.id === 'espresso-delight')!;
  const capp = INITIAL_MENU_ITEMS.find((i) => i.id === 'cappuccino-charm')!;
  const summary = computeCartSummary([
    {
      cartKey: makeCartKey(espresso.id, 'Reguler', 'Susu Full Cream', ''),
      item: espresso,
      size: 'Reguler',
      milk: 'Susu Full Cream',
      note: '',
      quantity: 2,
      unitPrice: 15000,
      originalUnitPrice: 30000,
    },
    {
      cartKey: makeCartKey(capp.id, 'Reguler', 'Susu Oat', ''),
      item: capp,
      size: 'Reguler',
      milk: 'Susu Oat',
      note: '',
      quantity: 1,
      unitPrice: 28000,
      originalUnitPrice: 28000,
    },
  ]);

  assert.equal(summary.itemCount, 3);
  assert.equal(summary.originalTotal, 88000);
  assert.equal(summary.subtotal, 58000);
  assert.equal(summary.savings, 30000);
});

test('RBAC helpers, username/password validation, order code format, and delete guard', () => {
  assert.equal(normalizeUsername('  Kasir.Satu  '), 'kasir.satu');
  assert.equal(validateUsername('ab'), 'Username minimal 3 karakter.');
  assert.equal(validateUsername('kasir!satu'), 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah (_), atau tanda hubung (-).');
  assert.equal(validateUsername('kasir_01'), null);

  assert.equal(validateStaffPassword('abc12'), 'Password minimal 8 karakter.');
  assert.equal(validateStaffPassword('abcdefgh'), 'Password wajib mengandung kombinasi huruf dan angka.');
  assert.equal(validateStaffPassword('12345678'), 'Password wajib mengandung kombinasi huruf dan angka.');
  assert.equal(validateStaffPassword('kafiee2026'), null);

  assert.equal(usernameToAuthEmail('Budi.Kasir'), 'budi.kasir@staff.kafiee.app');
  assert.equal(authEmailToUsername('budi.kasir@staff.kafiee.app'), 'budi.kasir');
  assert.ok(mapFirebaseAuthError({ code: 'auth/invalid-credential' }).includes('salah'));
  assert.ok(mapFirebaseAuthError({ code: 'auth/email-already-in-use' }).includes('sudah digunakan'));
  assert.ok(mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }).includes('Firebase Console'));

  assert.match(generateOrderCode(() => 0.1), /^KF-[A-Z0-9]{6}$/);
  assert.equal(getNextOrderStatus('pending_payment'), 'processing');
  assert.equal(getNextOrderStatus('processing'), 'ready');
  assert.equal(getNextOrderStatus('ready'), 'completed');
  assert.equal(getNextOrderStatus('completed'), null);
  assert.equal(canCategoryBeDeleted('kopi-panas', INITIAL_MENU_ITEMS), false);
  assert.equal(canCategoryBeDeleted('kategori-kosong', INITIAL_MENU_ITEMS), true);
});

test('computeSalesReport and CSV export aggregate paid and cancelled orders', () => {
  const sample: OrderRecord[] = [
    {
      id: 'KF-AAA111',
      orderCode: 'KF-AAA111',
      customerName: 'Andi',
      tableNumber: '04',
      items: [
        {
          itemId: 'espresso-delight',
          name: 'Espresso Delight',
          categoryId: 'kopi-panas',
          image: '',
          size: 'Reguler',
          milk: 'Tanpa Susu',
          quantity: 2,
          note: '',
          originalUnitPrice: 30000,
          unitPrice: 15000,
          lineTotal: 30000,
        },
      ],
      note: '',
      paymentMethod: 'qris',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      originalTotal: 60000,
      savings: 30000,
      subtotal: 30000,
      createdAtMs: Date.UTC(2026, 11, 20, 10, 0),
      updatedAtMs: Date.UTC(2026, 11, 20, 10, 15),
    },
    {
      id: 'KF-BBB222',
      orderCode: 'KF-BBB222',
      customerName: 'Budi',
      tableNumber: '02',
      items: [
        {
          itemId: 'cappuccino-charm',
          name: 'Cappuccino Charm',
          categoryId: 'kopi-panas',
          image: '',
          size: 'Reguler',
          milk: 'Susu Full Cream',
          quantity: 1,
          note: '',
          originalUnitPrice: 28000,
          unitPrice: 28000,
          lineTotal: 28000,
        },
      ],
      note: '',
      paymentMethod: 'tunai',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      originalTotal: 28000,
      savings: 0,
      subtotal: 28000,
      createdAtMs: Date.UTC(2026, 11, 21, 9, 0),
      updatedAtMs: Date.UTC(2026, 11, 21, 9, 10),
    },
    {
      id: 'KF-CCC333',
      orderCode: 'KF-CCC333',
      customerName: 'Citra',
      tableNumber: '05',
      items: [],
      note: '',
      paymentMethod: 'tunai',
      paymentStatus: 'unpaid',
      orderStatus: 'cancelled',
      originalTotal: 20000,
      savings: 0,
      subtotal: 20000,
      createdAtMs: Date.UTC(2026, 11, 21, 11, 0),
      updatedAtMs: Date.UTC(2026, 11, 21, 11, 5),
    },
  ];

  const report = computeSalesReport(sample);
  assert.equal(report.totalRevenue, 58000);
  assert.equal(report.completedCount, 2);
  assert.equal(report.cancelledCount, 1);
  assert.equal(report.averageOrderValue, 29000);
  assert.equal(report.qrisRevenue, 30000);
  assert.equal(report.cashRevenue, 28000);
  assert.equal(report.topItems[0].name, 'Espresso Delight');

  const csv = buildSalesReportCsv(sample);
  assert.ok(csv.includes('KF-AAA111'));
  assert.ok(csv.includes('QRIS'));
  assert.ok(csv.includes('Selesai'));
});

test('order code sanitization/validation and CSV formula injection protection', () => {
  assert.equal(sanitizeOrderCode('  kf-abc123  '), 'KF-ABC123');
  assert.equal(sanitizeOrderCode('kf/123'), 'KF/123');
  assert.equal(isValidOrderCode('KF-ABC123'), true);
  assert.equal(isValidOrderCode('  kf-9x8y7z  '), true);
  assert.equal(isValidOrderCode('KF-12'), false);
  assert.equal(isValidOrderCode('KF/12345'), false);
  assert.equal(isValidOrderCode('ORD-123456'), false);
  assert.equal(isValidOrderCode(''), false);

  const dangerousOrders: OrderRecord[] = [
    {
      id: 'KF-SEC001',
      orderCode: 'KF-SEC001',
      customerName: '=SUM(A1:A2)',
      tableNumber: '+cmd|calc',
      items: [],
      note: '@malicious',
      paymentMethod: 'qris',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      originalTotal: 15000,
      savings: 0,
      subtotal: 15000,
      createdAtMs: Date.UTC(2026, 11, 22, 10, 0),
      updatedAtMs: Date.UTC(2026, 11, 22, 10, 5),
    },
  ];
  const csv = buildSalesReportCsv(dangerousOrders);
  assert.ok(csv.includes('"\'=SUM(A1:A2)"'));
  assert.ok(csv.includes('"\'+cmd|calc"'));
  assert.ok(!csv.includes(',"=SUM(A1:A2)"'));
});

test('flavor tag filtering, popular tags, and price/discount sorting work accurately', () => {
  const popular = getPopularFlavorTags(INITIAL_MENU_ITEMS, 5);
  assert.equal(popular.length, 5);
  assert.ok(popular.includes('Halus'));
  assert.ok(popular.includes('Creamy'));

  const creamy = filterMenuItems(INITIAL_MENU_ITEMS, {
    categoryId: 'all',
    searchQuery: '',
    flavorTag: 'creamy',
  });
  assert.ok(creamy.length >= 4);
  assert.ok(creamy.every((item) => item.tags.some((t) => t.toLowerCase() === 'creamy')));

  const cheapest = filterMenuItems(INITIAL_MENU_ITEMS, {
    categoryId: 'all',
    searchQuery: '',
    sortBy: 'price_asc',
  });
  const firstEffective = getDiscountedPrice(cheapest[0].price, cheapest[0].discountPercent);
  const lastEffective = getDiscountedPrice(
    cheapest[cheapest.length - 1].price,
    cheapest[cheapest.length - 1].discountPercent
  );
  assert.equal(firstEffective, 15000);
  assert.ok(firstEffective <= lastEffective);

  const highestDiscount = filterMenuItems(INITIAL_MENU_ITEMS, {
    categoryId: 'all',
    searchQuery: '',
    sortBy: 'discount_desc',
  });
  assert.equal(highestDiscount[0].discountPercent, 50);
  assert.equal(highestDiscount[1].discountPercent, 50);
  assert.equal(highestDiscount[2].discountPercent, 50);
  assert.equal(highestDiscount[3].discountPercent, 0);
});

test('getMaxActiveDiscount, reconcileCartWithCatalog, and getFriendlyErrorMessage work reliably', () => {
  assert.equal(getMaxActiveDiscount(INITIAL_MENU_ITEMS), 50);
  const noPromo = INITIAL_MENU_ITEMS.map((i) => ({ ...i, discountPercent: 0 }));
  assert.equal(getMaxActiveDiscount(noPromo), 0);
  const unavailableOnly = INITIAL_MENU_ITEMS.map((i) =>
    i.discountPercent > 0 ? { ...i, available: false } : i
  );
  assert.equal(getMaxActiveDiscount(unavailableOnly), 0);

  const espresso = INITIAL_MENU_ITEMS.find((i) => i.id === 'espresso-delight')!;
  const cart = [
    {
      cartKey: makeCartKey(espresso.id, 'Reguler', 'Susu Full Cream', ''),
      item: espresso,
      size: 'Reguler' as const,
      milk: 'Susu Full Cream',
      quantity: 2,
      note: '',
      unitPrice: 15000,
      originalUnitPrice: 30000,
    },
  ];
  const updatedLive = INITIAL_MENU_ITEMS.map((i) =>
    i.id === 'espresso-delight' ? { ...i, price: 20000, discountPercent: 20, available: false } : i
  );
  const reconciled = reconcileCartWithCatalog(cart, updatedLive);
  assert.equal(reconciled.priceChanged, true);
  assert.equal(reconciled.hasUnavailable, true);
  assert.equal(reconciled.cart[0].unitPrice, 16000);
  assert.equal(reconciled.cart[0].originalUnitPrice, 20000);
  assert.equal(reconciled.cart[0].item.available, false);

  const permJson = JSON.stringify({ error: 'Missing or insufficient permissions.', path: 'menu_items/x' });
  assert.ok(getFriendlyErrorMessage(new Error(permJson)).includes('Akses ditolak'));
  assert.ok(getFriendlyErrorMessage('client is offline').includes('Koneksi ke database'));
  assert.equal(getFriendlyErrorMessage(new Error('Pesan ramah')), 'Pesan ramah');
});
