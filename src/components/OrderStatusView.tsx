import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CookingPot,
  PackageCheck,
  Search,
} from 'lucide-react';
import { subscribeOrderByCode } from '../lib/kafieeService';
import type { OrderRecord, OrderStatus } from '../types/menu';
import {
  formatDateTimeID,
  formatRupiah,
  getPaymentMethodLabel,
  isValidOrderCode,
  sanitizeOrderCode,
} from '../utils/menuHelpers';
import { OrderStatusBadge, PaymentStatusText } from './StatusBadges';

interface OrderStatusViewProps {
  initialOrderCode: string | null;
  onSelectOrderCode: (code: string) => void;
  onBackToMenu: () => void;
}

const STEPS: Array<{ key: OrderStatus; label: string; desc: string }> = [
  {
    key: 'pending_payment',
    label: 'Menunggu Pembayaran',
    desc: 'Silakan bayar di kasir atau tunjukkan bukti QRIS.',
  },
  {
    key: 'processing',
    label: 'Sedang Diproses',
    desc: 'Barista sedang meracik pesanan Anda dengan segar.',
  },
  {
    key: 'ready',
    label: 'Siap Diambil',
    desc: 'Pesanan siap diambil di meja counter atau diantar.',
  },
  {
    key: 'completed',
    label: 'Selesai',
    desc: 'Terima kasih telah menikmati kopi di Kafiee!',
  },
];

function getStepIndex(status: OrderStatus): number {
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : -1;
}

