// Save with version + migrations and a backup slot. `storage` is localStorage-like (injectable for tests).
export const SAVE_KEY = 'hollowforge.save';
export const SAVE_VERSION = 2;

const migrations = {
  // v1 had flat `gold` instead of `res.gold`
  1: (s) => { s.res = s.res || { gold: s.gold || 0 }; delete s.gold; s.version = 2; return s; },
};

export function migrate(s) {
  while (s.version < SAVE_VERSION) s = migrations[s.version](s);
  return s;
}

export function writeSave(storage, state) {
  const prev = storage.getItem(SAVE_KEY);
  if (prev) storage.setItem(SAVE_KEY + '.prev', prev);
  storage.setItem(SAVE_KEY, JSON.stringify({ ...state, version: SAVE_VERSION }));
}

export function readSave(storage) {
  for (const key of [SAVE_KEY, SAVE_KEY + '.prev']) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const s = JSON.parse(raw);
      if (typeof s !== 'object' || !s.version) continue;
      return migrate(s);
    } catch { /* corrupted slot: try backup */ }
  }
  return null;
}

export const exportSave = (state) => btoa(unescape(encodeURIComponent(JSON.stringify(state))));
export const importSave = (text) => migrate(JSON.parse(decodeURIComponent(escape(atob(text.trim())))));
