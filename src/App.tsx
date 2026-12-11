import { onAuthStateChanged } from 'firebase/auth';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { DesktopWorkspace } from './components/DesktopWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileWorkspace } from './components/MobileWorkspace';
import {
  CreateBucketModal,
  CreateFolderModal,
  DeleteBucketModal,
  DeleteItemModal,
  MobileItemSheet,
  PreviewModal,
  SettingsModal,
} from './components/StorageModals';
import { ToastContainer } from './components/ToastContainer';
import { auth, testConnection } from './lib/firebase';
import type {
  Bucket,
  MobileTab,
  SearchScope,
  StorageClass,
  StorageItem,
  ToastMessage,
  UserProfile,
} from './types/storage';
import {
  createBucketRecord,
  createFolderRecords,
  deleteBucketAndChildren,
  deleteStorageItems,
  downloadCloudFile,
  ensureUserProfile,
  seedInitialBucketsIfEmpty,
  signInWithGoogle,
  signOutUser,
  subscribeBuckets,
  subscribeFiles,
  subscribeFolders,
  uploadFileToCloud,
} from './utils/firebaseStorageService';
import {
  buildFolderBreadcrumbs,
  canPerformAdminMutation,
  collectDescendantItemIds,
  computeBucketSizes,
  getFolderPathSegments,
  getRecommendedFoldersForBucket,
  listItemsInFolder,
  searchStorageItems,
  validateUploadFile,
} from './utils/storageLogic';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function BucketStorageApp() {
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [folderItems, setFolderItems] = useState<StorageItem[]>([]);
  const [fileItems, setFileItems] = useState<StorageItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeBucketId, setActiveBucketId] = useState<string>('');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('beranda');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<SearchScope>('this-bucket');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Modals & sheets
  const [createBucketOpen, setCreateBucketOpen] = useState(false);
  const [bucketToDelete, setBucketToDelete] = useState<Bucket | null>(null);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<StorageItem | null>(null);
  const [previewItem, setPreviewItem] = useState<StorageItem | null>(null);
  const [mobileSheetItem, setMobileSheetItem] = useState<StorageItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const desktopSearchRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo(
    () => [...folderItems, ...fileItems],
    [folderItems, fileItems]
  );

  const isAdmin = canPerformAdminMutation(userProfile?.role);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Verify Firestore connection once on mount & listen for Firebase Auth changes
  useEffect(() => {
    testConnection().catch(() => {
      // Logged internally in testConnection
    });

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        setUserProfile(null);
        setBuckets([]);
        setFolderItems([]);
        setFileItems([]);
        setActiveBucketId('');
        setCurrentFolderId(null);
        setDataLoading(false);
        setDataError(null);
        setAuthReady(true);
        return;
      }

      setDataLoading(true);
      setAuthError(null);
      setDataError(null);

      try {
        const profile = await ensureUserProfile(firebaseUser);
        if (!active) return;
        setUserProfile(profile);
        setAuthReady(true);

        if (profile.role === 'admin') {
          try {
            const seeded = await seedInitialBucketsIfEmpty(
              profile.uid,
              profile.role
            );
            if (seeded && active) {
              addToast(
                'success',
                '5 Bucket awal diinisialisasi',
                'Bucket akademik, dosen, materi, administrasi, dan arsip siap digunakan.'
              );
            }
          } catch (seedErr) {
            console.warn('Bucket seed check skipped:', seedErr);
          }
        }
      } catch (err) {
        if (!active) return;
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat profil pengguna dari Firestore.'
        );
        setUserProfile(null);
        setDataLoading(false);
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [addToast]);

  // Subscribe to Firestore collections only once authenticated & profile is resolved
  useEffect(() => {
    if (!authReady || !userProfile) return;

    setDataLoading(true);
    let bucketsLoaded = false;
    let foldersLoaded = false;
    let filesLoaded = false;

    const markLoadedIfReady = () => {
      if (bucketsLoaded && foldersLoaded && filesLoaded) {
        setDataLoading(false);
      }
    };

    const handleSubError = (err: Error) => {
      setDataError(
        err.message || 'Gagal menyinkronkan data dari Cloud Firestore.'
      );
      setDataLoading(false);
    };

    const unsubBuckets = subscribeBuckets((nextBuckets) => {
      bucketsLoaded = true;
      setBuckets(nextBuckets);
      setActiveBucketId((prev) => {
        if (prev && nextBuckets.some((b) => b.id === prev)) return prev;
        return nextBuckets[0]?.id ?? '';
      });
      markLoadedIfReady();
    }, handleSubError);

    const unsubFolders = subscribeFolders((nextFolders) => {
      foldersLoaded = true;
      setFolderItems(nextFolders);
      markLoadedIfReady();
    }, handleSubError);

    const unsubFiles = subscribeFiles((nextFiles) => {
      filesLoaded = true;
      setFileItems(nextFiles);
      markLoadedIfReady();
    }, handleSubError);

    return () => {
      unsubBuckets();
      unsubFolders();
      unsubFiles();
    };
  }, [authReady, userProfile]);

  // Escape closes active dialog/sheet
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setCreateBucketOpen(false);
      setBucketToDelete(null);
      setCreateFolderOpen(false);
      setItemToDelete(null);
      setPreviewItem(null);
      setMobileSheetItem(null);
      setSettingsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const activeBucket = useMemo(
    () => buckets.find((b) => b.id === activeBucketId) ?? buckets[0] ?? null,
    [buckets, activeBucketId]
  );

  const bucketStats = useMemo(
    () => computeBucketSizes(buckets, items),
    [buckets, items]
  );

  const totalBytes = useMemo(
    () =>
      items.reduce(
        (acc, item) => (item.kind === 'file' ? acc + item.size : acc),
        0
      ),
    [items]
  );

  const breadcrumbs = useMemo(() => {
    if (!activeBucket) return [];
    return buildFolderBreadcrumbs(items, activeBucket.id, currentFolderId);
  }, [items, activeBucket, currentFolderId]);

  const currentItems = useMemo(() => {
    if (!activeBucket) return [];
    return listItemsInFolder(items, activeBucket.id, currentFolderId);
  }, [items, activeBucket, currentFolderId]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchStorageItems(
      items,
      searchQuery,
      searchScope,
      activeBucket?.id ?? ''
    );
  }, [items, searchQuery, searchScope, activeBucket]);

  const handleSignIn = async () => {
    setAuthError(null);
    await signInWithGoogle();
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      setSearchQuery('');
      setCreateBucketOpen(false);
      setBucketToDelete(null);
      setCreateFolderOpen(false);
      setItemToDelete(null);
      setPreviewItem(null);
      setMobileSheetItem(null);
      setSettingsOpen(false);
      addToast('info', 'Berhasil keluar', 'Sesi akun Google Anda telah ditutup.');
    } catch {
      addToast('error', 'Gagal keluar dari akun.');
    }
  };

  const handleSelectBucket = (bucketId: string) => {
    setActiveBucketId(bucketId);
    setCurrentFolderId(null);
  };

  const handleCycleBucket = (direction: 'prev' | 'next') => {
    if (buckets.length <= 1 || !activeBucket) return;
    const idx = buckets.findIndex((b) => b.id === activeBucket.id);
    const nextIdx =
      direction === 'next'
        ? (idx + 1) % buckets.length
        : (idx - 1 + buckets.length) % buckets.length;
    handleSelectBucket(buckets[nextIdx].id);
  };

  const handleOpenSearchLocation = (bucketId: string, parentId: string | null) => {
    setActiveBucketId(bucketId);
    setCurrentFolderId(parentId);
    setSearchQuery('');
  };

  const handleCreateBucket = async (payload: {
    name: string;
    description: string;
    storageClass: StorageClass;
  }) => {
    if (!userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast('error', 'Akses ditolak', 'Hanya admin yang dapat membuat bucket.');
      return;
    }

    try {
      await createBucketRecord(payload, userProfile.uid, userProfile.role);
      setActiveBucketId(payload.name);
      setCurrentFolderId(null);
      setCreateBucketOpen(false);
      addToast(
        'success',
        'Bucket berhasil dibuat',
        `${payload.name} (${payload.storageClass}) tersimpan di Firestore.`
      );
    } catch (err) {
      addToast(
        'error',
        'Gagal membuat bucket',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleDeleteBucket = async (bucket: Bucket) => {
    if (!userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast('error', 'Akses ditolak', 'Hanya admin yang dapat menghapus bucket.');
      return;
    }

    try {
      await deleteBucketAndChildren(bucket.id, items, userProfile.role);
      if (activeBucket?.id === bucket.id) {
        const remaining = buckets.filter((b) => b.id !== bucket.id);
        setActiveBucketId(remaining[0]?.id ?? '');
        setCurrentFolderId(null);
      }
      setBucketToDelete(null);
      addToast(
        'info',
        'Bucket dihapus',
        `${bucket.name} beserta isinya telah dihapus dari cloud.`
      );
    } catch (err) {
      addToast(
        'error',
        'Gagal menghapus bucket',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleCreateFolder = async (folderName: string) => {
    if (!activeBucket || !userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast('error', 'Akses ditolak', 'Hanya admin yang dapat membuat folder.');
      return;
    }

    const parentSegments = getFolderPathSegments(
      items,
      activeBucket.id,
      currentFolderId
    );
    const fullPath = [...parentSegments, folderName].join('/');

    try {
      await createFolderRecords(
        [
          {
            id: makeId('folder'),
            bucketId: activeBucket.id,
            parentId: currentFolderId,
            name: folderName,
            path: fullPath,
          },
        ],
        userProfile.uid,
        userProfile.role
      );
      setCreateFolderOpen(false);
      addToast('success', 'Folder dibuat', `Folder "${folderName}" tersimpan.`);
    } catch (err) {
      addToast(
        'error',
        'Gagal menyimpan folder baru',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleCreateRecommendedFolders = async () => {
    if (!activeBucket || !userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast(
        'error',
        'Akses ditolak',
        'Hanya admin yang dapat membuat folder rekomendasi.'
      );
      return;
    }

    const existingRootNames = items
      .filter(
        (i) =>
          i.bucketId === activeBucket.id &&
          i.parentId === null &&
          i.kind === 'folder'
      )
      .map((i) => i.name);

    const missing = getRecommendedFoldersForBucket(
      activeBucket.id,
      existingRootNames
    );

    if (missing.length === 0) {
      addToast(
        'info',
        'Folder rekomendasi sudah lengkap',
        `Semua folder rekomendasi di ${activeBucket.name} sudah tersedia.`
      );
      return;
    }

    const records = missing.map((name, idx) => ({
      id: makeId(`rec-${idx}`),
      bucketId: activeBucket.id,
      parentId: null,
      name,
      path: name,
    }));

    try {
      await createFolderRecords(records, userProfile.uid, userProfile.role);
      setCurrentFolderId(null);
      addToast(
        'success',
        `${records.length} folder rekomendasi dibuat`,
        missing.join(', ')
      );
    } catch (err) {
      addToast(
        'error',
        'Gagal membuat folder rekomendasi',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast('error', 'Akses ditolak', 'Hanya admin yang dapat mengunggah file.');
      return;
    }
    if (!activeBucket) {
      addToast('error', 'Tidak ada bucket aktif.');
      return;
    }

    const files = Array.from(fileList);
    if (files.length === 0) return;

    const siblingNames = new Set(
      items
        .filter(
          (i) =>
            i.bucketId === activeBucket.id && i.parentId === currentFolderId
        )
        .map((i) => i.name.toLowerCase())
    );

    const folderPathSegments = getFolderPathSegments(
      items,
      activeBucket.id,
      currentFolderId
    );

    setIsUploading(true);
    let successCount = 0;

    try {
      for (const file of files) {
        const validation = validateUploadFile(file);
        if (
          !validation.valid ||
          !validation.extension ||
          !validation.normalizedMime
        ) {
          addToast('error', `Gagal mengunggah ${file.name}`, validation.error);
          continue;
        }

        let finalName = file.name;
        if (siblingNames.has(finalName.toLowerCase())) {
          const dotIdx = finalName.lastIndexOf('.');
          const base = dotIdx > 0 ? finalName.slice(0, dotIdx) : finalName;
          const ext = dotIdx > 0 ? finalName.slice(dotIdx) : '';
          let counter = 1;
          while (siblingNames.has(`${base}_${counter}${ext}`.toLowerCase())) {
            counter += 1;
          }
          finalName = `${base}_${counter}${ext}`;
        }
        siblingNames.add(finalName.toLowerCase());

        try {
          await uploadFileToCloud({
            file,
            fileId: makeId('file'),
            bucketId: activeBucket.id,
            folderId: currentFolderId,
            folderPathSegments,
            finalName,
            extension: validation.extension,
            mimeType: validation.normalizedMime,
            uid: userProfile.uid,
            role: userProfile.role,
          });
          successCount += 1;
        } catch (err) {
          addToast(
            'error',
            `Gagal mengunggah ${file.name}`,
            err instanceof Error ? err.message : undefined
          );
        }
      }

      if (successCount > 0) {
        addToast(
          'success',
          `${successCount} file berhasil diunggah`,
          `Tersimpan di ${breadcrumbs.map((b) => b.name).join('/')}/`
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadItem = async (item: StorageItem) => {
    try {
      await downloadCloudFile(item);
      addToast('success', 'Mengunduh file', item.name);
    } catch (err) {
      addToast(
        'error',
        `Gagal mengunduh ${item.name}`,
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleConfirmDeleteItem = async (item: StorageItem) => {
    if (!userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast('error', 'Akses ditolak', 'Hanya admin yang dapat menghapus item.');
      return;
    }

    try {
      const deletedIds = await deleteStorageItems(
        item,
        items,
        userProfile.role
      );
      if (currentFolderId && deletedIds.includes(currentFolderId)) {
        setCurrentFolderId(null);
      }
      setItemToDelete(null);
      addToast('info', 'Item dihapus', `"${item.name}" berhasil dihapus.`);
    } catch (err) {
      addToast(
        'error',
        `Gagal menghapus "${item.name}"`,
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleInitializeDefaultBuckets = async () => {
    if (!userProfile || !canPerformAdminMutation(userProfile.role)) {
      addToast('error', 'Akses ditolak.');
      return;
    }
    try {
      const created = await seedInitialBucketsIfEmpty(
        userProfile.uid,
        userProfile.role
      );
      if (created) {
        addToast('success', '5 Bucket awal berhasil dibuat');
      } else {
        addToast('info', 'Bucket sudah tersedia di Firestore.');
      }
    } catch (err) {
      addToast(
        'error',
        'Gagal menginisialisasi bucket awal',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const triggerFileInput = () => {
    if (!isAdmin || !activeBucket || isUploading) return;
    fileInputRef.current?.click();
  };

  if (!authReady) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#09090C] p-6 text-[#F8FAFC]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_75%_65%_at_50%_-10%,rgba(108,1,2,0.52)_0%,rgba(68,1,1,0.28)_42%,rgba(9,9,12,0)_80%)]"
        />
        <div className="relative z-10 rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 px-6 py-5 text-center backdrop-blur-md">
          <p className="font-display text-sm font-semibold text-[#F8FAFC]">
            Memeriksa Sesi Autentikasi...
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Menghubungkan Firebase Auth & Cloud Firestore
          </p>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <>
        <AuthGate onSignIn={handleSignIn} externalError={authError} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const activePathLabel = breadcrumbs.map((b) => b.name).join('/');
  const existingSiblingNames = currentItems.map((i) => i.name);
  const deleteItemDescendantCount = itemToDelete
    ? itemToDelete.kind === 'folder'
      ? collectDescendantItemIds(items, itemToDelete.id).length
      : 1
    : 0;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#09090C] text-[#F8FAFC]">
      {/* Obsidian Crimson Radial Top Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_75%_65%_at_50%_-10%,rgba(108,1,2,0.52)_0%,rgba(68,1,1,0.28)_42%,rgba(9,9,12,0)_80%)]"
      />

      {/* Hidden shared multi-file input (Admin only) */}
      {isAdmin && (
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.jpg,.jpeg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/jpeg"
          aria-label="Pilih file untuk diunggah"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleUploadFiles(e.target.files);
            }
            e.target.value = '';
          }}
        />
      )}

      <div className="relative z-10">
        {dataLoading ? (
          <div className="flex min-h-screen items-center justify-center p-6">
            <div className="rounded-2xl border border-[#55666E]/30 bg-[#141418]/90 px-6 py-5 text-center backdrop-blur-md">
              <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                Memuat Bucket Storage...
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Menyinkronkan metadata Cloud Firestore
              </p>
            </div>
          </div>
        ) : dataError ? (
          <div className="flex min-h-screen items-center justify-center p-6">
            <div className="max-w-md rounded-2xl border border-[#E22227]/40 bg-[#141418] p-6 text-center">
              <h1 className="font-display text-lg font-bold text-[#F8FAFC]">
                Koneksi Firestore Bermasalah
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                {dataError}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 h-10 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white hover:bg-[#E22227]"
              >
                Keluar & Coba Lagi
              </button>
            </div>
          </div>
        ) : (
          <>
            <DesktopWorkspace
              userProfile={userProfile}
              buckets={buckets}
              activeBucket={activeBucket}
              bucketStats={bucketStats}
              totalBytes={totalBytes}
              breadcrumbs={breadcrumbs}
              currentItems={currentItems}
              searchQuery={searchQuery}
              searchScope={searchScope}
              searchResults={searchResults}
              isDraggingOver={isDraggingOver}
              isUploading={isUploading}
              searchInputRef={desktopSearchRef}
              onSelectBucket={handleSelectBucket}
              onNavigateFolder={setCurrentFolderId}
              onOpenSearchLocation={handleOpenSearchLocation}
              onSearchQueryChange={setSearchQuery}
              onSearchScopeChange={setSearchScope}
              onTriggerUpload={triggerFileInput}
              onFilesDropped={handleUploadFiles}
              onDragStateChange={setIsDraggingOver}
              onOpenCreateBucket={() => isAdmin && setCreateBucketOpen(true)}
              onOpenDeleteBucket={() =>
                isAdmin && activeBucket && setBucketToDelete(activeBucket)
              }
              onOpenCreateFolder={() => isAdmin && setCreateFolderOpen(true)}
              onCreateRecommendedFolders={handleCreateRecommendedFolders}
              onPreviewItem={setPreviewItem}
              onDownloadItem={handleDownloadItem}
              onRequestDeleteItem={(item) => isAdmin && setItemToDelete(item)}
              onOpenSettings={() => setSettingsOpen(true)}
              onLogout={handleLogout}
            />

            <MobileWorkspace
              userProfile={userProfile}
              buckets={buckets}
              activeBucket={activeBucket}
              bucketStats={bucketStats}
              totalBytes={totalBytes}
              breadcrumbs={breadcrumbs}
              currentItems={currentItems}
              activeTab={mobileTab}
              searchQuery={searchQuery}
              searchScope={searchScope}
              searchResults={searchResults}
              isUploading={isUploading}
              onTabChange={setMobileTab}
              onSelectBucket={handleSelectBucket}
              onCycleBucket={handleCycleBucket}
              onNavigateFolder={setCurrentFolderId}
              onOpenSearchLocation={handleOpenSearchLocation}
              onSearchQueryChange={setSearchQuery}
              onSearchScopeChange={setSearchScope}
              onTriggerUpload={triggerFileInput}
              onOpenCreateFolder={() => isAdmin && setCreateFolderOpen(true)}
              onOpenCreateBucket={() => isAdmin && setCreateBucketOpen(true)}
              onOpenDeleteBucket={(bucket) =>
                isAdmin && setBucketToDelete(bucket)
              }
              onCreateRecommendedFolders={handleCreateRecommendedFolders}
              onOpenItemSheet={setMobileSheetItem}
              onPreviewItem={setPreviewItem}
              onDownloadItem={handleDownloadItem}
              onOpenSettings={() => setSettingsOpen(true)}
              onLogout={handleLogout}
            />
          </>
        )}
      </div>

      {/* Modals & Bottom Sheet */}
      {isAdmin && (
        <>
          <CreateBucketModal
            open={createBucketOpen}
            existingBucketNames={buckets.map((b) => b.name)}
            onClose={() => setCreateBucketOpen(false)}
            onCreate={handleCreateBucket}
          />

          <DeleteBucketModal
            bucket={bucketToDelete}
            itemCount={
              bucketToDelete
                ? items.filter((i) => i.bucketId === bucketToDelete.id).length
                : 0
            }
            onClose={() => setBucketToDelete(null)}
            onConfirm={handleDeleteBucket}
          />

          <CreateFolderModal
            open={createFolderOpen}
            targetPathLabel={activePathLabel}
            existingSiblingNames={existingSiblingNames}
            onClose={() => setCreateFolderOpen(false)}
            onCreate={handleCreateFolder}
          />

          <DeleteItemModal
            item={itemToDelete}
            descendantCount={deleteItemDescendantCount}
            onClose={() => setItemToDelete(null)}
            onConfirm={handleConfirmDeleteItem}
          />
        </>
      )}

      <PreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={handleDownloadItem}
      />

      <SettingsModal
        open={settingsOpen}
        userProfile={userProfile}
        bucketCount={buckets.length}
        itemCount={items.length}
        totalBytes={totalBytes}
        onClose={() => setSettingsOpen(false)}
        onInitializeDefaultBuckets={
          isAdmin ? handleInitializeDefaultBuckets : undefined
        }
        onLogout={handleLogout}
      />

      <MobileItemSheet
        item={mobileSheetItem}
        isAdmin={isAdmin}
        onClose={() => setMobileSheetItem(null)}
        onOpenFolder={(folderId) => setCurrentFolderId(folderId)}
        onPreview={setPreviewItem}
        onDownload={handleDownloadItem}
        onDelete={(item) => isAdmin && setItemToDelete(item)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BucketStorageApp />
    </ErrorBoundary>
  );
}
