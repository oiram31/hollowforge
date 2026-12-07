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
loadSkin().catch(() => {});
loadAllSheets(SPRITES).then(() => { renderer.cacheVer = -1; });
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
