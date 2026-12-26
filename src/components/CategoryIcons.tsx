import type { CategoryIconKey } from '../types/menu';

interface CategoryIconProps {
  id: CategoryIconKey;
  active?: boolean;
}

export function CategoryIcon({ id, active = false }: CategoryIconProps) {
  const accent = active ? '#7A543E' : '#8A8988';
  const dark = active ? '#4F3526' : '#4E4C4B';
  const light = active ? '#E8DDD6' : '#D9D8D6';
  const cupBody = active ? '#F3ECE7' : '#EDEDEC';
  const shadow = active ? '#C8B1A2' : '#CBCAC8';
  const halo = active ? '#F4ECE6' : 'transparent';
  const iconCls =
    'h-12 w-12 transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-[74px] sm:w-[82px]';

  switch (id) {
    case 'hot-coffee':
      return (
        <svg viewBox="0 0 88 76" className={iconCls} aria-hidden="true">
          <ellipse cx="44" cy="40" rx="30" ry="28" fill={active ? '#F4ECE6' : '#F3F2F0'} />
          {/* Saucer */}
          <path d="M19 52c0 5.5 11.2 9.5 25 9.5S69 57.5 69 52H19z" fill={shadow} />
          <ellipse cx="44" cy="52" rx="25" ry="3.5" fill={light} />
          {/* Handle */}
          <path
            d="M59 34h5.5a6.5 6.5 0 0 1 0 13H59"
            fill="none"
            stroke={accent}
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          {/* Cup */}
          <path
            d="M25 28h36v14c0 9.4-8.1 15-18 15s-18-5.6-18-15V28z"
            fill={accent}
          />
          <path
            d="M25 28h18v29C33.1 57 25 51.4 25 42V28z"
            fill={dark}
            opacity="0.18"
          />
          {/* Heart */}
          <path
            d="M43 46.5c-.3 0-.6-.1-.9-.3-3.4-2.8-5.6-5-5.6-7.4 0-2 1.5-3.6 3.5-3.6 1.2 0 2.3.6 3 1.5.7-.9 1.8-1.5 3-1.5 2 0 3.5 1.6 3.5 3.6 0 2.4-2.2 4.6-5.6 7.4-.3.2-.6.3-.9.3z"
            fill="#FFFFFF"
          />
          {/* Steam */}
          <path
            d="M35 21c0-2.8 2.2-3.8 2.2-6.5M44 20c0-2.8 2.2-3.8 2.2-6.5M53 21c0-2.8 2.2-3.8 2.2-6.5"
            fill="none"
            stroke={light}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'cup-coffee':
      return (
        <svg viewBox="0 0 88 76" className={iconCls} aria-hidden="true">
          <ellipse cx="44" cy="40" rx="30" ry="28" fill={halo} />
          {/* Lid */}
          <path d="M29 14h30l2.5 6H26.5L29 14z" fill={dark} />
          <rect x="24" y="19" width="40" height="5.5" rx="2.5" fill={accent} />
          {/* Cup body */}
          <path d="M28 24.5h32l-4.6 39H32.6l-4.6-39z" fill={cupBody} />
          <path d="M28 24.5h32l-1.2 9.5H29.2L28 24.5z" fill={light} />
          {/* Sleeve */}
          <path d="M30 36h28l-2.3 18.5H32.3L30 36z" fill={dark} />
          {/* Bean emblem */}
          <ellipse cx="44" cy="45.2" rx="6.2" ry="4.5" transform="rotate(-25 44 45.2)" fill="#FFFFFF" />
          <path
            d="M40 47c2.4-.9 5-2.5 8-3.8"
            fill="none"
            stroke={dark}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Base shadow */}
          <ellipse cx="44" cy="65" rx="15" ry="2.2" fill={shadow} opacity="0.6" />
        </svg>
      );

    case 'cold-coffee':
      return (
        <svg viewBox="0 0 88 76" className={iconCls} aria-hidden="true">
          <ellipse cx="44" cy="40" rx="30" ry="28" fill={halo} />
          {/* Straw */}
          <path d="M47 6h4.5l-5.5 26h-4.5L47 6z" fill={dark} />
          {/* Dome lid */}
          <path d="M27 28a17 12.5 0 0 1 34 0H27z" fill={light} opacity="0.95" />
          <rect x="25" y="26.5" width="38" height="4.8" rx="2.4" fill={accent} />
          {/* Glass body */}
          <path d="M28.5 31h31L55 64H33l-4.5-33z" fill={cupBody} />
          {/* Drink fill */}
          <path d="M30 40.5h28l-3.2 22.5H33.2L30 40.5z" fill={dark} />
          {/* Ice cubes */}
          <rect x="35" y="43.5" width="7.2" height="7.2" rx="1.4" transform="rotate(-12 35 43.5)" fill="#FFFFFF" opacity="0.9" />
          <rect x="44.5" y="46" width="7" height="7" rx="1.4" transform="rotate(14 44.5 46)" fill="#FFFFFF" opacity="0.72" />
          <rect x="38.5" y="53" width="6" height="6" rx="1.2" transform="rotate(8 38.5 53)" fill="#FFFFFF" opacity="0.62" />
          {/* Base shadow */}
          <ellipse cx="44" cy="65.5" rx="14" ry="2.2" fill={shadow} opacity="0.6" />
        </svg>
      );

    case 'tea':
      return (
        <svg viewBox="0 0 88 76" className={iconCls} aria-hidden="true">
          <ellipse cx="44" cy="40" rx="30" ry="28" fill={halo} />
          {/* Saucer */}
          <path d="M20 56h48c-1.2 4.8-11 7.5-24 7.5S21.2 60.8 20 56z" fill={shadow} />
          {/* Handle */}
          <path
            d="M60 34h5a6 6 0 0 1 0 12h-5"
            fill="none"
            stroke={accent}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Teacup */}
          <path
            d="M25 29h36v13c0 8.5-8 14.5-18 14.5S25 50.5 25 42V29z"
            fill={accent}
          />
          <ellipse cx="43" cy="29" rx="18" ry="3.2" fill={dark} opacity="0.32" />
          {/* Tea bag string & tag */}
          <path
            d="M36 29v14"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.9"
          />
          <rect x="32.5" y="42.5" width="7" height="7.5" rx="1.2" fill="#FFFFFF" opacity="0.95" />
          {/* Steam wisps */}
          <path
            d="M38 22c0-2.5 2-3.5 2-6M48 21c0-2.5 2-3.5 2-6"
            fill="none"
            stroke={light}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'dessert':
      return (
        <svg viewBox="0 0 88 76" className={iconCls} aria-hidden="true">
          <ellipse cx="44" cy="40" rx="30" ry="28" fill={halo} />
          {/* Plate */}
          <ellipse cx="44" cy="60.5" rx="29" ry="4.2" fill={shadow} />
          {/* Cake slice base */}
          <path d="M20 42.5h48v16.5H20V42.5z" fill={cupBody} />
          {/* Middle dark layer */}
          <path d="M20 49h48v4.5H20V49z" fill={dark} />
          {/* Frosting top triangle */}
          <path d="M20 42.5l32-16 16 16H20z" fill={accent} />
          {/* Drip detail */}
          <path
            d="M20 42.5h48v3c-3 2.2-5.5 0-8.5 1.8s-5.5-2.2-8.5 0-5.5 2.2-8.5 0-5.5-1.8-8.5 0-5.5 2.2-8.5-.6-5-1.8-5-1.8v-2.4z"
            fill={dark}
            opacity="0.32"
          />
          {/* Cherry on top */}
          <circle cx="49" cy="23.5" r="5.6" fill={dark} />
          <circle cx="47.2" cy="21.8" r="1.6" fill="#FFFFFF" opacity="0.72" />
          <path
            d="M49 18c1.2-3.8 4-5.5 7.2-5.5"
            fill="none"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
