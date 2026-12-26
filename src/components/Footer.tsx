import { Globe, Instagram, Linkedin } from 'lucide-react';
import type { AppView, InfoModalType } from '../types/menu';

interface FooterProps {
  onOpenModal: (modal: InfoModalType) => void;
  onNavigate: (view: AppView) => void;
}

export function Footer({ onOpenModal, onNavigate }: FooterProps) {
  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10 py-8 md:py-10">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('customer-home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-extrabold tracking-tight text-[#2A1F1B]"
          >
            Kafiee
          </a>

          <nav
            aria-label="Navigasi footer"
            className="flex flex-wrap items-center justify-center gap-7 text-sm font-medium text-[#5C534E]"
          >
            <button
              type="button"
              onClick={() => onOpenModal('about')}
              className="transition-colors hover:text-[#2A1F1B] cursor-pointer"
            >
              Tentang Kami
            </button>
            <button
              type="button"
              onClick={() => onNavigate('customer-menu')}
              className="transition-colors hover:text-[#2A1F1B] cursor-pointer"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('locations')}
              className="transition-colors hover:text-[#2A1F1B] cursor-pointer"
            >
              Lokasi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('staff-login')}
              className="transition-colors hover:text-[#7A543E] cursor-pointer"
            >
              Akses Staf
            </button>
          </nav>

          <div className="flex items-center gap-4 text-[#2A1F1B]">
            <button
              type="button"
              onClick={() => onOpenModal('about')}
              aria-label="Kafiee di LinkedIn"
              className="p-1 text-[#2A1F1B] transition-colors hover:text-[#7A543E] cursor-pointer"
            >
              <Linkedin className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('about')}
              aria-label="Kafiee di Instagram"
              className="p-1 text-[#2A1F1B] transition-colors hover:text-[#7A543E] cursor-pointer"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('locations')}
              aria-label="Situs Kafiee"
              className="p-1 text-[#2A1F1B] transition-colors hover:text-[#7A543E] cursor-pointer"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('about')}
              aria-label="Kafiee di X"
              className="p-1 text-[#2A1F1B] transition-colors hover:text-[#7A543E] cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-current"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </button>
          </div>
        </div>

        <div className="mt-8 border-t border-[#ECE8E4] pt-5 flex flex-col items-center justify-center gap-3 text-xs text-[#6E6762] sm:flex-row sm:gap-6">
          <span>Hak Cipta © 2007–2026 Kafiee. Seluruh hak dilindungi.</span>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => onOpenModal('privacy')}
              className="transition-colors hover:text-[#2A1F1B] cursor-pointer"
            >
              Kebijakan Privasi
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('terms')}
              className="transition-colors hover:text-[#2A1F1B] cursor-pointer"
            >
              Syarat & Ketentuan
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('cookies')}
              className="transition-colors hover:text-[#2A1F1B] cursor-pointer"
            >
              Pengaturan Cookie
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
