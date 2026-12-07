// Écran de préparation : grille (≈70 %), barre d'outils en onglets, aperçu du chemin.
import { app, h, toast, resBar, esc } from './app.js';
import { TRAPS } from '../data/traps.js';
import { MONSTERS } from '../data/monsters.js';
import { ROOMS } from '../data/rooms.js';
import { ZONES } from '../data/zones.js';
import { TUTORIAL } from '../data/texts.js';
import { BALANCE as B } from '../data/balance.js';
import { priceIn, getGrid, build, sell, isUnlocked, empriseMax, raidKinds, zoneState, availableChampions, lairEmprise } from '../game/progression.js';
import { empriseUsed, canPlaceRoom, canPlaceTrap, canPlaceLair } from '../game/rooms.js';
import { digCost, canDig, idx, roomCells, wouldBlock } from '../game/grid.js';
import { computeFlow, heroPath } from '../game/pathfinding.js';
import { fitGrid, drawGrid } from '../render/renderer.js';
import { drawObjects, drawPath } from '../render/scene.js';
import { audio } from '../core/audio.js';

const TABS = [['dig', 'Creuser'], ['fill', 'Reboucher'], ['trap', 'Pièges'], ['lair', 'Repaires'], ['room', 'Salles'], ['sell', 'Vendre']];

export function tutorialTip(where) {
  const s = app.state;
  if (s.tutorial >= TUTORIAL.length || s.zone !== 1) return;
  const lines = TUTORIAL[s.tutorial].filter(([w]) => w === where).map(([, t]) => t);
  const key = s.tutorial + where;
  s.tutoSeen = s.tutoSeen || {};
  if (!lines.length || s.tutoSeen[key]) return;
  s.tutoSeen[key] = true;
  const el = app.mount(h(`<div class="tip" style="top:30%"><div>${lines.map(esc).join('<br><br>')}</div><div class="row" style="margin-top:8px"><button id="ok">OK</button><button id="skip">Passer le tutoriel</button></div></div>`));
  el.querySelector('#ok').onclick = () => el.remove();
  el.querySelector('#skip').onclick = () => { s.tutorial = 99; el.remove(); };
}

