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
