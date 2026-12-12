// Tidebound Chartkeeper — run + combat engine.
// One seeded RNG per purpose (map / shuffle / rewards) so a run seed replays exactly
// and combat choices never shift the map (roguelike skill, run-seeds rule).
// Cards live in exactly one zone; every instance has a unique id (card-game skill).
import { CARDS, REWARD_POOL, STARTER_DECK, RELICS, RELIC_POOL, ENEMIES, NORMAL_ENCOUNTERS, ELITE_ENCOUNTERS } from './card-catalog.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: arr => arr[Math.floor(next() * arr.length)],
    shuffle(arr) { // Fisher-Yates, inclusive bound — unbiased
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      return arr;
    },
    weighted(pairs) { let r = next() * pairs.reduce((a, p) => a + p[1], 0); for (const [v, w] of pairs) { r -= w; if (r <= 0) return v; } return pairs[pairs.length - 1][0]; },
  };
}
let uidSeq = 1;
export const cardDef = inst => CARDS[inst.id];
export function cardOps(inst) { const d = CARDS[inst.id]; return inst.up && d.up?.ops ? d.up.ops : d.ops; }
export function cardCost(inst) { const d = CARDS[inst.id]; return inst.up && d.up?.cost !== undefined ? d.up.cost : d.cost; }
export function cardText(inst) {
  const d = CARDS[inst.id];
  if (!inst.up) return d.text;
  return cardOps(inst).map(([op, n]) => ({
    dmg: `Deal ${n}.`, aoe: `Deal ${n} to ALL.`, block: `Gain ${n} Block.`, draw: `Draw ${n}.`,
    energy: `Gain ${n} Energy.`, heal: `Heal ${n} HP.`, poison: `Poison ${n}.`, poisonAll: `Poison ${n} to ALL.`,
    weak: `Weak ${n}.`, weakAll: `ALL Weak ${n}.`, vuln: `Vulnerable ${n}.`, vulnAll: `ALL Vulnerable ${n}.`,
    strength: `+${n} Strength.`, dex: `+${n} Dexterity.`, regen: `Heal ${n}/turn.`,
  }[op] || '')).join(' ') + (d.exhaust ? ' Exhaust.' : '');
}

