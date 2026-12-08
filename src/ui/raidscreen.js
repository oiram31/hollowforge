// Écran de raid (possession / vue du Seigneur) et écran de bilan.
import { app, h, toast, esc } from './app.js';
import { tutorialTip } from './prep.js';
import { input, bindJoystick, bindButton } from '../core/input.js';
import { audio } from '../core/audio.js';
import { BALANCE as B } from '../data/balance.js';
import { HEROES } from '../data/heroes.js';
import { createRaid, stepRaid } from '../game/raid.js';
import { possess, release, possessed } from '../game/possession.js';
import { castSpell, triggerTrap, SPELLS } from '../game/lordspells.js';
import { prepareRaid, applyRaid, lootHook } from '../game/progression.js';
import { rarityOf } from '../game/loot.js';
import { drawWorld } from '../render/scene.js';
import { ico, itemIco } from '../render/sprites.js';
const SKILL_ICO = { strike: 'icon_slash', dash: 'icon_slash', bolt: 'icon_fireball', aoe: 'icon_fireball', shield: 'icon_shield', heal: 'icon_soul', buff: 'icon_soul', fear: 'icon_possess', taunt: 'icon_possess', web: 'icon_possess', summon: 'icon_bones', disarm: 'icon_shield' };
const SPELL_ICO = { shadowbolt: 'icon_lightning', bonewall: 'icon_bones', horde: 'icon_malice' };
import { gestures, placeView } from './gestures.js';

const FX_SOUND = { dmg: 'hit', trap: 'trap', soul: 'soul', bolt: 'spell', ring: null };

