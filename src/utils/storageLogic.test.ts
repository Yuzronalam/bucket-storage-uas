import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFolderBreadcrumbs,
  buildStoragePath,
  canPerformAdminMutation,
  collectDescendantItemIds,
  computeBucketSizes,
  dataUrlToBlob,
  determineFileStorageMode,
  FIRESTORE_INLINE_THRESHOLD_BYTES,
  formatFileSize,
  formatHeroStorageSplit,
  getFolderPathSegments,
  getRecommendedFoldersForBucket,
  MAX_FILE_SIZE_BYTES,
  searchStorageItems,
  validateBucketName,
  validateFolderName,
  validateUploadFile,
} from './storageLogic';
import { determineInitialRole } from '../config/admin';
import type { Bucket, StorageItem } from '../types/storage';

test('validateBucketName enforces lowercase, digits, hyphens and uniqueness', () => {
  const existing = ['bucket-akademik', 'bucket-dosen'];

  assert.equal(validateBucketName('bucket-riset-2026', existing).valid, true);
  assert.equal(validateBucketName('BucketAkademik', existing).valid, false);
  assert.equal(validateBucketName('bucket akademik', existing).valid, false);
  assert.equal(validateBucketName('-bucket', existing).valid, false);
  assert.equal(validateBucketName('bucket-', existing).valid, false);
  assert.equal(validateBucketName('bu', existing).valid, false);
  assert.equal(validateBucketName('bucket--test', existing).valid, false);
  assert.equal(validateBucketName('bucket-akademik', existing).valid, false);
});

test('validateFolderName prevents empty, illegal chars, and sibling duplicates', () => {
  const siblings = ['Data_Mahasiswa', 'Transkrip_Nilai'];

  assert.equal(validateFolderName('Data_Nilai', siblings).valid, true);
  assert.equal(validateFolderName('', siblings).valid, false);
  assert.equal(validateFolderName('data_mahasiswa', siblings).valid, false);
  assert.equal(validateFolderName('Folder/Sub', siblings).valid, false);
});

test('validateUploadFile accepts only PDF, DOCX, XLSX, and JPG/JPEG', () => {
  assert.deepEqual(
    validateUploadFile({ name: 'Silabus.PDF', size: 1024 }).extension,
    'pdf'
  );
  assert.deepEqual(
    validateUploadFile({ name: 'Modul.docx', size: 2048 }).extension,
    'docx'
  );
  assert.deepEqual(
    validateUploadFile({ name: 'Nilai.xlsx', size: 2048 }).extension,
    'xlsx'
  );
  assert.deepEqual(
    validateUploadFile({ name: 'Foto.jpeg', size: 2048 }).extension,
    'jpg'
  );

  assert.equal(validateUploadFile({ name: 'script.exe', size: 100 }).valid, false);
  assert.equal(validateUploadFile({ name: 'image.png', size: 100 }).valid, false);
  assert.equal(validateUploadFile({ name: 'notes.txt', size: 100 }).valid, false);
  assert.equal(
    validateUploadFile({ name: 'TerlaluBesar.pdf', size: MAX_FILE_SIZE_BYTES + 1 }).valid,
    false
  );
  assert.equal(
    validateUploadFile({ name: 'BatasMaks.pdf', size: MAX_FILE_SIZE_BYTES }).valid,
    true
  );
});

test('formatHeroStorageSplit splits integer and decimal unit cleanly', () => {
  const tenMb = 10.25 * 1024 * 1024;
  assert.deepEqual(formatHeroStorageSplit(tenMb), {
    integerPart: '10',
    decimalAndUnit: '.25 MB',
    full: '10.25 MB',
  });

  assert.deepEqual(formatHeroStorageSplit(0), {
    integerPart: '0',
    decimalAndUnit: '.00 MB',
    full: '0.00 MB',
  });

  assert.equal(formatFileSize(1536), '1.5 KB');
});