export function OrderStatusView({
  initialOrderCode,
  onSelectOrderCode,
  onBackToMenu,
}: OrderStatusViewProps) {
  const [inputCode, setInputCode] = useState(initialOrderCode ?? '');
  const [activeCode, setActiveCode] = useState(initialOrderCode ?? '');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(initialOrderCode));
  const [notFound, setNotFound] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (initialOrderCode) {
      setInputCode(initialOrderCode);
      setActiveCode(initialOrderCode);
    }
  }, [initialOrderCode]);

  useEffect(() => {
    const cleaned = sanitizeOrderCode(activeCode);
    if (!cleaned) {
      setOrder(null);
      setLoading(false);
      setNotFound(false);
      return;
    }

    if (!isValidOrderCode(cleaned)) {
      setOrder(null);
      setLoading(false);
      setNotFound(false);
      setSearchError('Format kode pesanan tidak valid (contoh: KF-ABC123).');
      return;
    }

    setSearchError('');
    setLoading(true);
    setNotFound(false);
    const unsub = subscribeOrderByCode(
      cleaned,
      (found) => {
        setOrder(found);
        setLoading(false);
        setNotFound(!found);
      },
      () => {
        setLoading(false);
        setNotFound(true);
      }
    );

    return () => unsub();
  }, [activeCode]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeOrderCode(inputCode);
    if (!cleaned) {
      setSearchError('Masukkan kode pesanan terlebih dahulu.');
      return;
    }
    if (!isValidOrderCode(cleaned)) {
      setOrder(null);
      setNotFound(false);
      setSearchError('Format kode pesanan tidak valid (contoh: KF-ABC123).');
      return;
    }
    setSearchError('');
    setInputCode(cleaned);
    setActiveCode(cleaned);
    onSelectOrderCode(cleaned);
  };

  const stepIndex = order ? getStepIndex(order.orderStatus) : -1;

  return (
    <section className="mx-auto max-w-[820px] px-6 md:px-10 py-10 md:py-14">
      <button
        type="button"
        onClick={onBackToMenu}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#7A543E] transition-colors hover:text-[#543A2C] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Menu</span>
      </button>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#2A1F1B]">
        Lacak Status Pesanan
      </h1>
      <p className="mt-1.5 text-sm text-[#6E6762]">
        Masukkan kode pesanan (contoh: <span className="font-mono font-semibold text-[#2A1F1B]">KF-XXXXXX</span>) untuk melihat progres secara langsung.
      </p>

      <form
        onSubmit={handleSearch}
        className="mt-6 flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A726D]" />
          <input
            type="text"
            value={inputCode}
            onChange={(e) => {
              setInputCode(e.target.value.toUpperCase());
              if (searchError) setSearchError('');
            }}
            placeholder="Masukkan kode pesanan..."
            className="w-full rounded-full border border-[#E5E1DD] bg-white py-2.5 pl-10 pr-4 font-mono text-sm text-[#2A1F1B] placeholder:font-sans placeholder:text-[#9A908A] focus:border-[#7A543E] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-[#7A543E] px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#654431] cursor-pointer whitespace-nowrap"
        >
          Cek Status
        </button>
      </form>

      {searchError && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-[#DC2626]"
        >
          {searchError}
        </div>
      )}

      {loading && (
        <div className="mt-8 animate-pulse space-y-4 rounded-2xl border border-[#E5E1DD] p-6">
          <div className="h-6 w-48 rounded bg-[#EFEBE7]" />
          <div className="h-24 w-full rounded bg-[#F6F5F3]" />
        </div>
      )}

      {!loading && notFound && (
        <div className="mt-8 rounded-2xl border border-[#E5E1DD] bg-[#F6F5F3] p-8 text-center">
          <h2 className="text-lg font-bold text-[#2A1F1B]">
            Pesanan tidak ditemukan
          </h2>
          <p className="mt-1.5 text-sm text-[#6E6762]">
            Periksa kembali kode pesanan{' '}
            <span className="font-mono font-semibold text-[#2A1F1B]">{activeCode}</span>{' '}
            Anda dan coba lagi.
          </p>
        </div>
      )}

      {!loading && order && (
        <div className="mt-8 space-y-6">
          {/* Header Card */}
          <div className="rounded-2xl border border-[#E5E1DD] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A726D]">
                  Kode Pesanan
                </p>
                <h2 className="mt-1 font-mono text-2xl font-extrabold text-[#2A1F1B] tabular-nums">
                  {order.orderCode}
                </h2>
                <p className="mt-1 text-xs text-[#6E6762]">
                  {order.customerName} · Meja{' '}
                  <strong className="text-[#2A1F1B]">{order.tableNumber}</strong> ·{' '}
                  {formatDateTimeID(order.createdAtMs)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <OrderStatusBadge status={order.orderStatus} />
                <PaymentStatusText
                  status={order.paymentStatus}
                  method={order.paymentMethod}
                />
              </div>
            </div>

            {/* Stepper Progress */}
            {order.orderStatus === 'cancelled' ? (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
                <p className="font-bold">Pesanan Dibatalkan</p>
                <p className="mt-1 text-xs">
                  {order.cancelReason || 'Pesanan dibatalkan oleh pihak kafe.'}
                </p>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-4">
                {STEPS.map((step, idx) => {
                  const done = stepIndex > idx || order.orderStatus === 'completed';
                  const current = stepIndex === idx && order.orderStatus !== 'completed';
                  const Icon =
                    step.key === 'pending_payment'
                      ? Clock
                      : step.key === 'processing'
                        ? CookingPot
                        : step.key === 'ready'
                          ? PackageCheck
                          : CheckCircle2;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        done
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : current
                            ? 'border-[#7A543E] bg-[#7A543E]/8'
                            : 'border-[#ECE7E2] bg-[#FAF9F7] opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            done
                              ? 'text-[#16A34A]'
                              : current
                                ? 'text-[#7A543E]'
                                : 'text-[#9A908A]'
                          }`}
                        />
                        <span className="text-xs font-bold text-[#2A1F1B]">
                          {step.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-[#6E6762]">
                        {step.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Item */}
          <div className="rounded-2xl border border-[#E5E1DD] bg-white p-6">
            <h3 className="text-base font-bold text-[#2A1F1B]">
              Detail Pesanan
            </h3>
            <div className="mt-3 divide-y divide-[#ECE7E2]">
              {order.items.map((line, i) => (
                <div key={`${line.itemId}-${i}`} className="flex justify-between gap-3 py-3 text-sm">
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
                  <span className="shrink-0 font-semibold text-[#2A1F1B] tabular-nums">
                    {formatRupiah(line.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            {order.note && (
              <p className="mt-3 rounded-xl bg-[#F6F5F3] px-4 py-2.5 text-xs text-[#5C534E]">
                <strong>Catatan tambahan:</strong> {order.note}
              </p>
            )}

            <div className="mt-4 space-y-1.5 border-t border-[#ECE7E2] pt-4 text-sm">
              <div className="flex justify-between text-[#6E6762]">
                <span>Metode Pembayaran</span>
                <span className="font-semibold text-[#2A1F1B]">
                  {getPaymentMethodLabel(order.paymentMethod)}
                </span>
              </div>
              {order.savings > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Hemat Promo</span>
                  <span className="tabular-nums">-{formatRupiah(order.savings)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 text-base font-bold text-[#2A1F1B]">
                <span>Total Tagihan</span>
                <span className="tabular-nums text-[#7A543E]">
                  {formatRupiah(order.subtotal)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
