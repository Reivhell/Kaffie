import { useEffect } from 'react';
import { Clock, Coffee, MapPin, Phone, X } from 'lucide-react';
import { CAFE_LOCATIONS } from '../data/menuData';
import type { InfoModalType } from '../types/menu';

interface InfoModalsProps {
  activeModal: InfoModalType;
  onClose: () => void;
  onExploreMenu: () => void;
}

export function InfoModals({
  activeModal,
  onClose,
  onExploreMenu,
}: InfoModalsProps) {
  useEffect(() => {
    if (!activeModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1B]/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[85vh] w-full max-w-[580px] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5C534E] transition-colors hover:bg-[#F6F5F3] hover:text-[#2A1F1B] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {activeModal === 'about' && (
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F6F5F3] text-[#7A543E]">
              <Coffee className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#2A1F1B]">
              Tentang Kafiee
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6E6762]">
              Didirikan sejak tahun 2007, Kafiee berawal dari komitmen sederhana:
              menyangrai biji kopi Nusantara dan dunia dalam jumlah kecil setiap
              hari agar setiap cangkir disajikan segar dan penuh karakter.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#6E6762]">
              Kini Anda dapat memesan langsung dari meja, memilih pembayaran Tunai
              atau QRIS, dan memantau progres racikan barista secara real-time.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 rounded-2xl bg-[#F6F5F3] p-5 text-center">
              <div>
                <p className="text-xl font-bold text-[#7A543E] tabular-nums">2007</p>
                <p className="mt-0.5 text-xs text-[#6E6762]">Berdiri</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#7A543E] tabular-nums">12+</p>
                <p className="mt-0.5 text-xs text-[#6E6762]">Mitra Kebun</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#7A543E] tabular-nums">3</p>
                <p className="mt-0.5 text-xs text-[#6E6762]">Cabang Kafe</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onExploreMenu();
              }}
              className="mt-6 rounded-full bg-[#7A543E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#654431] cursor-pointer"
            >
              Jelajahi Menu
            </button>
          </div>
        )}

        {activeModal === 'locations' && (
          <div>
            <h2 className="text-2xl font-bold text-[#2A1F1B]">Lokasi Kami</h2>
            <p className="mt-1.5 text-sm text-[#6E6762]">
              Kunjungi cabang Kafiee terdekat untuk menikmati seduhan hangat dan suasana nyaman.
            </p>
            <div className="mt-6 space-y-4">
              {CAFE_LOCATIONS.map((loc) => (
                <div key={loc.id} className="rounded-2xl bg-[#F6F5F3] p-5">
                  <h3 className="text-base font-bold text-[#2A1F1B]">
                    {loc.name}
                  </h3>
                  <div className="mt-2.5 space-y-1.5 text-xs text-[#5C534E]">
                    <p className="flex items-start gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#7A543E]" />
                      <span>
                        {loc.address}, {loc.city}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#7A543E]" />
                      <span>{loc.hours}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#7A543E]" />
                      <span className="tabular-nums">{loc.phone}</span>
                    </p>
                  </div>
                  <p className="mt-3 text-[11px] font-medium text-[#7A543E]">
                    {loc.features.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(activeModal === 'privacy' ||
          activeModal === 'terms' ||
          activeModal === 'cookies') && (
          <div>
            <h2 className="text-2xl font-bold text-[#2A1F1B]">
              {activeModal === 'privacy' && 'Kebijakan Privasi'}
              {activeModal === 'terms' && 'Syarat & Ketentuan'}
              {activeModal === 'cookies' && 'Pengaturan Cookie'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6E6762]">
              {activeModal === 'privacy' &&
                'Data pesanan Anda digunakan hanya untuk memproses racikan minuman dan konfirmasi pembayaran di kasir. Informasi akun staf dilindungi dengan akses berbasis peran.'}
              {activeModal === 'terms' &&
                'Promo diskon berlaku otomatis sesuai persentase yang tertera pada menu. Pesanan mulai diproses setelah kasir mengonfirmasi pembayaran Tunai atau QRIS.'}
              {activeModal === 'cookies' &&
                'Penyimpanan lokal browser digunakan untuk menjaga isi keranjang dan kode pesanan aktif Anda agar tidak hilang saat halaman dimuat ulang.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-[#7A543E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#654431] cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
