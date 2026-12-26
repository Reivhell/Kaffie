import { BadgePercent, Plus } from 'lucide-react';
import type { MenuItemRecord } from '../types/menu';
import { formatRupiah, getDiscountedPrice } from '../utils/menuHelpers';

interface MenuCardProps {
  item: MenuItemRecord;
  index?: number;
  onSelect: (item: MenuItemRecord) => void;
  onQuickAdd: (item: MenuItemRecord) => void;
}

export function MenuCard({ item, index = 0, onSelect, onQuickAdd }: MenuCardProps) {
  const discountedPrice = getDiscountedPrice(item.price, item.discountPercent);
  const hasDiscount = item.discountPercent > 0;
  const staggerDelay = `${Math.min(index, 8) * 35}ms`;

  return (
    <article
      data-testid={`menu-card-${item.id}`}
      style={{ animationDelay: staggerDelay }}
      className={`kafiee-card-enter group flex h-full flex-col ${!item.available ? 'opacity-70' : ''}`}
    >
      {/* Clickable Image Area */}
      <button
        type="button"
        disabled={!item.available}
        onClick={() => onSelect(item)}
        aria-label={`Lihat detail ${item.name}`}
        className="relative w-full aspect-[262/166] overflow-hidden rounded-2xl bg-[#EFEBE7] text-left shadow-[0_6px_18px_rgba(42,31,27,0.08)] transition-all duration-200 enabled:group-hover:-translate-y-0.5 enabled:group-hover:shadow-[0_12px_26px_rgba(42,31,27,0.12)] enabled:cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A543E]"
      >
        <img
          src={item.image}
          alt={item.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-300 ${
            item.available ? 'group-hover:scale-[1.03]' : 'grayscale-[45%]'
          }`}
        />

        {!item.available && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#2A1F1B]/45">
            <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#DC2626] shadow-sm">
              Stok Habis
            </span>
          </div>
        )}

        {item.available && hasDiscount && (
          <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#2F2A27]/95 backdrop-blur-[2px] px-3.5 py-1.5 text-[12px] font-bold tracking-tight text-white shadow-md">
            <BadgePercent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums whitespace-nowrap">
              Diskon {item.discountPercent}%
            </span>
          </div>
        )}

        {item.available && (
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#7A543E] shadow-md opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0"
          >
            <Plus className="h-4 w-4" />
          </span>
        )}
      </button>

      {/* Card Body */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-3">
          <button
            type="button"
            disabled={!item.available}
            onClick={() => onSelect(item)}
            className="text-left text-[17px] font-bold leading-snug text-[#7A543E] transition-colors enabled:hover:text-[#543A2C] enabled:cursor-pointer disabled:cursor-not-allowed"
          >
            {item.name}
          </button>
          <div className="flex shrink-0 flex-wrap items-baseline justify-end gap-x-1.5 whitespace-nowrap tabular-nums">
            <span className="text-[15px] font-bold text-[#2A1F1B]">
              {formatRupiah(hasDiscount ? discountedPrice : item.price)}
            </span>
            {hasDiscount && (
              <span
                aria-label={`Harga normal ${formatRupiah(item.price)}`}
                className="text-[12px] font-medium text-[#8B827C] line-through"
              >
                {formatRupiah(item.price)}
              </span>
            )}
          </div>
        </div>

        <p className="mt-1 text-[13px] leading-[1.48] text-[#6E6762] line-clamp-2">
          {item.description}
        </p>

        {/* Flavor Tags + Quick Add */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full bg-[#7A543E] px-3 py-1 text-[11px] font-semibold leading-none text-white whitespace-nowrap"
              >
                {tag}
              </span>
            ))}
          </div>

          {item.available && (
            <button
              type="button"
              onClick={() => onQuickAdd(item)}
              aria-label={`Tambah cepat ${item.name}`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E5E1DD] text-[#7A543E] transition-colors hover:border-[#7A543E] hover:bg-[#7A543E] hover:text-white cursor-pointer md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