app.screens.prep = {
  enter(arg) {
    const s = app.state;
    this.z = arg?.zone || s.zone; if (typeof this.z === 'number') s.zone = this.z;
    this.spec = arg?.spec || (this.z === 'endless' ? { kind: 'endless' } : raidKinds(s, this.z)[0]);
    this.tab = 'dig'; this.item = null; this.sel = null; this.preview = null;
    const el = app.mount(h(`<div class="screen clear" style="padding-top:max(40px, env(safe-area-inset-top))">
      <div class="card" style="padding:6px"><div id="res"></div><div class="row dim" style="font-size:.85em"><span id="emp"></span><span id="zname"></span></div></div>
      <div class="spacer" style="flex:1"></div>
      <div class="card col" style="gap:6px;padding:8px">
        <div id="info" class="dim" style="height:3.9em;overflow:hidden;font-size:.85em"></div>
        <div class="row" id="items" style="overflow-x:auto;flex-wrap:nowrap"></div>
        <div class="tabs" id="tabs">${TABS.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div>
        <div class="row"><button id="map">Carte</button><button id="forge">Forge</button><select id="body" style="min-height:48px;max-width:30%"></select><button class="primary grow" id="go">Lancer le raid</button></div><div class="dim" style="font-size:11px">${app.version().replace(/<[^>]+>/g, '')}</div>
      </div></div>`));
    this.el = el;
    el.querySelectorAll('#tabs button').forEach((b) => { b.onclick = () => { this.tab = b.dataset.t; this.item = null; this.sel = null; this.preview = null; this.refresh(); }; });
    el.querySelector('#map').onclick = () => { app.save(); app.go('map'); };
    el.querySelector('#forge').onclick = () => { app.save(); app.go('forge', { back: 'prep', zone: this.z }); };
    el.querySelector('#go').onclick = () => this.launch();
    const body = el.querySelector('#body');
    const opts = [...availableChampions(s).map((c) => [c.uid, '☥ ' + c.name]), ...MONSTERS.filter((m) => Object.values(getGrid(s, this.z).lairs).some((l) => l.id === m.id)).map((m) => [m.id, m.name])];
    body.innerHTML = opts.map(([v, n]) => `<option value="${v}" ${s.startBody === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
    body.onchange = () => { s.startBody = body.value; };
    if (!opts.some(([v]) => v === s.startBody)) s.startBody = opts[0]?.[0] || null;
    this.onTap = (e) => this.tap(e);
    app.r.canvas.addEventListener('pointerdown', this.onTap);
    this.refresh();
    tutorialTip('prep');
  },
  leave() { app.r.canvas.removeEventListener('pointerdown', this.onTap); },
  launch() {
    const s = app.state;
    if (!this.spec) return toast('Aucun raid disponible ici.');
    app.save();
    app.go('raid', { zone: this.z, spec: this.spec });
  },
  refresh() {
    const s = app.state, g = getGrid(s, this.z), el = this.el;
    el.querySelector('#res').innerHTML = resBar(s);
    el.querySelector('#emp').textContent = `Emprise ${empriseUsed(g)}/${empriseMax(s, this.z)}`;
    const label = this.spec ? { story: 'Raid d\'histoire', guild: 'Raid de guilde', boss: 'Raid de boss', free: 'Raid libre', retake: 'Raid de reprise', endless: 'Palier ' + s.endless.tier }[this.spec.kind] + (this.spec.index !== undefined ? ' ' + (this.spec.index + 1) : '') : '';
    el.querySelector('#zname').textContent = ` · ${typeof this.z === 'number' ? ZONES[this.z - 1].name : 'Siège éternel'} · ${label}`;
    el.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === this.tab));
    const items = el.querySelector('#items');
    let list = [];
    if (this.tab === 'trap') list = TRAPS.filter((t) => isUnlocked(s, 'trap', t.id)).map((t) => [t.id, `${t.letter} ${t.name}`, `${priceIn(this.z, t.cost)} or · ${t.emprise} Emp.`]);
    if (this.tab === 'lair') list = MONSTERS.filter((m) => isUnlocked(s, 'monster', m.id)).map((m) => [m.id, `${m.letter} ${m.name}`, `${priceIn(this.z, m.lairCost)} or · ${lairEmprise} Emp.`]);
    if (this.tab === 'room') list = ROOMS.filter((r) => r.id !== 'heart' && isUnlocked(s, 'room', r.id)).map((r) => [r.id, r.name, `${priceIn(this.z, r.cost)} or · ${r.emprise} Emp.`]);
    if (list.length && !this.item) this.item = list[0][0];
    items.innerHTML = list.map(([id, n, c]) => `<button data-i="${id}" class="${id === this.item ? 'on' : ''}" style="white-space:nowrap;font-size:.8em">${esc(n)}<br><span class="dim">${c}</span></button>`).join('');
    items.querySelectorAll('button').forEach((b) => { b.onclick = () => { this.item = b.dataset.i; this.sel = null; this.preview = null; this.refresh(); }; });
    const info = el.querySelector('#info');
    const desc = this.tab === 'trap' ? TRAPS.find((t) => t.id === this.item)?.desc : this.tab === 'room' ? ROOMS.find((r) => r.id === this.item)?.desc : this.tab === 'lair' ? `Repaire : ${MONSTERS.find((m) => m.id === this.item)?.lairCount} monstres qui gardent les environs.` : this.tab === 'dig' ? `Creuser coûte ${priceIn(this.z, digCost(g, B.digBase, B.digGrowth))} or. Touche une roche voisine d'un couloir.` : this.tab === 'fill' ? `Reboucher coûte ${priceIn(this.z, 5)} or : remet de la terre sur un couloir vide pour forcer les héros à faire un détour.` : 'Touche un objet posé pour le revendre (50 %).';
    info.innerHTML = this.sel ? this.selInfo : esc(desc || '');
  },
  tap(e) {
    const s = app.state, g = getGrid(s, this.z), r = app.r;
    const x = Math.floor((e.clientX + r.cam.x) / r.tile), y = Math.floor((e.clientY + r.cam.y) / r.tile);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
    const i = idx(g, x, y);
    if (this.sel === i) { // deuxième appui : confirmer
      const err = this.tab === 'sell' ? sell(s, this.z, x, y) : build(s, this.z, this.tab, this.item, x, y);
      if (err) { toast(err); audio.play('alarm'); } else { audio.play('ui'); app.save(); }
      this.sel = null; this.preview = null; this.refresh(); return;
    }
    // premier appui : aperçu
    this.sel = i;
    let err = null, cells = [];
    if (this.tab === 'dig') { err = canDig(g, x, y); cells = []; }
    else if (this.tab === 'fill') { err = g.cells[i] !== 'floor' ? 'Seul un couloir vide peut être rebouché.' : g.traps[i] || g.lairs[i] ? 'Retire (vends) d\'abord ce qui est posé ici.' : wouldBlock(g, [i]) ? 'Impossible : cela bloquerait le dernier chemin vers le Cœur.' : null; cells = err ? [] : [i]; }
    else if (this.tab === 'trap') err = canPlaceTrap(g, this.item, x, y);
    else if (this.tab === 'lair') err = canPlaceLair(g, this.item, x, y);
    else if (this.tab === 'room') { const res = canPlaceRoom(g, this.item, x, y); if (typeof res === 'string') err = res; else cells = res.cells; }
    // aperçu du chemin
    const saved = g.cells[i];
    if (this.tab === 'dig' && !err) g.cells[i] = 'floor';
    const blocked = new Set([...g.blocked, ...cells]);
    const flow = computeFlow(g, (j) => ({ floor: 1, entrance: 1, heart: 1, water: 1, ice: 1, lava: 1 })[g.cells[j]] && !blocked.has(j));
    const old = g.flow; g.flow = flow; this.preview = heroPath(g); g.flow = old; g.cells[i] = saved;
    const len = this.preview.length;
    this.selInfo = err ? `<span style="color:#e5483b">${esc(err)}</span>` : `<b>Touche encore pour confirmer.</b> Chemin des héros : ${len} cases.`;
    this.refresh();
  },
  render() {
    const s = app.state, g = getGrid(s, this.z), r = app.r;
    const cards = this.el.querySelectorAll('.card'), top = cards[0].getBoundingClientRect().bottom + 4, bot = cards[1].getBoundingClientRect().top - 4;
    r.tile = Math.max(8, Math.floor(Math.min(r.w / g.w, (bot - top) / g.h))); r.cam.x = -(r.w - g.w * r.tile) / 2; r.cam.y = -top;
    drawGrid(r, g); drawObjects(r, g);
    drawPath(r, g, this.preview || heroPath(g));
    if (this.sel !== null && this.sel !== undefined) {
      const T = r.tile; r.ctx.strokeStyle = '#3cdce6'; r.ctx.lineWidth = 3;
      r.ctx.strokeRect((this.sel % g.w) * T - r.cam.x, Math.floor(this.sel / g.w) * T - r.cam.y, T, T);
    }
  },
};