const NODE_TYPES = ['battle', 'battle', 'battle', 'elite', 'event', 'rest', 'shop'];
export function generateMap(rng) {
  const counts = [3, 3, 4, 3, 4, 3, 3, 1];
  const rows = counts.map((count, row) => Array.from({ length: count }, (_, col) => ({
    id: `n${row}-${col}`, row, col,
    x: count === 1 ? 50 : 14 + (72 * col) / (count - 1) + rng.int(-4, 4),
    type: row === 7 ? 'boss' : row === 0 ? 'battle' : rng.pick(NODE_TYPES),
    edges: [], done: false,
  })));
  // Guarantee the interesting rooms exist on every chart.
  rows[2][rng.int(0, 3)].type = 'elite';
  rows[3][rng.int(0, 2)].type = 'shop';
  rows[4][rng.int(0, 3)].type = 'event';
  rows[5][rng.int(0, 2)].type = 'rest';
  rows[6].forEach(n => { if (n.type === 'battle') n.type = rng.pick(['rest', 'elite', 'event']); });
  for (let r = 0; r < 7; r++) for (const node of rows[r]) {
    const next = rows[r + 1];
    const sorted = [...next].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
    node.edges = [sorted[0].id];
    if (sorted[1] && rng.next() < .55) node.edges.push(sorted[1].id);
  }
  // Every node past row 0 must be reachable from somewhere.
  for (let r = 1; r < 8; r++) for (const node of rows[r]) {
    if (!rows[r - 1].some(p => p.edges.includes(node.id))) {
      const near = [...rows[r - 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0];
      near.edges.push(node.id);
    }
  }
  return rows.flat();
}

export function createRun(seed = (Math.random() * 1e9) | 0) {
  const mapRng = makeRng(seed ^ 0x9e3779b9);
  return {
    seed, screen: 'title',
    rng: makeRng(seed), rewardRng: makeRng(seed ^ 0x51ed),
    hp: 84, maxHp: 84, gold: 99, floor: 0,
    deck: STARTER_DECK.map(id => ({ uid: uidSeq++, id, up: false })),
    relics: ['brasscompass'],
    map: generateMap(mapRng), currentNode: null, visited: [],
    combat: null, reward: null, shop: null, event: null, log: [],
    stats: { battles: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    message: '',
  };
}
export const nodeById = (run, id) => run.map.find(n => n.id === id);
export function reachableNodes(run) {
  if (!run.currentNode) return run.map.filter(n => n.row === 0);
  return nodeById(run, run.currentNode).edges.map(id => nodeById(run, id));
}
const hasRelic = (run, id) => run.relics.includes(id);

function spawnEnemy(run, kind, floorScale) {
  const d = ENEMIES[kind];
  const hp = run.rng.int(d.hp[0], d.hp[1]) + floorScale;
  return { kind, name: d.name, hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, poison: 0,
           pattern: d.pattern, intentIdx: run.rng.int(0, d.pattern.length - 1), elite: !!d.elite, boss: !!d.boss };
}
export function enemyIntent(e) {
  const [kind, n] = e.pattern[e.intentIdx % e.pattern.length];
  if (kind === 'attack') {
    let dmg = n + e.strength;
    if (e.weak > 0) dmg = Math.floor(dmg * .75);
    return { kind, amount: dmg, label: `⚔ ${dmg}` };
  }
  return { kind, amount: n, label: { defend: `🛡 ${n}`, buff: `▲ +${n} STR`, debuff: `☠ Weak/Vuln` }[kind] };
}

export function startCombat(run, node) {
  const kinds = node.type === 'boss' ? ['meridian']
    : node.type === 'elite' ? run.rng.pick(ELITE_ENCOUNTERS)
    : run.rng.pick(NORMAL_ENCOUNTERS);
  const drawPile = run.rng.shuffle(run.deck.map(c => ({ ...c })));
  run.combat = {
    nodeType: node.type, turn: 0, energy: 3, maxEnergy: 3,
    enemies: kinds.map(k => spawnEnemy(run, k, node.row)),
    player: { block: hasRelic(run, 'brasscompass') ? 6 : 0,
              strength: hasRelic(run, 'stormlantern') ? 1 : 0,
              dex: hasRelic(run, 'saltboots') ? 1 : 0,
              weak: 0, vuln: 0, regen: 0 },
    drawPile, hand: [], discard: [], exhaust: [], selected: null, over: null,
  };
  run.screen = 'combat';
  run.stats.battles++;
  return beginPlayerTurn(run, true);
}
function drawCards(run, n, fx) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = run.rng.shuffle(c.discard); c.discard = [];
      fx.push({ kind: 'log', text: 'Discard shuffled back into the draw pile.' });
    }
    if (c.hand.length >= 10) { c.discard.push(c.drawPile.pop()); continue; } // overdraw burns to discard
    c.hand.push(c.drawPile.pop());
    fx.push({ kind: 'draw' });
  }
}
function beginPlayerTurn(run, first = false) {
  const c = run.combat, fx = [];
  c.turn++;
  c.player.block = first ? c.player.block : 0;
  if (c.player.regen > 0 && !first) { run.hp = Math.min(run.maxHp, run.hp + c.player.regen); fx.push({ kind: 'heal', target: 'hero', amount: c.player.regen }); }
  c.energy = c.maxEnergy + (first && hasRelic(run, 'tidepearl') ? 1 : 0);
  drawCards(run, 5 + (hasRelic(run, 'inkquill') ? 1 : 0), fx);
  fx.push({ kind: 'log', text: `Turn ${c.turn} — chart your course.` });
  return fx;
}
function dealDamage(run, fx, target, base, fromPlayer) {
  const c = run.combat;
  let dmg = base + (fromPlayer ? c.player.strength : target.strength || 0);
  if (fromPlayer && c.player.weak > 0) dmg = Math.floor(dmg * .75);
  if (!fromPlayer && target.weak > 0) dmg = Math.floor(dmg * .75);
  const victim = fromPlayer ? target : c.player;
  if (victim.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(victim.block, dmg);
  victim.block -= blocked;
  const dealt = dmg - blocked;
  if (fromPlayer) { target.hp -= dealt; run.stats.damageDealt += dealt; }
  else run.hp -= dealt;
  fx.push({ kind: dealt > 0 ? 'dmg' : 'blocked', target: fromPlayer ? `enemy${c.enemies.indexOf(target)}` : 'hero', amount: dealt, blocked });
  if (fromPlayer && target.hp <= 0) fx.push({ kind: 'kill', target: `enemy${c.enemies.indexOf(target)}`, name: target.name });
  return dealt;
}
export function playCard(run, uid, targetIdx = null) {
  const c = run.combat, fx = [];
  const idx = c.hand.findIndex(x => x.uid === uid);
  if (idx < 0 || c.over) return fx;
  const inst = c.hand[idx], def = cardDef(inst), cost = cardCost(inst);
  if (cost > c.energy) { fx.push({ kind: 'log', text: 'Not enough Energy.' }); return fx; }
  const alive = c.enemies.filter(e => e.hp > 0);
  if (def.target === 'enemy' && (targetIdx === null || !c.enemies[targetIdx] || c.enemies[targetIdx].hp <= 0)) {
    c.selected = uid; return fx; // wait for a target click; nothing is paid yet
  }
  c.energy -= cost;
  c.hand.splice(idx, 1);
  c.selected = null;
  run.stats.cardsPlayed++;
  fx.push({ kind: 'play', card: def.name, target: def.target === 'enemy' ? `enemy${targetIdx}` : 'hero' });
  const target = targetIdx !== null ? c.enemies[targetIdx] : alive[0];
  for (const [op, n] of cardOps(inst)) {
    switch (op) {
      case 'dmg': if (target.hp > 0) dealDamage(run, fx, target, n, true); break;
      case 'aoe': for (const e of c.enemies) if (e.hp > 0) dealDamage(run, fx, e, n, true); break;
      case 'block': c.player.block += n + c.player.dex; fx.push({ kind: 'block', target: 'hero', amount: n + c.player.dex }); break;
      case 'draw': drawCards(run, n, fx); break;
      case 'energy': c.energy += n; fx.push({ kind: 'energy', amount: n }); break;
      case 'heal': run.hp = Math.min(run.maxHp, run.hp + n); fx.push({ kind: 'heal', target: 'hero', amount: n }); break;
      case 'poison': target.poison += n; fx.push({ kind: 'status', target: `enemy${c.enemies.indexOf(target)}`, text: `Poison ${target.poison}` }); break;
      case 'poisonAll': for (const e of c.enemies) if (e.hp > 0) e.poison += n; break;
      case 'weak': target.weak += n; break;
      case 'weakAll': for (const e of c.enemies) if (e.hp > 0) e.weak += n; break;
      case 'vuln': target.vuln += n; break;
      case 'vulnAll': for (const e of c.enemies) if (e.hp > 0) e.vuln += n; break;
      case 'strength': c.player.strength += n; break;
      case 'dex': c.player.dex += n; break;
      case 'regen': c.player.regen += n; break;
    }
  }
  (def.type === 'power' || def.exhaust ? c.exhaust : c.discard).push(inst);
  checkCombatEnd(run, fx);
  return fx;
}
function checkCombatEnd(run, fx) {
  const c = run.combat;
  if (run.hp <= 0) { run.hp = 0; c.over = 'lose'; fx.push({ kind: 'lose' }); return; }
  if (c.enemies.every(e => e.hp <= 0)) {
    c.over = c.nodeType === 'boss' ? 'win-run' : 'win';
    fx.push({ kind: c.over });
  }
}
export function endTurn(run) {
  const c = run.combat, fx = [];
  if (!c || c.over) return fx;
  c.discard.push(...c.hand); c.hand = []; c.selected = null;
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.poison > 0) {
      e.hp -= e.poison;
      fx.push({ kind: 'poison', target: `enemy${c.enemies.indexOf(e)}`, amount: e.poison });
      e.poison = Math.max(0, e.poison - 1);
      if (e.hp <= 0) { fx.push({ kind: 'kill', target: `enemy${c.enemies.indexOf(e)}`, name: e.name }); continue; }
    }
    e.block = 0;
    const [kind, n] = e.pattern[e.intentIdx % e.pattern.length];
    e.intentIdx++;
    if (kind === 'attack') { fx.push({ kind: 'enemyAttack', target: `enemy${c.enemies.indexOf(e)}` }); dealDamage(run, fx, e, n, false); }
    else if (kind === 'defend') { e.block += n; fx.push({ kind: 'block', target: `enemy${c.enemies.indexOf(e)}`, amount: n }); }
    else if (kind === 'buff') { e.strength += n; fx.push({ kind: 'status', target: `enemy${c.enemies.indexOf(e)}`, text: `+${n} STR` }); }
    else if (kind === 'debuff') { c.player.weak += n; c.player.vuln += n; fx.push({ kind: 'status', target: 'hero', text: 'Weak + Vulnerable' }); }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    if (run.hp <= 0) break;
  }
  if (c.player.weak > 0) c.player.weak--;
  if (c.player.vuln > 0) c.player.vuln--;
  checkCombatEnd(run, fx);
  if (!c.over) fx.push(...beginPlayerTurn(run));
  return fx;
}
// Zone invariant used by the self-test: each card id in exactly one zone, count stable.
export function zoneCheck(run) {
  const c = run.combat; if (!c) return true;
  const all = [...c.drawPile, ...c.hand, ...c.discard, ...c.exhaust].map(x => x.uid);
  return new Set(all).size === all.length && all.length === run.deck.length;
}

