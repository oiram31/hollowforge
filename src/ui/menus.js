// Carte des zones, Forge, Inventaire, Grimoire, Codex, Siège éternel.
import { app, h, toast, resBar, esc } from './app.js';
import { ZONES, STORY_RAIDS, GUILD_RAIDS, BOSS_RAID } from '../data/zones.js';
import { HEROES } from '../data/heroes.js';
import { MONSTERS } from '../data/monsters.js';
import { TRAPS } from '../data/traps.js';
import { LEGENDARIES } from '../data/legendaries.js';
import { GUILDS, TRAITS } from '../data/guilds.js';
import { RESEARCH } from '../data/research.js';
import { SLOTS, SLOT_NAMES } from '../data/affixes.js';
import { zoneState, raidKinds, freeMult, isUnlocked, computeMods, championStats, lordXpNeeded, getGrid } from '../game/progression.js';
import { resurrect, resurrectCost, distill, cryptSize, TALENTS, talentCost, learnTalent, equip, unequip, salvage, salvageBelow, enchant, enchantCost, upgradeRarity, upgradeRarityCost, transmute, invSize, upgradeTrap, trapUpCost, upgradeRank, rankUpCost, upgradeHeart, heartUpCost } from '../game/forge.js';
import { buyResearch, canResearch } from '../game/research.js';
import { itemLines, itemScore } from '../game/loot.js';
import { MARK_STATS, markBonus, spendMark, tierCurses, weekNumber } from '../game/endless.js';
import { makeRng } from '../core/rng.js';
import { itemIco } from '../render/sprites.js';
import { audio } from '../core/audio.js';

const nav = (back) => `<div class="row"><button id="back">← Retour</button><span class="grow"></span></div>`;
const done = (err, ok) => { if (err && typeof err === 'string') { toast(err); audio.play('alarm'); return false; } audio.play('ui'); if (ok) toast(ok); app.save(); return true; };

app.screens.map = {
  enter() {
    const s = app.state;
    const lv = s.lord;
    const zones = ZONES.map((z) => {
      const zs = s.zones[z.id];
      if (z.id > s.maxZone) return `<div class="card dim">🔒 ${z.id}. ${esc(z.name)}</div>`;
      const stars = (zs?.stars || []).reduce((a, b) => a + (b || 0), 0);
      const kinds = raidKinds(s, z.id);
      return `<div class="card col"><div class="row"><b class="grow">${z.id}. ${esc(z.name)}</b><span style="color:#ffd84a">★ ${stars}/36</span></div>
        <div class="dim">Histoire ${zs.story}/${STORY_RAIDS} · Renommée ${Math.round(zs.renown)}</div>
        <div class="row">${kinds.map((k) => `<button data-z="${z.id}" data-k='${JSON.stringify(k)}' class="${k.kind !== 'free' && k.kind !== 'retake' ? 'primary' : ''}">${k.kind === 'boss' ? 'Boss : ' + esc(z.boss.name.split(',')[0]) : k.kind === 'guild' ? 'Raid de guilde ' + (k.index + 1) : k.kind === 'story' ? 'Raid ' + (k.index + 1) : k.kind === 'free' ? `Raid libre (×${freeMult(zs).toFixed(1)})` : 'Reprise : ' + esc(s.avengers.find((a) => a.id === k.avenger)?.name || '')}</button>`).join('')}</div></div>`;
    }).join('');
    const el = app.mount(h(`<div class="screen"><div class="row"><h2 class="grow">Seigneur niv. ${lv.level}</h2><span class="dim">${lv.xp}/${lordXpNeeded(lv.level)} XP</span></div>${resBar(s)}
      <div class="row"><button id="forge">Forge</button><button id="inv">Inventaire</button><button id="gri">Grimoire</button><button id="codex">Codex</button><button id="opt">Options</button></div>
      ${s.endless.unlocked ? '<button class="primary" id="endless">Le Siège éternel</button>' : ''}
      ${s.avengers.length ? `<div class="card"><b style="color:#e5483b">Vengeurs</b>${s.avengers.map((a) => `<div class="dim">${esc(a.name)} (${esc(GUILDS.find((g) => g.id === a.guild).name)}) — ${a.traits.map((t) => esc(TRAITS.find((x) => x.id === t).name)).join(', ')}${a.captive ? ' — détient un champion !' : a.pending ? ' — viendra au prochain raid' : ''}</div>`).join('')}</div>` : ''}
      ${zones}<button id="title">Écran titre</button>${app.version()}</div>`));
    el.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => app.go('prep', { zone: +b.dataset.z, spec: JSON.parse(b.dataset.k) }); });
    el.querySelector('#forge').onclick = () => app.go('forge', { back: 'map' });
    el.querySelector('#inv').onclick = () => app.go('forge', { back: 'map', tab: 'items' });
    el.querySelector('#gri').onclick = () => app.go('grimoire');
    el.querySelector('#codex').onclick = () => app.go('codex');
    el.querySelector('#opt').onclick = () => app.go('options');
    el.querySelector('#title').onclick = () => { app.save(); app.go('title'); };
    el.querySelector('#endless')?.addEventListener('click', () => app.go('endless'));
  },
};

