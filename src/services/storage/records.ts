import { useEffect, useState } from 'react';
import type { VehicleRecord } from '../analytics/records';

const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open('velocity', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('records', { keyPath: 'key' });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('records', mode);
      const req = work(tx.objectStore('records'));
      tx.oncomplete = () => resolve(req?.result as T);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export const putRecords = (r: VehicleRecord[]) => run('readwrite', s => { r.forEach(v => s.put(v)); });
export const clearRecords = () => run('readwrite', s => s.clear());

export function useRecords() {
  const [records, setRecords] = useState<VehicleRecord[]>([]);
  const [error, setError] = useState('');
  const reload = () => run<VehicleRecord[]>('readonly', s => s.getAll())
    .then(setRecords, () => setError('Saved records can’t be read in this browser.'));
  useEffect(() => { reload(); }, []);
  const latest = records.reduce((a, r) => Math.max(a, r.session), 0);
  return { records, latest, error, reload };
}
