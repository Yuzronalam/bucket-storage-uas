import type {
  AllowedFileExt,
  Bucket,
  FileStorageMode,
  SearchResultItem,
  SearchScope,
  StorageItem,
} from '../types/storage';

export const INITIAL_BUCKETS: Omit<Bucket, 'createdAt'>[] = [
  {
    id: 'bucket-akademik',
    name: 'bucket-akademik',
    description: 'Penyimpanan data mahasiswa',
    storageClass: 'STANDARD',
  },
  {
    id: 'bucket-dosen',
    name: 'bucket-dosen',
    description: 'Penyimpanan data dosen',
    storageClass: 'STANDARD',
  },
  {
    id: 'bucket-materi',
    name: 'bucket-materi',
    description: 'Penyimpanan materi perkuliahan',
    storageClass: 'STANDARD',
  },
  {
    id: 'bucket-administrasi',
    name: 'bucket-administrasi',
    description: 'Dokumen administrasi',
    storageClass: 'STANDARD',
  },
  {
    id: 'bucket-arsip',
    name: 'bucket-arsip',
    description: 'Penyimpanan arsip akademik',
    storageClass: 'NEARLINE',
  },
];

export const RECOMMENDED_FOLDERS_BY_BUCKET: Record<string, string[]> = {
  'bucket-akademik': [
    'Data_Mahasiswa',
    'Data_Nilai',
    'Kartu_Rencana_Studi',
    'Transkrip_Nilai',
  ],
  'bucket-dosen': ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  'bucket-materi': ['Modul_Kuliah', 'Silabus', 'Slide_Presentasi'],
  'bucket-administrasi': ['Surat_Keputusan', 'Jadwal_Ujian', 'Kalender_Akademik'],
  'bucket-arsip': ['Arsip_2024', 'Arsip_2025', 'Dokumen_Akreditasi'],
};

const DEFAULT_RECOMMENDED_FOLDERS = ['Dokumen_Utama', 'Lampiran', 'Arsip'];

export const ALLOWED_EXTENSIONS: Record<
  string,
  { ext: AllowedFileExt; mime: string }
