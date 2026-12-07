// Écrans en HTML par-dessus le canvas. Chaque écran : { enter(), update(dt), render(alpha), leave() }.
import { makeGrid, dig, digCost, idx } from '../game/grid.js';
import { heroPath } from '../game/pathfinding.js';
import { drawGrid, fitGrid } from '../render/renderer.js';

const ui = () => document.getElementById('ui');
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

export const app = {
  r: null, screen: null, state: { grid: null, gold: 200 },
  init(r) { this.r = r; this.go(screens.title); },
  go(s, arg) { this.screen?.leave?.(); ui().innerHTML = ''; this.screen = s; s.enter(arg); },
  update(dt) { this.screen?.update?.(dt); },
  render(a) { this.screen?.render?.(a); },
};

const screens = {
  title: {
    enter() {
      const el = h(`<div class="screen"><h1>HOLLOWFORGE</h1><div class="col" style="margin:auto 20px"><button class="primary" id="new">Nouvelle partie</button></div></div>`);
      el.querySelector('#new').onclick = () => { app.state.grid = makeGrid(); app.go(screens.prep); };
      ui().append(el);
    },
    render() { const { ctx, w, h: hh, dpr } = app.r; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0b0e16'; ctx.fillRect(0, 0, w, hh); },
  },
  prep: {
    enter() {
      const el = h(`<div class="screen clear"><div class="card" style="margin-top:auto"><div id="info">Touchez une case de roche pour creuser.</div><div class="dim" id="gold"></div></div></div>`);
      ui().append(el);
      this.onTap = (e) => {
        const g = app.state.grid, r = app.r;
        const x = Math.floor((e.clientX + r.cam.x) / r.tile), y = Math.floor((e.clientY + r.cam.y) / r.tile);
        const cost = digCost(g);
        if (app.state.gold < cost) return toast('Pas assez d\'or.');
        const err = dig(g, x, y);
        if (err) toast(err); else app.state.gold -= cost;
      };
      app.r.canvas.addEventListener('pointerdown', this.onTap);
    },
    leave() { app.r.canvas.removeEventListener('pointerdown', this.onTap); },
    render() {
      const g = app.state.grid, r = app.r; fitGrid(r, g); drawGrid(r, g);
      const T = r.tile, ctx = r.ctx;
      ctx.strokeStyle = '#e5483baa'; ctx.lineWidth = 3; ctx.beginPath();
      heroPath(g).forEach((i, n) => { const x = (i % g.w + .5) * T - r.cam.x, y = ((i / g.w | 0) + .5) * T - r.cam.y; n ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      document.getElementById('gold').textContent = `Or : ${app.state.gold} — creuser : ${digCost(g)}`;
    },
  },
};
