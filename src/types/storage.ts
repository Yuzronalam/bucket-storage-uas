export type StorageClass = 'STANDARD' | 'NEARLINE';

export type AllowedFileExt = 'pdf' | 'docx' | 'xlsx' | 'jpg';

export type SearchScope = 'this-bucket' | 'all-buckets';

export type MobileTab = 'beranda' | 'buckets' | 'cari';

export type UserRole = 'admin' | 'mahasiswa';

export type FileStorageMode = 'firestore' | 'indexeddb';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  role: UserRole;
  createdAt: number;
}

export interface Bucket {
  id: string;
  name: string;
  description: string;
  storageClass: StorageClass;
  createdAt: number;
  createdBy?: string;
}

export interface StorageItem {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  kind: 'folder' | 'file';
  size: number;
  mimeType: string;
  extension: string;
  status: 'Tersimpan';
  storageMode?: FileStorageMode;
  storagePath?: string;
  downloadUrl?: string;
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface SearchResultItem extends StorageItem {
  locationPath: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
