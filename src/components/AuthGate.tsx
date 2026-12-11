import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  FolderKanban,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { INITIAL_BUCKETS } from '../utils/storageLogic';
import { CrimsonVaultIllustration } from './CrimsonVaultIllustration';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  externalError?: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onSignIn,
  externalError,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setLocalError('Login dibatalkan sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setLocalError(
          'Popup browser diblokir. Izinkan popup untuk masuk dengan Google.'
        );
      } else {
        setLocalError(
          error instanceof Error
            ? error.message
            : 'Gagal masuk dengan Google. Silakan coba lagi.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const errorText = localError || externalError;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#09090C] text-[#F8FAFC]">
      {/* Obsidian Crimson Top Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_75%_65%_at_50%_-10%,rgba(108,1,2,0.56)_0%,rgba(68,1,1,0.3)_44%,rgba(9,9,12,0)_82%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1200px] flex-col justify-between px-4 py-6 sm:px-6 lg:py-10">
        {/* Top Brand Bar */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E22227]/40 bg-gradient-to-br from-[#E22227] to-[#6C0102] shadow-lg shadow-[#6C0102]/30">
              <Database className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-[#F8FAFC]">
                Bucket Storage by Agusto Yuzron Alam
              </span>
              <p className="text-[11px] text-[#94A3B8]">
                Repositori Cloud Institusi Pendidikan
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#55666E]/35 bg-[#141418]/90 px-3 py-1.5 text-xs font-medium text-[#22C55E] backdrop-blur-md">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Cloud Terhubung</span>
          </span>
        </header>

        {/* Center Split: Login Card + Public Bucket Structure Preview */}
        <main className="my-8 grid items-center gap-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-8">
          {/* Google Sign-In Card */}
          <section
            aria-labelledby="auth-gate-title"
            className="rounded-3xl border border-[#55666E]/35 bg-[#141418]/92 p-6 shadow-2xl shadow-black/60 backdrop-blur-md sm:p-8"
          >
            <div className="mb-4">
              <CrimsonVaultIllustration />
            </div>

            <div className="text-center">
              <h1
                id="auth-gate-title"
                className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]"
              >
                Masuk ke Bucket Storage
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                Gunakan akun Google Anda untuk mengakses, mempratinjau, dan
                mengunduh dokumen akademik sesuai hak akses peran.
              </p>
            </div>

            {errorText && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#E22227]/50 bg-[#440101]/50 px-3.5 py-2.5 text-xs text-[#FCA5A5]"
              >
                {errorText}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#C7080C] px-5 text-sm font-semibold text-white shadow-lg shadow-[#6C0102]/40 transition-colors hover:bg-[#E22227] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.64 0 3.12.56 4.28 1.66l3.2-3.2C17.53 1.69 14.95.6 12 .6 7.45.6 3.52 3.21 1.61 7.03l3.73 2.89C6.23 7.21 8.88 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.28 1.48-1.12 2.74-2.38 3.59l3.69 2.86c2.16-1.99 3.71-4.92 3.71-8.69z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.34 14.08A7.17 7.17 0 0 1 4.96 12c0-.72.13-1.42.38-2.08L1.61 7.03A11.39 11.39 0 0 0 .4 12c0 1.84.44 3.58 1.21 5.12l3.73-3.04z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23.4c3.24 0 5.96-1.07 7.95-2.9l-3.69-2.86c-1.08.73-2.47 1.16-4.26 1.16-3.12 0-5.77-2.17-6.66-5.08l-3.73 3.04C3.52 20.79 7.45 23.4 12 23.4z"
                  />
                </svg>
              </span>
              <span>
                {signingIn ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}
              </span>
            </button>

            {/* Role Summary */}
            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E22227]/30 bg-[#440101]/25 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FCA5A5]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#E22227]" />
                  <span>Admin</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
                  Kelola bucket, buat folder, upload & hapus file.
                </p>
              </div>
              <div className="rounded-xl border border-[#55666E]/35 bg-[#222B31]/35 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E2E8F0]">
                  <Eye className="h-3.5 w-3.5 text-[#94A3B8]" />
                  <span>Mahasiswa</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                  Lihat struktur, cari, pratinjau & unduh dokumen.
                </p>
              </div>
            </div>
          </section>

          {/* Read-Only Preview of Public Bucket Structure */}
          <section
            aria-label="Pratinjau struktur bucket publik"
            className="rounded-3xl border border-[#55666E]/30 bg-[#141418]/75 p-5 backdrop-blur-md sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#55666E]/25 pb-4">
              <div className="flex items-center gap-2.5">
                <FolderKanban className="h-4.5 w-4.5 text-[#E22227]" />
                <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                  Struktur Bucket Institusi (Pratinjau)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
                <Lock className="h-3.5 w-3.5 text-[#E22227]" />
                <span>Login untuk unduh & pratinjau</span>
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {INITIAL_BUCKETS.map((bucket) => (
                <div
                  key={bucket.id}
                  className="rounded-2xl border border-[#55666E]/30 bg-[#09090C]/75 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#FCA5A5]">
                      {bucket.storageClass}
                    </span>
                    <span className="text-[11px] font-medium text-[#22C55E]">
                      Tersedia
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate font-display text-sm font-bold text-[#F8FAFC]">
                    {bucket.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                    {bucket.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-[#55666E]/25 bg-gradient-to-r from-[#440101]/55 to-[#18181C] px-4 py-3 text-xs text-[#CBD5E1]">
              Format Dokumen Terverifikasi · PDF, DOCX, XLSX, JPG
            </div>
          </section>
        </main>

        <footer className="text-center text-xs text-[#71717A]">
          Autentikasi Google & RBAC Firestore · Bucket Storage Institusi
        </footer>
      </div>
    </div>
  );
};