app.screens.endless = {
  enter() {
    const s = app.state, e = s.endless, wk = weekNumber();
    const el = app.mount(h(`<div class="screen">${nav()}<h2>Le Siège éternel</h2>${resBar(s)}
      <div class="card">Palier ${e.tier} (record ${e.best})<div class="dim">Malédictions : ${tierCurses(e.tier).map((c) => esc(c.name)).join(' · ')}</div>
      <div class="row"><button id="build">Préparer le donjon</button><button class="primary" id="go">Lancer le palier</button></div></div>
      <div class="card col"><b>Marques de l'abîme (${s.res.abyss})</b>${MARK_STATS.map((m) => `<div class="row"><span class="grow">${m.name} : +${Math.round(markBonus(m.id, e.marks[m.id] || 0) * 100)} % (${e.marks[m.id] || 0} pts)</span><button data-m="${m.id}">+1</button></div>`).join('')}</div>
      <div class="card">Défi de la semaine n°${wk}<div class="dim">Record local : ${e.weeklyBest[wk] || 0}</div><button id="weekly">Relever le défi</button></div></div>`));
    el.querySelector('#back').onclick = () => app.go('map');
    el.querySelector('#build').onclick = () => app.go('prep', { zone: 'endless', spec: { kind: 'endless' } });
    el.querySelector('#go').onclick = () => app.go('raid', { zone: 'endless', spec: { kind: 'endless' } });
    el.querySelector('#weekly').onclick = () => app.go('raid', { zone: 'weekly', spec: { kind: 'weekly', week: wk } });
    el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { if (done(spendMark(s, b.dataset.m))) { computeMods(s); app.go('endless'); } }; });
  },
};

app.screens.grimoire = {
  enter() {
    const s = app.state;
    const branches = [...new Set(RESEARCH.map((n) => n.branch))];
    const el = app.mount(h(`<div class="screen">${nav()}<h2>Grimoire</h2>${resBar(s)}
      <div style="overflow:auto;flex:1;touch-action:pan-x pan-y"><div style="display:grid;grid-template-columns:repeat(4, 150px);gap:6px">
      ${branches.map((b) => `<b style="color:#3cdce6">${esc(RESEARCH.find((n) => n.branch === b).branchName)}</b>`).join('')}
      ${Array.from({ length: 16 }, (_, row) => branches.map((b) => { const n = RESEARCH.find((x) => x.branch === b && x.row === row); const has = s.research[n.id]; const err = canResearch(s, n.id);
        return `<button data-n="${n.id}" style="font-size:.72em;text-align:left;${has ? 'border-color:#7fd34a;color:#7fd34a' : n.key ? 'border-color:#ff8a2a' : ''}" ${has || err ? 'class="dim"' : ''}>${esc(n.name)}${n.key ? ' ★' : ''}<br>${has ? 'Appris' : `${n.cost} 📖${n.essence ? ' + ' + n.essence + ' ⚗' : ''} · z${n.zone}`}</button>`; }).join('')).join('')}
      </div></div></div>`));
    el.querySelector('#back').onclick = () => app.go('map');
    el.querySelectorAll('[data-n]').forEach((b) => {
      const n = RESEARCH.find((x) => x.id === b.dataset.n);
      let timer;
      b.onpointerdown = () => { timer = setTimeout(() => toast(`${n.name} : ${n.key || `${n.mod} +${n.v}`}`), 450); };
      b.onpointerup = () => clearTimeout(timer);
      b.onclick = () => { if (done(buyResearch(s, n.id), n.key || 'Appris.')) { computeMods(s); app.go('grimoire'); } };
    });
  },
};

