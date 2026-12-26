import { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types/menu';
import { computeCartSummary, formatRupiah } from '../utils/menuHelpers';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  hasUnavailableItems?: boolean;
  onClose: () => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onProceedCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  hasUnavailableItems = false,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedCheckout,
}: CartDrawerProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (items.length === 0) setConfirmClear(false);
  }, [items.length]);

  if (!open) return null;

  const { itemCount, subtotal, originalTotal, savings } = computeCartSummary(items);

  return (
    <div
      className="kafiee-fade-in fixed inset-0 z-50 flex justify-end bg-[#2A1F1B]/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Keranjang pesanan Anda"
        onClick={(e) => e.stopPropagation()}
        className="kafiee-drawer-in flex h-full w-full max-w-[430px] flex-col bg-white shadow-2xl sm:rounded-l-3xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ECE7E2] px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#7A543E]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#2A1F1B]">
              Keranjang Anda
              {itemCount > 0 && (
                <span className="ml-2 text-sm font-medium text-[#7A726D] tabular-nums">
                  ({itemCount})
                </span>
              )}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {items.length > 0 &&
              (confirmClear ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-1 text-xs">
                  <span className="font-medium text-[#B91C1C]">Kosongkan?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearCart();
                      setConfirmClear(false);
                    }}
                    className="font-bold text-[#DC2626] hover:underline cursor-pointer"
                  >
                    Ya
                  </button>
                  <span aria-hidden="true" className="text-[#FCA5A5]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="font-medium text-[#5C534E] hover:text-[#2A1F1B] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="rounded-full px-2.5 py-1.5 text-xs font-medium text-[#7A726D] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                >
                  Kosongkan
                </button>
              ))}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup keranjang"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5C534E] transition-colors hover:bg-[#F6F5F3] hover:text-[#2A1F1B] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F6F5F3] text-[#7A543E]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#2A1F1B]">
                Keranjang masih kosong
              </h3>
              <p className="mt-1.5 max-w-[240px] text-sm text-[#6E6762]">
                Pilih kopi, teh, atau dessert favorit Anda untuk memulai pesanan.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-full bg-[#7A543E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#654431] cursor-pointer"
              >
                Lihat Menu
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {items.map((entry) => (
                <div
                  key={entry.cartKey}
                  className={`flex gap-3.5 rounded-2xl border p-3 transition-colors ${
                    !entry.item.available
                      ? 'border-red-200 bg-red-50/40'
                      : 'border-[#ECE7E2] hover:border-[#D8CFC5]'
                  }`}
                >
                  <img
                    src={entry.item.image}
                    alt={entry.item.name}
                    referrerPolicy="no-referrer"
                    className={`h-20 w-24 shrink-0 rounded-xl object-cover bg-[#EFEBE7] ${
                      !entry.item.available ? 'grayscale opacity-70' : ''
                    }`}
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#2A1F1B]">
                          {entry.item.name}
                        </h3>
                        {!entry.item.available && (
                          <span className="mt-0.5 inline-block rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
                            Stok Habis — hapus untuk checkout
                          </span>
                        )}
                        <p className="text-xs text-[#7A726D]">
                          {entry.item.categoryId === 'dessert'
                            ? 'Sajian harian segar'
                            : `${entry.size} · ${entry.milk}`}
                        </p>
                        {entry.note && (
                          <p className="mt-0.5 text-[11px] italic text-[#7A543E] truncate">
                            “{entry.note}”
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(entry.cartKey)}
                        aria-label={`Hapus ${entry.item.name}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#9A908A] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E1DD] bg-[#FAF9F7] px-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(entry.cartKey, -1)}
                          aria-label={`Kurangi jumlah ${entry.item.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#5C534E] transition-colors hover:bg-white cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-bold text-[#2A1F1B] tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(entry.cartKey, 1)}
                          aria-label={`Tambah jumlah ${entry.item.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#5C534E] transition-colors hover:bg-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        <span className="text-sm font-bold text-[#7A543E]">
                          {formatRupiah(entry.unitPrice * entry.quantity)}
                        </span>
                        {entry.originalUnitPrice > entry.unitPrice && (
                          <div className="text-[11px] text-[#8B827C] line-through">
                            {formatRupiah(entry.originalUnitPrice * entry.quantity)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#ECE7E2] bg-[#FAF9F7] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
            {savings > 0 && (
              <div className="mb-3 flex items-center justify-between rounded-xl bg-[#F0FDF4] px-3.5 py-2 text-xs font-medium text-[#15803D]">
                <span>Total hemat promo diskon</span>
                <span className="font-bold tabular-nums">-{formatRupiah(savings)}</span>
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              {savings > 0 && (
                <div className="flex justify-between text-[#6E6762]">
                  <span>Total harga normal</span>
                  <span className="tabular-nums line-through">
                    {formatRupiah(originalTotal)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 text-base font-bold text-[#2A1F1B]">
                <span>Total Bayar</span>
                <span className="tabular-nums">{formatRupiah(subtotal)}</span>
              </div>
            </div>

            {hasUnavailableItems && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-[#DC2626]"
              >
                Ada menu di keranjang yang baru habis stoknya. Hapus item bertanda merah untuk melanjutkan.
              </div>
            )}

            <button
              type="button"
              disabled={hasUnavailableItems}
              onClick={onProceedCheckout}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#7A543E] text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#654431] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Lanjut ke Checkout</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
