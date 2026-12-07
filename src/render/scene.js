// Dessin du donjon (préparation et raid) : objets posés, personnages animés, projectiles, effets.
import { drawGrid, circle, label } from './renderer.js';
import { TRAPS } from '../data/traps.js';
import { MONSTERS } from '../data/monsters.js';
import { roomDef } from '../game/rooms.js';
import { sprite, SPRITES } from './sprites.js';

const TRAPCOL = { spikes: '#c0c0c0', pendulum: '#d0d0e0', pit: '#000', flame: '#ff8a2a', gas: '#7fd34a', frost: '#7ad0ff', crusher: '#8a8a8a', arrow: '#c8a060', soulbind: '#3cdce6', mirrorfog: '#b65cff', magma: '#ff5020', abyss: '#a020ff' };
const ROOMCOL = { crypt: '#3a2a4a', ossuary: '#5a5040', altar: '#1a4a5a', treasury: '#6a5010', lair_pit: '#3a1a1a', library: '#2a2a5a', shrine: '#4a1a5a' };

export function drawObjects(r, g, world = null) {
  const { ctx, tile: T } = r;
  const X = (x) => x * T - r.cam.x, Y = (y) => y * T - r.cam.y;
  // cœur
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 300);
  const hx = X(g.heart.x + 1), hy = Y(g.heart.y + 1);
  if (!sprite(ctx, 'room_heart', hx, hy, T * 2)) { circle(ctx, hx, hy, T * (0.6 + pulse * 0.08), '#c0203a', '#000', 4); label(ctx, '♥', hx, hy, T * 0.7); }
  for (const rm of g.rooms) {
    const x = X(rm.x), y = Y(rm.y);
    if (!sprite(ctx, 'room_' + rm.id, x + rm.w * T / 2, y + rm.h * T / 2, Math.max(rm.w, rm.h) * T)) {
      ctx.fillStyle = ROOMCOL[rm.id] || '#333'; ctx.fillRect(x + 2, y + 2, rm.w * T - 4, rm.h * T - 4);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, rm.w * T - 4, rm.h * T - 4);
      label(ctx, roomDef(rm.id).name.split(' ')[0], x + rm.w * T / 2, y + rm.h * T / 2, Math.max(9, T * 0.28));
    }
    if (world?.pillaged.has(rm.id + rm.x + ',' + rm.y)) label(ctx, 'pillé', x + rm.w * T / 2, y + rm.h * T - 8, 10, '#ffd84a');
  }
  const traps = world ? world.traps : Object.entries(g.traps).map(([i, t]) => ({ def: TRAPS.find((d) => d.id === t.id), x: (i % g.w) + 0.5, y: Math.floor(i / g.w) + 0.5, t: 0, off: 0 }));
  for (const t of traps) {
    const x = X(t.x), y = Y(t.y);
    if (!sprite(ctx, 'trap_' + t.def.id, x, y, T * 0.9)) {
      ctx.fillStyle = TRAPCOL[t.def.id]; ctx.globalAlpha = t.off > 0 ? 0.3 : 1;
      ctx.fillRect(x - T * 0.3, y - T * 0.3, T * 0.6, T * 0.6); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(x - T * 0.3, y - T * 0.3, T * 0.6, T * 0.6);
      label(ctx, t.def.letter, x, y, T * 0.4, '#000'); ctx.globalAlpha = 1;
    }
    if (t.def.active && world) {
      ctx.strokeStyle = t.t > 0 ? '#666' : '#ff8a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, T * 0.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - Math.max(0, t.t) / t.def.cd)); ctx.stroke();
    }
    if (t.off > 0) label(ctx, '✖', x, y, T * 0.5, '#c97a3a');
  }
  if (!world) for (const [i, l] of Object.entries(g.lairs)) {
    const m = MONSTERS.find((d) => d.id === l.id), x = X((i % g.w) + 0.5), y = Y(Math.floor(i / g.w) + 0.5);
    ctx.strokeStyle = '#4ad46a'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, T * 0.45, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    drawBody(ctx, m, x, y, T * 0.28, '#4ad46a', 0);
  }
}

