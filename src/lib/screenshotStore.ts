export interface StoredScreenshot {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  createdAt: number;
}

export interface SerializedScreenshot {
  id: string;
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  createdAt: number;
}

const DB_NAME = 'smash-karts-gp-db';
const DB_VERSION = 1;
const STORE_NAME = 'screenshots';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveScreenshot(record: StoredScreenshot): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save screenshot'));
    };
  });
}

export async function getScreenshot(id: string): Promise<StoredScreenshot | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredScreenshot | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to load screenshot'));
    };
  });
}

export async function deleteScreenshot(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete screenshot'));
    };
  });
}

export async function clearAllScreenshots(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to clear screenshots'));
    };
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to serialize blob'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function exportScreenshotsForIds(
  ids: string[],
): Promise<SerializedScreenshot[]> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  const results: SerializedScreenshot[] = [];
  for (const id of uniqueIds) {
    const rec = await getScreenshot(id);
    if (!rec) continue;
    const dataUrl = await blobToDataUrl(rec.blob);
    results.push({
      id: rec.id,
      dataUrl,
      mimeType: rec.mimeType,
      width: rec.width,
      height: rec.height,
      createdAt: rec.createdAt,
    });
  }
  return results;
}

export async function importSerializedScreenshots(
  items: SerializedScreenshot[],
): Promise<void> {
  await clearAllScreenshots();
  for (const item of items) {
    const blob = await dataUrlToBlob(item.dataUrl);
    await saveScreenshot({
      id: item.id,
      blob,
      mimeType: item.mimeType || blob.type || 'image/webp',
      width: item.width || 1200,
      height: item.height || 675,
      createdAt: item.createdAt || Date.now(),
    });
  }
}
