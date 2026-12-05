// localStorage(키트 데이터) + IndexedDB(사진) 저장소
import { validateImport, normalizeStep } from './logic.js';

const KEY = 'hangar.v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { kits: [], tools: {}, active: null };
    const s = JSON.parse(raw);
    (s.kits || []).forEach((k) => k.steps.forEach((st) => normalizeStep(st)));
    return { kits: s.kits || [], tools: s.tools || {}, active: s.active || null };
  } catch {
    return { kits: [], tools: {}, active: null };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportState(state) {
  const blob = new Blob([JSON.stringify({ app: 'hangar', version: 1, exportedAt: new Date().toISOString(), kits: state.kits, tools: state.tools }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `hangar-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importFile(file) {
  const data = validateImport(JSON.parse(await file.text()));
  return { kits: data.kits, tools: data.tools || {}, active: null };
}

// ---------- 사진 (IndexedDB) ----------
const DB = 'hangar-photos';
let dbp;
function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('photos');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction('photos', mode);
    const r = fn(t.objectStore('photos'));
    t.oncomplete = () => resolve(r?.result);
    t.onerror = () => reject(t.error);
  });
}

export async function resizeImage(file, max = 1280) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
}

export const putPhoto = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const getPhoto = (id) => tx('readonly', (s) => s.get(id));
export const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id));

const urlCache = new Map();
export async function photoURL(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const blob = await getPhoto(id).catch(() => null);
  if (!blob) return '';
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}
