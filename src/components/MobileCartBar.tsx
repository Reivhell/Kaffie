import { ArrowRight, ShoppingBag } from 'lucide-react';
import { formatRupiah } from '../utils/menuHelpers';

interface MobileCartBarProps {
  itemCount: number;
  subtotal: number;
  savings: number;
  visible: boolean;
  onOpenCart: () => void;
}

export function MobileCartBar({
  itemCount,
  subtotal,
  savings,
  visible,
  onOpenCart,
}: MobileCartBarProps) {
  if (!visible || itemCount <= 0) return null;

  return (
    <div
      data-testid="mobile-cart-bar"
      className="kafiee-bar-in fixed inset-x-0 bottom-0 z-30 md:hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <button
        type="button"
        onClick={onOpenCart}
        aria-label={`Lihat keranjang berisi ${itemCount} item dengan total ${formatRupiah(subtotal)}`}
        className="pointer-events-auto mx-auto flex h-14 w-full max-w-[440px] items-center justify-between gap-3 rounded-2xl bg-[#2A1F1B] px-4 text-left text-white shadow-[0_12px_30px_rgba(42,31,27,0.32)] transition-transform active:scale-[0.99] cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7A543E]">
            <ShoppingBag className="h-4 w-4 text-white" aria-hidden="true" />
            <span className="absolute -top-1.5 -right-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#2A1F1B] tabular-nums shadow-xs">
              {itemCount}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold leading-tight tabular-nums">
                {formatRupiah(subtotal)}
              </span>
              {savings > 0 && (
                <span className="truncate text-[10px] font-medium text-[#86EFAC] tabular-nums">
                  Hemat {formatRupiah(savings)}
                </span>
              )}
            </div>
            <p className="text-[11px] leading-tight text-white/75">
              {itemCount} item di keranjang
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#2A1F1B] whitespace-nowrap">
          <span>Keranjang</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