export function makeReward(run, nodeType) {
  const rarity = () => run.rewardRng.weighted([['common', nodeType === 'elite' ? 45 : 62], ['uncommon', 30], ['rare', nodeType === 'elite' ? 25 : 8]]);
  const choices = [];
  while (choices.length < 3) {
    const r = rarity();
    const pool = REWARD_POOL.filter(id => CARDS[id].rarity === r && !choices.includes(id));
    choices.push(run.rewardRng.pick(pool));
  }
  let gold = nodeType === 'elite' ? run.rewardRng.int(45, 70) : run.rewardRng.int(18, 34);
  if (hasRelic(run, 'goldenscale')) gold = Math.floor(gold * 1.5);
  const relicPool = RELIC_POOL.filter(id => !run.relics.includes(id));
  const relic = nodeType === 'elite' && relicPool.length ? run.rewardRng.pick(relicPool) : null;
  run.reward = { choices, gold, relic, taken: false };
  return run.reward;
}
export function claimReward(run, cardId) {
  const r = run.reward; if (!r || r.taken) return;
  r.taken = true;
  run.gold += r.gold; run.stats.goldEarned += r.gold;
  if (cardId) run.deck.push({ uid: uidSeq++, id: cardId, up: false });
  if (r.relic) gainRelic(run, r.relic);
  if (hasRelic(run, 'coralcharm')) run.hp = Math.min(run.maxHp, run.hp + 6);
}
export function gainRelic(run, id) {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'anchorheart') { run.maxHp += 12; run.hp += 12; }
}
export function makeShop(run) {
  const cards = [];
  while (cards.length < 4) {
    const id = run.rewardRng.pick(REWARD_POOL);
    if (!cards.some(c => c.id === id)) cards.push({ id, price: { common: 45, uncommon: 75, rare: 130 }[CARDS[id].rarity] + run.rewardRng.int(-6, 10), sold: false });
  }
  const relicPool = RELIC_POOL.filter(id => !run.relics.includes(id));
  run.shop = { cards, relic: relicPool.length ? { id: run.rewardRng.pick(relicPool), price: 150, sold: false } : null, removePrice: 75, removed: false };
  return run.shop;
}
export const EVENTS = [
  { title: 'The Sunken Observatory', body: 'A brass telescope still tracks a sky that no longer exists. Its lens hums with stored starlight.',
    choices: [
      { label: 'Look through the lens', hint: 'Upgrade a random card', apply(run) { const c = run.deck.filter(x => !x.up); if (c.length) run.rng.pick(c).up = true; return 'The starlight rewrites one of your charts — a card is upgraded.'; } },
      { label: 'Pry out the lens', hint: 'Gain 60 gold, lose 6 HP', apply(run) { run.gold += 60; run.hp = Math.max(1, run.hp - 6); return 'It sells well. The cuts sting.'; } },
    ] },
  { title: 'A Whale Fall Cathedral', body: 'Ribs arch like vaulted stone. Something glitters in the silt between them.',
    choices: [
      { label: 'Search the silt', hint: 'Gain a relic, lose 8 HP', apply(run) { const pool = RELIC_POOL.filter(id => !run.relics.includes(id)); if (pool.length) gainRelic(run, run.rng.pick(pool)); run.hp = Math.max(1, run.hp - 8); return 'You surface with a relic and a mouthful of silt.'; } },
      { label: 'Rest in the ribs', hint: 'Heal 14 HP', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 14); return 'The whale keeps watch while you sleep.'; } },
    ] },
  { title: 'The Cartographer\'s Cache', body: 'A waterproof tube, sealed with wax and a warning: "For whoever charts next."',
    choices: [
      { label: 'Open it', hint: 'Add a rare card to your deck', apply(run) { const rares = REWARD_POOL.filter(id => CARDS[id].rarity === 'rare'); run.deck.push({ uid: uidSeq++, id: run.rng.pick(rares), up: false }); return 'A rare chart joins your deck.'; } },
      { label: 'Leave it sealed', hint: 'Heal 8 HP, gain 25 gold', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); run.gold += 25; return 'Some charts are warnings. You take the coins instead.'; } },
    ] },
  { title: 'Blood in the Current', body: 'A wounded rival chartkeeper begs for your poultice — or offers her charts in trade.',
    choices: [
      { label: 'Help her', hint: 'Lose 10 HP, gain a relic', apply(run) { const pool = RELIC_POOL.filter(id => !run.relics.includes(id)); if (pool.length) gainRelic(run, run.rng.pick(pool)); run.hp = Math.max(1, run.hp - 10); return 'She presses a relic into your glove and vanishes into the blue.'; } },
      { label: 'Trade charts', hint: 'Remove a card from your deck', apply(run) { const i = run.deck.findIndex(c => CARDS[c.id].rarity === 'starter'); if (i >= 0) run.deck.splice(i, 1); return 'Your deck is leaner for it.'; } },
    ] },
];
export { CARDS, RELICS };
