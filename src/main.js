// Démarrage : canvas, boucle, entrées, écrans, service worker.
import { startLoop } from './core/loop.js';
import { bindKeyboard, input } from './core/input.js';
import { makeRenderer } from './render/renderer.js';
import { app } from './ui/app.js';
import './ui/prep.js';
import './ui/raidscreen.js';
import './ui/menus.js';
import { loadAllSheets } from './render/slicer.js';
import { SPRITES } from './render/sprites.js';
import { loadSkin } from './ui/skin.js';

const renderer = makeRenderer(document.getElementById('c'));
bindKeyboard();
app.init(renderer);
// écran de chargement : habillage puis découpe des planches (mise en cache après le premier lancement)
const ld = document.getElementById('loading'), bar = ld.querySelector('.ld-bar i');
const t0 = performance.now();
loadSkin().catch(() => {})
  .then(() => loadAllSheets(SPRITES, (p) => { bar.style.width = Math.round(p * 100) + '%'; }))
  .finally(() => {
    renderer.cacheVer = -1; bar.style.width = '100%';
    setTimeout(() => { ld.classList.add('done'); setTimeout(() => ld.remove(), 500); }, Math.max(0, 900 - (performance.now() - t0)));
  });
startLoop((dt) => { input.update(); app.update(dt); }, (alpha) => app.render(alpha));

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (w) => {
      const b = document.createElement('div');
      b.className = 'banner'; b.textContent = 'Nouvelle version — toucher pour mettre à jour';
      b.onclick = () => w.postMessage('skipWaiting');
      document.body.append(b);
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
