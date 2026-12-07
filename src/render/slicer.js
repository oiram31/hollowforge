// Découpage automatique des planches sur fond magenta. sliceRGBA est pur (testable sous Node).
import { SHEETS } from '../data/sprites.js';

// 1-2 : fond magenta → transparent, liseré rose atténué. Modifie `px` (Uint8ClampedArray RGBA).
export function keyMagenta(px, w, h, tol = 90) {
  const n = w * h, mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    if (Math.hypot(r - 255, g, b - 255) < tol) { px[i * 4 + 3] = 0; } else mask[i] = 1;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!mask[i]) continue;
    const edge = (x > 0 && !mask[i - 1]) || (x < w - 1 && !mask[i + 1]) || (y > 0 && !mask[i - w]) || (y < h - 1 && !mask[i + w]);
    if (edge) { const g = px[i * 4 + 1]; px[i * 4] = Math.min(px[i * 4], g + 40); px[i * 4 + 2] = Math.min(px[i * 4 + 2], g + 40); }
  }
  return mask;
}

// 3-6 : zones connectées, fusion, tri en lignes, repli sur grille. Retourne { boxes, mode, error }.
export function sliceRGBA(px, w, h, sheet, tol = 90) {
  const mask = keyMagenta(px, w, h, tol);
  const label = new Int32Array(w * h).fill(-1);
  let boxes = [];
  const stack = [];
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || label[s] >= 0) continue;
    const b = { x0: w, y0: h, x1: 0, y1: 0, area: 0 };
    stack.push(s); label[s] = boxes.length;
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      b.area++; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
      if (x > 0 && mask[i - 1] && label[i - 1] < 0) { label[i - 1] = boxes.length; stack.push(i - 1); }
      if (x < w - 1 && mask[i + 1] && label[i + 1] < 0) { label[i + 1] = boxes.length; stack.push(i + 1); }
      if (y > 0 && mask[i - w] && label[i - w] < 0) { label[i - w] = boxes.length; stack.push(i - w); }
      if (y < h - 1 && mask[i + w] && label[i + w] < 0) { label[i + w] = boxes.length; stack.push(i + w); }
    }
    boxes.push(b);
  }
  // poussières de compression (moins de 0,002 % de l'image) : ignorées
  boxes = boxes.filter((b) => b.area >= Math.max(4, w * h * 0.00002));
  // fusion des miettes (< 2 % de l'aire moyenne) avec la zone la plus proche
  const mean = boxes.reduce((a, b) => a + b.area, 0) / Math.max(1, boxes.length);
  const big = boxes.filter((b) => b.area >= mean * 0.02), small = boxes.filter((b) => b.area < mean * 0.02);
  const cx = (b) => (b.x0 + b.x1) / 2, cy = (b) => (b.y0 + b.y1) / 2;
  const merge = (a, b) => { a.x0 = Math.min(a.x0, b.x0); a.y0 = Math.min(a.y0, b.y0); a.x1 = Math.max(a.x1, b.x1); a.y1 = Math.max(a.y1, b.y1); a.area += b.area; };
  for (const s of small) { let best = null, bd = Infinity; for (const b of big) { const d = Math.hypot(cx(b) - cx(s), cy(b) - cy(s)); if (d < bd) { bd = d; best = b; } } if (best) merge(best, s); }
  boxes = big;
  // fusion des boîtes qui se chevauchent
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < boxes.length; i++) for (let j = boxes.length - 1; j > i; j--) {
      const a = boxes[i], b = boxes[j];
      if (a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1) { merge(a, b); boxes.splice(j, 1); changed = true; }
    }
  }
  // tri en lignes puis gauche → droite
  boxes.sort((a, b) => cy(a) - cy(b));
  const rows = [];
  for (const b of boxes) { const r = rows.find((row) => Math.abs(cy(row[0]) - cy(b)) < (row[0].y1 - row[0].y0) / 2); if (r) r.push(b); else rows.push([b]); }
  boxes = rows.flatMap((r) => r.sort((a, b) => cx(a) - cx(b)));
  if (boxes.length === sheet.names.length) return { boxes, mode: 'zones' };
  // repli : découpage en grille
  const cw = w / sheet.cols, ch = h / sheet.rows, grid = [];
  for (let r = 0; r < sheet.rows; r++) for (let c = 0; c < sheet.cols; c++) {
    const b = { x0: Math.floor(c * cw), y0: Math.floor(r * ch), x1: Math.floor((c + 1) * cw) - 1, y1: Math.floor((r + 1) * ch) - 1, area: 0 };
    // resserrer sur le contenu
    let x0 = b.x1, y0 = b.y1, x1 = b.x0, y1 = b.y0;
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (mask[y * w + x]) { b.area++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (b.area) Object.assign(b, { x0, y0, x1, y1 });
    grid.push(b);
  }
  if (grid.every((b) => b.area > 0) && grid.length === sheet.names.length) return { boxes: grid, mode: 'grille', error: `${boxes.length} zones trouvées au lieu de ${sheet.names.length} : découpage en grille utilisé` };
  return { boxes: [], mode: 'échec', error: `${boxes.length} zones trouvées au lieu de ${sheet.names.length}, et la grille ${sheet.cols}×${sheet.rows} ne correspond pas` };
}

