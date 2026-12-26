import { ArrowUpDown, RotateCcw, SearchX } from 'lucide-react';
import type { CategoryRecord, MenuItemRecord, MenuSortOption } from '../types/menu';
import { getCategoryName } from '../utils/menuHelpers';
import { MenuCard } from './MenuCard';

interface MenuGridProps {
  items: MenuItemRecord[];
  categories: CategoryRecord[];
  flavorTags: string[];
  loading: boolean;
  activeCategory: string;
  activeSearchQuery: string;
  activeFlavorTag: string;
  sortBy: MenuSortOption;
  discountOnly: boolean;
  onSelectFlavorTag: (tag: string) => void;
  onSortChange: (sort: MenuSortOption) => void;
  onResetFilters: () => void;
  onSelectItem: (item: MenuItemRecord) => void;
  onQuickAdd: (item: MenuItemRecord) => void;
}

export function MenuGrid({
  items,
  categories,
  flavorTags,
  loading,
  activeCategory,
  activeSearchQuery,
  activeFlavorTag,
  sortBy,
  discountOnly,
  onSelectFlavorTag,
  onSortChange,
  onResetFilters,
  onSelectItem,
  onQuickAdd,
}: MenuGridProps) {
  const isFiltered =
    activeCategory !== 'all' ||
    activeSearchQuery.trim().length > 0 ||
    discountOnly ||
    activeFlavorTag !== 'all' ||
    sortBy !== 'default';

  const activeCategoryLabel =
    activeCategory === 'all' ? '' : getCategoryName(activeCategory, categories);

  const gridTransitionKey = `${activeCategory}|${activeFlavorTag}|${sortBy}|${discountOnly}|${activeSearchQuery.trim().toLowerCase()}`;

  return (
    <section
      id="menu"
      aria-label="Katalog menu Kafiee"
      className="mx-auto max-w-[1200px] px-5 sm:px-6 md:px-10 pt-2 pb-16 md:pb-20 scroll-mt-20 md:scroll-mt-24"
    >
      {/* Quick Flavor Filter & Sort Toolbar */}
      <div className="mb-7 flex flex-col gap-3 border-b border-[#F0ECE8] pb-4 md:flex-row md:items-center md:justify-between">
        <div
          role="group"
          aria-label="Filter rasa cepat"
          className="no-scrollbar -mx-5 flex items-center gap-1.5 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        >
          <button
            type="button"
            onClick={() => onSelectFlavorTag('all')}
            aria-pressed={activeFlavorTag === 'all'}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeFlavorTag === 'all'
                ? 'bg-[#7A543E] text-white shadow-xs'
                : 'bg-[#F6F5F3] text-[#5C534E] hover:bg-[#ECE7E2] hover:text-[#2A1F1B]'
            }`}
          >
            Semua Rasa
          </button>
          {flavorTags.map((tag) => {
            const active = activeFlavorTag.toLowerCase() === tag.toLowerCase();
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectFlavorTag(active ? 'all' : tag)}
                aria-pressed={active}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#7A543E] text-white shadow-xs'
                    : 'bg-[#F6F5F3] text-[#5C534E] hover:bg-[#ECE7E2] hover:text-[#2A1F1B]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end shrink-0">
          <span className="text-xs font-medium text-[#7A726D] whitespace-nowrap tabular-nums">
            {items.length} menu
          </span>

          <div className="relative inline-flex items-center">
            <ArrowUpDown
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#7A543E]"
              aria-hidden="true"
            />
            <select
              aria-label="Urutkan menu"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as MenuSortOption)}
              className="appearance-none rounded-full border border-[#E5E1DD] bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-[#2A1F1B] transition-colors hover:border-[#7A543E]/60 focus:border-[#7A543E] focus:outline-none cursor-pointer"
            >
              <option value="default">Rekomendasi</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="discount_desc">Diskon Terbesar</option>
            </select>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 text-[10px] text-[#7A726D]"
            >
              ▾
            </span>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#7A543E] transition-colors hover:bg-[#F6F5F3] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Filter Context Line */}
      {(activeCategory !== 'all' ||
        activeSearchQuery.trim().length > 0 ||
        discountOnly ||
        activeFlavorTag !== 'all') && (
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#5C534E]">
          <span>Menampilkan</span>
          <strong className="font-bold text-[#2A1F1B] tabular-nums">
            {items.length}
          </strong>
          <span>menu</span>
          {activeCategory !== 'all' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#7A543E]">
                {activeCategoryLabel}
              </span>
            </>
          )}
          {activeFlavorTag !== 'all' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#7A543E]">
                Rasa {activeFlavorTag}
              </span>
            </>
          )}
          {discountOnly && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#7A543E]">Promo diskon</span>
            </>
          )}
          {activeSearchQuery.trim().length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                kata kunci{' '}
                <strong className="font-semibold text-[#2A1F1B]">
                  “{activeSearchQuery.trim()}”
                </strong>
              </span>
            </>
          )}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-12">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="animate-pulse">
              <div className="aspect-[262/166] w-full rounded-2xl bg-[#EFEBE7]" />
              <div className="mt-4 h-5 w-2/3 rounded bg-[#EFEBE7]" />
              <div className="mt-2 h-4 w-full rounded bg-[#F5F2EE]" />
              <div className="mt-3 flex gap-2">
                <div className="h-6 w-14 rounded-full bg-[#EFEBE7]" />
                <div className="h-6 w-14 rounded-full bg-[#EFEBE7]" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="kafiee-card-enter flex flex-col items-center justify-center rounded-2xl bg-[#F6F5F3] px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#7A543E] shadow-sm">
            <SearchX className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#2A1F1B]">
            Menu tidak ditemukan
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#6E6762]">
            Tidak ada minuman atau dessert yang sesuai dengan filter saat ini.
            Coba kata kunci lain atau tampilkan semua menu.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#7A543E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#654431] cursor-pointer"
          >
            <span>Tampilkan Semua Menu</span>
          </button>
        </div>
      ) : (
        <div
          key={gridTransitionKey}
          data-testid="menu-grid"
          className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-12"
        >
          {items.map((item, idx) => (
            <MenuCard
              key={item.id}
              item={item}
              index={idx}
              onSelect={onSelectItem}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </section>
  );
}
