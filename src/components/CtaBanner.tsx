interface CtaBannerProps {
  onOrderNow: () => void;
  onVisit: () => void;
}

export function CtaBanner({ onOrderNow, onVisit }: CtaBannerProps) {
  return (
    <section
      aria-label="Ajakan memesan Kafiee"
      className="mx-auto max-w-[1200px] px-6 md:px-10 pb-16 md:pb-20"
    >
      <div className="relative overflow-hidden rounded-[20px] bg-[#543A2C] px-6 py-11 text-center text-white sm:px-12 md:py-14">
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="pointer-events-none select-none absolute left-2 top-1/2 -translate-y-1/2 h-[200px] w-[200px] text-white/[0.06] md:left-14 md:h-[245px] md:w-[245px]"
        >
          <path
            d="M44 82h104v52c0 28-23 50-52 50s-52-22-52-50V82z"
            fill="currentColor"
          />
          <path
            d="M148 96h16c16 0 28 12 28 28s-12 28-28 28h-16"
            fill="none"
            stroke="currentColor"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <rect x="28" y="190" width="136" height="14" rx="7" fill="currentColor" />
          <path
            d="M72 34c0 14 14 16 14 30M100 28c0 14 14 16 14 30M128 34c0 14 14 16 14 30"
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeLinecap="round"
          />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 240 240"
          className="pointer-events-none select-none absolute -right-6 top-1/2 -translate-y-1/2 h-[220px] w-[220px] text-white/[0.06] md:right-8 md:h-[260px] md:w-[260px]"
        >
          <g transform="rotate(28 120 120)">
            <ellipse cx="120" cy="120" rx="76" ry="102" fill="currentColor" />
            <path
              d="M120 22c-26 38 26 78 0 116-14 20-8 56 0 80"
              fill="none"
              stroke="#543A2C"
              strokeWidth="16"
              strokeLinecap="round"
            />
          </g>
        </svg>

        <div className="relative z-10 mx-auto max-w-[540px]">
          <h2 className="text-[clamp(1.65rem,3vw,2.15rem)] font-bold leading-[1.2] tracking-[-0.02em] text-white [text-wrap:balance]">
            Temukan Menu Kami{' '}
            <br />
            Ruang Kumpul Pecinta Kopi
          </h2>
          <p className="mt-3.5 text-sm sm:text-[15px] leading-[1.58] text-white/85">
            Nikmati cita rasa kopi racikan segar dengan biji pilihan dan jadilah
            bagian dari komunitas hangat Kafiee hari ini.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOrderNow}
              className="inline-flex min-w-[158px] items-center justify-center rounded-full bg-white px-7 py-2.5 text-sm font-semibold text-[#543A2C] transition-all duration-150 hover:bg-[#F6F5F3] active:scale-[0.98] cursor-pointer"
            >
              Pesan Sekarang
            </button>
            <button
              type="button"
              onClick={onVisit}
              className="inline-flex min-w-[158px] items-center justify-center rounded-full border border-white/65 bg-transparent px-7 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-white/10 active:scale-[0.98] cursor-pointer"
            >
              Kunjungi Kafe
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
