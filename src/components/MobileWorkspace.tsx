import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  FolderPlus,
  HardDriveUpload,
  Home,
  Layers,
  LogOut,
  MoreVertical,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Bucket,
  MobileTab,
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
import { FileTypeIcon } from './FileTypeIcon';

interface MobileWorkspaceProps {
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
  activeTab: MobileTab;
  searchQuery: string;
  searchScope: SearchScope;
  searchResults: SearchResultItem[];
  isUploading?: boolean;
  onTabChange: (tab: MobileTab) => void;
  onSelectBucket: (bucketId: string) => void;
  onCycleBucket: (direction: 'prev' | 'next') => void;
  onNavigateFolder: (folderId: string | null) => void;
  onOpenSearchLocation: (bucketId: string, parentId: string | null) => void;
  onSearchQueryChange: (q: string) => void;
  onSearchScopeChange: (scope: SearchScope) => void;
  onTriggerUpload: () => void;
  onOpenCreateFolder: () => void;
  onOpenCreateBucket: () => void;
  onOpenDeleteBucket: (bucket: Bucket) => void;
  onCreateRecommendedFolders: () => void;
  onOpenItemSheet: (item: StorageItem) => void;
  onPreviewItem: (item: StorageItem) => void;
  onDownloadItem: (item: StorageItem) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const MobileWorkspace: React.FC<MobileWorkspaceProps> = ({
  userProfile,
  buckets,
  activeBucket,
  bucketStats,
  totalBytes,
  breadcrumbs,
  currentItems,
  activeTab,
  searchQuery,
  searchScope,
  searchResults,
  isUploading = false,
  onTabChange,
  onSelectBucket,
  onCycleBucket,
  onNavigateFolder,
  onOpenSearchLocation,
  onSearchQueryChange,
  onSearchScopeChange,
  onTriggerUpload,
  onOpenCreateFolder,
  onOpenCreateBucket,
  onOpenDeleteBucket,
  onCreateRecommendedFolders,
  onOpenItemSheet,
  onPreviewItem,
  onDownloadItem,
  onOpenSettings,
  onLogout,
}) => {
  const [showAllItems, setShowAllItems] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const mobileSearchRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = userProfile.role === 'admin';
  const userInitial = (userProfile.name || userProfile.email || 'U')
    .charAt(0)
    .toUpperCase();
  const heroSplit = formatHeroStorageSplit(totalBytes);
  const visibleItems = showAllItems ? currentItems : currentItems.slice(0, 6);
  const activeBucketStat = activeBucket
    ? bucketStats[activeBucket.id] ?? {
        totalBytes: 0,
        fileCount: 0,
        folderCount: 0,
      }
    : { totalBytes: 0, fileCount: 0, folderCount: 0 };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      onCycleBucket(delta < 0 ? 'next' : 'prev');
    }
  };

  const handleFocusSearchTab = () => {
    onTabChange('cari');
    setTimeout(() => {
      mobileSearchRef.current?.focus();
    }, 60);
  };

  return (
    <div className="flex min-h-screen flex-col pb-24 md:hidden">
      {/* Atmospheric Header */}
      <header className="flex flex-col gap-2 px-4 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E22227]/40 bg-gradient-to-br from-[#E22227] to-[#6C0102]">
              <Database className="h-4 w-4 text-white" />
            </div>
            <h1 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC]">
              Bucket Storage by Agusto Yuzron Alam
            </h1>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleFocusSearchTab}
              aria-label="Cari file atau folder"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Informasi dan Pengaturan"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* User Profile, Role Badge & Logout Strip */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#55666E]/30 bg-[#141418]/85 px-3 py-2 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2.5">
            {userProfile.photoURL ? (
              <img
                src={userProfile.photoURL}
                alt={userProfile.name}
                referrerPolicy="no-referrer"
                className="h-7 w-7 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#222B31] font-display text-xs font-bold text-[#F8FAFC]">
                {userInitial}
              </span>
            )}
            <span className="truncate text-xs font-medium text-[#F8FAFC]">
              {userProfile.name}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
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
            onClick={onLogout}
            aria-label="Keluar dari akun"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#55666E]/35 bg-[#09090C]/70 px-2.5 text-[11px] font-medium text-[#CBD5E1] active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5 text-[#E22227]" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* TAB: BERANDA */}
      {activeTab === 'beranda' && (
        <main className="flex flex-col gap-4 px-4 pt-2">
          {/* Hero Storage Metric */}
          <section className="py-2 text-center">
            <div className="font-display text-[42px] leading-none font-bold tracking-tight tabular-nums">
              <span className="text-[#F8FAFC]">{heroSplit.integerPart}</span>
              <span className="text-2xl font-semibold text-[#71717A]">
                {heroSplit.decimalAndUnit}
              </span>
            </div>
            <div className="mt-2 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#CBD5E1] tabular-nums">
              <CheckCircle2
                className="h-3.5 w-3.5 text-[#22C55E]"
                aria-hidden="true"
              />
              <span>Total Terpakai · {buckets.length} Bucket</span>
            </div>
          </section>

          {/* Stacked Active Bucket Card */}
          <section aria-label="Bucket aktif">
            {activeBucket ? (
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative pt-4"
              >
                {/* Stacked backing layers */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-7 top-0 h-6 rounded-t-2xl border border-[#55666E]/30 bg-[#222B31]/60 backdrop-blur-sm"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-3.5 top-2 h-6 rounded-t-2xl border border-[#E22227]/35 bg-[#440101]/65 backdrop-blur-sm"
                />

                {/* Foreground Active Card */}
                <div className="relative rounded-2xl border border-[#E22227]/45 bg-gradient-to-br from-[#440101]/85 via-[#220B0E]/90 to-[#141418]/95 p-4 shadow-xl backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="font-mono font-semibold text-[#FCA5A5]">
                          {activeBucket.storageClass}
                        </span>
                        <span className="text-[#55666E]">·</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#22C55E]">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Aktif</span>
                        </span>
                      </div>
                      <h2 className="mt-1 truncate font-display text-lg font-bold text-[#F8FAFC]">
                        {activeBucket.name}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-[#CBD5E1]">
                        {activeBucket.description}
                      </p>
                    </div>

                    {buckets.length > 1 && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onCycleBucket('prev')}
                          aria-label="Bucket sebelumnya"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-black/25 text-[#F8FAFC] active:scale-95"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCycleBucket('next')}
                          aria-label="Bucket berikutnya"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-black/25 text-[#F8FAFC] active:scale-95"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs tabular-nums">
                    <span className="font-mono font-semibold text-[#F8FAFC]">
                      {formatFileSize(activeBucketStat.totalBytes)}
                    </span>
                    <span className="text-[#CBD5E1]">
                      {activeBucketStat.folderCount + activeBucketStat.fileCount}{' '}
                      item
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#55666E]/35 bg-[#141418]/90 p-5 text-center">
                <p className="text-sm text-[#94A3B8]">
                  Belum ada bucket tersedia.
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenCreateBucket}
                    className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Buat bucket</span>
                  </button>
                )}
              </div>
            )}

            {/* Circular Action Dock (4 actions for Admin; 2 read-only actions for Mahasiswa) */}
            {isAdmin ? (
              <div className="mt-3 grid grid-cols-4 gap-2 rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 px-3 py-3.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={onTriggerUpload}
                  disabled={!activeBucket || isUploading}
                  className="flex flex-col items-center gap-1.5 disabled:opacity-40"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E22227] text-white shadow-lg shadow-[#E22227]/30 transition-transform active:scale-95">
                    <HardDriveUpload className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-[#F8FAFC]">
                    {isUploading ? 'Proses' : 'Unggah'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateFolder}
                  disabled={!activeBucket}
                  className="flex flex-col items-center gap-1.5 disabled:opacity-40"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#55666E]/35 bg-[#222B31]/65 text-[#F8FAFC] transition-transform active:scale-95">
                    <FolderPlus className="h-5 w-5 text-[#E22227]" />
                  </span>
                  <span className="text-xs font-medium text-[#CBD5E1]">
                    Folder
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateBucket}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#55666E]/35 bg-[#222B31]/65 text-[#F8FAFC] transition-transform active:scale-95">
                    <Plus className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-[#CBD5E1]">
                    Bucket
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleFocusSearchTab}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#55666E]/35 bg-[#222B31]/65 text-[#F8FAFC] transition-transform active:scale-95">
                    <Search className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-[#CBD5E1]">
                    Cari
                  </span>
                </button>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 px-4 py-3 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => onTabChange('buckets')}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#55666E]/35 bg-[#222B31]/60 px-3 text-xs font-semibold text-[#F8FAFC] active:scale-95"
                >
                  <Layers className="h-4 w-4 text-[#E22227]" />
                  <span>Ganti Bucket</span>
                </button>
                <button
                  type="button"
                  onClick={handleFocusSearchTab}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#55666E]/35 bg-[#222B31]/60 px-3 text-xs font-semibold text-[#F8FAFC] active:scale-95"
                >
                  <Search className="h-4 w-4 text-[#CBD5E1]" />
                  <span>Cari Dokumen</span>
                </button>
              </div>
            )}
          </section>

          {/* Strip Info */}
          <div className="rounded-xl border border-[#55666E]/25 bg-gradient-to-r from-[#440101] to-[#18181C] px-4 py-3 text-center text-xs font-medium text-[#F8FAFC]">
            {isAdmin
              ? 'Akses Penuh Admin · PDF, DOCX, XLSX, JPG'
              : 'Mode Mahasiswa · Lihat, Pratinjau & Unduh'}
          </div>

          {/* Breadcrumb & Folder Rekomendasi Helper */}
          {activeBucket && (
            <div className="flex flex-col gap-2">
              {breadcrumbs.length > 1 && (
                <nav
                  aria-label="Navigasi folder mobile"
                  className="flex items-center gap-1 overflow-x-auto pb-1 font-mono text-xs"
                >
                  {breadcrumbs.map((crumb, idx) => {
                    const isLast = idx === breadcrumbs.length - 1;
                    return (
                      <React.Fragment key={`${crumb.id ?? 'root'}-${idx}`}>
                        {idx > 0 && (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#55666E]" />
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigateFolder(crumb.id)}
                          className={`min-h-[36px] shrink-0 rounded-lg px-2 py-1 ${
                            isLast
                              ? 'bg-[#222B31] font-semibold text-[#F8FAFC]'
                              : 'text-[#94A3B8]'
                          }`}
                        >
                          {crumb.name}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </nav>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={onCreateRecommendedFolders}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#55666E]/30 bg-[#141418]/90 px-3 py-2 text-xs font-medium text-[#E2E8F0] active:scale-[0.99]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E22227]" />
                  <span>Buat Folder Rekomendasi</span>
                </button>
              )}
            </div>
          )}

          {/* Folder & File List Card */}
          <section className="rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-[#55666E]/20 px-4 py-3.5">
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Folder & File
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (currentItems.length > 6) {
                    setShowAllItems((prev) => !prev);
                  } else {
                    onTabChange('cari');
                  }
                }}
                className="min-h-[36px] px-1 text-xs font-semibold text-[#FCA5A5] hover:text-[#E22227]"
              >
                {currentItems.length > 6 && showAllItems
                  ? 'Ringkas'
                  : 'Lihat semua'}
              </button>
            </div>

            {!activeBucket ? (
              <div className="p-6 text-center text-sm text-[#94A3B8]">
                {isAdmin
                  ? 'Buat bucket terlebih dahulu untuk mulai menyimpan dokumen.'
                  : 'Belum ada bucket yang tersedia.'}
              </div>
            ) : currentItems.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm text-[#CBD5E1]">
                  {isAdmin
                    ? 'Folder ini kosong. Unggah file atau buat folder baru.'
                    : 'Folder ini belum memiliki dokumen.'}
                </p>
                {isAdmin && (
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={onTriggerUpload}
                      disabled={isUploading}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#C7080C] px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      <HardDriveUpload className="h-4 w-4" />
                      <span>Unggah</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenCreateFolder}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#55666E]/35 bg-[#222B31]/70 px-4 text-xs font-medium text-[#F8FAFC]"
                    >
                      <FolderPlus className="h-4 w-4 text-[#E22227]" />
                      <span>Folder Baru</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-[#55666E]/15">
                {visibleItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-h-[64px] items-center justify-between gap-2 px-4 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (item.kind === 'folder') {
                          onNavigateFolder(item.id);
                        } else if (isPreviewableExtension(item.extension)) {
                          onPreviewItem(item);
                        } else {
                          onDownloadItem(item);
                        }
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <FileTypeIcon
                        kind={item.kind}
                        extension={item.extension}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#F8FAFC]">
                          {item.name}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums">
                          <span className="font-mono text-[#94A3B8]">
                            {item.kind === 'folder'
                              ? 'Folder'
                              : formatFileSize(item.size)}
                          </span>
                          <span className="text-[#55666E]">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#22C55E]">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>{item.status}</span>
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenItemSheet(item)}
                      aria-label={`Opsi untuk ${item.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      )}

      {/* TAB: BUCKETS */}
      {activeTab === 'buckets' && (
        <main className="flex flex-col gap-4 px-4 pt-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Semua Bucket
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {isAdmin
                  ? 'Pilih bucket aktif atau buat bucket baru'
                  : 'Pilih bucket untuk menjelajahi dokumen'}
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenCreateBucket}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#C7080C] px-4 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Buat bucket</span>
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {buckets.map((bucket) => {
              const isActive = activeBucket?.id === bucket.id;
              const stat = bucketStats[bucket.id] ?? {
                totalBytes: 0,
                fileCount: 0,
                folderCount: 0,
              };
              return (
                <div
                  key={bucket.id}
                  className={`rounded-2xl border p-4 backdrop-blur-md ${
                    isActive
                      ? 'border-[#E22227]/60 bg-gradient-to-br from-[#440101]/70 to-[#141418]'
                      : 'border-[#55666E]/30 bg-[#141418]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBucket(bucket.id);
                        onTabChange('beranda');
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="font-mono font-semibold text-[#94A3B8]">
                          {bucket.storageClass}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#22C55E]">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Aktif</span>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate font-display text-base font-bold text-[#F8FAFC]">
                        {bucket.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        {bucket.description}
                      </p>
                      <p className="mt-2 font-mono text-xs text-[#CBD5E1] tabular-nums">
                        {formatFileSize(stat.totalBytes)} ·{' '}
                        {stat.folderCount + stat.fileCount} item
                      </p>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onOpenDeleteBucket(bucket)}
                        aria-label={`Hapus bucket ${bucket.name}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#55666E]/30 text-[#94A3B8] hover:border-[#E22227]/60 hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* TAB: CARI */}
      {activeTab === 'cari' && (
        <main className="flex flex-col gap-4 px-4 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              ref={mobileSearchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Cari nama..."
              aria-label="Cari nama folder atau file"
              className="h-12 w-full rounded-2xl border border-[#55666E]/35 bg-[#141418] pr-11 pl-10 text-sm text-[#F8FAFC] placeholder-[#71717A] outline-none focus:border-[#E22227]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Bersihkan pencarian"
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[#94A3B8]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Scope toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#55666E]/30 bg-[#141418] p-1">
            <button
              type="button"
              onClick={() => onSearchScopeChange('this-bucket')}
              className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                searchScope === 'this-bucket'
                  ? 'bg-[#222B31] text-[#F8FAFC]'
                  : 'text-[#94A3B8]'
              }`}
            >
              Bucket ini
            </button>
            <button
              type="button"
              onClick={() => onSearchScopeChange('all-buckets')}
              className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                searchScope === 'all-buckets'
                  ? 'bg-[#C7080C] text-white'
                  : 'text-[#94A3B8]'
              }`}
            >
              Semua bucket
            </button>
          </div>

          {/* Results */}
          <section className="rounded-2xl border border-[#55666E]/30 bg-[#141418]/90">
            {!searchQuery.trim() ? (
              <div className="p-8 text-center text-sm text-[#94A3B8]">
                Ketik nama file atau folder untuk mencari secara real-time.
              </div>
            ) : searchResults.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#94A3B8]">
                Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <ul className="divide-y divide-[#55666E]/15">
                {searchResults.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-h-[64px] items-center justify-between gap-2 px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSearchLocation(
                          item.bucketId,
                          item.kind === 'folder' ? item.id : item.parentId
                        );
                        onSearchQueryChange('');
                        onTabChange('beranda');
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <FileTypeIcon
                        kind={item.kind}
                        extension={item.extension}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#F8FAFC]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#94A3B8]">
                          {item.locationPath}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenItemSheet(item)}
                      aria-label={`Opsi untuk ${item.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#94A3B8]"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      )}

      {/* Floating Pill Bottom Navigation (1 compact sticky element <= 15% viewport height) */}
      <nav
        aria-label="Navigasi utama mobile"
        className="fixed inset-x-4 bottom-3 z-40 mx-auto max-w-md rounded-full border border-[#55666E]/40 bg-[#141418]/90 p-1.5 shadow-2xl backdrop-blur-md"
      >
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => onTabChange('beranda')}
            className={`flex h-11 items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
              activeTab === 'beranda'
                ? 'bg-[#222B31] text-[#F8FAFC]'
                : 'text-[#94A3B8]'
            }`}
          >
            <Home
              className={`h-4 w-4 ${
                activeTab === 'beranda' ? 'text-[#E22227]' : ''
              }`}
            />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('buckets')}
            className={`flex h-11 items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
              activeTab === 'buckets'
                ? 'bg-[#222B31] text-[#F8FAFC]'
                : 'text-[#94A3B8]'
            }`}
          >
            <Layers
              className={`h-4 w-4 ${
                activeTab === 'buckets' ? 'text-[#E22227]' : ''
              }`}
            />
            <span>Buckets</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('cari')}
            className={`flex h-11 items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
              activeTab === 'cari'
                ? 'bg-[#222B31] text-[#F8FAFC]'
                : 'text-[#94A3B8]'
            }`}
          >
            <Search
              className={`h-4 w-4 ${
                activeTab === 'cari' ? 'text-[#E22227]' : ''
              }`}
            />
            <span>Cari</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
