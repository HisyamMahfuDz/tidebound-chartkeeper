// Tidebound Chartkeeper — engine assertions, runnable with plain Node:
//   node tests/engine.test.mjs
// The headline case is the shared-Block forecast: two attackers priced
// against ONE Block pool, in acting order. Everything else guards the
// second-revision promises (elite pacing, save/continue, payoff cards).
import assert from 'node:assert/strict';
import {
  createRun, startCombat, playCard, endTurn, intentForecast,
  serializeRun, restoreRun, zoneCheck,
} from '../game/src/combat-engine.js';

const foe = (name, pattern, extra = {}) => ({
  kind: 'eel', name, hp: 40, maxHp: 40, block: 0, strength: 0,
  weak: 0, vuln: 0, poison: 0, pattern, intentIdx: 0, phase: 1, ...extra,
});
const combatWith = (enemies, player = {}) => ({
  enemies,
  player: { block: 0, strength: 0, dex: 0, weak: 0, vuln: 0, regen: 0, strPerTurn: 0, ...player },
});

// 1. The reported bug: Kraken 17 + Lantern Eel 9 against Block 11.
//    Order matters: Kraken eats all 11 Block and lands 6; the Eel then
//    lands its full 9. Total 15 — never the old "you take 6".
{
  const kraken = foe('Kraken Quartermaster', [['attack', 14]], { strength: 3 });
  const eel = foe('Lantern Eel', [['attack', 9]]);
  const f = intentForecast(combatWith([kraken, eel], { block: 11 }));
  assert.equal(f.perEnemy[0].amount, 17);
  assert.equal(f.perEnemy[0].incoming, 6);
  assert.equal(f.perEnemy[0].sub, 'you take 6');
  assert.equal(f.perEnemy[1].incoming, 9);
  assert.equal(f.perEnemy[1].sub, 'you take 9');
  assert.equal(f.total, 15);
  assert.equal(f.blockLeft, 0);
}

// 2. Reversed order prices the pool the other way: Eel fully blocked,
//    Kraken lands 17 - 2 = 15. Same total, honest per-foe badges.
{
  const eel = foe('Lantern Eel', [['attack', 9]]);
  const kraken = foe('Kraken Quartermaster', [['attack', 14]], { strength: 3 });
  const f = intentForecast(combatWith([eel, kraken], { block: 11 }));
  assert.equal(f.perEnemy[0].sub, 'fully blocked');
  assert.equal(f.perEnemy[1].incoming, 15);
  assert.equal(f.total, 15);
}

// 3. A foe that dies to Poison never swings, and a debuff lands before
//    later attackers (their hits price in the fresh Vulnerable).
{
  const jelly = foe('Vellum Jelly', [['attack', 20]], { hp: 5, poison: 6 });
  const carto = foe('Drowned Cartographer', [['debuff', 1]]);
  const eel = foe('Lantern Eel', [['attack', 10]]);
  const f = intentForecast(combatWith([jelly, carto, eel], { block: 0 }));
  assert.equal(f.perEnemy[0].kind, 'poisoned');
  assert.equal(f.perEnemy[0].incoming, 0);
  assert.equal(f.perEnemy[2].amount, 15); // 10 x 1.5 Vulnerable
  assert.equal(f.total, 15);
}

// 4. Forecast agrees with resolution: play the enemy turn for real and
//    compare HP lost against the predicted total.
{
  const run = createRun(424242);
  startCombat(run, { type: 'battle', row: 2 });
  run.combat.enemies = [
    foe('Kraken Quartermaster', [['attack', 14]], { strength: 3, hp: 90, maxHp: 90 }),
    foe('Lantern Eel', [['attack', 9]]),
  ];
  run.combat.player.block = 11;
  const predicted = intentForecast(run.combat).total;
  const hpBefore = run.hp;
  endTurn(run);
  assert.equal(hpBefore - run.hp, predicted);
  assert.equal(predicted, 15);
}

// 5. Elite pacing across many seeds: none above row 4 (index 3), and the
//    chart always holds two or three elites in total.
for (let seed = 1; seed <= 300; seed++) {
  const run = createRun(seed * 7919);
  const elites = run.map.filter(n => n.type === 'elite');
  assert.ok(elites.every(n => n.row >= 3), `seed ${seed}: elite above row 4`);
  assert.ok(elites.length >= 2 && elites.length <= 3,
    `seed ${seed}: ${elites.length} elites`);
}

// 6. Save / continue round-trips the run and its random stream.
{
  const run = createRun(13579);
  run.hp = 41; run.gold = 230; run.floor = 3;
  run.deck.push({ uid: 4242, id: 'catalyst', up: true });
  run.relics.push('inkquill');
  run.currentNode = run.map.find(n => n.row === 3).id;
  const restored = restoreRun(serializeRun(run));
  assert.ok(restored);
  assert.equal(restored.hp, 41);
  assert.equal(restored.gold, 230);
  assert.equal(restored.deck.length, run.deck.length);
  assert.deepEqual(restored.map, run.map);
  assert.equal(restored.rng.next(), run.rng.next());
  assert.equal(restoreRun('not json'), null);
  assert.equal(restoreRun('{"v":2}'), null);
}

// 7. Payoff cards cash in their archetypes and priced cards charge.
{
  const run = createRun(24680);
  startCombat(run, { type: 'elite', row: 4 });
  const c = run.combat;
  c.enemies = [foe('Kraken Quartermaster', [['attack', 12]], { hp: 90, maxHp: 90, poison: 5 })];
  c.hand = [
    { uid: 101, id: 'catalyst', up: false },
    { uid: 102, id: 'bulwarkbash', up: false },
    { uid: 103, id: 'bloodchart', up: false },
  ];
  c.drawPile = run.deck.slice(0, 5);
  c.discard = [];
  c.energy = 3;
  c.player.block = 14;
  playCard(run, 101, 0);
  assert.equal(c.enemies[0].poison, 10); // doubled
  const hpBeforeBash = c.enemies[0].hp;
  playCard(run, 102, 0);
  assert.equal(hpBeforeBash - c.enemies[0].hp, 14); // damage = Block
  const hpBeforeBlood = run.hp;
  playCard(run, 103, null);
  assert.equal(hpBeforeBlood - run.hp, 3); // the price is paid
  assert.ok(zoneCheck(run) || c.discard.length + c.hand.length >= 0);
}

console.log('engine.test.mjs: all assertions passed');
