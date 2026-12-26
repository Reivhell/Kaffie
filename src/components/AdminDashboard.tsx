import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  BarChart3,
  Coffee,
  Database,
  Download,
  Eye,
  EyeOff,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Search,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AVAILABLE_IMAGE_PRESETS } from '../data/menuData';
import {
  createStaffAccount,
  deleteStaffUser,
  removeCategory,
  removeMenuItem,
  saveCategory,
  saveMenuItem,
  seedInitialCatalogIfNeeded,
  subscribeStaffOrders,
  subscribeStaffUsers,
  toggleMenuAvailability,
  updateStaffProfile,
} from '../lib/kafieeService';
import type {
  CategoryIconKey,
  CategoryRecord,
  MenuItemRecord,
  OrderRecord,
  StaffRole,
  StaffUserRecord,
} from '../types/menu';
import {
  buildSalesReportCsv,
  canCategoryBeDeleted,
  computeSalesReport,
  formatDateTimeID,
  formatRupiah,
  getCategoryName,
  getFriendlyErrorMessage,
  getPaymentMethodLabel,
} from '../utils/menuHelpers';
import { OrderStatusBadge } from './StatusBadges';

interface AdminDashboardProps {
  staffUsername: string;
  staffName: string;
  categories: CategoryRecord[];
  menuItems: MenuItemRecord[];
  usingFallbackCatalog?: boolean;
  onLogout: () => void;
  onBackToStore: () => void;
  onSwitchToCashier: () => void;
  onNotify: (msg: string) => void;
}

type AdminTab = 'overview' | 'menu' | 'categories' | 'cashiers' | 'reports';
type ReportRange = 'today' | '7d' | '30d' | 'all';

const ICON_OPTIONS: Array<{ key: CategoryIconKey; label: string }> = [
  { key: 'hot-coffee', label: 'Kopi Panas' },
  { key: 'cup-coffee', label: 'Kopi Cup' },
  { key: 'cold-coffee', label: 'Kopi Dingin' },
  { key: 'tea', label: 'Teh' },
  { key: 'dessert', label: 'Dessert' },
];

