import { useEffect, useState, type FormEvent } from 'react';
import { signOut } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Coffee,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  bootstrapFirstAdmin,
  checkAdminBootstrapStatus,
  signInStaffWithUsername,
} from '../lib/kafieeService';
import type { StaffRole } from '../types/menu';
import { validateStaffPassword, validateUsername } from '../utils/menuHelpers';

interface StaffLoginViewProps {
  currentUsername: string | null;
  staffRole: StaffRole | null;
  staffLoading: boolean;
  staffOffline?: boolean;
  onRetryConnection?: () => Promise<void>;
  onGoCustomer: () => void;
  onGoDashboard: (role: StaffRole) => void;
  onBootstrapStateChange?: (active: boolean) => void;
  onAuthSuccess: () => Promise<void>;
}

export function StaffLoginView({
  currentUsername,
  staffRole,
  staffLoading,
  staffOffline = false,
  onRetryConnection,
  onGoCustomer,
  onGoDashboard,
  onBootstrapStateChange,
  onAuthSuccess,
}: StaffLoginViewProps) {
  const [checkingBootstrap, setCheckingBootstrap] = useState(true);
  const [bootstrapInitialized, setBootstrapInitialized] = useState(true);
  const [bootstrapOffline, setBootstrapOffline] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const checkStatus = async () => {
    setCheckingBootstrap(true);
    const status = await checkAdminBootstrapStatus();
    setBootstrapInitialized(status.initialized);
    setBootstrapOffline(Boolean(status.offline));
    setCheckingBootstrap(false);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const status = await checkAdminBootstrapStatus();
      if (!active) return;
      setBootstrapInitialized(status.initialized);
      setBootstrapOffline(Boolean(status.offline));
      setCheckingBootstrap(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const hasMinLength = password.length >= 8;
  const hasLetterAndNumber = /[a-zA-Z]/.test(password) && /[0-9]/.test(password);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const userErr = validateUsername(username);
    if (userErr) {
      setError(userErr);
      return;
    }
    if (!password) {
      setError('Password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await signInStaffWithUsername(username, password);
      await onAuthSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk. Periksa kembali username dan password Anda.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (displayName.trim().length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    const userErr = validateUsername(username);
    if (userErr) {
      setError(userErr);
      return;
    }
    const passErr = validateStaffPassword(password);
    if (passErr) {
      setError(passErr);
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    onBootstrapStateChange?.(true);
    setSubmitting(true);
    try {
      await bootstrapFirstAdmin({
        username,
        displayName,
        password,
      });
      setBootstrapInitialized(true);
      onBootstrapStateChange?.(false);
      await onAuthSuccess();
    } catch (err) {
      onBootstrapStateChange?.(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat akun Admin utama. Pastikan Email/Password aktif di Firebase Console.'
      );
    } finally {
      onBootstrapStateChange?.(false);
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setError('');
  };

  const isSetupMode =
    !checkingBootstrap && !bootstrapOffline && !bootstrapInitialized && !staffRole;
  const isOffline = staffOffline || bootstrapOffline;
  const unauthorized =
    Boolean(currentUsername) && !staffLoading && !staffRole && !staffOffline;

  return (
    <section className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#FAF9F7] px-6 py-12">
      <div className="w-full max-w-[440px] rounded-3xl border border-[#E5E1DD] bg-white p-8 shadow-sm">
        <button
          type="button"
          onClick={onGoCustomer}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A543E] hover:text-[#543A2C] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Halaman Pelanggan</span>
        </button>

        <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F6F5F3] text-[#7A543E]">
          {isSetupMode ? <ShieldCheck className="h-6 w-6" /> : <Coffee className="h-6 w-6" />}
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#2A1F1B]">
          {isSetupMode ? 'Buat Akun Admin Utama' : 'Login Staf Kafiee'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#6E6762]">
          {isSetupMode
            ? 'Belum ada Admin terdaftar. Buat akun Admin pertama untuk mulai mengelola menu, kasir, dan laporan.'
            : 'Masuk dengan username dan password Anda untuk mengakses dashboard Kasir atau Admin.'}
        </p>

        {staffLoading || checkingBootstrap ? (
          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-[#F6F5F3] p-4 text-sm text-[#5C534E]">
            <Loader2 className="h-4 w-4 animate-spin text-[#7A543E]" />
            <span>
              {staffLoading ? 'Memverifikasi akses akun Anda...' : 'Memeriksa status sistem...'}
            </span>
          </div>
        ) : currentUsername && staffRole ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl bg-[#F6F5F3] p-4 text-sm">
              <p className="text-xs text-[#7A726D]">Masuk sebagai</p>
              <p className="mt-0.5 font-bold text-[#2A1F1B] truncate">
                @{currentUsername}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#7A543E]">
                Peran: {staffRole === 'admin' ? 'Admin' : 'Kasir'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGoDashboard(staffRole)}
              className="w-full rounded-full bg-[#7A543E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#654431] cursor-pointer"
            >
              Buka Dashboard {staffRole === 'admin' ? 'Admin' : 'Kasir'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E5E1DD] py-2.5 text-sm font-semibold text-[#5C534E] hover:bg-[#F6F5F3] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </div>
        ) : isSetupMode ? (
          <form onSubmit={handleBootstrapSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="setup-name"
                className="mb-1 block text-xs font-semibold text-[#5C534E]"
              >
                Nama Lengkap *
              </label>
              <input
                id="setup-name"
                required
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contoh: David Wijaya"
                className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setup-username"
                className="mb-1 block text-xs font-semibold text-[#5C534E]"
              >
                Username Admin *
              </label>
              <input
                id="setup-username"
                required
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase());
                  if (error) setError('');
                }}
                placeholder="Contoh: admin.kafiee"
                className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#7A726D]">
                3–24 karakter: huruf kecil, angka, titik, underscore, atau strip.
              </p>
            </div>

            <div>
              <label
                htmlFor="setup-password"
                className="mb-1 block text-xs font-semibold text-[#5C534E]"
              >
                Password *
              </label>
              <div className="relative">
                <input
                  id="setup-password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 pr-10 text-sm text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#7A726D] hover:text-[#2A1F1B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 ${
                    hasMinLength ? 'text-[#15803D] font-semibold' : 'text-[#7A726D]'
                  }`}
                >
                  {hasMinLength ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Circle className="h-3.5 w-3.5" />
                  )}
                  Min. 8 karakter
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    hasLetterAndNumber ? 'text-[#15803D] font-semibold' : 'text-[#7A726D]'
                  }`}
                >
                  {hasLetterAndNumber ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Circle className="h-3.5 w-3.5" />
                  )}
                  Huruf & angka
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="setup-confirm"
                className="mb-1 block text-xs font-semibold text-[#5C534E]"
              >
                Konfirmasi Password *
              </label>
              <input
                id="setup-confirm"
                required
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ketik ulang password"
                className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#7A543E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#654431] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Membuat Akun Admin...</span>
                </>
              ) : (
                <span>Buat Akun Admin Utama</span>
              )}
            </button>

            <p className="text-[11px] leading-relaxed text-[#7A726D]">
              Form ini hanya muncul satu kali. Setelah Admin pertama dibuat, halaman ini
              akan terkunci permanen menjadi form login.
            </p>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
            {isOffline && (
              <div
                role="alert"
                className="flex flex-col gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
              >
                <div className="flex items-start gap-2.5">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-bold">Koneksi ke database sedang terganggu</p>
                    <p className="mt-1 leading-relaxed text-amber-800">
                      Tidak dapat menjangkau Cloud Firestore dari browser ini. Periksa
                      koneksi internet, VPN/adblocker, atau coba sambungkan kembali.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await checkStatus();
                    await onRetryConnection?.();
                  }}
                  className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Coba Lagi</span>
                </button>
              </div>
            )}

            {unauthorized && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-[#DC2626]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">Akses tidak aktif</p>
                  <p className="mt-1 leading-relaxed">
                    Akun <strong>@{currentUsername}</strong> sedang dinonaktifkan atau
                    belum memiliki profil staf aktif. Hubungi Admin Kafiee.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="mb-1 block text-xs font-semibold text-[#5C534E]"
              >
                Username
              </label>
              <input
                id="login-username"
                required
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase());
                  if (error) setError('');
                }}
                placeholder="Contoh: kasir1"
                className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 text-sm text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs font-semibold text-[#5C534E]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-[#E5E1DD] px-3.5 py-2.5 pr-10 text-sm text-[#2A1F1B] focus:border-[#7A543E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#7A726D] hover:text-[#2A1F1B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#7A543E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#654431] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memeriksa akun...</span>
                </>
              ) : (
                <span>Masuk ke Sistem</span>
              )}
            </button>

            {currentUsername && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E5E1DD] py-2.5 text-sm font-semibold text-[#5C534E] hover:bg-[#F6F5F3] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar dari @{currentUsername}</span>
              </button>
            )}
          </form>
        )}

        <p className="mt-6 border-t border-[#ECE7E2] pt-4 text-[11px] leading-relaxed text-[#7A726D]">
          Pelanggan tidak perlu login untuk melihat menu dan memesan dari meja.
          Halaman ini khusus untuk tim operasional Kafiee.
        </p>
      </div>
    </section>
  );
}