// ---------- navigateur : chargement, cache IndexedDB ----------
const DB = 'hollowforge-sprites';
const idb = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('cuts'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbGet = async (k) => { const db = await idb(); return new Promise((res) => { const r = db.transaction('cuts').objectStore('cuts').get(k); r.onsuccess = () => { db.close(); res(r.result); }; r.onerror = () => { db.close(); res(null); }; }); };
const idbPut = async (k, v) => { const db = await idb(); const t = db.transaction('cuts', 'readwrite'); t.objectStore('cuts').put(v, k); t.oncomplete = t.onerror = () => db.close(); };

export async function loadSheet(sheet, base = './assets/sheets/', tol = 90) {
  const resp = await fetch(base + sheet.file, { cache: 'no-cache' }).catch(() => null);
  if (!resp || !resp.ok || resp.status === 204) return { sheet, missing: true, cuts: [] };
  const blob = await resp.blob();
  if (!blob.size) return { sheet, missing: true, cuts: [] };
  const bmp = await createImageBitmap(blob);
  // travail sur une copie réduite (≤ 512 px) : 4 fois plus rapide, assez fin pour la taille d'affichage
  const k = Math.min(1, 512 / Math.max(bmp.width, bmp.height)), W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
  const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = false; x.drawImage(bmp, 0, 0, W, H);
  const img = x.getImageData(0, 0, W, H);
  const key = `${sheet.file}:${blob.size}:${W}`;
  let res = await idbGet(key).catch(() => null);
  if (!res) { res = sliceRGBA(img.data, img.width, img.height, sheet, tol); idbPut(key, { boxes: res.boxes, mode: res.mode, error: res.error }).catch(() => {}); }
  else keyMagenta(img.data, img.width, img.height, tol);
  x.putImageData(img, 0, 0);
  const cuts = res.boxes.map((b, k) => {
    const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(c, b.x0, b.y0, w, h, 0, 0, w, h);
    const white = document.createElement('canvas'); white.width = w; white.height = h;
    const wx = white.getContext('2d'); wx.drawImage(cv, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, w, h);
    return { name: sheet.names[k], canvas: cv, white };
  });
  if (res.error) console.warn(`Planche ${sheet.file} : ${res.error}`);
  return { sheet, cuts, mode: res.mode, error: res.error };
}

export async function loadAllSheets(registry, onProgress = () => {}) {
  for (const [k, sheet] of SHEETS.entries()) {
    onProgress(k / SHEETS.length);
    try { const r = await loadSheet(sheet); for (const cut of r.cuts) registry.set(cut.name, cut); } catch (e) { console.warn('Planche ignorée', sheet.file, e); }
  }
}
