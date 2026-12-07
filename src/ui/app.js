// Gestion des écrans HTML par-dessus le canvas, sauvegarde, écran titre et options.
import { readSave, writeSave, exportSave, importSave } from '../core/save.js';
import { newGame, serializeGrids, computeMods } from '../game/progression.js';
import { CREDITS } from '../data/texts.js';
import { audio } from '../core/audio.js';
import { fmt } from '../core/util.js';
import { APP_VERSION } from '../version.js';
import { ico } from '../render/sprites.js';

const ui = () => document.getElementById('ui');
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

export const app = {
  r: null, screen: null, state: null, screens: {},
  init(r) {
    this.r = r;
    addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    addEventListener('pointerdown', () => audio.unlock(), { once: true });
    this.go('title');
  },
  go(name, arg) {
    this.screen?.leave?.();
    ui().innerHTML = '';
    this.screen = this.screens[name]; this.screenName = name;
    this.screen.enter(arg);
  },
  update(dt) { this.screen?.update?.(dt); },
  render(a) {
    if (this.screen?.render) this.screen.render(a);
    else { const { ctx, w, h: hh, dpr } = this.r; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0b0e16'; ctx.fillRect(0, 0, w, hh); }
  },
  save() { if (this.state) try { writeSave(localStorage, serializeGrids(this.state)); } catch (e) { console.warn('sauvegarde impossible', e); } },
  load() { const s = readSave(localStorage); if (s) { this.state = s; computeMods(s); applyOptions(s.options); } return !!s; },
  mount(el) { ui().append(el); return el; },
  version: () => `<div class="version">v${APP_VERSION}</div>`,
};

export function applyOptions(o) {
  document.documentElement.style.setProperty('--ui-scale', o.uiScale);
  audio.setVolumes(o.music, o.sfx); audio.vibrateOn = o.vibrate;
}

export function resBar(s) {
  const souls = Object.values(s.res.souls).reduce((a, b) => a + b, 0) + s.res.uniqueSouls.length;
  return `<div class="res"><span style="color:#ffd84a">${ico('icon_gold', '●')} ${fmt(s.res.gold)}</span><span style="color:#d8d0b0">${ico('icon_bones', '☠')} ${fmt(s.res.bones)}</span><span style="color:#3cdce6">${ico('icon_soul', '◆')} ${souls}</span><span style="color:#b65cff">${ico('icon_essence', '⚗')} ${fmt(s.res.essence)}</span><span style="color:#5a8cff">${ico('icon_shards', '✧')} ${fmt(s.res.shards)}</span><span style="color:#7fd34a">${ico('icon_research', '📖')} ${fmt(s.res.research)}</span>${s.res.abyss ? `<span style="color:#a020ff">${ico('icon_abyss', '✶')} ${s.res.abyss}</span>` : ''}</div>`;
}

app.screens.title = {
  enter() {
    const has = !!readSave(localStorage);
    const el = app.mount(h(`<div class="screen title"><h1 style="margin-top:12vh">HOLLOWFORGE</h1><p class="dim" style="text-align:center">Creuse. Piège. Possède. Ressuscite.</p>
      <div class="col" style="margin:auto 24px">
        ${has ? '<button class="primary" id="cont">Continuer</button>' : ''}
        <button id="new" class="${has ? '' : 'primary'}">Nouvelle partie</button>
        <button id="opt">Options</button><button id="cred">Crédits</button></div>${app.version()}</div>`));
    el.querySelector('#cont')?.addEventListener('click', () => { app.load(); app.go('map'); });
    el.querySelector('#new').onclick = () => {
      if (has && !confirm('Effacer la partie en cours et recommencer ?')) return;
      app.state = newGame(); applyOptions(app.state.options); app.save(); app.go('prep');
    };
    el.querySelector('#opt').onclick = () => app.go('options');
    el.querySelector('#cred').onclick = () => toast(CREDITS);
  },
};

app.screens.options = {
  enter() {
    if (!app.state) app.load();
    const o = app.state?.options || { music: 0.5, sfx: 0.7, vibrate: true, uiScale: 1, textSpeed: 1 };
    const el = app.mount(h(`<div class="screen"><h2>Options</h2>
      <label>Musique <input type="range" id="music" min="0" max="1" step="0.1" value="${o.music}"></label>
      <label>Effets <input type="range" id="sfx" min="0" max="1" step="0.1" value="${o.sfx}"></label>
      <label><input type="checkbox" id="vib" ${o.vibrate ? 'checked' : ''}> Vibrations</label>
      <label>Taille de l'interface <input type="range" id="scale" min="0.8" max="1.4" step="0.1" value="${o.uiScale}"></label>
      <label>Vitesse du texte <input type="range" id="txt" min="0.5" max="2" step="0.25" value="${o.textSpeed}"></label>
      <div class="card col"><b>Sauvegarde</b><textarea id="io" rows="4" style="width:100%" placeholder="Colle ici une sauvegarde à importer"></textarea>
      <div class="row"><button id="exp">Exporter</button><button id="imp">Importer</button><button id="reset">Réinitialiser</button></div></div>
      <button class="primary" id="back">Retour</button></div>`));
    const sync = () => {
      Object.assign(o, { music: +el.querySelector('#music').value, sfx: +el.querySelector('#sfx').value, vibrate: el.querySelector('#vib').checked, uiScale: +el.querySelector('#scale').value, textSpeed: +el.querySelector('#txt').value });
      applyOptions(o); if (app.state) { app.state.options = o; app.save(); }
    };
    el.querySelectorAll('input').forEach((i) => { i.onchange = sync; });
    el.querySelector('#exp').onclick = () => {
      if (!app.state) return toast('Aucune partie.');
      const t = exportSave(serializeGrids(app.state)); el.querySelector('#io').value = t;
      navigator.clipboard?.writeText(t).then(() => toast('Sauvegarde copiée.'), () => toast('Sélectionne le texte pour le copier.'));
    };
    el.querySelector('#imp').onclick = () => {
      try { app.state = importSave(el.querySelector('#io').value); computeMods(app.state); app.save(); toast('Sauvegarde importée.'); } catch { toast('Texte de sauvegarde invalide.'); }
    };
    el.querySelector('#reset').onclick = () => {
      if (!confirm('Tout effacer ? Cette action est définitive.')) return;
      localStorage.removeItem('hollowforge.save'); localStorage.removeItem('hollowforge.save.prev'); app.state = null; app.go('title');
    };
    el.querySelector('#back').onclick = () => app.go(app.state ? 'map' : 'title');
  },
};
