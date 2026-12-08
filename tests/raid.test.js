import assert from 'node:assert/strict';
import { test } from './harness.js';
import { mitigate, applyStatus, damage, pathToward } from '../src/game/combat.js';
import { makeUnit } from '../src/game/entities.js';
import { HEROES } from '../src/data/heroes.js';
import { makeGroups } from '../src/game/heroes.js';
import { runHeadless, createRaid, stepRaid } from '../src/game/raid.js';
import { botControl } from '../src/game/possession.js';
import { makeRng } from '../src/core/rng.js';
import { referenceDungeon } from '../src/game/zones.js';
import { ZONES } from '../src/data/zones.js';

test('combat : formule de dégâts et résistances plafonnées', () => {
  assert.equal(mitigate(100, 100), 50);
  assert.equal(mitigate(100, 0, 0.9), 100 * 0.25);
});

test('combat : états et achèvement → âme pure', () => {
  const w = createRaid({ grid: referenceDungeon(1), groups: [[{ cls: 'warrior', level: 1 }]], seed: 3 });
  const hero = w.units.find((u) => u.team === 1);
  const me = w.units.find((u) => u.id === w.possessedId);
  applyStatus(hero, 'burn', 2, 5);
  assert.ok(hero.st.burn);
  stepRaid(w, 1 / 60, null);
  assert.ok(hero.hp < hero.maxHp, 'la brûlure inflige des dégâts');
  applyStatus(hero, 'slow', 1);
  assert.ok(hero.st.slow);
  damage(w, me, hero, 1e6);
  assert.equal(w.stats.souls.warrior, 1, 'achevé par le corps possédé');
  const w2 = createRaid({ grid: referenceDungeon(1), groups: [[{ cls: 'archer', level: 1 }]], seed: 3 });
  damage(w2, null, w2.units.find((u) => u.team === 1), 1e6);
  assert.ok(!w2.stats.souls.archer && w2.stats.bones > 0, 'tué par autre chose → débris');
});

test('déplacement : un monstre contourne les murs pour rejoindre sa cible', () => {
  const g = referenceDungeon(1), cx = Math.floor(g.w / 2);
  const w = createRaid({ grid: g, groups: [[{ cls: 'warrior', level: 1 }]], seed: 1 });
  const m = w.units.find((u) => u.team === 0 && !u.def.phasing);
  m.x = cx - 2 + 0.5; m.y = 10.5; // dans le couloir de gauche ; cible dans le couloir central, derrière un mur
  for (let k = 0; k < 600 && Math.hypot(m.x - (cx + 0.5), m.y - 14.5) > 0.5; k++) pathToward(w, m, cx + 0.5, 14.5, 1 / 30);
  assert.ok(Math.hypot(m.x - (cx + 0.5), m.y - 14.5) <= 0.5, 'le monstre a contourné le mur');
});

for (const z of ZONES) {
  test(`raid sans affichage zone ${z.id} : gagne le raid 1, perd contre le boss`, () => {
    const rng = makeRng(z.id * 7);
    const win = runHeadless({ grid: referenceDungeon(z.id), zone: z.id, groups: makeGroups(rng, z.id, 0), seed: 11 }, { bot: (w) => botControl(w) });
    assert.equal(win.result, 'win', 'raid 1');
    const lose = runHeadless({ grid: referenceDungeon(z.id), zone: z.id, groups: makeGroups(rng, z.id, 11), seed: 12 }, { bot: (w) => botControl(w) });
    assert.equal(lose.result, 'lose', 'boss sans améliorations');
  });
}
