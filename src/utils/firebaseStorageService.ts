import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { determineInitialRole } from '../config/admin';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  AllowedFileExt,
  Bucket,
  FileStorageMode,
  StorageClass,
  StorageItem,
  UserProfile,
  UserRole,
} from '../types/storage';
import {
  deleteLocalBlobs,
  loadLocalBlob,
  saveLocalBlob,
} from './localBlobStore';
import {
  buildStoragePath,
  canPerformAdminMutation,
  collectDescendantItemIds,
  dataUrlToBlob,
  determineFileStorageMode,
  fileToDataUrl,
  INITIAL_BUCKETS,
} from './storageLogic';

function toEpochMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === 'number') return value;
  return Date.now();
}

function assertAdminRole(
  role: UserRole | null | undefined,
  actionName: string
): void {
  if (!canPerformAdminMutation(role)) {
    throw new Error(`Akses ditolak: hanya Admin yang dapat ${actionName}.`);
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const userPath = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const displayName = (
    firebaseUser.displayName?.trim() ||
    firebaseUser.email?.split('@')[0] ||
    'Pengguna Kampus'
  ).slice(0, 120);
  const email = (firebaseUser.email ?? '').trim();
  const photoURL = (firebaseUser.photoURL ?? '').slice(0, 1000);

  if (snap.exists()) {
    const data = snap.data();
    const roleFromFirestore: UserRole =
      data.role === 'admin' ? 'admin' : 'mahasiswa';

    if (
      (displayName && data.name !== displayName) ||
      (photoURL && data.photoURL !== photoURL)
    ) {
      try {
        await updateDoc(userRef, {
          name: displayName,
          photoURL,
        });
      } catch {
        // Non-fatal profile sync error
      }
    }

    return {
      uid: String(data.uid || firebaseUser.uid),
      name: String(data.name || displayName),
      email: String(data.email || email),
      photoURL: String(data.photoURL ?? photoURL),
      role: roleFromFirestore,
      createdAt: toEpochMs(data.createdAt),
    };
  }

  const initialRole = determineInitialRole(email);
  try {
    await setDoc(userRef, {
      uid: firebaseUser.uid,
      name: displayName,
      email,
      photoURL,
      role: initialRole,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    uid: firebaseUser.uid,
    name: displayName,
    email,
    photoURL,
    role: initialRole,
    createdAt: Date.now(),
  };
}

export async function seedInitialBucketsIfEmpty(
  uid: string,
  role: UserRole
): Promise<boolean> {
  assertAdminRole(role, 'menginisialisasi bucket awal');

  const bucketsQuery = query(collection(db, 'buckets'), limit(1));
  let existingSnap;
  try {
    existingSnap = await getDocs(bucketsQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'buckets');
  }

  if (!existingSnap.empty) {
    return false;
  }

  const batch = writeBatch(db);
  for (const bucket of INITIAL_BUCKETS) {
    const bucketRef = doc(db, 'buckets', bucket.id);
    batch.set(bucketRef, {
      id: bucket.id,
      name: bucket.name,
      description: bucket.description,
      storageClass: bucket.storageClass,
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
  }

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'buckets');
  }
}

export function subscribeBuckets(
  onData: (buckets: Bucket[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'buckets'),
    orderBy('createdAt', 'asc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Bucket[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: String(data.id || docSnap.id),
          name: String(data.name || docSnap.id),
          description: String(data.description || ''),
          storageClass:
            data.storageClass === 'NEARLINE' ? 'NEARLINE' : 'STANDARD',
          createdAt: toEpochMs(data.createdAt),
          createdBy: data.createdBy ? String(data.createdBy) : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'buckets');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeFolders(
  onData: (folders: StorageItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'folders'), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: StorageItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdAt = toEpochMs(data.createdAt);
        return {
          id: String(data.id || docSnap.id),
          bucketId: String(data.bucketId || ''),
          parentId: data.parentId ? String(data.parentId) : null,
          name: String(data.name || ''),
          kind: 'folder',
          size: 0,
          mimeType: '',
          extension: '',
          status: 'Tersimpan',
          storagePath: data.path ? String(data.path) : undefined,
          createdAt,
          updatedAt: createdAt,
          createdBy: data.createdBy ? String(data.createdBy) : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'folders');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeFiles(
  onData: (files: StorageItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'files'), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: StorageItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const mode: FileStorageMode =
          data.storageMode === 'indexeddb' ? 'indexeddb' : 'firestore';
        return {
          id: String(data.id || docSnap.id),
          bucketId: String(data.bucketId || ''),
          parentId: data.folderId ? String(data.folderId) : null,
          name: String(data.name || ''),
          kind: 'file',
          size: typeof data.size === 'number' ? data.size : 0,
          mimeType: String(data.mimeType || ''),
          extension: String(data.extension || ''),
          status: 'Tersimpan',
          storageMode: mode,
          storagePath: data.storagePath ? String(data.storagePath) : undefined,
          downloadUrl: data.downloadUrl ? String(data.downloadUrl) : undefined,
          createdAt: toEpochMs(data.createdAt),
          updatedAt: toEpochMs(data.updatedAt),
          createdBy: data.uploadedBy ? String(data.uploadedBy) : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'files');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createBucketRecord(
  payload: {
    name: string;
    description: string;
    storageClass: StorageClass;
  },
  uid: string,
  role: UserRole
): Promise<void> {
  assertAdminRole(role, 'membuat bucket baru');

  const bucketPath = `buckets/${payload.name}`;
  try {
    await setDoc(doc(db, 'buckets', payload.name), {
      id: payload.name,
      name: payload.name,
      description: payload.description.slice(0, 200),
      storageClass: payload.storageClass,
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, bucketPath);
  }
}

export async function deleteBucketAndChildren(
  bucketId: string,
  allItems: StorageItem[],
  role: UserRole
): Promise<void> {
  assertAdminRole(role, 'menghapus bucket');

  const bucketItems = allItems.filter((item) => item.bucketId === bucketId);
  const localFileIds = bucketItems
    .filter((item) => item.kind === 'file')
    .map((item) => item.id);

  try {
    await deleteLocalBlobs(localFileIds);
  } catch (err) {
    console.warn('IndexedDB cleanup warning:', err);
  }

  const docRefs = [
    ...bucketItems.flatMap((item) => {
      if (item.kind === 'folder') {
        return [doc(db, 'folders', item.id)];
      }
      if (item.storageMode === 'indexeddb') {
        return [doc(db, 'files', item.id)];
      }
      return [doc(db, 'files', item.id), doc(db, 'file_contents', item.id)];
    }),
    doc(db, 'buckets', bucketId),
  ];

  for (let i = 0; i < docRefs.length; i += 400) {
    const batch = writeBatch(db);
    for (const refItem of docRefs.slice(i, i + 400)) {
      batch.delete(refItem);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `buckets/${bucketId}`);
    }
  }
}

export async function createFolderRecords(
  folders: Array<{
    id: string;
    bucketId: string;
    parentId: string | null;
    name: string;
    path: string;
  }>,
  uid: string,
  role: UserRole
): Promise<void> {
  assertAdminRole(role, 'membuat folder baru');
  if (folders.length === 0) return;

  const batch = writeBatch(db);
  for (const folder of folders) {
    batch.set(doc(db, 'folders', folder.id), {
      id: folder.id,
      bucketId: folder.bucketId,
      parentId: folder.parentId,
      name: folder.name.slice(0, 80),
      path: folder.path.slice(0, 500),
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'folders');
  }
}

export async function uploadFileToCloud(params: {
  file: File;
  fileId: string;
  bucketId: string;
  folderId: string | null;
  folderPathSegments: string[];
  finalName: string;
  extension: AllowedFileExt;
  mimeType: string;
  uid: string;
  role: UserRole;
}): Promise<FileStorageMode> {
  assertAdminRole(params.role, 'mengunggah file');

  const storageMode = determineFileStorageMode(params.file.size);
  const storagePath = buildStoragePath(
    params.bucketId,
    params.folderPathSegments,
    params.finalName
  ).slice(0, 600);

  if (storageMode === 'firestore') {
    const dataUrl = await fileToDataUrl(params.file);
    if (dataUrl.length > 1000000) {
      throw new Error(
        `Ukuran Data URL "${params.finalName}" melebihi batas dokumen Firestore.`
      );
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'file_contents', params.fileId), {
      id: params.fileId,
      fileId: params.fileId,
      bucketId: params.bucketId,
      mimeType: params.mimeType.slice(0, 150),
      dataUrl,
      createdAt: serverTimestamp(),
      uploadedBy: params.uid,
    });
    batch.set(doc(db, 'files', params.fileId), {
      id: params.fileId,
      bucketId: params.bucketId,
      folderId: params.folderId,
      name: params.finalName.slice(0, 180),
      size: params.file.size,
      mimeType: params.mimeType.slice(0, 150),
      extension: params.extension,
      storageMode: 'firestore',
      storagePath,
      status: 'Tersimpan',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      uploadedBy: params.uid,
    });

    try {
      await batch.commit();
      return 'firestore';
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `files/${params.fileId}`);
    }
  }

  // > 700 KB: save binary Blob locally in IndexedDB, metadata in Firestore
  await saveLocalBlob(params.fileId, params.file);

  const filePath = `files/${params.fileId}`;
  try {
    await setDoc(doc(db, 'files', params.fileId), {
      id: params.fileId,
      bucketId: params.bucketId,
      folderId: params.folderId,
      name: params.finalName.slice(0, 180),
      size: params.file.size,
      mimeType: params.mimeType.slice(0, 150),
      extension: params.extension,
      storageMode: 'indexeddb',
      storagePath,
      status: 'Tersimpan',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      uploadedBy: params.uid,
    });
    return 'indexeddb';
  } catch (error) {
    try {
      await deleteLocalBlobs([params.fileId]);
    } catch {
      // ignore local rollback failure
    }
    handleFirestoreError(error, OperationType.CREATE, filePath);
  }
}

export async function resolveFileBlob(item: StorageItem): Promise<Blob> {
  if (item.storageMode === 'indexeddb') {
    const localBlob = await loadLocalBlob(item.id);
    if (!localBlob) {
      throw new Error(
        'File > 700 KB tersimpan di IndexedDB browser lokal pengunggah dan tidak ditemukan di perangkat ini.'
      );
    }
    return localBlob;
  }

  const contentPath = `file_contents/${item.id}`;
  let snap;
  try {
    snap = await getDoc(doc(db, 'file_contents', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, contentPath);
  }

  if (snap.exists()) {
    const data = snap.data();
    if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:')) {
      return dataUrlToBlob(
        data.dataUrl,
        item.mimeType || 'application/octet-stream'
      );
    }
  }

  // Graceful fallback to IndexedDB if present locally
  const localFallback = await loadLocalBlob(item.id).catch(() => null);
  if (localFallback) return localFallback;

  throw new Error('Konten file tidak ditemukan di Cloud Firestore.');
}

export async function deleteStorageItems(
  targetItem: StorageItem,
  allItems: StorageItem[],
  role: UserRole
): Promise<string[]> {
  assertAdminRole(role, 'menghapus item');

  const idsToDelete =
    targetItem.kind === 'folder'
      ? collectDescendantItemIds(allItems, targetItem.id)
      : [targetItem.id];
  const deleteSet = new Set(idsToDelete);
  const itemsToDelete = allItems.filter((item) => deleteSet.has(item.id));

  const fileIdsToDelete = itemsToDelete
    .filter((item) => item.kind === 'file')
    .map((item) => item.id);

  try {
    await deleteLocalBlobs(fileIdsToDelete);
  } catch (err) {
    console.warn('IndexedDB delete warning:', err);
  }

  const docRefs = itemsToDelete.flatMap((item) => {
    if (item.kind === 'folder') {
      return [doc(db, 'folders', item.id)];
    }
    if (item.storageMode === 'indexeddb') {
      return [doc(db, 'files', item.id)];
    }
    return [doc(db, 'files', item.id), doc(db, 'file_contents', item.id)];
  });

  for (let i = 0; i < docRefs.length; i += 400) {
    const batch = writeBatch(db);
    for (const refItem of docRefs.slice(i, i + 400)) {
      batch.delete(refItem);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `${targetItem.kind === 'folder' ? 'folders' : 'files'}/${targetItem.id}`
      );
    }
  }

  return idsToDelete;
}

export async function downloadCloudFile(item: StorageItem): Promise<void> {
  const blob = await resolveFileBlob(item);
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = item.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}