> = {
  pdf: { ext: 'pdf', mime: 'application/pdf' },
  docx: {
    ext: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  xlsx: {
    ext: 'xlsx',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  jpg: { ext: 'jpg', mime: 'image/jpeg' },
  jpeg: { ext: 'jpg', mime: 'image/jpeg' },
};

export const FIRESTORE_INLINE_THRESHOLD_BYTES = 700 * 1024; // 700 KB
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB per file

export function validateBucketName(
  rawName: string,
  existingNames: string[]
): { valid: boolean; normalized: string; error?: string } {
  const name = rawName.trim();

  if (!name) {
    return { valid: false, normalized: name, error: 'Nama bucket tidak boleh kosong.' };
  }
  if (name.length < 3 || name.length > 63) {
    return {
      valid: false,
      normalized: name,
      error: 'Nama bucket harus terdiri dari 3 hingga 63 karakter.',
    };
  }
  if (/[A-Z]/.test(name)) {
    return {
      valid: false,
      normalized: name,
      error: 'Nama bucket hanya boleh menggunakan huruf kecil, angka, dan tanda hubung (-).',
    };
  }
  if (!/^[a-z0-9-]+$/.test(name)) {
    return {
      valid: false,
      normalized: name,
      error: 'Gunakan hanya huruf kecil (a-z), angka (0-9), dan tanda hubung (-).',
    };
  }
  if (name.startsWith('-') || name.endsWith('-')) {
    return {
      valid: false,
      normalized: name,
      error: 'Nama bucket tidak boleh diawali atau diakhiri dengan tanda hubung (-).',
    };
  }
  if (name.includes('--')) {
    return {
      valid: false,
      normalized: name,
      error: 'Nama bucket tidak boleh mengandung dua tanda hubung berturut-turut (--).',
    };
  }
  if (existingNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return {
      valid: false,
      normalized: name,
      error: `Bucket "${name}" sudah ada. Gunakan nama lain.`,
    };
  }

  return { valid: true, normalized: name };
}

export function validateFolderName(
  rawName: string,
  existingSiblingNames: string[]
): { valid: boolean; normalized: string; error?: string } {
  const name = rawName.trim();

  if (!name) {
    return { valid: false, normalized: name, error: 'Nama folder tidak boleh kosong.' };
  }
  if (name.length > 80) {
    return {
      valid: false,
      normalized: name,
      error: 'Nama folder maksimal 80 karakter.',
    };
  }
  if (/[\\/:*?"<>|]/.test(name) || name === '.' || name === '..') {
    return {
      valid: false,
      normalized: name,
      error: 'Nama folder tidak boleh mengandung karakter / \\ : * ? " < > |.',
    };
  }
  if (existingSiblingNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return {
      valid: false,
      normalized: name,
      error: `Item bernama "${name}" sudah ada di lokasi ini.`,
    };
  }

  return { valid: true, normalized: name };
}

export function validateUploadFile(file: {
  name: string;
  size: number;
  type?: string;
}): {
  valid: boolean;
  extension?: AllowedFileExt;
  normalizedMime?: string;
  error?: string;
} {
  const parts = file.name.trim().split('.');
  const rawExt = parts.length > 1 ? parts.pop()!.toLowerCase() : '';
  const match = ALLOWED_EXTENSIONS[rawExt];

  if (!match) {
    return {
      valid: false,
      error: `Format ".${rawExt || 'tidak dikenal'}" ditolak. Hanya file PDF, DOCX, XLSX, dan JPG yang didukung.`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Ukuran file "${file.name}" melebihi batas 25 MB.`,
    };
  }

  return {
    valid: true,
    extension: match.ext,
    normalizedMime: match.mime,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatHeroStorageSplit(bytes: number): {
  integerPart: string;
  decimalAndUnit: string;
  full: string;
} {
  const safeBytes = Math.max(0, bytes);
  const mb = safeBytes / (1024 * 1024);

  if (mb >= 1024) {
    const gb = mb / 1024;
    const formatted = gb.toFixed(2);
    const [intPart, decPart] = formatted.split('.');
    return {
      integerPart: intPart,
      decimalAndUnit: `.${decPart} GB`,
      full: `${formatted} GB`,
    };
  }

  const formatted = mb.toFixed(2);
  const [intPart, decPart] = formatted.split('.');
  return {
    integerPart: intPart,
    decimalAndUnit: `.${decPart} MB`,
    full: `${formatted} MB`,
  };
}

export function buildFolderBreadcrumbs(
  items: StorageItem[],
  bucketId: string,
  currentFolderId: string | null
): Array<{ id: string | null; name: string }> {
  const trail: Array<{ id: string | null; name: string }> = [
    { id: null, name: bucketId },
  ];

  if (!currentFolderId) return trail;

  const byId = new Map(items.map((item) => [item.id, item]));
  const chain: Array<{ id: string; name: string }> = [];
  const visited = new Set<string>();

  let cursor: string | null = currentFolderId;
  while (cursor && !visited.has(cursor)) {
    visited.add(cursor);
    const folder = byId.get(cursor);
    if (!folder || folder.bucketId !== bucketId) break;
    chain.unshift({ id: folder.id, name: folder.name });
    cursor = folder.parentId;
  }

  return [...trail, ...chain];
}

export function getItemParentPath(items: StorageItem[], item: StorageItem): string {
  const breadcrumbs = buildFolderBreadcrumbs(items, item.bucketId, item.parentId);
  return `${breadcrumbs.map((b) => b.name).join('/')}/`;
}

export function getRecommendedFoldersForBucket(
  bucketId: string,
  existingFolderNamesInRoot: string[]
): string[] {
  const template =
    RECOMMENDED_FOLDERS_BY_BUCKET[bucketId] ?? DEFAULT_RECOMMENDED_FOLDERS;
  const existingSet = new Set(existingFolderNamesInRoot.map((n) => n.toLowerCase()));
  return template.filter((folderName) => !existingSet.has(folderName.toLowerCase()));
}

export function listItemsInFolder(
  items: StorageItem[],
  bucketId: string,
  parentId: string | null
): StorageItem[] {
  return items
    .filter((item) => item.bucketId === bucketId && item.parentId === parentId)
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
    });
}

export function searchStorageItems(
  items: StorageItem[],
  rawQuery: string,
  scope: SearchScope,
  activeBucketId: string
): SearchResultItem[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  return items
    .filter((item) => {
      if (scope === 'this-bucket' && item.bucketId !== activeBucketId) {
        return false;
      }
      return item.name.toLowerCase().includes(q);
    })
    .map((item) => ({
      ...item,
      locationPath: getItemParentPath(items, item),
    }))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
    });
}

export function collectDescendantItemIds(
  items: StorageItem[],
  rootFolderId: string
): string[] {
  const result: string[] = [rootFolderId];
  const queue: string[] = [rootFolderId];
  const visited = new Set<string>([rootFolderId]);

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const item of items) {
      if (item.parentId === currentId && !visited.has(item.id)) {
        visited.add(item.id);
        result.push(item.id);
        if (item.kind === 'folder') {
          queue.push(item.id);
        }
      }
    }
  }

  return result;
}

export function computeBucketSizes(
  buckets: Bucket[],
  items: StorageItem[]
): Record<string, { totalBytes: number; fileCount: number; folderCount: number }> {
  const stats: Record<
    string,
    { totalBytes: number; fileCount: number; folderCount: number }
  > = {};

  for (const bucket of buckets) {
    stats[bucket.id] = { totalBytes: 0, fileCount: 0, folderCount: 0 };
  }

  for (const item of items) {
    const bucketStat = stats[item.bucketId];
    if (!bucketStat) continue;
    if (item.kind === 'file') {
      bucketStat.totalBytes += item.size;
      bucketStat.fileCount += 1;
    } else {
      bucketStat.folderCount += 1;
    }
  }

  return stats;
}

export function isPreviewableExtension(extension: string): boolean {
  const ext = extension.toLowerCase();
  return ext === 'pdf' || ext === 'jpg' || ext === 'jpeg';
}

export function buildStoragePath(
  bucketId: string,
  folderPathSegments: string[],
  fileName: string
): string {
  const cleanSegments = folderPathSegments
    .map((seg) => seg.trim())
    .filter(Boolean);
  if (cleanSegments.length === 0) {
    return `buckets/${bucketId}/${fileName}`;
  }
  return `buckets/${bucketId}/${cleanSegments.join('/')}/${fileName}`;
}

export function getFolderPathSegments(
  items: StorageItem[],
  bucketId: string,
  folderId: string | null
): string[] {
  if (!folderId) return [];
  const crumbs = buildFolderBreadcrumbs(items, bucketId, folderId);
  return crumbs.slice(1).map((c) => c.name);
}

export function canPerformAdminMutation(role: string | null | undefined): boolean {
  return role === 'admin';
}

export function determineFileStorageMode(sizeBytes: number): FileStorageMode {
  return sizeBytes <= FIRESTORE_INLINE_THRESHOLD_BYTES
    ? 'firestore'
    : 'indexeddb';
}

export function fileToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal mengonversi file menjadi Data URL.'));
      }
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('Gagal membaca file sebagai Data URL.'));
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(
  dataUrl: string,
  fallbackMime = 'application/octet-stream'
): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Format Data URL tidak valid.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  const mimeMatch = /^data:([^;,]+)/i.exec(header);
  const mime = mimeMatch ? mimeMatch[1] : fallbackMime;
  const isBase64 = /;base64$/i.test(header);

  if (!isBase64) {
    return new Blob([decodeURIComponent(payload)], { type: mime });
  }

  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