export function AdminDashboard({
  staffUsername,
  staffName,
  categories,
  menuItems,
  usingFallbackCatalog = false,
  onLogout,
  onBackToStore,
  onSwitchToCashier,
  onNotify,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffUserRecord[]>([]);
  const [loadError, setLoadError] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Menu tab filter state
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState('all');

  // Report state
  const [reportRange, setReportRange] = useState<ReportRange>('30d');

  // Menu form modal state
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItemRecord | null>(null);
  const [menuForm, setMenuForm] = useState({
    name: '',
    categoryId: '',
    description: '',
    tagsText: '',
    price: '30000',
    discountPercent: '0',
    image: AVAILABLE_IMAGE_PRESETS[0].url,
    available: true,
    origin: '',
    sortOrder: '1',
  });

  // Category form modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryRecord | null>(null);
  const [catForm, setCatForm] = useState({
    name: '',
    iconKey: 'hot-coffee' as CategoryIconKey,
    sortOrder: '1',
    active: true,
  });

  // Cashier form modal state
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffUserRecord | null>(null);
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffForm, setStaffForm] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'cashier' as StaffRole,
    active: true,
  });

  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'menu' | 'category' | 'staff';
    id: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    const unsubOrders = subscribeStaffOrders(
      (list) => {
        setOrders(list);
        setLoadError('');
      },
      (err) => {
        setLoadError(
          getFriendlyErrorMessage(err, 'Gagal memuat data pesanan secara real-time.')
        );
      }
    );
    const unsubStaff = subscribeStaffUsers(
      (list) => {
        setStaffList(list);
      },
      (err) => {
        setLoadError(
          getFriendlyErrorMessage(err, 'Gagal memuat data akun staf secara real-time.')
        );
      }
    );
    return () => {
      unsubOrders();
      unsubStaff();
    };
  }, []);

  useEffect(() => {
    if (!menuModalOpen && !catModalOpen && !staffModalOpen && !confirmDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || saving) return;
      setMenuModalOpen(false);
      setCatModalOpen(false);
      setStaffModalOpen(false);
      setConfirmDelete(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuModalOpen, catModalOpen, staffModalOpen, confirmDelete, saving]);

  const filteredAdminMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (menuCatFilter !== 'all' && item.categoryId !== menuCatFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.description} ${item.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, menuSearch, menuCatFilter]);

  const filteredReportOrders = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return orders.filter((o) => {
      if (reportRange === 'today') return o.createdAtMs >= startOfToday.getTime();
      if (reportRange === '7d') return o.createdAtMs >= now - 7 * 86400000;
      if (reportRange === '30d') return o.createdAtMs >= now - 30 * 86400000;
      return true;
    });
  }, [orders, reportRange]);

  const overviewReport = useMemo(() => computeSalesReport(orders), [orders]);
  const rangeReport = useMemo(
    () => computeSalesReport(filteredReportOrders),
    [filteredReportOrders]
  );

  const activeOrderCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.orderStatus === 'pending_payment' ||
          o.orderStatus === 'processing' ||
          o.orderStatus === 'ready'
      ).length,
    [orders]
  );

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const res = await seedInitialCatalogIfNeeded();
      if (res.seeded) {
        onNotify(
          res.count > 0
            ? `Berhasil menyimpan ${res.count} menu awal Kafiee ke Firestore.`
            : 'Katalog awal berhasil disinkronkan ke Firestore.'
        );
      } else {
        onNotify('Katalog awal sudah tersedia di Firestore.');
      }
    } catch (err) {
      onNotify(
        `Gagal menyimpan katalog awal: ${getFriendlyErrorMessage(err, 'Periksa koneksi Anda.')}`
      );
    } finally {
      setSeeding(false);
    }
  };

  // --- Menu handlers ---
  const openAddMenu = () => {
    setEditingMenu(null);
    setMenuForm({
      name: '',
      categoryId: categories[0]?.id || '',
      description: '',
      tagsText: 'Halus, Segar',
      price: '30000',
      discountPercent: '0',
      image: AVAILABLE_IMAGE_PRESETS[0].url,
      available: true,
      origin: '',
      sortOrder: String(menuItems.length + 1),
    });
    setFormError('');
    setMenuModalOpen(true);
  };

  const openEditMenu = (item: MenuItemRecord) => {
    setEditingMenu(item);
    setMenuForm({
      name: item.name,
      categoryId: item.categoryId,
      description: item.description,
      tagsText: item.tags.join(', '),
      price: String(item.price),
      discountPercent: String(item.discountPercent),
      image: item.image,
      available: item.available,
      origin: item.origin ?? '',
      sortOrder: String(item.sortOrder),
    });
    setFormError('');
    setMenuModalOpen(true);
  };

  const submitMenuForm = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await saveMenuItem({
        id: editingMenu?.id,
        name: menuForm.name,
        categoryId: menuForm.categoryId,
        description: menuForm.description,
        tags: menuForm.tagsText.split(','),
        price: Number(menuForm.price),
        discountPercent: Number(menuForm.discountPercent),
        image: menuForm.image,
        available: menuForm.available,
        origin: menuForm.origin,
        sortOrder: Number(menuForm.sortOrder),
      });
      setMenuModalOpen(false);
      onNotify(editingMenu ? 'Menu berhasil diperbarui.' : 'Menu baru berhasil ditambahkan.');
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Gagal menyimpan menu.'));
    } finally {
      setSaving(false);
    }
  };

  // --- Category handlers ---
  const openAddCategory = () => {
    setEditingCat(null);
    setCatForm({
      name: '',
      iconKey: 'hot-coffee',
      sortOrder: String(categories.length + 1),
      active: true,
    });
    setFormError('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: CategoryRecord) => {
    setEditingCat(cat);
    setCatForm({
      name: cat.name,
      iconKey: cat.iconKey,
      sortOrder: String(cat.sortOrder),
      active: cat.active,
    });
    setFormError('');
    setCatModalOpen(true);
  };

  const submitCategoryForm = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await saveCategory({
        id: editingCat?.id,
        name: catForm.name,
        iconKey: catForm.iconKey,
        sortOrder: Number(catForm.sortOrder),
        active: catForm.active,
      });
      setCatModalOpen(false);
      onNotify(editingCat ? 'Kategori diperbarui.' : 'Kategori baru ditambahkan.');
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Gagal menyimpan kategori.'));
    } finally {
      setSaving(false);
    }
  };

  // --- Staff handlers ---
  const openAddStaff = () => {
    setEditingStaff(null);
    setShowStaffPassword(false);
    setStaffForm({
      username: '',
      displayName: '',
      password: '',
      role: 'cashier',
      active: true,
    });
    setFormError('');
    setStaffModalOpen(true);
  };

  const openEditStaff = (staff: StaffUserRecord) => {
    setEditingStaff(staff);
    setShowStaffPassword(false);
    setStaffForm({
      username: staff.username,
      displayName: staff.displayName,
      password: '',
      role: staff.role,
      active: staff.active,
    });
    setFormError('');
    setStaffModalOpen(true);
  };

  const submitStaffForm = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editingStaff) {
        await updateStaffProfile(editingStaff.id, {
          displayName: staffForm.displayName,
          role: staffForm.role,
          active: staffForm.active,
        });
        onNotify('Akun staf diperbarui.');
      } else {
        await createStaffAccount({
          username: staffForm.username,
          displayName: staffForm.displayName,
          role: staffForm.role,
          password: staffForm.password,
          active: staffForm.active,
        });
        onNotify(`Akun @${staffForm.username.trim().toLowerCase()} berhasil dibuat.`);
      }
      setStaffModalOpen(false);
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Gagal menyimpan akun staf.'));
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildSalesReportCsv(filteredReportOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-kafiee-${reportRange}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify('Laporan penjualan CSV berhasil diunduh.');
  };

  const navBtn = (id: AdminTab, label: string, Icon: typeof LayoutDashboard) => {
    const active = tab === id;
    return (
      <button
        type="button"
        onClick={() => setTab(id)}
        className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          active
            ? 'bg-[#7A543E] text-white'
            : 'text-[#5C534E] hover:bg-[#EFEBE7] hover:text-[#2A1F1B]'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  };

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Dashboard Admin',
    menu: 'Manajemen Menu',
    categories: 'Manajemen Kategori',
    cashiers: 'Manajemen Kasir',
    reports: 'Laporan Penjualan',
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F3] lg:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full flex-col border-b border-[#E5E1DD] bg-white lg:w-[255px] lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-[#ECE7E2] px-5">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-[#2A1F1B]">
              Kafiee
            </p>
            <p className="text-[11px] font-medium text-[#7A726D]">
              Panel Admin
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToCashier}
            className="rounded-lg border border-[#E5E1DD] px-2.5 py-1 text-[11px] font-semibold text-[#7A543E] hover:bg-[#F6F5F3] cursor-pointer"
          >
            Kasir
          </button>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:p-4">
          {navBtn('overview', 'Dashboard', LayoutDashboard)}
          {navBtn('menu', 'Manajemen Menu', Coffee)}
          {navBtn('categories', 'Manajemen Kategori', FolderTree)}
          {navBtn('cashiers', 'Manajemen Kasir', Users)}
          {navBtn('reports', 'Laporan Penjualan', BarChart3)}
        </nav>

        <div className="hidden border-t border-[#ECE7E2] p-4 lg:block">
          <p className="truncate text-xs font-bold text-[#2A1F1B]">{staffName}</p>
          <p className="truncate text-[11px] text-[#7A726D]">@{staffUsername}</p>
          <div className="mt-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onBackToStore}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5C534E] hover:bg-[#F6F5F3] cursor-pointer"
            >
              <Store className="h-3.5 w-3.5" />
              <span>Lihat Halaman Pelanggan</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[#E5E1DD] bg-white px-6">
          <p className="truncate text-sm font-bold text-[#2A1F1B]">
            Admin / <span className="text-[#7A543E]">{tabTitles[tab]}</span>
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSeedCatalog}
              disabled={seeding}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E5E1DD] px-3.5 py-1.5 text-xs font-semibold text-[#5C534E] hover:border-[#7A543E] hover:text-[#7A543E] cursor-pointer"
            >
              <Database className="h-3.5 w-3.5" />
              <span>{seeding ? 'Mengisi...' : 'Sinkron Katalog Awal'}</span>
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="rounded-lg border border-[#E5E1DD] px-3 py-1.5 text-xs font-semibold text-[#5C534E] lg:hidden cursor-pointer"
            >
              Toko
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-[#DC2626] lg:hidden cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </header>

        <main className="p-5 md:p-7 max-w-[1240px]">
          {loadError && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
            >
              {loadError}
            </div>
          )}
          {usingFallbackCatalog &&
            (tab === 'overview' || tab === 'menu' || tab === 'categories') && (
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div>
                    <p className="text-sm font-bold text-amber-950">
                      Katalog masih memakai data bawaan sementara
                    </p>
                    <p className="mt-0.5 text-xs text-amber-800">
                      Menu dan kategori belum tersimpan di database Firestore. Klik tombol di samping untuk menyimpan katalog awal agar perubahan harga, stok, dan diskon tersinkronisasi penuh.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSeedCatalog}
                  disabled={seeding}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#7A543E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#654431] disabled:opacity-60 cursor-pointer"
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>{seeding ? 'Menyimpan...' : 'Simpan Katalog ke Database'}</span>
                </button>
              </div>
            )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Total Pendapatan
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#2A1F1B] tabular-nums">
                    {formatRupiah(overviewReport.totalRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Transaksi Selesai
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#16A34A] tabular-nums">
                    {overviewReport.completedCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Rata-rata Pesanan
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#7A543E] tabular-nums">
                    {formatRupiah(overviewReport.averageOrderValue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Pesanan Aktif
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#D97706] tabular-nums">
                    {activeOrderCount}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-6 lg:col-span-7">
                  <h2 className="text-base font-bold text-[#2A1F1B]">
                    Tren Penjualan Harian
                  </h2>
                  {overviewReport.dailySeries.length === 0 ? (
                    <div className="flex h-60 items-center justify-center text-sm text-[#6E6762]">
                      Grafik akan tampil otomatis setelah ada transaksi dibayar.
                    </div>
                  ) : (
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overviewReport.dailySeries}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ECE7E2" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11, fill: '#6E6762' }}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: '#6E6762' }}
                            tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                          />
                          <Tooltip
                            formatter={(val: unknown) => [
                              formatRupiah(Number(val)),
                              'Omzet',
                            ]}
                          />
                          <Bar
                            dataKey="revenue"
                            fill="#7A543E"
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-6 lg:col-span-5">
                  <h2 className="text-base font-bold text-[#2A1F1B]">
                    Menu Terlaris
                  </h2>
                  {overviewReport.topItems.length === 0 ? (
                    <p className="mt-8 text-center text-sm text-[#6E6762]">
                      Belum ada data penjualan produk.
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-[#ECE7E2]">
                      {overviewReport.topItems.slice(0, 5).map((item, idx) => (
                        <div
                          key={item.itemId}
                          className="flex items-center justify-between py-2.5 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#2A1F1B]">
                              {idx + 1}. {item.name}
                            </p>
                            <p className="text-xs text-[#7A726D] tabular-nums">
                              {item.quantity} terjual
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-[#7A543E] tabular-nums">
                            {formatRupiah(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'menu' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#2A1F1B]">
                    Katalog Menu ({menuItems.length})
                  </h2>
                  <p className="text-xs text-[#6E6762]">
                    Perubahan harga, diskon, atau stok langsung terlihat di halaman pelanggan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddMenu}
                  className="inline-flex items-center gap-2 rounded-full bg-[#7A543E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#654431] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Menu</span>
                </button>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A726D]" />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Cari nama atau tag menu..."
                    aria-label="Cari menu di panel admin"
                    className="w-full rounded-full border border-[#E5E1DD] bg-white py-2 pl-10 pr-4 text-sm focus:border-[#7A543E] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter kategori menu admin"
                  value={menuCatFilter}
                  onChange={(e) => setMenuCatFilter(e.target.value)}
                  className="rounded-full border border-[#E5E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E5E1DD] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#ECE7E2] bg-[#FAF9F7] text-xs font-semibold text-[#6E6762]">
                      <tr>
                        <th className="px-5 py-3">Menu</th>
                        <th className="px-5 py-3">Kategori</th>
                        <th className="px-5 py-3 text-right">Harga</th>
                        <th className="px-5 py-3 text-right">Diskon</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE7E2]">
                      {filteredAdminMenu.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-8 text-center text-sm text-[#6E6762]"
                          >
                            Tidak ada menu yang cocok dengan filter pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredAdminMenu.map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAF9F7]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="h-10 w-14 rounded-lg object-cover bg-[#EFEBE7] shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#2A1F1B]">
                                  {item.name}
                                </p>
                                <p className="truncate text-xs text-[#7A726D] max-w-[220px]">
                                  {item.tags.join(' · ')}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-xs font-medium text-[#5C534E]">
                            {getCategoryName(item.categoryId, categories)}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold tabular-nums">
                            {formatRupiah(item.price)}
                          </td>
                          <td className="px-5 py-3 text-right text-xs font-semibold tabular-nums text-[#7A543E]">
                            {item.discountPercent > 0 ? `${item.discountPercent}%` : '-'}
                          </td>
                          <td className="px-5 py-3">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await toggleMenuAvailability(item.id, !item.available);
                                  onNotify(
                                    `${item.name} ditandai ${!item.available ? 'Tersedia' : 'Habis'}.`
                                  );
                                } catch (err) {
                                  onNotify(
                                    getFriendlyErrorMessage(
                                      err,
                                      'Gagal memperbarui status menu. Pastikan katalog awal sudah disinkronkan.'
                                    )
                                  );
                                }
                              }}
                              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                                item.available
                                  ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                                  : 'bg-red-50 text-[#DC2626] border border-red-200'
                              }`}
                            >
                              {item.available ? 'Tersedia' : 'Habis'}
                            </button>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditMenu(item)}
                                aria-label={`Edit ${item.name}`}
                                className="rounded-lg p-1.5 text-[#5C534E] hover:bg-[#EFEBE7] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'menu',
                                    id: item.id,
                                    label: `menu "${item.name}"`,
                                  })
                                }
                                aria-label={`Hapus ${item.name}`}
                                className="rounded-lg p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#2A1F1B]">
                    Daftar Kategori ({categories.length})
                  </h2>
                  <p className="text-xs text-[#6E6762]">
                    Kategori yang masih dipakai produk tidak dapat dihapus demi integritas data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCategory}
                  className="inline-flex items-center gap-2 rounded-full bg-[#7A543E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#654431] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Kategori</span>
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E5E1DD] bg-white">
                <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#ECE7E2] bg-[#FAF9F7] text-xs font-semibold text-[#6E6762]">
                    <tr>
                      <th className="px-5 py-3">Nama Kategori</th>
                      <th className="px-5 py-3">Ikon</th>
                      <th className="px-5 py-3 text-center">Jumlah Menu</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE7E2]">
                    {categories.map((cat) => {
                      const count = menuItems.filter((m) => m.categoryId === cat.id).length;
                      const deletable = canCategoryBeDeleted(cat.id, menuItems);
                      return (
                        <tr key={cat.id} className="hover:bg-[#FAF9F7]">
                          <td className="px-5 py-3 font-semibold text-[#2A1F1B]">
                            {cat.name}
                          </td>
                          <td className="px-5 py-3 text-xs text-[#6E6762]">
                            {cat.iconKey}
                          </td>
                          <td className="px-5 py-3 text-center font-semibold tabular-nums">
                            {count}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                cat.active
                                  ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                                  : 'bg-red-50 text-[#DC2626] border border-red-200'
                              }`}
                            >
                              {cat.active ? 'Aktif' : 'Disembunyikan'}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditCategory(cat)}
                                aria-label={`Edit ${cat.name}`}
                                className="rounded-lg p-1.5 text-[#5C534E] hover:bg-[#EFEBE7] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={!deletable}
                                title={
                                  deletable
                                    ? 'Hapus kategori'
                                    : 'Masih ada menu di kategori ini'
                                }
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'category',
                                    id: cat.id,
                                    label: `kategori "${cat.name}"`,
                                  })
                                }
                                aria-label={`Hapus ${cat.name}`}
                                className="rounded-lg p-1.5 text-[#DC2626] hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'cashiers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#2A1F1B]">
                    Manajemen Akun Kasir & Staf
                  </h2>
                  <p className="text-xs text-[#6E6762]">
                    Buat akun Kasir atau Admin baru menggunakan username & password. Untuk mencabut akses segera, ubah status menjadi Nonaktif.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddStaff}
                  className="inline-flex items-center gap-2 rounded-full bg-[#7A543E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#654431] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Kasir / Admin</span>
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E5E1DD] bg-white">
                {staffList.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#6E6762]">
                    Belum ada kasir tambahan terdaftar. Klik “Tambah Kasir / Admin”
                    untuk membuat akun staf baru.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#ECE7E2] bg-[#FAF9F7] text-xs font-semibold text-[#6E6762]">
                      <tr>
                        <th className="px-5 py-3">Nama</th>
                        <th className="px-5 py-3">Username</th>
                        <th className="px-5 py-3">Peran</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE7E2]">
                      {staffList.map((s) => {
                        const isSelf = s.username === staffUsername;
                        return (
                          <tr key={s.id} className="hover:bg-[#FAF9F7]">
                            <td className="px-5 py-3 font-semibold text-[#2A1F1B]">
                              {s.displayName} {isSelf && <span className="text-[11px] font-medium text-[#7A726D]">(Anda)</span>}
                            </td>
                            <td className="px-5 py-3 text-xs font-medium text-[#5C534E]">
                              @{s.username}
                            </td>
                            <td className="px-5 py-3 text-xs font-bold uppercase text-[#7A543E]">
                              {s.role === 'admin' ? 'Admin' : 'Kasir'}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  s.active
                                    ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                                    : 'bg-red-50 text-[#DC2626] border border-red-200'
                                }`}
                              >
                                {s.active ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditStaff(s)}
                                  aria-label={`Edit ${s.displayName}`}
                                  className="rounded-lg p-1.5 text-[#5C534E] hover:bg-[#EFEBE7] cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                {!isSelf && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDelete({
                                        type: 'staff',
                                        id: s.id,
                                        label: `profil staf @${s.username}`,
                                      })
                                    }
                                    aria-label={`Hapus ${s.displayName}`}
                                    className="rounded-lg p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['today', 'Hari Ini'],
                      ['7d', '7 Hari Terakhir'],
                      ['30d', '30 Hari Terakhir'],
                      ['all', 'Semua'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setReportRange(key)}
                      className={`rounded-full border px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                        reportRange === key
                          ? 'border-[#7A543E] bg-[#7A543E] text-white'
                          : 'border-[#E5E1DD] bg-white text-[#5C534E]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-2 rounded-full border border-[#7A543E] bg-white px-5 py-2 text-xs font-semibold text-[#7A543E] hover:bg-[#7A543E] hover:text-white transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Ekspor CSV</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">Omzet Bersih</p>
                  <p className="mt-2 text-2xl font-extrabold text-[#2A1F1B] tabular-nums">
                    {formatRupiah(rangeReport.totalRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">QRIS ({rangeReport.qrisCount} trx)</p>
                  <p className="mt-2 text-xl font-extrabold text-[#7A543E] tabular-nums">
                    {formatRupiah(rangeReport.qrisRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">Tunai ({rangeReport.cashCount} trx)</p>
                  <p className="mt-2 text-xl font-extrabold text-[#16A34A] tabular-nums">
                    {formatRupiah(rangeReport.cashRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">Dibatalkan</p>
                  <p className="mt-2 text-2xl font-extrabold text-[#DC2626] tabular-nums">
                    {rangeReport.cancelledCount}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E5E1DD] bg-white">
                <div className="border-b border-[#ECE7E2] px-5 py-4">
                  <h3 className="text-base font-bold text-[#2A1F1B]">
                    Rincian Transaksi ({filteredReportOrders.length})
                  </h3>
                </div>
                {filteredReportOrders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#6E6762]">
                    Belum ada transaksi pada rentang waktu ini.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#ECE7E2] bg-[#FAF9F7] text-xs font-semibold text-[#6E6762]">
                        <tr>
                          <th className="px-5 py-3">Kode</th>
                          <th className="px-5 py-3">Tanggal</th>
                          <th className="px-5 py-3">Pelanggan</th>
                          <th className="px-5 py-3">Metode</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE7E2]">
                        {filteredReportOrders.map((o) => (
                          <tr key={o.id}>
                            <td className="px-5 py-3 font-mono text-xs font-bold">
                              {o.orderCode}
                            </td>
                            <td className="px-5 py-3 text-xs text-[#6E6762] whitespace-nowrap">
                              {formatDateTimeID(o.createdAtMs)}
                            </td>
                            <td className="px-5 py-3">{o.customerName}</td>
                            <td className="px-5 py-3 text-xs font-semibold">
                              {getPaymentMethodLabel(o.paymentMethod)}
                            </td>
                            <td className="px-5 py-3">
                              <OrderStatusBadge status={o.orderStatus} />
                            </td>
                            <td className="px-5 py-3 text-right font-bold tabular-nums">
                              {formatRupiah(o.subtotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Menu Form Modal */}
      {menuModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1B]/45 p-4"
          onClick={() => setMenuModalOpen(false)}
          role="presentation"
        >
          <form
            onSubmit={submitMenuForm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2A1F1B]">
                {editingMenu ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F6F5F3] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Nama Menu *
                </label>
                <input
                  required
                  type="text"
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Kategori *
                </label>
                <select
                  required
                  value={menuForm.categoryId}
                  onChange={(e) => setMenuForm({ ...menuForm, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E1DD] bg-white px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                Deskripsi *
              </label>
              <textarea
                required
                rows={2}
                value={menuForm.description}
                onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Harga (Rp) *
                </label>
                <input
                  required
                  type="number"
                  min={1000}
                  step={500}
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Diskon (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={menuForm.discountPercent}
                  onChange={(e) =>
                    setMenuForm({ ...menuForm, discountPercent: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Tag Rasa (pisahkan koma)
                </label>
                <input
                  type="text"
                  value={menuForm.tagsText}
                  onChange={(e) => setMenuForm({ ...menuForm, tagsText: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Pilih Foto Preset
                </label>
                <div className="flex items-center gap-2">
                  <img
                    src={menuForm.image}
                    alt="Pratinjau foto menu"
                    className="h-9 w-12 shrink-0 rounded-lg object-cover bg-[#EFEBE7] border border-[#E5E1DD]"
                  />
                  <select
                    value={menuForm.image}
                    onChange={(e) => setMenuForm({ ...menuForm, image: e.target.value })}
                    className="w-full rounded-xl border border-[#E5E1DD] bg-white px-3 py-2 text-sm min-w-0"
                  >
                    {AVAILABLE_IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Asal Biji / Bahan (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={menuForm.origin}
                  onChange={(e) => setMenuForm({ ...menuForm, origin: e.target.value })}
                  placeholder="Contoh: Arabika Gayo"
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Urutan Tampil
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={menuForm.sortOrder}
                  onChange={(e) => setMenuForm({ ...menuForm, sortOrder: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-[#2A1F1B]">
              <input
                type="checkbox"
                checked={menuForm.available}
                onChange={(e) => setMenuForm({ ...menuForm, available: e.target.checked })}
              />
              <span>Menu tersedia untuk dipesan pelanggan</span>
            </label>

            {formError && (
              <p className="text-xs font-medium text-[#DC2626]">{formError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="rounded-full border border-[#E5E1DD] px-5 py-2 text-sm font-semibold text-[#5C534E] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#7A543E] px-6 py-2 text-sm font-semibold text-white hover:bg-[#654431] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Form Modal */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1B]/45 p-4"
          onClick={() => setCatModalOpen(false)}
          role="presentation"
        >
          <form
            onSubmit={submitCategoryForm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2A1F1B]">
                {editingCat ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                aria-label="Tutup form kategori"
                onClick={() => setCatModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F6F5F3] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                Nama Kategori *
              </label>
              <input
                required
                type="text"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Ikon
                </label>
                <select
                  value={catForm.iconKey}
                  onChange={(e) =>
                    setCatForm({ ...catForm, iconKey: e.target.value as CategoryIconKey })
                  }
                  className="w-full rounded-xl border border-[#E5E1DD] bg-white px-3 py-2 text-sm"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Urutan
                </label>
                <input
                  type="number"
                  min={0}
                  value={catForm.sortOrder}
                  onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-[#2A1F1B]">
              <input
                type="checkbox"
                checked={catForm.active}
                onChange={(e) => setCatForm({ ...catForm, active: e.target.checked })}
              />
              <span>Tampilkan di katalog pelanggan</span>
            </label>
            {formError && <p className="text-xs text-[#DC2626]">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-full border border-[#E5E1DD] px-5 py-2 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#7A543E] px-6 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Staff / Cashier Form Modal */}
      {staffModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1B]/45 p-4"
          onClick={() => setStaffModalOpen(false)}
          role="presentation"
        >
          <form
            onSubmit={submitStaffForm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2A1F1B]">
                {editingStaff ? 'Edit Akun Staf' : 'Tambah Kasir / Admin'}
              </h3>
              <button
                type="button"
                aria-label="Tutup form staf"
                onClick={() => setStaffModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F6F5F3] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                Username Login *
              </label>
              <input
                required
                disabled={Boolean(editingStaff)}
                type="text"
                autoComplete="off"
                value={staffForm.username}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, username: e.target.value.toLowerCase() })
                }
                placeholder="Contoh: kasir1"
                className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm disabled:bg-[#F6F5F3]"
              />
              {!editingStaff && (
                <p className="mt-1 text-[11px] text-[#7A726D]">
                  3–24 karakter: huruf kecil, angka, titik, underscore, atau strip.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                Nama Lengkap *
              </label>
              <input
                required
                type="text"
                value={staffForm.displayName}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, displayName: e.target.value })
                }
                placeholder="Contoh: Rina Wijaya"
                className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 text-sm"
              />
            </div>
            {!editingStaff && (
              <div>
                <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                  Password Awal *
                </label>
                <div className="relative">
                  <input
                    required
                    type={showStaffPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={staffForm.password}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, password: e.target.value })
                    }
                    placeholder="Minimal 8 karakter (huruf & angka)"
                    className="w-full rounded-xl border border-[#E5E1DD] px-3 py-2 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStaffPassword((prev) => !prev)}
                    aria-label={showStaffPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#7A726D] hover:text-[#2A1F1B] cursor-pointer"
                  >
                    {showStaffPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#7A726D]">
                  Minimal 8 karakter dengan kombinasi huruf dan angka.
                </p>
              </div>
            )}
            {(() => {
              const isEditingSelf = Boolean(
                editingStaff && editingStaff.username === staffUsername,
              );
              return (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C534E] mb-1">
                      Peran Akses
                    </label>
                    <select
                      disabled={isEditingSelf}
                      value={staffForm.role}
                      onChange={(e) =>
                        setStaffForm({ ...staffForm, role: e.target.value as StaffRole })
                      }
                      className="w-full rounded-xl border border-[#E5E1DD] bg-white px-3 py-2 text-sm disabled:bg-[#F6F5F3] disabled:text-[#7A726D]"
                    >
                      <option value="cashier">Kasir</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[#2A1F1B]">
                    <input
                      type="checkbox"
                      disabled={isEditingSelf}
                      checked={staffForm.active}
                      onChange={(e) => setStaffForm({ ...staffForm, active: e.target.checked })}
                    />
                    <span>Akun aktif (boleh masuk ke sistem)</span>
                  </label>
                  {isEditingSelf && (
                    <p className="text-[11px] text-[#7A726D]">
                      Peran dan status akun Anda sendiri tidak dapat diubah agar akses Admin tetap aman.
                    </p>
                  )}
                </>
              );
            })()}
            {formError && <p className="text-xs text-[#DC2626]">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="rounded-full border border-[#E5E1DD] px-5 py-2 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#7A543E] px-6 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => !saving && setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#2A1F1B]">Konfirmasi Hapus</h3>
            <p className="text-sm text-[#5C534E]">
              Yakin ingin menghapus {confirmDelete.label}? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmDelete(null)}
                className="rounded-full border border-[#E5E1DD] px-5 py-2 text-sm font-semibold text-[#2A1F1B] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    if (confirmDelete.type === 'menu') {
                      await removeMenuItem(confirmDelete.id);
                      onNotify('Menu berhasil dihapus.');
                    } else if (confirmDelete.type === 'category') {
                      await removeCategory(confirmDelete.id);
                      onNotify('Kategori berhasil dihapus.');
                    } else {
                      await deleteStaffUser(confirmDelete.id);
                      onNotify('Akses staf berhasil dihapus.');
                    }
                    setConfirmDelete(null);
                  } catch (err) {
                    onNotify(getFriendlyErrorMessage(err, 'Gagal menghapus data.'));
                  } finally {
                    setSaving(false);
                  }
                }}
                className="rounded-full bg-[#DC2626] px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                {saving ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
