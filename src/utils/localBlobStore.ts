const DB_NAME = 'bucket-storage-hybrid-blobs';
const DB_VERSION = 1;
const BLOB_STORE = 'blobs';

function openBlobDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        db.createObjectStore(BLOB_STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Gagal membuka database IndexedDB.'));
  });
}

export async function saveLocalBlob(fileId: string, blob: Blob): Promise<void> {
  const db = await openBlobDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    tx.objectStore(BLOB_STORE).put(blob, fileId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Gagal menyimpan blob file ke IndexedDB.'));
    };
  });
}

export async function loadLocalBlob(fileId: string): Promise<Blob | null> {
  const db = await openBlobDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readonly');
    const req = tx.objectStore(BLOB_STORE).get(fileId);
    req.onsuccess = () => {
      const result = req.result;
      resolve(result instanceof Blob ? result : null);
    };
    req.onerror = () =>
      reject(req.error ?? new Error('Gagal membaca blob file dari IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteLocalBlobs(fileIds: string[]): Promise<void> {
  if (fileIds.length === 0) return;
  if (typeof indexedDB === 'undefined') return;

  const db = await openBlobDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    const store = tx.objectStore(BLOB_STORE);
    for (const id of fileIds) {
      store.delete(id);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Gagal menghapus blob dari IndexedDB.'));
    };
  });
}