app.screens.codex = {
  enter() {
    const s = app.state, c = s.codex;
    const el = app.mount(h(`<div class="screen">${nav()}<h2>Codex</h2>
      <div class="card"><b>Héros</b><div class="dim">${HEROES.map((x) => (c.heroes[x.id] ? esc(x.name) : '???')).join(' · ')}</div></div>
      <div class="card"><b>Monstres</b><div class="dim">${MONSTERS.map((x) => (isUnlocked(s, 'monster', x.id) ? esc(x.name) : '???')).join(' · ')}</div></div>
      <div class="card"><b>Pièges</b><div class="dim">${TRAPS.map((x) => (isUnlocked(s, 'trap', x.id) ? `${esc(x.name)} — ${esc(x.desc)}` : '???')).join('<br>')}</div></div>
      <div class="card"><b>Guildes</b><div class="dim">${GUILDS.map((g) => `${esc(g.name)} — rancune ${Math.round(s.guilds[g.id].grudge)}`).join('<br>')}</div></div>
      <div class="card"><b>Vengeurs rencontrés</b><div class="dim">${Object.values(c.avengers).map(esc).join(' · ') || '—'}</div></div>
      <div class="card"><b>Légendaires (${Object.keys(c.legendaries).length}/${LEGENDARIES.length})</b><div class="dim">${LEGENDARIES.map((l) => (c.legendaries[l.id] ? `<span class="rar-legendary">${esc(l.name)}</span> — ${esc(l.desc)}` : '???')).join('<br>')}</div></div></div>`));
    el.querySelector('#back').onclick = () => app.go('map');
  },
};

