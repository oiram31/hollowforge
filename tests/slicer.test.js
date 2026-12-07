// Planches de test générées en mémoire (formes simples sur fond magenta) : rien n'est écrit sur le disque.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { sliceRGBA } from '../src/render/slicer.js';

function sheetImage(cols, rows, cell, draw) {
  const w = cols * cell, h = rows * cell, px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { px[i * 4] = 255; px[i * 4 + 1] = 0; px[i * 4 + 2] = 255; px[i * 4 + 3] = 255; }
  const rect = (x0, y0, x1, y1, col) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; } };
  draw(rect);
  return { px, w, h };
}

test('découpeur : zones connectées, miettes fusionnées, ordre de lecture', () => {
  const sheet = { cols: 4, rows: 2, names: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] };
  const { px, w, h } = sheetImage(4, 2, 40, (rect) => {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) rect(c * 40 + 8 + r * 3, r * 40 + 6, c * 40 + 30, r * 40 + 34 - c, [20 + c * 50, 80, 120 + r * 60]);
    rect(45, 2, 47, 4, [200, 200, 200]); // miette détachée près du 2e dessin
  });
  const res = sliceRGBA(px, w, h, sheet);
  assert.equal(res.mode, 'zones');
  assert.equal(res.boxes.length, 8);
  assert.ok(res.boxes[1].x0 < 50 && res.boxes[1].y0 <= 2, 'miette fusionnée au dessin b');
  assert.ok(res.boxes[4].y0 >= 40 && res.boxes[4].x0 < 40, 'e = 1er dessin de la 2e ligne');
  assert.equal(px[3], 0, 'fond rendu transparent');
});

test('découpeur : repli sur la grille si deux dessins se touchent', () => {
  const sheet = { cols: 2, rows: 1, names: ['a', 'b'] };
  const { px, w, h } = sheetImage(2, 1, 40, (rect) => { rect(10, 10, 41, 30, [10, 10, 10]); rect(39, 12, 70, 28, [90, 90, 90]); });
  const res = sliceRGBA(px, w, h, sheet);
  assert.equal(res.mode, 'grille');
  assert.equal(res.boxes.length, 2);
});
