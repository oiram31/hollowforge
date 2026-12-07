// Flow field (BFS distances) from the Heart over walkable cells. Recomputed only when the grid changes.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function walk(g) {
  const W = { floor: 1, entrance: 1, heart: 1, water: 1, ice: 1, lava: 1 };
  return (i) => !!W[g.cells[i]] && !g.blocked.has(i);
}

export function computeFlow(g, ok = walk(g), sources = null) {
  const dist = new Int32Array(g.w * g.h).fill(-1);
  const q = [];
  if (sources) for (const i of sources) { if (ok(i)) { dist[i] = 0; q.push(i); } }
  else for (let i = 0; i < g.w * g.h; i++) if (g.cells[i] === 'heart') { dist[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % g.w, y = (i / g.w) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue;
      const j = ny * g.w + nx;
      if (dist[j] < 0 && ok(j)) { dist[j] = dist[i] + 1; q.push(j); }
    }
  }
  return dist;
}

export function hasPath(g, ok) {
  const d = computeFlow(g, ok);
  return g.entrances.every((e) => d[e] >= 0);
}

// Next cell index toward the heart from cell i (lowest distance neighbour).
export function nextStep(g, i, d = g.flow) {
  const x = i % g.w, y = (i / g.w) | 0;
  let best = -1, bd = d[i] < 0 ? 1e9 : d[i];
  for (const [dx, dy] of DIRS) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue;
    const j = ny * g.w + nx;
    if (d[j] >= 0 && d[j] < bd) { bd = d[j]; best = j; }
  }
  return best;
}

// Path preview: list of cells from first entrance to heart.
export function heroPath(g, from = g.entrances[0]) {
  const out = [from];
  let i = from;
  for (let n = 0; n < g.w * g.h && g.flow[i] > 0; n++) { i = nextStep(g, i); if (i < 0) break; out.push(i); }
  return out;
}