const FTABS = [['res', 'Résurrection'], ['champ', 'Champions'], ['items', 'Objets'], ['mon', 'Monstres'], ['trap', 'Pièges'], ['heart', 'Salles']];
app.screens.forge = {
  enter(arg = {}) {
    this.arg = arg; this.tab = arg.tab || this.tab || 'res'; this.z = arg.zone || app.state.zone;
    this.draw();
  },
  draw() {
    const s = app.state;
    document.getElementById('ui').innerHTML = '';
    const el = app.mount(h(`<div class="screen">${nav()}<h2>Forge</h2>${resBar(s)}<div class="tabs">${FTABS.map(([k, n]) => `<button data-t="${k}" class="${k === this.tab ? 'on' : ''}">${n}</button>`).join('')}</div><div id="body" class="col"></div></div>`));
    el.querySelector('#back').onclick = () => (this.arg.back === 'prep' ? app.go('prep', { zone: this.z }) : app.go('map'));
    el.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => { this.tab = b.dataset.t; this.sel = null; this.draw(); }; });
    this[this.tab](el.querySelector('#body'), s);
  },
  redraw(err, ok) { if (done(err, ok)) { computeMods(app.state); this.draw(); } },
  res(body, s) {
    const rng = makeRng(Date.now() % 1e9);
    body.append(h(`<div class="dim">Crypte ${s.champions.length}/${cryptSize(s)} · Résurrection : ${resurrectCost(s)} Essence + 1 âme pure</div>`));
    for (const c of HEROES) {
      const n = s.res.souls[c.id] || 0;
      const row = h(`<div class="card row"><span class="grow">${esc(c.name)} — ${n} âme(s)</span><button data-a="res" ${n ? '' : 'disabled'}>Ressusciter</button><button data-a="dis" ${n ? '' : 'disabled'}>Distiller (+3 ⚗)</button></div>`);
      row.querySelector('[data-a=res]').onclick = () => { const r = resurrect(s, c.id, rng); if (typeof r === 'string') return this.redraw(r); this.redraw(null, `${r.ch.name} se relève !${r.avenger ? ' La guilde jure vengeance : ' + r.avenger.name : ''}`); };
      row.querySelector('[data-a=dis]').onclick = () => this.redraw(distill(s, c.id));
      body.append(row);
    }
    s.res.uniqueSouls.forEach((u) => {
      const row = h(`<div class="card row" style="color:#ff8a2a"><span class="grow">Âme unique : ${esc(u.name)}</span><button>Ressusciter (légendaire)</button></div>`);
      row.querySelector('button').onclick = () => { const r = resurrect(s, null, rng, u); this.redraw(typeof r === 'string' ? r : null, typeof r === 'string' ? null : `${u.name} te sert désormais.`); };
      body.append(row);
    });
  },
  champ(body, s) {
    if (!s.champions.length) body.append(h('<div class="dim">Aucun champion. Achève des héros toi-même pour obtenir des âmes pures.</div>'));
    for (const ch of s.champions) {
      const st = championStats(ch), def = HEROES.find((x) => x.id === ch.cls);
      const card = h(`<div class="card col"><div class="row"><b class="grow" style="color:#a66cff">${esc(ch.name)}${ch.legend ? ' ★' : ''}</b><span>${esc(def.name)} niv. ${ch.level}</span></div>
        <div class="dim">${ch.captured ? 'CAPTURÉ — lance un raid de reprise' : ch.broken ? 'Brisé (1 raid)' : 'Prêt'} · PV +${Math.round(st.hp * 100)} % · Dégâts +${Math.round(st.dmg * 100)} % · Armure +${Math.round(st.armor)}</div>
        <div class="row">${SLOTS.map((sl) => `<button data-slot="${sl}" style="font-size:.75em;flex:1" class="${ch.items[sl] ? 'rar-' + ch.items[sl].rarity : 'dim'}">${ch.items[sl] ? itemIco(ch.items[sl]) : ''}${SLOT_NAMES[sl]}<br>${ch.items[sl] ? esc(ch.items[sl].name) : '—'}</button>`).join('')}</div>
        <div class="row">${TALENTS.map((t) => `<button data-t="${t.id}" style="font-size:.75em;flex:1" class="${ch.talents.includes(t.id) ? 'on' : ''}">${esc(t.name)}<br><span class="dim">${esc(t.desc)}</span></button>`).join('')}</div>
        <div class="dim">Talent suivant : ${talentCost(ch).soul} âme(s) ${esc(def.name)} + ${talentCost(ch).essence} ⚗</div></div>`);
      card.querySelectorAll('[data-slot]').forEach((b) => { b.onclick = () => { const sl = b.dataset.slot; if (ch.items[sl]) return this.redraw(unequip(s, ch, sl), 'Objet retiré.'); this.pickItem(ch, sl); }; });
      card.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => this.redraw(learnTalent(s, ch, b.dataset.t), 'Talent appris.'); });
      body.append(card);
    }
  },
  pickItem(ch, slot) {
    const s = app.state;
    const list = s.inventory.filter((i) => i.slot === slot).sort((a, b) => itemScore(b) - itemScore(a));
    if (!list.length) return toast('Aucun objet de ce type dans l\'inventaire.');
    const cur = itemScore(ch.items[slot]);
    const el = app.mount(h(`<div class="tip" style="top:15%;max-height:70%;overflow:auto"><b>${SLOT_NAMES[slot]} pour ${esc(ch.name)}</b>${list.map((i) => `<div class="item rar-${i.rarity}" data-u="${i.uid}" style="margin-top:6px">${itemIco(i)}${esc(i.name)} (niv. ${i.ilvl}) <span style="color:${itemScore(i) >= cur ? '#7fd34a' : '#e5483b'}">${itemScore(i) >= cur ? '▲' : '▼'}</span><br><span class="dim">${itemLines(i).map(esc).join(' · ')}</span></div>`).join('')}<button id="x" style="margin-top:8px">Annuler</button></div>`));
    el.querySelectorAll('[data-u]').forEach((d) => { d.onclick = () => { el.remove(); this.redraw(equip(s, ch, d.dataset.u), 'Équipé.'); }; });
    el.querySelector('#x').onclick = () => el.remove();
  },
  items(body, s) {
    const rng = makeRng(Date.now() % 1e9);
    this.filter = this.filter || 'all';
    const top = h(`<div class="col"><div class="dim">Inventaire ${s.inventory.length}/${invSize(s)}</div>
      <div class="row"><select id="f" style="min-height:48px"><option value="all">Tout</option>${SLOTS.map((x) => `<option value="${x}" ${this.filter === x ? 'selected' : ''}>${SLOT_NAMES[x]}</option>`).join('')}</select>
      <button id="sm">Récupérer communs+magiques</button><button id="tr">Transmuter 3 légendaires</button></div></div>`);
    top.querySelector('#f').onchange = (e) => { this.filter = e.target.value; this.draw(); };
    top.querySelector('#sm').onclick = () => this.redraw(null, `${salvageBelow(s, 'magic')} objets récupérés.`);
    top.querySelector('#tr').onclick = () => { const l = s.inventory.filter((i) => i.rarity === 'legendary').slice(0, 3).map((i) => i.uid); const r = transmute(s, l, rng); this.redraw(typeof r === 'string' ? r : null, typeof r === 'string' ? null : 'Nouveau légendaire : ' + r.name); };
    body.append(top);
    const order = ['legendary', 'set', 'cursed', 'rare', 'magic', 'common'];
    const grid = h('<div class="grid-inv"></div>');
    for (const it of s.inventory.filter((i) => this.filter === 'all' || i.slot === this.filter).sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity) || b.ilvl - a.ilvl)) {
      const d = h(`<div class="item rar-${it.rarity}">${itemIco(it)}${esc(it.name)}<br><span class="dim">${SLOT_NAMES[it.slot]} · niv. ${it.ilvl}</span></div>`);
      d.onclick = () => this.itemMenu(it, rng);
      grid.append(d);
    }
    body.append(grid);
  },
  itemMenu(it, rng) {
    const s = app.state;
    const el = app.mount(h(`<div class="tip" style="top:15%">${itemIco(it)}<b class="rar-${it.rarity}">${esc(it.name)}</b> <span class="dim">niv. ${it.ilvl}</span>
      <div class="col" style="margin:6px 0">${itemLines(it).map((l, k) => `<div>${esc(l)}${k > 0 && k <= it.affixes.length ? ` <button data-e="${k - 1}" style="min-height:32px;font-size:.75em">Enchanter (${enchantCost(it)} ✧ + 1 ⚗)</button>` : ''}</div>`).join('')}</div>
      <div class="row"><button id="sal">Récupérer</button>${['common', 'magic'].includes(it.rarity) ? `<button id="up">Améliorer la rareté (${upgradeRarityCost(it)} ✧)</button>` : ''}<button id="x">Fermer</button></div></div>`));
    el.querySelector('#sal').onclick = () => { el.remove(); this.redraw(salvage(s, it.uid), 'Récupéré.'); };
    el.querySelector('#up')?.addEventListener('click', () => { el.remove(); this.redraw(upgradeRarity(s, it, rng), 'Rareté améliorée.'); });
    el.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { el.remove(); this.redraw(enchant(s, it, +b.dataset.e, rng), 'Affixe relancé.'); }; });
    el.querySelector('#x').onclick = () => el.remove();
  },
  zoneKey() { return this.z; },
  mon(body, s) {
    const zs = zoneState(s, this.zoneKey());
    body.append(h(`<div class="dim">Rangs des monstres du donjon actuel (zone ${typeof this.z === 'number' ? this.z : 'Siège'}). Payé en or.</div>`));
    for (const m of MONSTERS.filter((x) => isUnlocked(s, 'monster', x.id))) {
      const r = zs.monsterRanks[m.id] || 1;
      const row = h(`<div class="card row"><span class="grow">${esc(m.name)} — rang ${r}/10</span><button ${r >= 10 ? 'disabled' : ''}>${r >= 10 ? 'Max' : rankUpCost(m.id, r, zs) + ' or'}</button></div>`);
      row.querySelector('button').onclick = () => this.redraw(upgradeRank(s, zs, m.id));
      body.append(row);
    }
  },
  trap(body, s) {
    const zs = zoneState(s, this.zoneKey());
    body.append(h('<div class="dim">Niveaux des pièges du donjon actuel. Payé en débris.</div>'));
    for (const t of TRAPS.filter((x) => isUnlocked(s, 'trap', x.id))) {
      const l = zs.trapLevels[t.id] || 1;
      const row = h(`<div class="card row"><span class="grow">${esc(t.name)} — niv. ${l}/5</span><button ${l >= 5 ? 'disabled' : ''}>${l >= 5 ? 'Max' : trapUpCost(t.id, l, zs) + ' ☠'}</button></div>`);
      row.querySelector('button').onclick = () => this.redraw(upgradeTrap(s, zs, t.id));
      body.append(row);
    }
  },
  heart(body, s) {
    const zs = zoneState(s, this.zoneKey());
    const row = h(`<div class="card row"><span class="grow">Cœur — niveau ${zs.heartLevel}/10<br><span class="dim">+3 Emprise et +0,3 s de résistance par niveau</span></span><button ${zs.heartLevel >= 10 ? 'disabled' : ''}>${zs.heartLevel >= 10 ? 'Max' : heartUpCost(zs.heartLevel, zs) + ' ☠'}</button></div>`);
    row.querySelector('button').onclick = () => this.redraw(upgradeHeart(s, zs));
    body.append(row);
    body.append(h('<div class="dim">Les autres salles se posent depuis la préparation (onglet Salles). Leurs bonus dépendent de leurs voisines.</div>'));
  },
};