app.screens.raid = {
  enter({ zone, spec }) {
    const s = app.state;
    const { opts, meta } = prepareRaid(s, zone, spec);
    this.meta = meta; this.spell = null; this.ended = false;
    this.w = createRaid(opts);
    this.w.onHeroDeath = lootHook(s, meta);
    audio.intensity = 1;
    const el = app.mount(h(`<div class="screen clear" style="padding:0">
      <div class="hud-top">
        <div class="row"><span style="color:#3cdce6;width:8.5em">Emprise <b id="gv"></b></span><div class="bar grow"><i id="gauge" style="background:#3cdce6"></i></div></div>
        <div class="row"><span style="color:#e5483b;width:8.5em">Malveillance <b id="mv"></b></span><div class="bar grow"><i id="malice" style="background:#e5483b"></i></div></div>
        <div class="row"><span id="waves"></span><span class="grow"></span><span id="heart"></span></div>
        ${meta.curses ? `<div class="dim">${meta.curses.map(esc).join(' · ')}</div>` : ''}
      </div>
      <button id="leave" style="position:absolute;right:8px;top:calc(max(40px, env(safe-area-inset-top)) + 84px);font-size:.8em">Quitter le corps</button>
      <div class="joy" id="joy"><i></i></div>
      <div class="actions" id="act"></div>
    </div>`));
    this.el = el;
    bindJoystick(el.querySelector('#joy'), el.querySelector('#joy i'));
    el.querySelector('#leave').onclick = () => { if (possessed(this.w)) { release(this.w); audio.play('ui'); } else this.possessNearest(); };
    this.mode = null; this.setMode();
    this.view = { zoom: 1, px: 0, py: 0 };
    this.off = gestures(app.r.canvas, (e) => this.tap(e), this.view, 0.5, 4);
    tutorialTip('raid');
  },
  leave() { this.off(); audio.intensity = 0; input.stick.x = input.stick.y = 0; },
  setMode() {
    const lord = !possessed(this.w);
    if (this.mode === lord) return;
    this.mode = lord;
    const act = this.el.querySelector('#act');
    act.innerHTML = '';
    this.el.querySelector('#leave').textContent = lord ? 'Posséder' : 'Quitter le corps';
    if (lord) {
      for (const sp of SPELLS) {
        const b = h(`<button data-s="${sp.id}">${ico(SPELL_ICO[sp.id], '', 'ico-btn')}${esc(sp.name)}<br><span class="dim">${B.spells[sp.id].cost} Malv.</span></button>`);
        b.onclick = () => { this.spell = this.spell === sp.id ? null : sp.id; act.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.s === this.spell)); if (this.spell) toast('Touche le donjon pour lancer le sort.'); };
        act.append(b);
      }
    } else {
      const u = possessed(this.w);
      for (const [a, n, ic] of [['skill1', u.skills[0]?.name || 'Comp. 1', SKILL_ICO[u.skills[0]?.type]], ['skill2', u.skills[1]?.name || 'Comp. 2', SKILL_ICO[u.skills[1]?.type]], ['dodge', 'Esquive', 'icon_dodge'], ['attack', 'Attaque', 'icon_slash']]) {
        const b = h(`<button style="${a === 'attack' ? 'border-color:#ff8a2a' : ''}">${ico(ic, '', 'ico-btn')}${esc(n)}</button>`);
        bindButton(b, a); act.append(b);
      }
    }
  },
  possessNearest() {
    const w = this.w;
    const c = w.units.filter((u) => u.team === 0 && u.hp > 0 && !u.gone && u.kind !== 'summon').sort((a, b) => (a.kind === 'champion' ? -1 : 1) - (b.kind === 'champion' ? -1 : 1))[0];
    if (!c) return toast('Aucun corps disponible.');
    const err = possess(w, c.id); if (err) toast(err); else audio.play('possess');
  },
  tap(e) {
    const w = this.w, r = app.r;
    const x = (e.clientX + r.cam.x) / r.tile, y = (e.clientY + r.cam.y) / r.tile;
    if (this.spell) {
      const err = castSpell(w, this.spell, x, y);
      if (err) toast(err); else { audio.play('spell'); this.spell = null; this.el.querySelectorAll('#act button').forEach((b) => b.classList.remove('on')); }
      return;
    }
    const trap = w.traps.find((t) => t.def.active && Math.hypot(t.x - x, t.y - y) < 0.7);
    if (trap) { const err = triggerTrap(w, trap); if (err) toast(err); else { audio.play('trap'); audio.vibrate(40); } return; }
    const ally = w.units.filter((u) => u.team === 0 && u.hp > 0 && !u.gone && u.kind !== 'summon' && u.id !== w.possessedId).find((u) => Math.hypot(u.x - x, u.y - y) < 0.7);
    if (ally) { const err = possess(w, ally.id); if (err) toast(err); else audio.play('possess'); }
  },
  update(dt) {
    const w = this.w;
    if (this.ended || document.querySelector('.tip')) return; // pause pendant le tutoriel
    if (input.consume('swap')) {
      const list = w.units.filter((u) => u.team === 0 && u.hp > 0 && !u.gone && u.kind !== 'summon');
      const k = list.findIndex((u) => u.id === w.possessedId);
      const next = list[(k + 1) % list.length];
      if (next) { const err = possess(w, next.id); if (err) toast(err); else audio.play('possess'); }
    }
    const ctl = { mx: input.move.x, my: input.move.y, attack: input.held.has('attack'), skill1: input.consume('skill1'), skill2: input.consume('skill2'), dodge: input.consume('dodge') };
    const before = w.units.filter((u) => u.team === 1 && u.hp > 0).length;
    stepRaid(w, dt, ctl);
    for (const f of w.fx) if (!f.p) { f.p = 1; const snd = f.k === 'dmg' && f.crit ? 'crit' : FX_SOUND[f.k]; if (snd) audio.play(snd); }
    if (w.heartProgress > 0.3 && Math.random() < 0.02) audio.play('alarm');
    this.setMode();
    if (w.result) this.finish();
  },
  finish() {
    this.ended = true;
    audio.play(this.w.result === 'win' ? 'win' : 'lose');
    const s = app.state;
    const sum = applyRaid(s, this.meta, this.w);
    if (s.zone === 1 && s.tutorial < 4 && this.w.result === 'win') s.tutorial++;
    app.save();
    setTimeout(() => app.go('bilan', { sum, meta: this.meta }), 900);
  },
  render(alpha) {
    const w = this.w, r = app.r, g = w.g;
    const u = possessed(w);
    if (u) {
      r.tile = Math.floor(Math.min(56, r.w / 7.5) * Math.min(2, this.view.zoom)); this.view.px = this.view.py = 0;
      const tx = u.x * r.tile - r.w / 2, ty = u.y * r.tile - r.h * 0.45;
      r.cam.x += (tx - r.cam.x) * 0.15; r.cam.y += (ty - r.cam.y) * 0.15;
    } else placeView(r, g, this.view, 95, r.h - 10, Math.min(r.w / g.w, (r.h - 105) / g.h));
    drawWorld(r, w, alpha);
    const el = this.el;
    el.querySelector('#gauge').style.width = w.gauge + '%';
    el.querySelector('#malice').style.width = w.malice + '%';
    el.querySelectorAll('[data-s]').forEach((b) => { b.style.opacity = w.malice >= B.spells[b.dataset.s].cost * (w.mods.spellCost || 1) ? 1 : 0.45; });
    el.querySelector('#gv').textContent = Math.floor(w.gauge);
    el.querySelector('#mv').textContent = Math.floor(w.malice) + '/' + B.maliceMax;
    const heroes = w.units.filter((o) => o.team === 1 && o.hp > 0 && !o.gone).length;
    el.querySelector('#waves').textContent = `Vagues ${w.waveIdx}/${w.waves.length} · Héros ${heroes}`;
    el.querySelector('#heart').textContent = `Cœur ${Math.max(0, Math.round(100 * (1 - w.heartProgress)))} %`;
    el.querySelector('#heart').style.color = w.heartProgress > 0 ? '#e5483b' : '#fff';
  },
};

