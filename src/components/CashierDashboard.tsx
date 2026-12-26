import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Printer,
  Search,
  Store,
  X,
} from 'lucide-react';
import {
  advanceOrderStatus,
  cancelOrder,
  confirmOrderPayment,
  subscribeStaffOrders,
} from '../lib/kafieeService';
import type { OrderRecord, PaymentMethod, StaffRole } from '../types/menu';
import {
  formatDateTimeID,
  formatRupiah,
  getDateKey,
  getFriendlyErrorMessage,
  getPaymentMethodLabel,
} from '../utils/menuHelpers';
import { OrderStatusBadge, PaymentStatusText } from './StatusBadges';

interface CashierDashboardProps {
  staffUsername: string;
  staffName: string;
  staffRole: StaffRole;
  onLogout: () => void;
  onBackToStore: () => void;
  onSwitchToAdmin?: () => void;
  onNotify: (msg: string) => void;
}

type CashierTab = 'overview' | 'incoming' | 'history';
type ActiveFilter = 'all' | 'pending_payment' | 'processing' | 'ready';

export function CashierDashboard({
  staffUsername,
  staffName,
  staffRole,
  onLogout,
  onBackToStore,
  onSwitchToAdmin,
  onNotify,
}: CashierDashboardProps) {
  const [tab, setTab] = useState<CashierTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyPayment, setHistoryPayment] = useState<'all' | PaymentMethod>('all');

  useEffect(() => {
    const unsub = subscribeStaffOrders(
      (list) => {
        setOrders(list);
        setLoadError('');
        setLoading(false);
      },
      (err) => {
        setLoadError(
          getFriendlyErrorMessage(err, 'Gagal memuat daftar pesanan secara real-time.')
        );
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!selectedOrderId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedOrderId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedOrderId]);

  const todayKey = getDateKey(Date.now());

  const stats = useMemo(() => {
    const pending = orders.filter((o) => o.orderStatus === 'pending_payment').length;
    const processing = orders.filter((o) => o.orderStatus === 'processing').length;
    const ready = orders.filter((o) => o.orderStatus === 'ready').length;
    const completedToday = orders.filter(
      (o) =>
        o.orderStatus === 'completed' && getDateKey(o.createdAtMs) === todayKey
    );
    const revenueToday = completedToday.reduce((sum, o) => sum + o.subtotal, 0);
    return {
      pending,
      processing,
      ready,
      completedTodayCount: completedToday.length,
      revenueToday,
    };
  }, [orders, todayKey]);

  const incomingOrders = useMemo(() => {
    const active = orders.filter(
      (o) =>
        o.orderStatus === 'pending_payment' ||
        o.orderStatus === 'processing' ||
        o.orderStatus === 'ready'
    );
    if (activeFilter === 'all') return active;
    return active.filter((o) => o.orderStatus === activeFilter);
  }, [orders, activeFilter]);

  const historyOrders = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (o.orderStatus !== 'completed' && o.orderStatus !== 'cancelled') {
        return false;
      }
      if (historyPayment !== 'all' && o.paymentMethod !== historyPayment) {
        return false;
      }
      if (q) {
        const hay = `${o.orderCode} ${o.customerName} ${o.tableNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, historySearch, historyPayment]);

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) ?? null;

  const handleConfirmPayment = async (order: OrderRecord) => {
    setBusyAction(true);
    try {
      await confirmOrderPayment(order.id);
      onNotify(`Pembayaran ${order.orderCode} dikonfirmasi. Pesanan mulai diproses.`);
    } catch (err) {
      onNotify(getFriendlyErrorMessage(err, 'Gagal mengonfirmasi pembayaran.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleAdvanceStatus = async (
    order: OrderRecord,
    next: 'ready' | 'completed'
  ) => {
    setBusyAction(true);
    try {
      await advanceOrderStatus(order.id, next);
      onNotify(
        next === 'ready'
          ? `Pesanan ${order.orderCode} siap diambil.`
          : `Pesanan ${order.orderCode} selesai.`
      );
    } catch (err) {
      onNotify(getFriendlyErrorMessage(err, 'Gagal memperbarui status pesanan.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleCancelOrder = async (order: OrderRecord) => {
    setBusyAction(true);
    try {
      await cancelOrder(
        order.id,
        cancelReason.trim() || 'Stok tidak tersedia / permintaan pelanggan'
      );
      setShowCancelForm(false);
      setCancelReason('');
      onNotify(`Pesanan ${order.orderCode} dibatalkan.`);
    } catch (err) {
      onNotify(getFriendlyErrorMessage(err, 'Gagal membatalkan pesanan.'));
    } finally {
      setBusyAction(false);
    }
  };

  const navBtn = (id: CashierTab, label: string, Icon: typeof LayoutDashboard, badge?: number) => {
    const active = tab === id;
    return (
      <button
        type="button"
        onClick={() => setTab(id)}
        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
          active
            ? 'bg-[#7A543E] text-white'
            : 'text-[#5C534E] hover:bg-[#EFEBE7] hover:text-[#2A1F1B]'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">{label}</span>
        </span>
        {badge !== undefined && badge > 0 && (
          <span
            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
              active ? 'bg-white text-[#543A2C]' : 'bg-[#7A543E] text-white'
            }`}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F3] lg:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full flex-col border-b border-[#E5E1DD] bg-white lg:w-[250px] lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-[#ECE7E2] px-5">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-[#2A1F1B]">
              Kafiee
            </p>
            <p className="text-[11px] font-medium text-[#7A726D]">
              Panel Kasir
            </p>
          </div>
          {staffRole === 'admin' && onSwitchToAdmin && (
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="rounded-lg border border-[#E5E1DD] px-2.5 py-1 text-[11px] font-semibold text-[#7A543E] hover:bg-[#F6F5F3] cursor-pointer"
            >
              Admin
            </button>
          )}
        </div>

        <nav className="flex gap-1.5 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:p-4">
          {navBtn('overview', 'Dashboard', LayoutDashboard)}
          {navBtn(
            'incoming',
            'Pesanan Masuk',
            BellRing,
            stats.pending + stats.processing
          )}
          {navBtn('history', 'Riwayat Transaksi', History)}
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
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#2A1F1B]">
              Kasir /{' '}
              <span className="text-[#7A543E]">
                {tab === 'overview'
                  ? 'Dashboard Kasir'
                  : tab === 'incoming'
                    ? 'Pesanan Masuk'
                    : 'Riwayat Transaksi'}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 lg:hidden">
            {staffRole === 'admin' && onSwitchToAdmin && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="rounded-lg border border-[#E5E1DD] px-3 py-1.5 text-xs font-semibold text-[#7A543E] cursor-pointer"
              >
                Admin
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStore}
              className="rounded-lg border border-[#E5E1DD] px-3 py-1.5 text-xs font-semibold text-[#5C534E] cursor-pointer"
            >
              Toko
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-[#DC2626] cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </header>

        <main className="p-5 md:p-7 max-w-[1200px]">
          {loadError && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
            >
              {loadError}
            </div>
          )}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl bg-white border border-[#E5E1DD]" />
              ))}
            </div>
          ) : tab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Menunggu Pembayaran
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#D97706] tabular-nums">
                    {stats.pending}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Sedang Diproses
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#7A543E] tabular-nums">
                    {stats.processing}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Selesai Hari Ini
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#16A34A] tabular-nums">
                    {stats.completedTodayCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-5">
                  <p className="text-xs font-semibold text-[#7A726D]">
                    Omzet Hari Ini
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#2A1F1B] tabular-nums">
                    {formatRupiah(stats.revenueToday)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E1DD] bg-white">
                <div className="flex items-center justify-between border-b border-[#ECE7E2] px-5 py-4">
                  <h2 className="text-base font-bold text-[#2A1F1B]">
                    Antrean Pesanan Aktif
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('incoming')}
                    className="text-xs font-semibold text-[#7A543E] hover:underline cursor-pointer"
                  >
                    Lihat Semua
                  </button>
                </div>
                {incomingOrders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#6E6762]">
                    Belum ada pesanan aktif saat ini. Pesanan baru dari pelanggan
                    akan muncul otomatis di sini.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#ECE7E2] bg-[#FAF9F7] text-xs font-semibold text-[#6E6762]">
                        <tr>
                          <th className="px-5 py-3">Kode</th>
                          <th className="px-5 py-3">Pelanggan</th>
                          <th className="px-5 py-3">Meja</th>
                          <th className="px-5 py-3">Pembayaran</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Total</th>
                          <th className="px-5 py-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE7E2]">
                        {incomingOrders.slice(0, 6).map((o) => (
                          <tr key={o.id} className="hover:bg-[#FAF9F7]">
                            <td className="px-5 py-3 font-mono text-xs font-bold text-[#2A1F1B]">
                              {o.orderCode}
                            </td>
                            <td className="px-5 py-3 font-medium text-[#2A1F1B]">
                              {o.customerName}
                            </td>
                            <td className="px-5 py-3 text-[#5C534E]">
                              {o.tableNumber}
                            </td>
                            <td className="px-5 py-3">
                              <PaymentStatusText
                                status={o.paymentStatus}
                                method={o.paymentMethod}
                              />
                            </td>
                            <td className="px-5 py-3">
                              <OrderStatusBadge status={o.orderStatus} />
                            </td>
                            <td className="px-5 py-3 text-right font-bold tabular-nums text-[#2A1F1B]">
                              {formatRupiah(o.subtotal)}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrderId(o.id);
                                  setShowCancelForm(false);
                                }}
                                className="rounded-lg bg-[#7A543E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#654431] cursor-pointer whitespace-nowrap"
                              >
                                Detail
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'incoming' ? (
            <div className="space-y-5">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', 'Semua Aktif'],
                    ['pending_payment', `Menunggu Bayar (${stats.pending})`],
                    ['processing', `Diproses (${stats.processing})`],
                    ['ready', `Siap Diambil (${stats.ready})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveFilter(key)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeFilter === key
                        ? 'border-[#7A543E] bg-[#7A543E] text-white'
                        : 'border-[#E5E1DD] bg-white text-[#5C534E] hover:border-[#7A543E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {incomingOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E1DD] bg-white p-12 text-center">
                  <ClipboardList className="mx-auto h-9 w-9 text-[#9A908A]" />
                  <p className="mt-3 text-sm font-semibold text-[#2A1F1B]">
                    Tidak ada pesanan pada filter ini
                  </p>
                  <p className="mt-1 text-xs text-[#6E6762]">
                    Pesanan baru akan muncul secara otomatis secara real-time.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {incomingOrders.map((o) => (
                    <article
                      key={o.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E5E1DD] bg-white p-5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-extrabold text-[#2A1F1B]">
                              {o.orderCode}
                            </p>
                            <p className="text-xs text-[#6E6762]">
                              {o.customerName} · Meja{' '}
                              <strong className="text-[#2A1F1B]">{o.tableNumber}</strong>
                            </p>
                          </div>
                          <OrderStatusBadge status={o.orderStatus} />
                        </div>

                        <div className="mt-3 space-y-1 border-t border-[#ECE7E2] pt-3 text-xs text-[#5C534E]">
                          {o.items.slice(0, 3).map((line, i) => (
                            <p key={i} className="truncate">
                              <strong className="tabular-nums">{line.quantity}x</strong>{' '}
                              {line.name} ({line.size})
                            </p>
                          ))}
                          {o.items.length > 3 && (
                            <p className="text-[#7A726D]">
                              +{o.items.length - 3} item lainnya
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-[#ECE7E2] pt-3.5">
                        <div className="flex items-center justify-between">
                          <PaymentStatusText
                            status={o.paymentStatus}
                            method={o.paymentMethod}
                          />
                          <span className="text-base font-extrabold text-[#7A543E] tabular-nums">
                            {formatRupiah(o.subtotal)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderId(o.id);
                            setShowCancelForm(false);
                          }}
                          className="mt-3 w-full rounded-full bg-[#7A543E] py-2 text-xs font-semibold text-white hover:bg-[#654431] cursor-pointer"
                        >
                          Buka Detail & Proses
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* History Controls */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A726D]" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Cari kode, nama, atau meja..."
                    className="w-full rounded-full border border-[#E5E1DD] bg-white py-2 pl-10 pr-4 text-sm focus:border-[#7A543E] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {(['all', 'qris', 'tunai'] as const).map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setHistoryPayment(pm)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                        historyPayment === pm
                          ? 'border-[#7A543E] bg-[#7A543E] text-white'
                          : 'border-[#E5E1DD] bg-white text-[#5C534E]'
                      }`}
                    >
                      {pm === 'all' ? 'Semua' : pm === 'qris' ? 'QRIS' : 'Tunai'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E1DD] bg-white overflow-hidden">
                {historyOrders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#6E6762]">
                    Belum ada riwayat transaksi yang cocok dengan filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#ECE7E2] bg-[#FAF9F7] text-xs font-semibold text-[#6E6762]">
                        <tr>
                          <th className="px-5 py-3">Kode</th>
                          <th className="px-5 py-3">Waktu</th>
                          <th className="px-5 py-3">Pelanggan</th>
                          <th className="px-5 py-3">Meja</th>
                          <th className="px-5 py-3">Metode</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Total</th>
                          <th className="px-5 py-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE7E2]">
                        {historyOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-[#FAF9F7]">
                            <td className="px-5 py-3 font-mono text-xs font-bold">
                              {o.orderCode}
                            </td>
                            <td className="px-5 py-3 text-xs text-[#6E6762] whitespace-nowrap">
                              {formatDateTimeID(o.createdAtMs)}
                            </td>
                            <td className="px-5 py-3">{o.customerName}</td>
                            <td className="px-5 py-3">{o.tableNumber}</td>
                            <td className="px-5 py-3 text-xs font-semibold">
                              {getPaymentMethodLabel(o.paymentMethod)}
                            </td>
                            <td className="px-5 py-3">
                              <OrderStatusBadge status={o.orderStatus} />
                            </td>
                            <td className="px-5 py-3 text-right font-bold tabular-nums">
                              {formatRupiah(o.subtotal)}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(o.id)}
                                className="text-xs font-semibold text-[#7A543E] hover:underline cursor-pointer"
                              >
                                Struk
                              </button>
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

      {/* Order Detail & Payment Confirmation Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1B]/45 backdrop-blur-[2px] p-4"
          onClick={() => setSelectedOrderId(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Detail pesanan ${selectedOrder.orderCode}`}
            onClick={(e) => e.stopPropagation()}
            className="kafiee-receipt-print relative flex max-h-[90vh] w-full max-w-[520px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#ECE7E2] px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A543E]">
                  Struk Pesanan Kafiee
                </p>
                <p className="font-mono text-lg font-extrabold text-[#2A1F1B]">
                  {selectedOrder.orderCode}
                </p>
                <p className="mt-0.5 text-xs text-[#6E6762]">
                  {selectedOrder.customerName} · Meja{' '}
                  <strong>{selectedOrder.tableNumber}</strong> ·{' '}
                  {formatDateTimeID(selectedOrder.createdAtMs)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Tutup detail pesanan"
                className="kafiee-no-print inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5C534E] hover:bg-[#F6F5F3] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F6F5F3] px-4 py-3">
                <OrderStatusBadge status={selectedOrder.orderStatus} />
                <PaymentStatusText
                  status={selectedOrder.paymentStatus}
                  method={selectedOrder.paymentMethod}
                />
              </div>

              <div className="divide-y divide-[#ECE7E2]">
                {selectedOrder.items.map((line, idx) => (
                  <div key={idx} className="flex justify-between gap-3 py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-[#2A1F1B]">
                        {line.quantity}x {line.name}
                      </p>
                      <p className="text-xs text-[#7A726D]">
                        {line.size} · {line.milk}
                      </p>
                      {line.note && (
                        <p className="text-xs italic text-[#7A543E]">
                          Catatan: {line.note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatRupiah(line.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              {selectedOrder.note && (
                <div className="rounded-xl bg-[#FAF9F7] border border-[#ECE7E2] px-4 py-2.5 text-xs text-[#5C534E]">
                  <strong>Catatan pesanan:</strong> {selectedOrder.note}
                </div>
              )}

              <div className="border-t border-[#ECE7E2] pt-3 space-y-1 text-sm">
                {selectedOrder.savings > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <span>Hemat promo</span>
                    <span className="tabular-nums">
                      -{formatRupiah(selectedOrder.savings)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-[#2A1F1B]">
                  <span>Total Tagihan</span>
                  <span className="tabular-nums text-[#7A543E]">
                    {formatRupiah(selectedOrder.subtotal)}
                  </span>
                </div>
              </div>

              {showCancelForm && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2">
                  <label className="block text-xs font-semibold text-[#DC2626]">
                    Alasan pembatalan
                  </label>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Contoh: stok habis / pelanggan batal"
                    className="w-full rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCancelForm(false)}
                      className="text-xs font-semibold text-[#5C534E] cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleCancelOrder(selectedOrder)}
                      className="rounded-lg bg-[#DC2626] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                    >
                      Konfirmasi Batal
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="kafiee-no-print border-t border-[#ECE7E2] bg-[#FAF9F7] px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#5C534E] hover:bg-[#F6F5F3] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak Struk</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {selectedOrder.orderStatus !== 'completed' &&
                  selectedOrder.orderStatus !== 'cancelled' &&
                  !showCancelForm && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => setShowCancelForm(true)}
                      className="rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      Batalkan
                    </button>
                  )}

                {selectedOrder.orderStatus === 'pending_payment' && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleConfirmPayment(selectedOrder)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#15803D] disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      Konfirmasi Bayar ({getPaymentMethodLabel(selectedOrder.paymentMethod)})
                    </span>
                  </button>
                )}

                {selectedOrder.orderStatus === 'processing' && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleAdvanceStatus(selectedOrder, 'ready')}
                    className="rounded-full bg-[#7A543E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#654431] disabled:opacity-60 cursor-pointer"
                  >
                    Tandai Siap Diambil
                  </button>
                )}

                {selectedOrder.orderStatus === 'ready' && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleAdvanceStatus(selectedOrder, 'completed')}
                    className="rounded-full bg-[#16A34A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#15803D] disabled:opacity-60 cursor-pointer"
                  >
                    Selesaikan Pesanan
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
