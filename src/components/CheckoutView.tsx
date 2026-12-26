import { useState, type FormEvent } from 'react';
import { ArrowLeft, Banknote, Loader2, QrCode, ShoppingBag } from 'lucide-react';
import { createCustomerOrder } from '../lib/kafieeService';
import type { CartItem, OrderRecord, PaymentMethod } from '../types/menu';
import {
  computeCartSummary,
  formatRupiah,
  getFriendlyErrorMessage,
} from '../utils/menuHelpers';

interface CheckoutViewProps {
  cart: CartItem[];
  onBackToMenu: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CheckoutView({
  cart,
  onBackToMenu,
  onOrderCreated,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { itemCount, originalTotal, savings, subtotal } = computeCartSummary(cart);
  const unavailableItem = cart.find((entry) => !entry.item.available);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (customerName.trim().length < 2) {
      setError('Nama pemesan minimal 2 karakter.');
      return;
    }
    if (!tableNumber.trim()) {
      setError('Nomor meja wajib diisi (atau ketik "Take Away").');
      return;
    }
    if (cart.length === 0) {
      setError('Keranjang Anda masih kosong.');
      return;
    }
    if (unavailableItem) {
      setError(`Menu "${unavailableItem.item.name}" sedang habis. Kembali ke menu untuk menghapusnya.`);
      return;
    }

    setSubmitting(true);
    try {
      const order = await createCustomerOrder({
        customerName,
        tableNumber,
        note,
        paymentMethod,
        cart,
      });
      onOrderCreated(order);
    } catch (err) {
      setError(
        getFriendlyErrorMessage(
          err,
          'Gagal mengirim pesanan. Silakan coba kembali.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <section className="mx-auto max-w-[720px] px-6 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F6F5F3] text-[#7A543E]">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-[#2A1F1B]">
          Keranjang masih kosong
        </h1>
        <p className="mt-2 text-sm text-[#6E6762]">
          Tambahkan minimal satu menu sebelum melanjutkan ke halaman checkout.
        </p>
        <button
          type="button"
          onClick={onBackToMenu}
          className="mt-6 rounded-full bg-[#7A543E] px-7 py-2.5 text-sm font-semibold text-white hover:bg-[#654431] cursor-pointer"
        >
          Kembali ke Menu
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1040px] px-6 md:px-10 py-10 md:py-14">
      <button
        type="button"
        onClick={onBackToMenu}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#7A543E] transition-colors hover:text-[#543A2C] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Menu</span>
      </button>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#2A1F1B]">
        Checkout Pesanan
      </h1>
      <p className="mt-1.5 text-sm text-[#6E6762]">
        Lengkapi nomor meja dan pilih metode pembayaran untuk mengonfirmasi pesanan Anda.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        {/* Left: Form Inputs */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[#E5E1DD] bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-[#2A1F1B]">
              Informasi Pelanggan & Meja
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-semibold text-[#5C534E] mb-1.5"
                >
                  Nama Pemesan *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  maxLength={60}
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] placeholder:text-[#9A908A] focus:border-[#7A543E] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-table"
                  className="block text-xs font-semibold text-[#5C534E] mb-1.5"
                >
                  Nomor Meja *
                </label>
                <input
                  id="checkout-table"
                  type="text"
                  required
                  maxLength={20}
                  value={tableNumber}
                  onChange={(e) => {
                    setTableNumber(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Contoh: Meja 04 / Take Away"
                  className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] placeholder:text-[#9A908A] focus:border-[#7A543E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="checkout-note"
                className="block text-xs font-semibold text-[#5C534E] mb-1.5"
              >
                Catatan Pesanan (Opsional)
              </label>
              <textarea
                id="checkout-note"
                rows={2}
                maxLength={240}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contoh: sajikan bersamaan dengan dessert..."
                className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] placeholder:text-[#9A908A] focus:border-[#7A543E] focus:outline-none resize-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E1DD] bg-white p-6">
            <h2 className="text-base font-bold text-[#2A1F1B]">
              Metode Pembayaran
            </h2>
            <p className="mt-1 text-xs text-[#6E6762]">
              Pesanan akan mulai diracik setelah pembayaran dikonfirmasi oleh kasir.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('qris')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                  paymentMethod === 'qris'
                    ? 'border-[#7A543E] bg-[#7A543E]/8'
                    : 'border-[#E5E1DD] hover:border-[#7A543E]/50'
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6F5F3] text-[#7A543E]">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#2A1F1B]">QRIS</p>
                  <p className="text-xs text-[#6E6762]">Scan di meja / kasir</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('tunai')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                  paymentMethod === 'tunai'
                    ? 'border-[#7A543E] bg-[#7A543E]/8'
                    : 'border-[#E5E1DD] hover:border-[#7A543E]/50'
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6F5F3] text-[#7A543E]">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#2A1F1B]">Tunai</p>
                  <p className="text-xs text-[#6E6762]">Bayar langsung di kasir</p>
                </div>
              </button>
            </div>

            {paymentMethod === 'qris' && (
              <div className="mt-5 flex flex-col items-center rounded-2xl bg-[#F6F5F3] p-5 text-center sm:flex-row sm:text-left sm:gap-5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-[#E5E1DD] bg-white p-2">
                  <QrCode className="h-full w-full text-[#2A1F1B]" strokeWidth={1.6} />
                </div>
                <div className="mt-3 sm:mt-0">
                  <p className="text-sm font-bold text-[#2A1F1B]">
                    Pembayaran QRIS Kafiee
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#6E6762]">
                    Setelah mengonfirmasi pesanan, tunjukkan kode pesanan Anda
                    beserta bukti transfer QRIS kepada kasir untuk verifikasi cepat.
                  </p>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
            >
              {error}
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 rounded-2xl border border-[#E5E1DD] bg-[#FAF9F7] p-6">
            <h2 className="text-base font-bold text-[#2A1F1B]">
              Ringkasan Pesanan ({itemCount} item)
            </h2>

            <div className="mt-4 divide-y divide-[#ECE7E2]">
              {cart.map((entry) => (
                <div key={entry.cartKey} className="flex justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#2A1F1B]">
                      {entry.quantity}x {entry.item.name}
                    </p>
                    <p className="text-xs text-[#7A726D]">
                      {entry.item.categoryId === 'dessert'
                        ? 'Dessert'
                        : `${entry.size} · ${entry.milk}`}
                    </p>
                    {entry.note && (
                      <p className="text-[11px] italic text-[#7A543E]">
                        Catatan: {entry.note}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-semibold text-[#2A1F1B] tabular-nums">
                    {formatRupiah(entry.unitPrice * entry.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-[#E5E1DD] pt-4 text-sm">
              {savings > 0 && (
                <>
                  <div className="flex justify-between text-[#6E6762]">
                    <span>Total normal</span>
                    <span className="line-through tabular-nums">
                      {formatRupiah(originalTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium text-[#16A34A]">
                    <span>Hemat promo</span>
                    <span className="tabular-nums">-{formatRupiah(savings)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between pt-1.5 text-lg font-bold text-[#2A1F1B]">
                <span>Total Bayar</span>
                <span className="tabular-nums text-[#7A543E]">
                  {formatRupiah(subtotal)}
                </span>
              </div>
            </div>

            {unavailableItem && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
              >
                Menu <strong>{unavailableItem.item.name}</strong> sedang habis. Kembali ke menu dan hapus item tersebut dari keranjang.
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || Boolean(unavailableItem)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#7A543E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#654431] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengirim Pesanan...</span>
                </>
              ) : (
                <span>Konfirmasi Pesanan · {formatRupiah(subtotal)}</span>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