app.screens.bilan = {
  enter({ sum, meta }) {
    const s = app.state;
    const souls = Object.entries(sum.souls).map(([c, n]) => `${n}× ${HEROES.find((x) => x.id === c).name}`).join(', ');
    const lines = [
      `<h1 style="color:${sum.win ? '#7fd34a' : '#e5483b'}">${sum.win ? 'Victoire' : 'Défaite'}</h1>`,
      sum.stars ? `<div style="text-align:center;font-size:2em;color:#ffd84a">${'★'.repeat(sum.stars)}${'☆'.repeat(3 - sum.stars)}</div>` : '',
      `<div class="card">Or +${sum.gold} · Débris +${sum.bones}${sum.research ? ' · Savoir +' + sum.research : ''}${sum.essence ? ' · Essence +' + sum.essence : ''}</div>`,
      souls ? `<div class="card" style="color:#3cdce6">Âmes pures : ${esc(souls)}</div>` : '',
      ...sum.uniqueSouls.map((u) => `<div class="card" style="color:#ff8a2a">Âme unique : ${esc(u.name)}</div>`),
      sum.loot.length ? `<div class="card"><b>Butin</b><div class="grid-inv">${sum.loot.map((it) => `<div class="item rar-${it.rarity}">${itemIco(it)}${esc(it.name)}<br><span class="dim">niv. ${it.ilvl}</span></div>`).join('')}</div></div>` : '',
      ...sum.unlocks.map((u) => `<div class="card" style="color:#ffd84a">Débloqué : ${esc(u)}</div>`),
      sum.lordLevel ? `<div class="card" style="color:#b65cff">Seigneur niveau ${sum.lordLevel} !</div>` : '',
      ...sum.msgs.map((m) => `<div class="card dim">${esc(m)}</div>`),
    ].filter(Boolean);
    const el = app.mount(h(`<div class="screen"><div id="list" class="col"></div><div class="row" style="margin-top:auto"><button id="again" class="grow">Recommencer</button><button id="map" class="grow">Carte</button><button id="next" class="primary grow">Continuer</button></div></div>`));
    const list = el.querySelector('#list');
    lines.forEach((l, k) => setTimeout(() => { list.append(h(l)); audio.play('ui'); }, 200 * k));
    const best = sum.loot.reduce((b, it) => (['common', 'magic', 'rare', 'set', 'cursed', 'legendary'].indexOf(it.rarity) > ['common', 'magic', 'rare', 'set', 'cursed', 'legendary'].indexOf(b) ? it.rarity : b), 'common');
    if (sum.loot.length) setTimeout(() => audio.play('loot_' + (best === 'set' || best === 'cursed' ? 'rare' : best)), 200 * lines.length);
    el.querySelector('#again').onclick = () => app.go('prep', { zone: typeof meta.zone === 'number' ? meta.zone : s.zone, spec: meta.kind === 'free' || !sum.win ? { kind: meta.kind, index: meta.index, avenger: meta.avenger } : undefined });
    el.querySelector('#map').onclick = () => app.go('map');
    el.querySelector('#next').onclick = () => (meta.zone === 'endless' || meta.zone === 'weekly' ? app.go('map') : app.go('prep', { zone: meta.zone }));
  },
};

export { rarityOf };
