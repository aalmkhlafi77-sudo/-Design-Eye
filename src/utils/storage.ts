import { CustomCanvasPreset, SavedProjectRecord } from '../types/studio';
import { STORAGE_KEY } from './studioMath';

const DB_NAME = 'GlassStudioProDB';
const DB_VERSION = 2;
const ACTIVE_STORE = 'projects';
const LIBRARY_STORE = 'library';
const PRESETS_STORE = 'presets';

const LS_LIBRARY_KEY = 'glass_studio_library_fallback_v1';
const LS_PRESETS_KEY = 'glass_studio_presets_fallback_v1';

function openStudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ACTIVE_STORE)) {
        db.createObjectStore(ACTIVE_STORE);
      }
      if (!db.objectStoreNames.contains(LIBRARY_STORE)) {
        db.createObjectStore(LIBRARY_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(PRESETS_STORE)) {
        db.createObjectStore(PRESETS_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

export async function saveProjectToStorage(jsonStr: string): Promise<void> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ACTIVE_STORE, 'readwrite');
      tx.objectStore(ACTIVE_STORE).put(jsonStr, STORAGE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable
  }
  try {
    localStorage.setItem(STORAGE_KEY, jsonStr);
  } catch {
    // Quota exceeded
  }
}

export async function loadProjectFromStorage(): Promise<string | null> {
  try {
    const db = await openStudioDB();
    const res = await new Promise<string | null>((resolve) => {
      const tx = db.transaction(ACTIVE_STORE, 'readonly');
      const req = tx.objectStore(ACTIVE_STORE).get(STORAGE_KEY);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    });
    if (res) return res;
  } catch {
    // Fallback
  }
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function listSavedProjects(): Promise<SavedProjectRecord[]> {
  try {
    const db = await openStudioDB();
    const rows = await new Promise<SavedProjectRecord[]>((resolve) => {
      const tx = db.transaction(LIBRARY_STORE, 'readonly');
      const req = tx.objectStore(LIBRARY_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
    if (rows.length > 0) {
      return rows.sort((a, b) => b.updatedAt - a.updatedAt);
    }
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(LS_LIBRARY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProjectRecord[];
      return parsed.sort((a, b) => b.updatedAt - a.updatedAt);
    }
  } catch {
    // Ignore
  }
  return [];
}

export async function saveNamedProject(record: SavedProjectRecord): Promise<void> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(LIBRARY_STORE, 'readwrite');
      tx.objectStore(LIBRARY_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return;
  } catch {
    // Fallback
  }
  try {
    const existing = await listSavedProjects();
    const updated = [record, ...existing.filter((p) => p.id !== record.id)];
    localStorage.setItem(LS_LIBRARY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export async function deleteNamedProject(id: string): Promise<void> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(LIBRARY_STORE, 'readwrite');
      tx.objectStore(LIBRARY_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(LS_LIBRARY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProjectRecord[];
      localStorage.setItem(LS_LIBRARY_KEY, JSON.stringify(parsed.filter((p) => p.id !== id)));
    }
  } catch {
    // Ignore
  }
}

export async function listCustomPresets(): Promise<CustomCanvasPreset[]> {
  try {
    const db = await openStudioDB();
    const rows = await new Promise<CustomCanvasPreset[]>((resolve) => {
      const tx = db.transaction(PRESETS_STORE, 'readonly');
      const req = tx.objectStore(PRESETS_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
    if (rows.length > 0) return rows;
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(LS_PRESETS_KEY);
    if (raw) return JSON.parse(raw) as CustomCanvasPreset[];
  } catch {
    // Ignore
  }
  return [];
}

export async function saveCustomPreset(preset: CustomCanvasPreset): Promise<void> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PRESETS_STORE, 'readwrite');
      tx.objectStore(PRESETS_STORE).put(preset);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return;
  } catch {
    // Fallback
  }
  try {
    const existing = await listCustomPresets();
    const updated = [...existing.filter((p) => p.id !== preset.id), preset];
    localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export async function deleteCustomPreset(id: string): Promise<void> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PRESETS_STORE, 'readwrite');
      tx.objectStore(PRESETS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(LS_PRESETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CustomCanvasPreset[];
      localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(parsed.filter((p) => p.id !== id)));
    }
  } catch {
    // Ignore
  }
}
