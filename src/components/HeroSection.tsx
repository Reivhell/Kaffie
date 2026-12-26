import type { FormEvent } from 'react';
import { BadgePercent, Search, X } from 'lucide-react';
import type { CategoryIconKey, CategoryRecord } from '../types/menu';
import { CategoryIcon } from './CategoryIcons';

interface HeroSectionProps {
  categories: CategoryRecord[];
  maxDiscountPercent?: number;
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  onSearchSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClearSearch: () => void;
  activeCategory: string;
  onSelectCategory: (catId: string) => void;
  onShowDiscounted: () => void;
  onViewMenu: () => void;
}

export function HeroSection({
  categories,
  maxDiscountPercent = 0,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  activeCategory,
  onSelectCategory,
  onShowDiscounted,
}: HeroSectionProps) {
  const visibleCategories = categories.filter((c) => c.active);
  const useScrollStrip = visibleCategories.length > 5;

  return (
    <section
      id="top"
      className="relative isolate overflow-hidden bg-white pt-10 pb-6 md:pt-12 md:pb-10"
    >
      {/* Full-Width Editorial Watermark at 15% Opacity Behind Hero Objects */}
      <div
        aria-hidden="true"
        data-testid="hero-watermark"
        className="pointer-events-none select-none absolute inset-x-0 top-6 sm:top-8 md:top-10 z-0 flex flex-col items-center justify-start overflow-hidden leading-[0.86] font-extrabold tracking-[-0.04em] text-[#D8CFC5] opacity-15"
      >
        <div className="w-full max-w-[1440px] px-3 sm:px-6 text-left">
          <span className="block text-[clamp(84px,19vw,265px)] -ml-0.5 sm:-ml-2">
            Our
          </span>
          <span className="block text-[clamp(88px,20.5vw,295px)] -mt-1.5 sm:-mt-4 -ml-0.5 sm:-ml-1.5 tracking-[-0.03em] sm:tracking-[0.005em] whitespace-nowrap">
            Menu
          </span>
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-6 md:px-10 flex flex-col items-center text-center">
        {/* Hero Headline */}
        <h1 className="max-w-[540px] text-[clamp(1.85rem,4vw,2.75rem)] font-extrabold leading-[1.14] tracking-[-0.028em] text-[#2A1F1B] [text-wrap:balance]">
          Kami menyajikan pengalaman kopi terbaik untuk Anda
        </h1>

        {/* Single Focused Promo Pill */}
        {maxDiscountPercent > 0 && (
          <div className="mt-5 flex items-center justify-center">
            <button
              type="button"
              onClick={onShowDiscounted}
              className="inline-flex items-center gap-2 rounded-full bg-[#7A543E] px-5 py-2 text-[13px] sm:text-sm font-semibold text-white shadow-[0_2px_10px_rgba(122,84,62,0.22)] transition-all duration-150 hover:bg-[#654431] active:scale-[0.98] cursor-pointer"
            >
              <BadgePercent className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Diskon hingga {maxDiscountPercent}% untuk menu pilihan</span>
            </button>
          </div>
        )}

        {/* Search Bar Pill */}
        <form
          onSubmit={onSearchSubmit}
          role="search"
          aria-label="Cari menu kafe"
          className="mt-10 md:mt-14 flex w-full max-w-[540px] items-center rounded-full border border-[#7A543E]/45 bg-white p-1.5 pl-4 shadow-[0_2px_12px_rgba(42,31,27,0.04)] transition-shadow focus-within:border-[#7A543E] focus-within:shadow-[0_4px_18px_rgba(122,84,62,0.12)]"
        >
          <Search
            className="h-4 w-4 shrink-0 text-[#5C534E] mr-2.5"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Cari menu di sini..."
            aria-label="Cari menu"
            className="w-full bg-transparent text-sm text-[#2A1F1B] placeholder:text-[#7A726D] focus:outline-none min-w-0"
          />
          {searchInput.trim().length > 0 && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Hapus pencarian"
              className="mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#7A726D] hover:bg-[#F6F5F3] hover:text-[#2A1F1B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="shrink-0 rounded-full bg-[#7A543E] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#654431] active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            Cari
          </button>
        </form>

        {/* Dynamic Category Icon Strip */}
        {visibleCategories.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter kategori menu"
            className={
              useScrollStrip
                ? 'no-scrollbar mt-8 md:mt-9 flex w-full max-w-[820px] items-end gap-2 overflow-x-auto px-1 pb-1 sm:gap-4 md:justify-center'
                : 'mt-8 md:mt-9 flex w-full max-w-[740px] items-end justify-center gap-1 sm:gap-4'
            }
          >
            {visibleCategories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectCategory(isActive ? 'all' : category.id)}
                  className={`group flex flex-col items-center gap-1.5 rounded-2xl px-1.5 py-1.5 transition-colors hover:bg-[#F6F5F3]/50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A543E] sm:gap-2 sm:px-2 sm:py-2 ${
                    useScrollStrip ? 'min-w-[72px] shrink-0' : 'flex-1 min-w-0'
                  }`}
                >
                <CategoryIcon
                  id={category.iconKey as CategoryIconKey}
                  active={isActive}
                />
                <span
                  className={`text-[11px] leading-tight sm:text-[13px] whitespace-nowrap transition-colors ${
                    isActive
                      ? 'font-bold text-[#7A543E]'
                      : 'font-medium text-[#5C534E] group-hover:text-[#2A1F1B]'
                  }`}
                >
                  {category.name}
                </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
