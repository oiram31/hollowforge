// Registre des sprites découpés (rempli par slicer.js). Sans image : sprite() renvoie false → formes provisoires.
export const SPRITES = new Map(); // nom → { canvas }

export function sprite(ctx, name, x, y, size, flash = false, flip = false) {
  const s = SPRITES.get(name);
  if (!s) return false;
  const c = s.canvas, k = size / Math.max(c.width, c.height);
  const w = c.width * k, h = c.height * k;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(flash && s.white ? s.white : c, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

// Image d'un dessin découpé, utilisable dans les menus HTML (mise en cache).
const urls = new Map();
export function spriteURL(name) {
  if (urls.has(name)) return urls.get(name);
  const s = SPRITES.get(name);
  if (!s) return null;
  const u = s.canvas.toDataURL(); urls.set(name, u); return u;
}
// <img> si le dessin existe, sinon le texte de repli
export const ico = (name, alt = '', cls = 'ico') => { const u = spriteURL(name); return u ? `<img class="${cls}" src="${u}" alt="">` : alt; };
export const itemIco = (it) => ico('item_' + it.base, '', 'ico-item');
