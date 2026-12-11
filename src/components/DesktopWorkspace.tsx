import React from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Database,
  Download,
  Eye,
  FolderPlus,
  HardDriveUpload,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  Bucket,
  SearchResultItem,
  SearchScope,
  StorageItem,
  UserProfile,
} from '../types/storage';
import {
  formatFileSize,
  formatHeroStorageSplit,
  isPreviewableExtension,
} from '../utils/storageLogic';
import { CrimsonVaultIllustration } from './CrimsonVaultIllustration';
import { FileTypeIcon } from './FileTypeIcon';

interface DesktopWorkspaceProps {
  userProfile: UserProfile;
  buckets: Bucket[];
  activeBucket: Bucket | null;
  bucketStats: Record<
    string,
    { totalBytes: number; fileCount: number; folderCount: number }
  >;
  totalBytes: number;
  breadcrumbs: Array<{ id: string | null; name: string }>;
  currentItems: StorageItem[];
  searchQuery: string;
  searchScope: SearchScope;
  searchResults: SearchResultItem[];
  isDraggingOver: boolean;
  isUploading?: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectBucket: (bucketId: string) => void;
  onNavigateFolder: (folderId: string | null) => void;
  onOpenSearchLocation: (bucketId: string, parentId: string | null) => void;
  onSearchQueryChange: (q: string) => void;
  onSearchScopeChange: (scope: SearchScope) => void;
  onTriggerUpload: () => void;
  onFilesDropped: (files: FileList | File[]) => void;
  onDragStateChange: (dragging: boolean) => void;
  onOpenCreateBucket: () => void;
  onOpenDeleteBucket: () => void;
  onOpenCreateFolder: () => void;
  onCreateRecommendedFolders: () => void;
  onPreviewItem: (item: StorageItem) => void;
  onDownloadItem: (item: StorageItem) => void;
  onRequestDeleteItem: (item: StorageItem) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const DesktopWorkspace: React.FC<DesktopWorkspaceProps> = ({
  userProfile,
  buckets,
  activeBucket,
  bucketStats,
  totalBytes,
  breadcrumbs,
  currentItems,
  searchQuery,
  searchScope,
  searchResults,
  isDraggingOver,
  isUploading = false,
  searchInputRef,
  onSelectBucket,
  onNavigateFolder,
  onOpenSearchLocation,
  onSearchQueryChange,
  onSearchScopeChange,
  onTriggerUpload,
  onFilesDropped,
  onDragStateChange,
  onOpenCreateBucket,
  onOpenDeleteBucket,
  onOpenCreateFolder,
  onCreateRecommendedFolders,
  onPreviewItem,
  onDownloadItem,
  onRequestDeleteItem,
  onOpenSettings,
  onLogout,
}) => {
  const isAdmin = userProfile.role === 'admin';
  const heroSplit = formatHeroStorageSplit(totalBytes);
  const activePathLabel = breadcrumbs.map((b) => b.name).join('/');
  const isSearching = searchQuery.trim().length > 0;
  const userInitial = (userProfile.name || userProfile.email || 'U')
    .charAt(0)
    .toUpperCase();

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onDragStateChange(false);
    if (!isAdmin || !activeBucket) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesDropped(e.dataTransfer.files);
    }
  };

  return (
    <div className="hidden min-h-screen flex-col md:flex">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#55666E]/25 bg-[#09090C]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 py-3.5">
          {/* Left: Logo & Title */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E22227]/40 bg-gradient-to-br from-[#E22227] to-[#6C0102] shadow-lg shadow-[#6C0102]/30">
              <Database className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap text-[#F8FAFC]">
              Bucket Storage by Agusto Yuzron Alam
            </span>
          </div>

          {/* Center: Search & Scope */}
          <div className="flex max-w-lg flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Cari nama..."
                aria-label="Cari nama folder atau file"
                className="h-10 w-full rounded-xl border border-[#55666E]/35 bg-[#141418]/90 pr-9 pl-10 text-sm text-[#F8FAFC] placeholder-[#71717A] transition-colors outline-none focus:border-[#E22227]/70 focus:bg-[#18181D]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Bersihkan pencarian"
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#71717A] hover:bg-white/10 hover:text-[#F8FAFC]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              className="flex shrink-0 items-center rounded-xl border border-[#55666E]/30 bg-[#141418] p-1"
              role="group"
              aria-label="Cakupan pencarian"
            >
              <button
                type="button"
                onClick={() => onSearchScopeChange('this-bucket')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  searchScope === 'this-bucket'
                    ? 'bg-[#222B31] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                Bucket ini
              </button>
              <button
                type="button"
                onClick={() => onSearchScopeChange('all-buckets')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  searchScope === 'all-buckets'
                    ? 'bg-[#C7080C] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                Semua bucket
              </button>
            </div>
          </div>

          {/* Right: Admin Bucket Actions + User Profile + Logout */}
          <div className="flex shrink-0 items-center gap-2">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={onOpenDeleteBucket}
                  disabled={!activeBucket}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#55666E]/35 bg-[#141418] px-3 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:border-[#E22227]/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#E22227]" />
                  <span>Hapus bucket</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateBucket}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#C7080C] px-3.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg shadow-[#6C0102]/30 transition-colors hover:bg-[#E22227]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Buat bucket</span>
                </button>
              </>
            )}

            {/* User Profile + Role Badge */}
            <div className="flex h-10 items-center gap-2.5 rounded-xl border border-[#55666E]/35 bg-[#141418] pr-2.5 pl-1.5">
              {userProfile.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-lg object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#222B31] font-display text-xs font-bold text-[#F8FAFC]">
                  {userInitial}
                </span>
              )}
              <span className="max-w-[120px] truncate text-xs font-medium text-[#F8FAFC]">
                {userProfile.name}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                  isAdmin
                    ? 'border-[#E22227]/60 bg-[#440101]/80 text-[#FCA5A5]'
                    : 'border-[#55666E]/55 bg-[#222B31]/80 text-[#CBD5E1]'
                }`}
              >
                {isAdmin && <ShieldCheck className="h-3 w-3 text-[#E22227]" />}
                <span>{isAdmin ? 'Admin' : 'Mahasiswa'}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Informasi dan Pengaturan Penyimpanan"
              title="Informasi & Pengaturan"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#55666E]/35 bg-[#141418] text-[#94A3B8] transition-colors hover:border-[#55666E]/60 hover:text-[#F8FAFC]"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#55666E]/35 bg-[#141418] px-3 text-xs font-medium whitespace-nowrap text-[#CBD5E1] transition-colors hover:border-[#E22227]/50 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5 text-[#E22227]" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-[320px_minmax(0,1fr)] items-start gap-6 px-6 py-6">
        {/* Left Panel (~320px): Storage Summary + 3D Vault + Quick Actions */}
        <aside className="sticky top-[88px] flex flex-col gap-4">
          <section className="rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 p-6 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#CBD5E1]">
                Ringkasan Penyimpanan
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#22C55E]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Cloud</span>
              </span>
            </div>

            <div className="mt-4">
              <div className="font-display text-4xl font-bold tracking-tight tabular-nums">
                <span className="text-[#F8FAFC]">{heroSplit.integerPart}</span>
                <span className="text-2xl font-semibold text-[#71717A]">
                  {heroSplit.decimalAndUnit}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
                Total Terpakai · {buckets.length} Bucket Tersedia
              </p>
            </div>

            <div className="my-5">
              <CrimsonVaultIllustration />
            </div>

            {/* Quick Action Grid (Role-Aware) */}
            {isAdmin ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onTriggerUpload}
                  disabled={!activeBucket || isUploading}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E22227] px-3 text-sm font-semibold whitespace-nowrap text-white shadow-md shadow-[#6C0102]/40 transition-colors hover:bg-[#C7080C] disabled:opacity-40"
                >
                  <HardDriveUpload className="h-4 w-4 shrink-0" />
                  <span>{isUploading ? 'Mengunggah...' : 'Unggah'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateFolder}
                  disabled={!activeBucket}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#55666E]/35 bg-[#222B31]/60 px-3 text-sm font-medium whitespace-nowrap text-[#F8FAFC] transition-colors hover:border-[#55666E]/60 hover:bg-[#222B31] disabled:opacity-40"
                >
                  <FolderPlus className="h-4 w-4 shrink-0 text-[#E22227]" />
                  <span>Folder Baru</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateBucket}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#55666E]/35 bg-[#222B31]/60 px-3 text-sm font-medium whitespace-nowrap text-[#F8FAFC] transition-colors hover:border-[#55666E]/60 hover:bg-[#222B31]"
                >
                  <Plus className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                  <span>Bucket Baru</span>
                </button>

                <button
                  type="button"
                  onClick={() => searchInputRef.current?.focus()}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#55666E]/35 bg-[#222B31]/60 px-3 text-sm font-medium whitespace-nowrap text-[#F8FAFC] transition-colors hover:border-[#55666E]/60 hover:bg-[#222B31]"
                >
                  <Search className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                  <span>Cari</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => searchInputRef.current?.focus()}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#55666E]/35 bg-[#222B31]/70 px-3 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#55666E]/60 hover:bg-[#222B31]"
                >
                  <Search className="h-4 w-4 shrink-0 text-[#E22227]" />
                  <span>Cari Dokumen Akademik</span>
                </button>
                <div className="rounded-xl border border-[#55666E]/25 bg-[#09090C]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[#94A3B8]">
                  Akses Mahasiswa aktif: Anda dapat mencari, mempratinjau PDF/JPG,
                  dan mengunduh dokumen.
                </div>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-[#55666E]/25 bg-gradient-to-r from-[#440101]/55 to-[#18181C] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
              {isAdmin
                ? 'Akses Penuh Admin · PDF, DOCX, XLSX, JPG'
                : 'Akses Mahasiswa · Lihat, Pratinjau & Unduh'}
            </div>
          </section>
        </aside>

        {/* Right Panel: Buckets Strip + Dropzone + Breadcrumb + File Table */}
        <section className="flex min-w-0 flex-col gap-5">
          {/* Bucket Strip */}
          {buckets.length > 0 ? (
            <div
              className="flex gap-3 overflow-x-auto pb-1"
              role="region"
              aria-label="Daftar Bucket"
            >
              {buckets.map((bucket) => {
                const isActive = activeBucket?.id === bucket.id;
                const stat = bucketStats[bucket.id] ?? {
                  totalBytes: 0,
                  fileCount: 0,
                  folderCount: 0,
                };
                return (
                  <button
                    key={bucket.id}
                    type="button"
                    onClick={() => onSelectBucket(bucket.id)}
                    aria-pressed={isActive}
                    className={`group flex min-w-[188px] flex-1 flex-col justify-between rounded-2xl border p-4 text-left backdrop-blur-md transition-all duration-150 ${
                      isActive
                        ? 'border-[#E22227]/70 bg-gradient-to-br from-[#440101]/70 via-[#1C1215] to-[#141418] shadow-lg shadow-[#440101]/30'
                        : 'border-[#55666E]/30 bg-[#141418]/85 hover:border-[#55666E]/60 hover:bg-[#191C22]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium tracking-wide text-[#94A3B8]">
                          {bucket.storageClass}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22C55E]">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Aktif</span>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 truncate font-display text-sm font-bold text-[#F8FAFC]">
                        {bucket.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 min-h-[2rem] text-xs leading-4 text-[#94A3B8]">
                        {bucket.description}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#55666E]/20 pt-2.5 text-xs tabular-nums">
                      <span className="font-mono font-medium text-[#E2E8F0]">
                        {formatFileSize(stat.totalBytes)}
                      </span>
                      <span className="text-[#71717A]">
                        {stat.folderCount + stat.fileCount} item
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 p-6 text-center">
              <p className="text-sm text-[#94A3B8]">
                {isAdmin
                  ? 'Belum ada bucket. Buat bucket baru untuk mulai menyimpan file.'
                  : 'Belum ada bucket yang tersedia saat ini.'}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenCreateBucket}
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Buat bucket</span>
                </button>
              )}
            </div>
          )}

          {/* Drag & Drop Dropzone (Admin Only) */}
          {activeBucket && isAdmin && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isDraggingOver) onDragStateChange(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDragStateChange(false);
              }}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-5 transition-all duration-150 ${
                isDraggingOver
                  ? 'border-[#E22227] bg-[#440101]/35'
                  : 'border-[#55666E]/45 bg-[#141418]/65 hover:border-[#55666E]/80'
              }`}
            >
              <button
                type="button"
                onClick={onTriggerUpload}
                disabled={isUploading}
                className="flex w-full items-center justify-between gap-4 text-left disabled:opacity-60"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      isDraggingOver
                        ? 'border-[#E22227] bg-[#E22227] text-white'
                        : 'border-[#55666E]/35 bg-[#222B31]/60 text-[#E22227]'
                    }`}
                  >
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F8FAFC]">
                      {isUploading
                        ? 'Sedang mengunggah file...'
                        : 'Seret file ke sini untuk mengunggah ke '}
                      {!isUploading && (
                        <span className="font-mono text-[#FCA5A5]">
                          {activePathLabel}/
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      Format: PDF, DOCX, XLSX, JPG · Maks 25 MB 
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-xl border border-[#55666E]/40 bg-[#222B31]/70 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[#F8FAFC]">
                  {isUploading ? 'Memproses...' : 'Pilih File'}
                </span>
              </button>
            </div>
          )}

          {/* Read-only Student Info Strip */}
          {activeBucket && !isAdmin && (
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#55666E]/30 bg-[#141418]/75 px-5 py-3.5 text-xs text-[#CBD5E1]">
              <span>
                Mode Akses <strong className="text-[#F8FAFC]">Mahasiswa</strong>{' '}
                · Anda dapat menjelajahi folder, mempratinjau PDF/JPG, dan
                mengunduh dokumen di{' '}
                <span className="font-mono text-[#FCA5A5]">
                  {activePathLabel}/
                </span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-[#94A3B8]">
                READ-ONLY
              </span>
            </div>
          )}

          {/* Breadcrumb & Folder Controls */}
          {activeBucket && !isSearching && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <nav
                aria-label="Breadcrumb folder"
                className="flex min-w-0 flex-wrap items-center gap-1 text-sm"
              >
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={`${crumb.id ?? 'root'}-${idx}`}>
                      {idx > 0 && (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#55666E]" />
                      )}
                      <button
                        type="button"
                        onClick={() => onNavigateFolder(crumb.id)}
                        className={`rounded-lg px-2 py-1 font-mono text-xs transition-colors ${
                          isLast
                            ? 'bg-[#222B31]/80 font-semibold text-[#F8FAFC]'
                            : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F8FAFC]'
                        }`}
                      >
                        {crumb.name} /
                      </button>
                    </React.Fragment>
                  );
                })}
              </nav>

              {isAdmin && (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onCreateRecommendedFolders}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#55666E]/35 bg-[#141418] px-3 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:border-[#E22227]/50 hover:text-white"
                  >
                    <FolderPlus className="h-3.5 w-3.5 text-[#E22227]" />
                    <span>Folder Baru</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* File & Folder Table / Search Results */}
          <div className="overflow-hidden rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-[#55666E]/25 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  {isSearching ? 'Hasil Pencarian' : 'File & Folder'}
                </h2>
                <span className="text-xs text-[#71717A] tabular-nums">
                  ·{' '}
                  {isSearching ? searchResults.length : currentItems.length}{' '}
                  item
                </span>
              </div>
              {isSearching && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  className="text-xs font-medium text-[#E22227] hover:underline"
                >
                  Tutup pencarian
                </button>
              )}
            </div>

            {isSearching ? (
              searchResults.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm text-[#94A3B8]">
                    Tidak ada folder atau file yang cocok dengan &ldquo;
                    {searchQuery}&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#55666E]/20 text-xs font-medium text-[#94A3B8]">
                        <th className="px-5 py-3">Nama & Lokasi</th>
                        <th className="px-4 py-3 text-right">Ukuran</th>
                        <th className="px-4 py-3">Tipe</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#55666E]/15">
                      {searchResults.map((item) => (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-[#222B31]/30"
                        >
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <FileTypeIcon
                                kind={item.kind}
                                extension={item.extension}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (item.kind === 'folder') {
                                      onOpenSearchLocation(
                                        item.bucketId,
                                        item.id
                                      );
                                    } else {
                                      onOpenSearchLocation(
                                        item.bucketId,
                                        item.parentId
                                      );
                                    }
                                  }}
                                  className="block truncate text-left font-medium text-[#F8FAFC] hover:text-[#FCA5A5] hover:underline"
                                >
                                  {item.name}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenSearchLocation(
                                      item.bucketId,
                                      item.parentId
                                    )
                                  }
                                  className="mt-0.5 block truncate font-mono text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] hover:underline"
                                >
                                  Lokasi: {item.locationPath}
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-[#CBD5E1] tabular-nums">
                            {item.kind === 'folder'
                              ? '—'
                              : formatFileSize(item.size)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#94A3B8]">
                            {item.kind === 'folder'
                              ? 'Folder'
                              : item.extension.toUpperCase()}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22C55E]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{item.status}</span>
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              {item.kind === 'folder' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenSearchLocation(item.bucketId, item.id)
                                  }
                                  className="rounded-lg border border-[#55666E]/35 bg-[#222B31]/60 px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                                >
                                  Buka
                                </button>
                              ) : (
                                <>
                                  {isPreviewableExtension(item.extension) && (
                                    <button
                                      type="button"
                                      onClick={() => onPreviewItem(item)}
                                      aria-label={`Pratinjau ${item.name}`}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#55666E]/35 bg-[#222B31]/60 px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      <span>Pratinjau</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onDownloadItem(item)}
                                    aria-label={`Unduh ${item.name}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#55666E]/35 bg-[#222B31]/60 px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Unduh</span>
                                  </button>
                                </>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => onRequestDeleteItem(item)}
                                  aria-label={`Hapus ${item.name}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#55666E]/30 text-[#94A3B8] hover:border-[#E22227]/60 hover:bg-[#440101]/40 hover:text-[#FCA5A5]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : !activeBucket ? (
              <div className="px-6 py-12 text-center text-sm text-[#94A3B8]">
                {isAdmin
                  ? 'Pilih atau buat bucket terlebih dahulu.'
                  : 'Belum ada bucket yang tersedia saat ini.'}
              </div>
            ) : currentItems.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="text-sm font-medium text-[#CBD5E1]">
                  {isAdmin
                    ? 'Folder ini kosong. Unggah file atau buat folder baru.'
                    : 'Folder ini belum memiliki dokumen.'}
                </p>
                {isAdmin && (
                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={onTriggerUpload}
                      disabled={isUploading}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#C7080C] px-3.5 text-xs font-semibold text-white hover:bg-[#E22227] disabled:opacity-50"
                    >
                      <HardDriveUpload className="h-3.5 w-3.5" />
                      <span>Upload File</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenCreateFolder}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#55666E]/35 bg-[#222B31]/70 px-3.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                    >
                      <FolderPlus className="h-3.5 w-3.5 text-[#E22227]" />
                      <span>Folder Baru</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#55666E]/20 text-xs font-medium text-[#94A3B8]">
                      <th className="px-5 py-3">Nama</th>
                      <th className="px-4 py-3 text-right">Ukuran</th>
                      <th className="px-4 py-3">Tipe</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#55666E]/15">
                    {currentItems.map((item) => (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-[#222B31]/30"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <FileTypeIcon
                              kind={item.kind}
                              extension={item.extension}
                              size="sm"
                            />
                            {item.kind === 'folder' ? (
                              <button
                                type="button"
                                onClick={() => onNavigateFolder(item.id)}
                                className="truncate text-left font-medium text-[#F8FAFC] hover:text-[#FCA5A5] hover:underline"
                              >
                                {item.name}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  isPreviewableExtension(item.extension)
                                    ? onPreviewItem(item)
                                    : onDownloadItem(item)
                                }
                                className="truncate text-left font-medium text-[#F8FAFC] hover:text-[#FCA5A5]"
                              >
                                {item.name}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-[#CBD5E1] tabular-nums">
                          {item.kind === 'folder'
                            ? '—'
                            : formatFileSize(item.size)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#94A3B8]">
                          {item.kind === 'folder'
                            ? 'Folder'
                            : item.extension.toUpperCase()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22C55E]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{item.status}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.kind === 'folder' ? (
                              <button
                                type="button"
                                onClick={() => onNavigateFolder(item.id)}
                                aria-label={`Buka folder ${item.name}`}
                                className="rounded-lg border border-[#55666E]/35 bg-[#222B31]/60 px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                              >
                                Buka
                              </button>
                            ) : (
                              <>
                                {isPreviewableExtension(item.extension) && (
                                  <button
                                    type="button"
                                    onClick={() => onPreviewItem(item)}
                                    aria-label={`Pratinjau ${item.name}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#55666E]/35 bg-[#222B31]/60 px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Pratinjau</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDownloadItem(item)}
                                  aria-label={`Unduh ${item.name}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#55666E]/35 bg-[#222B31]/60 px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#222B31]"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Download</span>
                                </button>
                              </>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onRequestDeleteItem(item)}
                                aria-label={`Hapus ${item.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#55666E]/30 text-[#94A3B8] hover:border-[#E22227]/60 hover:bg-[#440101]/40 hover:text-[#FCA5A5]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
