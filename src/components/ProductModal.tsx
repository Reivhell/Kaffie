import { useEffect, useState } from 'react';
import { BadgePercent, Minus, Plus, X } from 'lucide-react';
import { MILK_OPTIONS } from '../data/menuData';
import type { DrinkSize, MenuItemRecord } from '../types/menu';
import { calculateVariantPrices, formatRupiah } from '../utils/menuHelpers';

interface ProductModalProps {
  item: MenuItemRecord | null;
  onClose: () => void;
  onAddToCart: (
    item: MenuItemRecord,
    size: DrinkSize,
    milk: string,
    quantity: number,
    note: string
  ) => void;
}

const SIZES: DrinkSize[] = ['Kecil', 'Reguler', 'Besar'];

export function ProductModal({ item, onClose, onAddToCart }: ProductModalProps) {
  const [size, setSize] = useState<DrinkSize>('Reguler');
  const [milk, setMilk] = useState<string>('Susu Full Cream');
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (item) {
      setSize('Reguler');
      setMilk(item.categoryId === 'dessert' ? 'Standar' : 'Susu Full Cream');
      setQuantity(1);
      setNote('');
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const isDessert = item.categoryId === 'dessert';
  const hasDiscount = item.discountPercent > 0;
  const { originalUnitPrice, unitPrice } = calculateVariantPrices(item, size);
  const totalPrice = unitPrice * quantity;
  const totalSavings = Math.max(0, (originalUnitPrice - unitPrice) * quantity);

  return (
    <div
      className="kafiee-fade-in fixed inset-0 z-50 flex items-end justify-center bg-[#2A1F1B]/50 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="kafiee-modal-in relative flex max-h-[92vh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl sm:max-h-[90vh] sm:rounded-3xl bg-white shadow-2xl"
      >
        {/* Mobile bottom-sheet handle */}
        <div
          aria-hidden="true"
          className="absolute top-2.5 left-1/2 z-20 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/80 shadow-xs sm:hidden"
        />

        {/* Top Image */}
        <div className="relative h-44 sm:h-56 w-full shrink-0 overflow-hidden bg-[#EFEBE7]">
          <img
            src={item.image}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/25 to-transparent"
          />

          {hasDiscount && (
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#2F2A27]/95 px-3.5 py-1.5 text-[12px] font-bold text-white shadow-md backdrop-blur-[2px]">
              <BadgePercent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums whitespace-nowrap">
                Diskon {item.discountPercent}%
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="absolute top-3.5 right-3.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#2A1F1B] shadow-md transition-colors hover:bg-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Details */}
        <div className="overflow-y-auto px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="product-modal-title"
                className="text-xl sm:text-2xl font-bold tracking-tight text-[#2A1F1B]"
              >
                {item.name}
              </h2>
              {(item.origin || item.calories !== undefined || item.caffeine) && (
                <p className="mt-1 text-xs font-medium text-[#7A726D]">
                  {[
                    item.origin,
                    item.calories !== undefined ? `${item.calories} kkal` : null,
                    item.caffeine ? `${item.caffeine} kafein` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <p className="text-lg sm:text-xl font-bold text-[#7A543E] tabular-nums">
                {formatRupiah(unitPrice)}
              </p>
              {hasDiscount && (
                <p className="text-xs text-[#8B827C] line-through tabular-nums">
                  {formatRupiah(originalUnitPrice)}
                </p>
              )}
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[#6E6762]">
            {item.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#7A543E]">
            {item.tags.map((tag, idx) => (
              <span key={tag} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#CFC6BE]">
                    ·
                  </span>
                )}
                <span>{tag}</span>
              </span>
            ))}
          </div>

          {!isDessert && (
            <div className="mt-5">
              <p className="text-xs font-semibold text-[#5C534E]">Ukuran</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SIZES.map((option) => {
                  const selected = size === option;
                  const optPrice = calculateVariantPrices(item, option).unitPrice;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSize(option)}
                      aria-pressed={selected}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-all cursor-pointer ${
                        selected
                          ? 'border-[#7A543E] bg-[#7A543E]/10 text-[#543A2C] shadow-xs'
                          : 'border-[#E5E1DD] bg-white text-[#5C534E] hover:border-[#7A543E]/50'
                      }`}
                    >
                      <span>{option}</span>
                      <span className="mt-0.5 text-[11px] font-medium text-[#7A726D] tabular-nums">
                        {formatRupiah(optPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!isDessert && (
            <div className="mt-5">
              <p className="text-xs font-semibold text-[#5C534E]">Pilihan Susu</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {MILK_OPTIONS.map((option) => {
                  const selected = milk === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setMilk(option)}
                      aria-pressed={selected}
                      className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#7A543E] bg-[#7A543E] text-white'
                          : 'border-[#E5E1DD] bg-white text-[#5C534E] hover:border-[#7A543E]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5">
            <label
              htmlFor="item-custom-note"
              className="block text-xs font-semibold text-[#5C534E]"
            >
              Catatan Pesanan (Opsional)
            </label>
            <input
              id="item-custom-note"
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: gula sedikit, es terpisah..."
              className="mt-1.5 w-full rounded-xl border border-[#E5E1DD] bg-white px-3.5 py-2.5 text-sm text-[#2A1F1B] placeholder:text-[#9A908A] focus:border-[#7A543E] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="border-t border-[#ECE7E2] bg-[#FAF9F7] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-4">
          {totalSavings > 0 && (
            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D]">
              <span>Anda hemat dari promo diskon {item.discountPercent}%</span>
              <span className="font-bold tabular-nums">
                -{formatRupiah(totalSavings)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex h-11 items-center gap-2 rounded-full border border-[#E5E1DD] bg-white px-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5C534E] transition-colors hover:bg-[#F6F5F3] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-6 text-center text-sm font-bold text-[#2A1F1B] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5C534E] transition-colors hover:bg-[#F6F5F3] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onAddToCart(item, isDessert ? 'Reguler' : size, milk, quantity, note);
                onClose();
              }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#7A543E] px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#654431] active:scale-[0.98] cursor-pointer"
            >
              <span>Tambah</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatRupiah(totalPrice)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
