import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  Eye,
  FolderOpen,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Bucket,
  StorageClass,
  StorageItem,
  UserProfile,
} from '../types/storage';
import { resolveFileBlob } from '../utils/firebaseStorageService';
import {
  formatFileSize,
  isPreviewableExtension,
  validateBucketName,
  validateFolderName,
} from '../utils/storageLogic';
import { FileTypeIcon } from './FileTypeIcon';

/* -------------------------------------------------------------------------- */
/* Create Bucket Modal                                                        */
/* -------------------------------------------------------------------------- */

interface CreateBucketModalProps {
  open: boolean;
  existingBucketNames: string[];
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    description: string;
    storageClass: StorageClass;
  }) => void;
}

export const CreateBucketModal: React.FC<CreateBucketModalProps> = ({
  open,
  existingBucketNames,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [storageClass, setStorageClass] = useState<StorageClass>('STANDARD');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setStorageClass('STANDARD');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateBucketName(name, existingBucketNames);
    if (!result.valid) {
      setError(result.error ?? 'Nama bucket tidak valid.');
      return;
    }
    onCreate({
      name: result.normalized,
      description:
        description.trim() || 'Penyimpanan dokumen publik institusi',
      storageClass,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-bucket-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#55666E]/40 bg-[#141418] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2
            id="create-bucket-title"
            className="font-display text-lg font-bold text-[#F8FAFC]"
          >
            Buat Bucket Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal buat bucket"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div>
            <label
              htmlFor="bucket-name-input"
              className="block text-xs font-medium text-[#CBD5E1]"
            >
              Nama Bucket
            </label>
            <input
              id="bucket-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="contoh: bucket-riset-2026"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#55666E]/40 bg-[#09090C] px-3.5 font-mono text-sm text-[#F8FAFC] placeholder-[#55666E] outline-none focus:border-[#E22227]"
            />
            <p className="mt-1.5 text-[11px] text-[#94A3B8]">
              Hanya huruf kecil (a-z), angka (0-9), dan tanda hubung (-).
            </p>
            {error && (
              <p role="alert" className="mt-1.5 text-xs text-[#FCA5A5]">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="bucket-desc-input"
              className="block text-xs font-medium text-[#CBD5E1]"
            >
              Deskripsi Singkat
            </label>
            <input
              id="bucket-desc-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Penyimpanan dokumen penelitian fakultas"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#55666E]/40 bg-[#09090C] px-3.5 text-sm text-[#F8FAFC] placeholder-[#55666E] outline-none focus:border-[#E22227]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#CBD5E1]">
              Kelas Penyimpanan
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              {(['STANDARD', 'NEARLINE'] as StorageClass[]).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setStorageClass(cls)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                    storageClass === cls
                      ? 'border-[#E22227] bg-[#440101]/50 text-[#F8FAFC]'
                      : 'border-[#55666E]/35 bg-[#09090C] text-[#94A3B8] hover:border-[#55666E]/60'
                  }`}
                >
                  <span className="font-mono text-xs font-bold">{cls}</span>
                  <span className="mt-0.5 text-[11px] text-[#94A3B8]">
                    {cls === 'STANDARD'
                      ? 'Akses cepat harian'
                      : 'Arsip jangka panjang'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#55666E]/35 px-4 text-sm font-medium text-[#CBD5E1] hover:bg-white/5"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
            >
              Simpan Bucket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Delete Bucket Confirmation Modal                                           */
/* -------------------------------------------------------------------------- */

interface DeleteBucketModalProps {
  bucket: Bucket | null;
  itemCount: number;
  onClose: () => void;
  onConfirm: (bucket: Bucket) => void;
}

export const DeleteBucketModal: React.FC<DeleteBucketModalProps> = ({
  bucket,
  itemCount,
  onClose,
  onConfirm,
}) => {
  if (!bucket) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-bucket-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E22227]/40 bg-[#141418] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#440101] text-[#E22227]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="delete-bucket-title"
              className="font-display text-base font-bold text-[#F8FAFC]"
            >
              Hapus Bucket?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
              Anda akan menghapus bucket{' '}
              <span className="font-mono font-semibold text-white">
                {bucket.name}
              </span>{' '}
              beserta{' '}
              <span className="font-semibold text-[#FCA5A5]">
                {itemCount} item
              </span>{' '}
              di dalamnya secara permanen dari Cloud Firestore & penyimpanan lokal.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[#55666E]/35 px-4 text-sm font-medium text-[#CBD5E1] hover:bg-white/5"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onConfirm(bucket)}
            className="h-10 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
          >
            Ya, Hapus Bucket
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Create Folder Modal                                                        */
/* -------------------------------------------------------------------------- */

interface CreateFolderModalProps {
  open: boolean;
  targetPathLabel: string;
  existingSiblingNames: string[];
  onClose: () => void;
  onCreate: (folderName: string) => void;
}

export const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  open,
  targetPathLabel,
  existingSiblingNames,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateFolderName(name, existingSiblingNames);
    if (!res.valid) {
      setError(res.error ?? 'Nama folder tidak valid.');
      return;
    }
    onCreate(res.normalized);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#55666E]/40 bg-[#141418] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2
            id="create-folder-title"
            className="font-display text-lg font-bold text-[#F8FAFC]"
          >
            Folder Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal folder baru"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 font-mono text-xs text-[#94A3B8]">
          Lokasi: {targetPathLabel}/
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div>
            <label
              htmlFor="folder-name-input"
              className="block text-xs font-medium text-[#CBD5E1]"
            >
              Nama Folder
            </label>
            <input
              id="folder-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="contoh: Data_Nilai"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#55666E]/40 bg-[#09090C] px-3.5 text-sm text-[#F8FAFC] placeholder-[#55666E] outline-none focus:border-[#E22227]"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs text-[#FCA5A5]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#55666E]/35 px-4 text-sm font-medium text-[#CBD5E1] hover:bg-white/5"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
            >
              Buat Folder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Delete Item Confirmation Modal                                             */
/* -------------------------------------------------------------------------- */

interface DeleteItemModalProps {
  item: StorageItem | null;
  descendantCount: number;
  onClose: () => void;
  onConfirm: (item: StorageItem) => void;
}

export const DeleteItemModal: React.FC<DeleteItemModalProps> = ({
  item,
  descendantCount,
  onClose,
  onConfirm,
}) => {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-item-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E22227]/40 bg-[#141418] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#440101] text-[#E22227]">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="delete-item-title"
              className="font-display text-base font-bold text-[#F8FAFC]"
            >
              Hapus {item.kind === 'folder' ? 'Folder' : 'File'}?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
              Apakah Anda yakin ingin menghapus{' '}
              <span className="font-semibold text-white">{item.name}</span>?
              {item.kind === 'folder' && descendantCount > 1 && (
                <span>
                  {' '}
                  Sebanyak {descendantCount - 1} item di dalamnya juga akan
                  terhapus.
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[#55666E]/35 px-4 text-sm font-medium text-[#CBD5E1] hover:bg-white/5"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onConfirm(item)}
            className="h-10 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
          >
            Hapus
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* File Preview Modal (PDF & JPG)                                             */
/* -------------------------------------------------------------------------- */

interface PreviewModalProps {
  item: StorageItem | null;
  onClose: () => void;
  onDownload: (item: StorageItem) => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  item,
  onClose,
  onDownload,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let activeUrl: string | null = null;
    let cancelled = false;

    if (!item) {
      setObjectUrl(null);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);

    resolveFileBlob(item)
      .then((blob) => {
        if (cancelled) return;
        activeUrl = URL.createObjectURL(blob);
        setObjectUrl(activeUrl);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : 'Gagal memuat pratinjau file.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [item]);

  if (!item) return null;

  const ext = item.extension.toLowerCase();
  const storageLabel =
    item.storageMode === 'indexeddb' ? 'IndexedDB Lokal' : 'Cloud Firestore';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-file-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#55666E]/40 bg-[#141418] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#55666E]/25 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <FileTypeIcon kind="file" extension={item.extension} size="sm" />
            <div className="min-w-0">
              <h2
                id="preview-file-title"
                className="truncate font-display text-sm font-bold text-[#F8FAFC]"
              >
                {item.name}
              </h2>
              <p className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {item.extension.toUpperCase()} · {formatFileSize(item.size)} ·{' '}
                {storageLabel}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onDownload(item)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#C7080C] px-3.5 text-xs font-semibold text-white hover:bg-[#E22227]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#55666E]/35 text-[#CBD5E1] hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-[360px] flex-1 items-center justify-center overflow-auto bg-[#09090C] p-4">
          {loading ? (
            <p className="text-sm text-[#94A3B8]">Memuat pratinjau file...</p>
          ) : loadError ? (
            <p className="max-w-md text-center text-sm text-[#FCA5A5]">
              {loadError}
            </p>
          ) : objectUrl && (ext === 'jpg' || ext === 'jpeg') ? (
            <img
              src={objectUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              className="max-h-[70vh] w-auto rounded-xl border border-[#55666E]/30 object-contain"
            />
          ) : objectUrl && ext === 'pdf' ? (
            <iframe
              src={objectUrl}
              title={`Pratinjau ${item.name}`}
              className="h-[70vh] w-full rounded-xl border border-[#55666E]/30 bg-white"
            />
          ) : (
            <div className="text-center">
              <p className="text-sm text-[#CBD5E1]">
                Pratinjau langsung tersedia untuk format PDF dan JPG.
              </p>
              <button
                type="button"
                onClick={() => onDownload(item)}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
              >
                <Download className="h-4 w-4" />
                <span>Unduh File Asli</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Settings & Account Info Modal                                              */
/* -------------------------------------------------------------------------- */

interface SettingsModalProps {
  open: boolean;
  userProfile: UserProfile;
  bucketCount: number;
  itemCount: number;
  totalBytes: number;
  onClose: () => void;
  onInitializeDefaultBuckets?: () => Promise<void>;
  onLogout: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  userProfile,
  bucketCount,
  itemCount,
  totalBytes,
  onClose,
  onInitializeDefaultBuckets,
  onLogout,
}) => {
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    if (open) {
      setInitializing(false);
    }
  }, [open]);

  if (!open) return null;

  const isAdmin = userProfile.role === 'admin';

  const handleInitBuckets = async () => {
    if (!onInitializeDefaultBuckets) return;
    setInitializing(true);
    try {
      await onInitializeDefaultBuckets();
      onClose();
    } finally {
      setInitializing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#55666E]/40 bg-[#141418] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2
            id="settings-modal-title"
            className="font-display text-lg font-bold text-[#F8FAFC]"
          >
            Informasi Penyimpanan & Akun
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[#55666E]/30 bg-[#09090C] p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#94A3B8]">Pengguna</span>
            <span className="truncate font-medium text-[#F8FAFC]">
              {userProfile.email}
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Role RBAC</span>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                isAdmin
                  ? 'border-[#E22227]/60 bg-[#440101]/70 text-[#FCA5A5]'
                  : 'border-[#55666E]/55 bg-[#222B31]/80 text-[#CBD5E1]'
              }`}
            >
              {isAdmin ? 'Admin' : 'Mahasiswa'}
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Mesin Penyimpanan</span>
            <span className="font-mono font-medium text-[#F8FAFC]">
              Firestore + Hybrid IndexedDB
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#94A3B8]">Jumlah Bucket</span>
            <span className="font-mono font-medium text-[#F8FAFC]">
              {bucketCount} bucket
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#94A3B8]">Total Objek Tersimpan</span>
            <span className="font-mono font-medium text-[#F8FAFC]">
              {itemCount} item ({formatFileSize(totalBytes)})
            </span>
          </div>
        </div>

        {isAdmin && bucketCount === 0 && onInitializeDefaultBuckets && (
          <div className="mt-4 border-t border-[#55666E]/25 pt-4">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Inisialisasi Bucket Standar
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Buat 5 bucket default institusi pendidikan (akademik, dosen,
              materi, administrasi, dan arsip).
            </p>
            <button
              type="button"
              onClick={handleInitBuckets}
              disabled={initializing}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227] disabled:opacity-50"
            >
              <Database className="h-4 w-4" />
              <span>
                {initializing ? 'Menginisialisasi...' : 'Buat 5 Bucket Awal'}
              </span>
            </button>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-[#55666E]/25 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E22227]/45 bg-[#440101]/40 px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#440101]/70"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[#55666E]/35 px-4 text-sm font-medium text-[#CBD5E1] hover:bg-white/5"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Mobile Bottom Sheet Menu                                                   */
/* -------------------------------------------------------------------------- */

interface MobileItemSheetProps {
  item: StorageItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onOpenFolder: (folderId: string) => void;
  onPreview: (item: StorageItem) => void;
  onDownload: (item: StorageItem) => void;
  onDelete: (item: StorageItem) => void;
}

export const MobileItemSheet: React.FC<MobileItemSheetProps> = ({
  item,
  isAdmin,
  onClose,
  onOpenFolder,
  onPreview,
  onDownload,
  onDelete,
}) => {
  if (!item) return null;

  const canPreview =
    item.kind === 'file' && isPreviewableExtension(item.extension);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-sm md:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-sheet-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-3xl border-t border-[#55666E]/40 bg-[#141418] px-4 pt-3 pb-7 shadow-2xl"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#55666E]/60" />

        <div className="flex items-center gap-3 border-b border-[#55666E]/20 pb-4">
          <FileTypeIcon
            kind={item.kind}
            extension={item.extension}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <h3
              id="mobile-sheet-title"
              className="truncate font-display text-base font-bold text-[#F8FAFC]"
            >
              {item.name}
            </h3>
            <p className="mt-0.5 font-mono text-xs text-[#94A3B8] tabular-nums">
              {item.kind === 'folder'
                ? 'Folder'
                : `${item.extension.toUpperCase()} · ${formatFileSize(item.size)}`}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {item.kind === 'folder' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFolder(item.id);
              }}
              className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#55666E]/30 bg-[#222B31]/55 px-4 text-sm font-medium text-[#F8FAFC]"
            >
              <FolderOpen className="h-4.5 w-4.5 text-[#E22227]" />
              <span>Buka Folder</span>
            </button>
          ) : (
            <>
              {canPreview && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onPreview(item);
                  }}
                  className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#55666E]/30 bg-[#222B31]/55 px-4 text-sm font-medium text-[#F8FAFC]"
                >
                  <Eye className="h-4.5 w-4.5 text-[#E22227]" />
                  <span>Pratinjau</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDownload(item);
                }}
                className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#55666E]/30 bg-[#222B31]/55 px-4 text-sm font-medium text-[#F8FAFC]"
              >
                <Download className="h-4.5 w-4.5 text-[#CBD5E1]" />
                <span>Unduh</span>
              </button>
            </>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(item);
              }}
              className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#E22227]/35 bg-[#440101]/40 px-4 text-sm font-medium text-[#FCA5A5]"
            >
              <Trash2 className="h-4.5 w-4.5 text-[#E22227]" />
              <span>Hapus</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="mt-1 flex min-h-[48px] items-center justify-center rounded-xl border border-[#55666E]/25 bg-transparent text-sm font-medium text-[#94A3B8]"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
};