function drawBody(ctx, def, x, y, rad, ring, flash, tint) {
  ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(x, y + rad * 0.9, rad * 0.9, rad * 0.35, 0, 0, 7); ctx.fill();
  circle(ctx, x, y, rad, flash > 0 ? '#fff' : tint || def.color, ring, 3);
  label(ctx, def.letter, x, y, rad * 1.1);
}

export function drawWorld(r, w, alpha) {
  const { ctx, tile: T } = r;
  const g = w.g;
  drawGrid(r, g);
  const X = (x) => x * T - r.cam.x, Y = (y) => y * T - r.cam.y;
  for (const i of g.tempBlocks) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(X(i % g.w) + 3, Y(Math.floor(i / g.w)) + 3, T - 6, T - 6); label(ctx, '☠', X(i % g.w + 0.5), Y(Math.floor(i / g.w) + 0.5), T * 0.5, '#000'); }
  drawObjects(r, g, w);
  for (const z of w.zones) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = z.k === 'tele' ? '#ff2020' : z.k === 'cloud' ? '#7fd34a' : '#ddd';
    ctx.beginPath(); ctx.arc(X(z.x), Y(z.y), z.r * T, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    if (z.k === 'tele') { ctx.strokeStyle = '#ff2020'; ctx.lineWidth = 3; ctx.stroke(); }
  }
  const now = performance.now() / 1000;
  for (const u of w.units) {
    if (u.hp <= 0 || u.gone) continue;
    const x = X(u.px + (u.x - u.px) * alpha), y0 = Y(u.py + (u.y - u.py) * alpha);
    const moving = Math.hypot(u.x - u.px, u.y - u.py) > 0.001;
    const y = y0 - (moving ? Math.abs(Math.sin(now * 12 + u.id)) * T * 0.06 : 0);
    const rad = u.r * T * (u.swing > 0 ? 1.15 : 1);
    const ring = u.id === w.possessedId ? '#3cdce6' : u.team === 1 ? '#e5483b' : u.kind === 'champion' ? '#a66cff' : '#4ad46a';
    const base = u.kind === 'champion' ? 'champion_' + u.def.id : u.team === 1 ? (u.boss ? 'boss_' + u.boss.id : u.avenger ? 'boss_avenger' : 'hero_' + u.def.id) : 'monster_' + u.def.id;
    // animation : marche bas / haut / côté (retourné pour la gauche), attaque de côté
    const side = Math.abs(u.faceX) > Math.abs(u.faceY);
    const row = u.swing > 0 ? 'attack' : side ? 'side' : u.faceY < 0 ? 'up' : 'down';
    const frame = u.swing > 0 ? Math.min(3, Math.floor((0.25 - u.swing) / 0.0625)) : moving ? Math.floor(now * 8 + u.id) % 4 : 0;
    const flip = (side || row === 'attack') && u.faceX < 0;
    let name = `${base}_${row}_${frame}`;
    if (!SPRITES.has(name) && u.kind === 'champion') name = `hero_${u.def.id}_${row}_${frame}`;
    if (!sprite(ctx, name, x, y, T * (u.boss ? 1.8 : 1.3) * (u.swing > 0 ? 1.05 : 1), u.flash > 0, flip)) drawBody(ctx, u.def, x, y, rad, ring, u.flash, u.kind === 'champion' ? '#8090a8' : u.tint);
    else { ctx.strokeStyle = ring; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + rad, rad, rad * 0.4, 0, 0, 7); ctx.stroke(); }
    if (u.boss || u.avenger) label(ctx, u.boss ? u.boss.name.split(',')[0] : u.name, x, y - rad - 14, 11, '#ffd84a');
    // barre de vie
    if (u.hp < u.maxHp) { ctx.fillStyle = '#000'; ctx.fillRect(x - rad, y - rad - 7, rad * 2, 4); ctx.fillStyle = u.team === 1 ? '#e5483b' : '#4ad46a'; ctx.fillRect(x - rad, y - rad - 7, rad * 2 * u.hp / u.maxHp, 4); }
    if (u.st.stun) label(ctx, '✦', x, y - rad - 12, 12, '#ffd84a');
    if (u.st.fear) label(ctx, '!', x + rad, y - rad, 12, '#a66cff');
    if (u.st.burn) label(ctx, '♨', x - rad, y - rad, 10, '#ff8a2a');
  }
  for (const p of w.projs) {
    const fx = p.src?.def.id === 'mage' || p.element === 'fire' || p.status === 'burn' ? 'fx_fireball' : p.team === 1 ? 'fx_arrow' : 'fx_shadow';
    const s = SPRITES.get(fx);
    if (!s) { circle(ctx, X(p.x), Y(p.y), p.big ? 6 : 4, p.team === 1 ? '#ffd84a' : '#3cdce6', '#000', 2); continue; }
    // flèche dessinée vers le haut-droite, boule de feu vers le bas-droite : on les tourne dans le sens du tir
    const a = Math.atan2(p.vy, p.vx) + (fx === 'fx_arrow' ? Math.PI / 4 : fx === 'fx_fireball' ? -Math.PI / 4 : 0);
    const c = s.canvas, k = T * (p.big ? 0.7 : 0.5) / Math.max(c.width, c.height);
    ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(a); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, -c.width * k / 2, -c.height * k / 2, c.width * k, c.height * k); ctx.restore();
  }
  for (const f of w.fx) {
    if (f.t <= 0) continue;
    ctx.globalAlpha = Math.min(1, f.t * 2);
    if (f.k === 'dmg' && f.crit) for (let k = 0; k < 4; k++) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(X(f.x) + Math.cos(k * 1.6) * (0.7 - f.t) * 40, Y(f.y) + Math.sin(k * 1.6) * (0.7 - f.t) * 40, 3, 3); }
    if (f.k === 'dmg') label(ctx, String(f.v), X(f.x), Y(f.y) - (0.7 - f.t) * 30, f.crit ? 16 : 12, f.team === 1 ? '#fff' : '#ff6060');
    else if (f.k === 'heal') label(ctx, '+' + f.v, X(f.x), Y(f.y) - (0.8 - f.t) * 30, 12, '#7fd34a');
    else if (f.k === 'ring' || f.k === 'trap') { ctx.strokeStyle = f.color || TRAPCOL[f.id] || '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), (f.r || 1) * T * (1.2 - f.t), 0, 7); ctx.stroke(); }
    else if (f.k === 'soul') { circle(ctx, X(f.x), Y(f.y) - (1 - f.t) * 40, 7, '#3cdce6', '#fff', 2); }
    else if (f.k === 'bolt') { ctx.strokeStyle = '#a020ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(f.x), 0); ctx.lineTo(X(f.x), Y(f.y)); ctx.stroke(); }
    else if (f.k === 'burst') for (let k = 0; k < f.n; k++) { const a = k * 2.4 + f.x, d = (0.6 - f.t) * T * 1.6; ctx.fillStyle = k % 3 ? f.color : '#fff'; ctx.fillRect(X(f.x) + Math.cos(a) * d - 2, Y(f.y) + Math.sin(a) * d - 2 + (0.6 - f.t) * 20, 4, 4); }
    else if (f.k === 'text') label(ctx, f.v, X(f.x), Y(f.y), 16, '#ffd84a');
    ctx.globalAlpha = 1;
  }
}

export function drawPath(r, g, path) {
  const { ctx, tile: T } = r;
  ctx.strokeStyle = '#e5483bcc'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath();
  path.forEach((i, n) => { const x = (i % g.w + 0.5) * T - r.cam.x, y = (Math.floor(i / g.w) + 0.5) * T - r.cam.y; n ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke(); ctx.setLineDash([]);
}
