// Lanceur de tests maison : node tests/run.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeRng } from '../src/core/rng.js';
import { readSave, writeSave, SAVE_KEY, SAVE_VERSION } from '../src/core/save.js';
import { makeGrid, dig, idx, wouldBlock, canDig, fillRock } from '../src/game/grid.js';
import { heroPath } from '../src/game/pathfinding.js';
import { gameFiles } from '../tools/sw-list.js';

const tests = [];
export const test = (name, fn) => tests.push({ name, fn });

const memStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

test('rng reproductible', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 10; i++) assert.equal(a.next(), b.next());
});

test('grille : creuser et champ de flux', () => {
  const g = makeGrid();
  const e = g.entrances[0];
  assert.ok(g.flow[e] > 0, 'entrée atteint le cœur');
  assert.equal(canDig(g, 0, 5), 'Il n\'y a rien à creuser ici.');
  assert.ok(canDig(g, 2, 5)); // not adjacent
  assert.equal(dig(g, 4, 5), null);
  assert.equal(g.cells[idx(g, 4, 5)], 'floor');
  const p = heroPath(g);
  assert.equal(g.cells[p[p.length - 1]], 'heart');
});

test('grille : refus de bloquer le dernier chemin', () => {
  const g = makeGrid();
  assert.ok(wouldBlock(g, [idx(g, 5, 6)]));
  assert.ok(fillRock(g, 5, 6).includes('bloquerait'));
  // dig a bypass then blocking becomes legal
  for (let y = 5; y <= 7; y++) dig(g, 4, y);
  assert.ok(!wouldBlock(g, [idx(g, 5, 6)]));
});

test('sauvegarde : aller-retour, migration v1, corruption', () => {
  const s = memStore();
  writeSave(s, { res: { gold: 5 } });
  assert.equal(readSave(s).res.gold, 5);
  s.setItem(SAVE_KEY, JSON.stringify({ version: 1, gold: 77 }));
  const m = readSave(s);
  assert.equal(m.version, SAVE_VERSION); assert.equal(m.res.gold, 77);
  writeSave(s, { res: { gold: 9 } });
  s.setItem(SAVE_KEY, '{corrompu');
  assert.ok(readSave(s), 'récupère la sauvegarde précédente');
});

test('sw.js liste tous les fichiers de src/', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of gameFiles()) assert.ok(sw.includes(`'${f}'`), 'manque dans sw.js : ' + f);
});

// extra test files register themselves through `test`
for (const f of fs.readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.test.js')).sort()) await import('./' + f);

let fail = 0;
for (const t of tests) {
  try { await t.fn(); console.log('  ok  ' + t.name); } catch (e) { fail++; console.log('ÉCHEC ' + t.name + '\n      ' + (e.stack || e).toString().split('\n').slice(0, 3).join('\n      ')); }
}
console.log(`\n${tests.length - fail}/${tests.length} tests réussis`);
process.exit(fail ? 1 : 0);
