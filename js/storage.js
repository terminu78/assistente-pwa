// IndexedDB mínimo (guarda configurações e imagens como Blob, sem base64).
const DB_NAME = 'assistente-db';
const STORE = 'kv';
let dbPromise;

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const get = (k) => run('readonly', (s) => s.get(k));
export const set = (k, v) => run('readwrite', (s) => s.put(v, k));
export const del = (k) => run('readwrite', (s) => s.delete(k));
export const clearAll = () => run('readwrite', (s) => s.clear());

// Pede ao navegador para não apagar os dados (Safari limpa sites não usados).
export async function persist() {
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch { /* opcional */ }
}
