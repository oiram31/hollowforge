// Habillage facultatif des menus par images (assets/sheets/ui_*.png). Sans image : style par défaut.
import { keyMagenta } from '../render/slicer.js';

async function load(file) {
  const r = await fetch('./assets/sheets/' + file, { cache: 'no-cache' }).catch(() => null);
  if (!r || !r.ok || r.status === 204) return null;
  const b = await r.blob();
  return b.size ? b : null;
}

export async function loadSkin() {
  const root = document.documentElement;
  for (const [file, name, cls] of [['ui_title.png', 'title'], ['ui_menu.png', 'menu'], ['ui_panel.png', 'panel', 'skin-panel'], ['ui_button.png', 'button', 'skin-button']]) {
    const b = await load(file);
    if (!b) continue;
    root.style.setProperty('--img-' + name, `url(${URL.createObjectURL(b)})`);
    if (cls) root.classList.add(cls);
  }
  const logo = await load('ui_logo.png');
  if (logo) {
    // logo sur fond magenta : le fond devient transparent
    const bmp = await createImageBitmap(logo);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
    const img = x.getImageData(0, 0, c.width, c.height); keyMagenta(img.data, c.width, c.height); x.putImageData(img, 0, 0);
    root.style.setProperty('--img-logo', `url(${c.toDataURL()})`);
    root.classList.add('skin-logo');
  }
}
