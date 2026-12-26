import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { AppView, InfoModalType, StaffRole } from '../types/menu';

interface NavbarProps {
  cartCount: number;
  activeView: AppView;
  staffRole: StaffRole | null;
  lastOrderCode: string | null;
  onOpenCart: () => void;
  onNavigate: (view: AppView) => void;
  onOpenModal: (modal: InfoModalType) => void;
}

export function Navbar({
  cartCount,
  activeView,
  staffRole,
  lastOrderCode,
  onOpenCart,
  onNavigate,
  onOpenModal,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  const handleStaffClick = () => {
    if (staffRole === 'admin') {
      onNavigate('admin-dashboard');
    } else if (staffRole === 'cashier') {
      onNavigate('cashier-dashboard');
    } else {
      onNavigate('staff-login');
    }
  };

  const navLinkClass = (active: boolean) =>
    `transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A543E] ${
      active
        ? 'text-[#7A543E] font-semibold'
        : 'text-[#5C534E] font-medium hover:text-[#2A1F1B]'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-[#F5F2EF]">
      <div className="mx-auto flex h-[62px] md:h-[76px] max-w-[1200px] items-center justify-between gap-6 md:gap-8 px-5 md:px-10">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('customer-home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-xl font-extrabold tracking-tight text-[#2A1F1B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A543E]"
        >
          Kafiee
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm"
        >
          <button
            type="button"
            onClick={() => onNavigate('customer-menu')}
            className={navLinkClass(activeView === 'customer-home' || activeView === 'customer-menu')}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => onNavigate('customer-order-status')}
            className={navLinkClass(activeView === 'customer-order-status')}
          >
            Lacak Pesanan
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('locations')}
            className={navLinkClass(false)}
          >
            Lokasi
          </button>
          <button
            type="button"
            onClick={handleStaffClick}
            className={navLinkClass(activeView === 'staff-login')}
          >
            {staffRole === 'admin'
              ? 'Panel Admin'
              : staffRole === 'cashier'
                ? 'Panel Kasir'
                : 'Masuk Staf'}
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={
              cartCount > 0 ? `Keranjang (${cartCount} item)` : 'Buka Keranjang'
            }
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#7A543E] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#654431] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A543E]"
          >
            <span>Pesan Sekarang</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-[#543A2C] tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#2A1F1B] transition-colors hover:bg-[#F6F5F3] md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="border-t border-[#ECE7E2] bg-white px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('customer-menu');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#7A543E] bg-[#F6F5F3]/70"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('customer-order-status');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#5C534E] hover:bg-[#F6F5F3] hover:text-[#2A1F1B]"
            >
              Lacak Pesanan {lastOrderCode ? `(${lastOrderCode})` : ''}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenModal('locations');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#5C534E] hover:bg-[#F6F5F3] hover:text-[#2A1F1B]"
            >
              Lokasi
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleStaffClick();
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#5C534E] hover:bg-[#F6F5F3] hover:text-[#2A1F1B]"
            >
              {staffRole === 'admin'
                ? 'Panel Admin'
                : staffRole === 'cashier'
                  ? 'Panel Kasir'
                  : 'Masuk Staf (Kasir / Admin)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCart();
              }}
              className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#2A1F1B] hover:bg-[#F6F5F3]"
            >
              <ShoppingBag className="h-4 w-4 text-[#7A543E]" />
              <span>Keranjang Saya ({cartCount})</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