test('buildFolderBreadcrumbs and searchStorageItems resolve nested paths accurately', () => {
  const items: StorageItem[] = [
    {
      id: 'f1',
      bucketId: 'bucket-akademik',
      parentId: null,
      name: 'Data_Mahasiswa',
      kind: 'folder',
      size: 0,
      mimeType: '',
      extension: '',
      status: 'Tersimpan',
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'f2',
      bucketId: 'bucket-akademik',
      parentId: 'f1',
      name: 'Angkatan_2026',
      kind: 'folder',
      size: 0,
      mimeType: '',
      extension: '',
      status: 'Tersimpan',
      createdAt: 2,
      updatedAt: 2,
    },
    {
      id: 'file1',
      bucketId: 'bucket-dosen',
      parentId: null,
      name: 'Jadwal_Mahasiswa_Bimbingan.pdf',
      kind: 'file',
      size: 4096,
      mimeType: 'application/pdf',
      extension: 'pdf',
      status: 'Tersimpan',
      createdAt: 3,
      updatedAt: 3,
    },
  ];

  const crumbs = buildFolderBreadcrumbs(items, 'bucket-akademik', 'f2');
  assert.deepEqual(
    crumbs.map((c) => c.name),
    ['bucket-akademik', 'Data_Mahasiswa', 'Angkatan_2026']
  );

  assert.deepEqual(
    getFolderPathSegments(items, 'bucket-akademik', 'f2'),
    ['Data_Mahasiswa', 'Angkatan_2026']
  );

  assert.equal(
    buildStoragePath('bucket-akademik', ['Data_Mahasiswa', 'Angkatan_2026'], 'KRS.pdf'),
    'buckets/bucket-akademik/Data_Mahasiswa/Angkatan_2026/KRS.pdf'
  );
  assert.equal(
    buildStoragePath('bucket-akademik', [], 'Kalender.jpg'),
    'buckets/bucket-akademik/Kalender.jpg'
  );

  const localResults = searchStorageItems(
    items,
    'Mahasiswa',
    'this-bucket',
    'bucket-akademik'
  );
  assert.equal(localResults.length, 1);
  assert.equal(localResults[0].locationPath, 'bucket-akademik/');

  const allResults = searchStorageItems(
    items,
    'Mahasiswa',
    'all-buckets',
    'bucket-akademik'
  );
  assert.equal(allResults.length, 2);
  assert.equal(allResults[1].locationPath, 'bucket-dosen/');
});

test('collectDescendantItemIds, computeBucketSizes, and recommended folders work together', () => {
  const buckets: Bucket[] = [
    {
      id: 'bucket-akademik',
      name: 'bucket-akademik',
      description: 'Penyimpanan data mahasiswa',
      storageClass: 'STANDARD',
      createdAt: 1,
    },
  ];

  const items: StorageItem[] = [
    {
      id: 'f1',
      bucketId: 'bucket-akademik',
      parentId: null,
      name: 'Data_Mahasiswa',
      kind: 'folder',
      size: 0,
      mimeType: '',
      extension: '',
      status: 'Tersimpan',
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'file1',
      bucketId: 'bucket-akademik',
      parentId: 'f1',
      name: 'KRS.pdf',
      kind: 'file',
      size: 2048,
      mimeType: 'application/pdf',
      extension: 'pdf',
      status: 'Tersimpan',
      createdAt: 2,
      updatedAt: 2,
    },
  ];

  assert.deepEqual(collectDescendantItemIds(items, 'f1'), ['f1', 'file1']);
  assert.deepEqual(computeBucketSizes(buckets, items)['bucket-akademik'], {
    totalBytes: 2048,
    fileCount: 1,
    folderCount: 1,
  });

  assert.deepEqual(
    getRecommendedFoldersForBucket('bucket-akademik', ['Data_Mahasiswa']),
    ['Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai']
  );
});

test('RBAC role detection and mutation guard enforce admin vs mahasiswa permissions', () => {
  assert.equal(
    determineInitialRole('AgustoYuzron002@gmail.com', ['agustoyuzron002@gmail.com']),
    'admin'
  );
  assert.equal(
    determineInitialRole('mahasiswa@kampus.ac.id', ['agustoyuzron002@gmail.com']),
    'mahasiswa'
  );
  assert.equal(determineInitialRole(null, ['agustoyuzron002@gmail.com']), 'mahasiswa');

  assert.equal(canPerformAdminMutation('admin'), true);
  assert.equal(canPerformAdminMutation('mahasiswa'), false);
  assert.equal(canPerformAdminMutation(null), false);
});

test('Hybrid storage routing chooses firestore <= 700 KB and indexeddb > 700 KB, and dataUrlToBlob decodes cleanly', async () => {
  assert.equal(determineFileStorageMode(0), 'firestore');
  assert.equal(
    determineFileStorageMode(FIRESTORE_INLINE_THRESHOLD_BYTES),
    'firestore'
  );
  assert.equal(
    determineFileStorageMode(FIRESTORE_INLINE_THRESHOLD_BYTES + 1),
    'indexeddb'
  );

  const sampleText = 'Halo Kampus Hybrid Storage!';
  const b64 = Buffer.from(sampleText, 'utf8').toString('base64');
  const blob = dataUrlToBlob(`data:application/pdf;base64,${b64}`);
  assert.equal(blob.type, 'application/pdf');
  assert.equal(await blob.text(), sampleText);
});
