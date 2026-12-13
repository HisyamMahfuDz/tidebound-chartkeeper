// Tidebound Chartkeeper — run state and combat resolution.
// Revision pass (13 Dec 2026): the chart no longer crosses its own routes,
// intents carry a type and the exact HP you will lose after Block, reward
// rarity scales with depth, skipping a draft pays a small bonus, foes can silt
// your deck, and the boss tears its chart at half HP and fights differently.
// Second revision (13 Dec 2026): the incoming forecast now drains ONE Block
// pool in enemy order (the old badge math quietly counted your Block once per
// foe), elites stay out of the first three rows, early rooms draw from a
// gentler encounter table, payoff cards scale with Poison/Block/Strength,
// and a run can be saved at the chart and continued later.
//
// Randomness is split by purpose (map / shuffle / rewards) from one run seed,
// so a seed replays the same chart and combat choices never reshuffle the map.
// Every card instance owns a unique uid and lives in exactly one zone.
import {
  CARDS, REWARD_POOL, STARTER_DECK, RELICS, RELIC_POOL, KEYWORDS,
  ENEMIES, NORMAL_ENCOUNTERS, ELITE_ENCOUNTERS,
} from './card-catalog.js?v=13';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const step = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  return {
    // Exposed so a saved run can resume its exact random stream.
    get state() { return s; },
    set state(v) { s = (v >>> 0) || 1; },
    next: step,
    int: (lo, hi) => lo + Math.floor(step() * (hi - lo + 1)),
    pick: list => list[Math.floor(step() * list.length)],
    shuffle(list) {
      // Fisher-Yates with an inclusive bound: every order equally likely.
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(step() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
    weighted(pairs) {
      let roll = step() * pairs.reduce((sum, p) => sum + p[1], 0);
      for (const [value, weight] of pairs) { roll -= weight; if (roll <= 0) return value; }
      return pairs[pairs.length - 1][0];
    },
  };
}

let uidSeq = 1;
export const cardDef = inst => CARDS[inst.id];
export function cardOps(inst) {
  const def = CARDS[inst.id];
  return inst.up && def.up?.ops ? def.up.ops : def.ops;
}
export function cardCost(inst) {
  const def = CARDS[inst.id];
  return inst.up && def.up?.cost !== undefined ? def.up.cost : def.cost;
}
const OP_PHRASE = {
  dmg: n => `Deal ${n}.`, aoe: n => `Deal ${n} to ALL.`, block: n => `Gain ${n} Block.`,
  draw: n => `Draw ${n}.`, energy: n => `Gain ${n} Energy.`, heal: n => `Heal ${n} HP.`,
  poison: n => `Poison ${n}.`, poisonAll: n => `Poison ${n} to ALL.`,
  weak: n => `Weak ${n}.`, weakAll: n => `ALL Weak ${n}.`,
  vuln: n => `Vulnerable ${n}.`, vulnAll: n => `ALL Vulnerable ${n}.`,
  strength: n => `+${n} Strength.`, dex: n => `+${n} Dexterity.`, regen: n => `Heal ${n}/turn.`,
  doublePoison: () => 'Double its Poison.',
  dmgBlock: () => 'Deal damage equal to your Block.',
  dmgStr: n => `Deal damage equal to ${n + 1}× your Strength.`,
  aoePoison: () => 'Deal damage to ALL equal to their Poison.',
  strTurn: n => `+${n} Strength each turn.`,
  loseHp: n => `Lose ${n} HP.`,
  siltSelf: () => 'Add a Silted Chart to your discard.',
};
export function cardText(inst) {
  const def = CARDS[inst.id];
  if (!inst.up) return def.text;
  const body = cardOps(inst).map(([op, n]) => (OP_PHRASE[op] ? OP_PHRASE[op](n) : '')).join(' ');
  return body + (def.exhaust ? ' Exhaust.' : '');
}

// ---------------------------------------------------------------------------
// The chart: eight rows down to the boss. Nodes sit in fixed columns and a
// route may only step to the same or a neighbouring column, so lines never
// cross and every node keeps at most two ways onward. Route choice stays a
// readable wager: elite and relic one way, rest and safety the other.
// ---------------------------------------------------------------------------
const ROW_COUNTS = [3, 3, 4, 3, 4, 3, 3, 1];
const NODE_BAG = ['battle', 'battle', 'battle', 'elite', 'event', 'rest', 'shop'];

export function generateMap(rng) {
  const rows = ROW_COUNTS.map((count, row) => Array.from({ length: count }, (_, col) => {
    const lane = count === 1 ? 0.5 : col / (count - 1); // 0..1 across the chart
    return {
      id: `n${row}-${col}`, row, col, lane,
      x: 16 + lane * 68 + rng.int(-2, 2),
      type: row === 7 ? 'boss' : row === 0 ? 'battle' : rng.pick(NODE_BAG),
      edges: [], done: false,
    };
  }));
  // Every chart guarantees its interesting rooms, wherever the seed puts them.
  // Pacing rule: the first three rows are breathing room — no elite may sit
  // above row 4, and the whole chart holds two or three elites, never a wall
  // of them. A first-time player should reach the boss, not bounce off row 2.
  rows[3][rng.int(0, rows[3].length - 1)].type = 'shop';
  rows[4][rng.int(0, rows[4].length - 1)].type = 'event';
  rows[5][rng.int(0, rows[5].length - 1)].type = 'rest';
  for (const node of rows[6]) if (node.type === 'battle') node.type = rng.pick(['rest', 'elite', 'event']);
  for (let r = 0; r <= 2; r++) {
    for (const node of rows[r]) if (node.type === 'elite') node.type = 'battle';
  }
  const eliteNodes = () => rows.flat().filter(n => n.type === 'elite');
  while (eliteNodes().length > 3) {
    // Thin the shallowest extra elite first; deep ones are the real wager.
    const shallow = eliteNodes().sort((a, b) => a.row - b.row)[0];
    shallow.type = 'event';
  }
  while (eliteNodes().length < 2) {
    const candidates = rows[3].concat(rows[4], rows[5], rows[6])
      .filter(n => n.type === 'battle' || n.type === 'event');
    if (!candidates.length) break;
    rng.pick(candidates).type = 'elite';
  }

  const laneGap = (a, b) => Math.abs(a.lane - b.lane);
  for (let r = 0; r < 7; r++) {
    for (const node of rows[r]) {
      const below = [...rows[r + 1]].sort((a, b) => laneGap(a, node) - laneGap(b, node));
      node.edges = [below[0].id];
      // A second route only to a near neighbour, and never more than two.
      if (below[1] && laneGap(below[1], node) <= 0.42 && rng.next() < 0.6) node.edges.push(below[1].id);
    }
    // Nobody below is stranded: an unreached node adopts its nearest parent,
    // replacing that parent's farther edge when it already has two.
    for (const node of rows[r + 1]) {
      if (rows[r].some(parent => parent.edges.includes(node.id))) continue;
      const parent = [...rows[r]].sort((a, b) => laneGap(a, node) - laneGap(b, node))[0];
      if (parent.edges.length < 2) parent.edges.push(node.id);
      else {
        const far = parent.edges
          .map(id => rows[r + 1].find(n => n.id === id))
          .sort((a, b) => laneGap(b, parent) - laneGap(a, parent))[0];
        parent.edges[parent.edges.indexOf(far.id)] = node.id;
      }
    }
    // De-duplicate and order edges left-to-right so the drawing stays calm.
    for (const node of rows[r]) {
      node.edges = [...new Set(node.edges)]
        .sort((a, b) => rows[r + 1].find(n => n.id === a).x - rows[r + 1].find(n => n.id === b).x);
    }
  }
  return rows.flat();
}

export function createRun(seed = (Math.random() * 1e9) | 0) {
  return {
    seed, screen: 'title',
    rng: makeRng(seed), rewardRng: makeRng(seed ^ 0x51ed),
    hp: 84, maxHp: 84, gold: 99, floor: 0,
    deck: STARTER_DECK.map(id => ({ uid: uidSeq++, id, up: false })),
    relics: ['brasscompass'], // one keepsake; the rest are earned below
    map: generateMap(makeRng(seed ^ 0x9e3779b9)),
    currentNode: null, visited: [],
    combat: null, reward: null, shop: null, event: null,
    stats: { battles: 0, turns: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, skipped: 0 },
    message: '',
  };
}
export const nodeById = (run, id) => run.map.find(n => n.id === id);
export function reachableNodes(run) {
  if (!run.currentNode) return run.map.filter(n => n.row === 0);
  return nodeById(run, run.currentNode).edges.map(id => nodeById(run, id));
}
const holdsRelic = (run, id) => run.relics.includes(id);

// One number for the end screen: depth and deeds, not just survival.
export function runScore(run, won) {
  const s = run.stats;
  return (run.floor + 1) * 120 + s.battles * 45 + s.damageDealt
    + run.deck.length * 6 + run.relics.length * 90 + (won ? 600 + run.hp * 4 : 0);
}

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------
function spawnEnemy(run, kind, floorScale) {
  const def = ENEMIES[kind];
  const hp = run.rng.int(def.hp[0], def.hp[1]) + floorScale;
  return {
    kind, name: def.name, hp, maxHp: hp, block: 0,
    strength: 0, weak: 0, vuln: 0, poison: 0,
    pattern: def.pattern, pattern2: def.pattern2 || null, phase: 1,
    intentIdx: 0, // cycles always start at the top: readable, plannable
    elite: !!def.elite, boss: !!def.boss,
  };
}

// The telegraph: what kind of move, how big, and — for attacks — the exact HP
// you will lose once your current Block is counted. No guessing.
//
// Block is ONE pool. Foes act in order, so the second attacker's badge must
// be priced against whatever Block the first attacker left standing — the
// old math subtracted the full pool from every foe and under-reported the
// total (Kraken 17 + Eel 9 vs Block 11 read as "you take 6", really 15).
// intentForecast walks the enemy turn exactly as endTurn resolves it:
// poison ticks first (a foe that dies to poison never swings), a debuff
// lands before later attackers, and each hit drains the shared pool.
export const INTENT_ICON = { attack: '⚔', defend: '🛡', buff: '▲', debuff: '☠', silt: '≋' };
function rawAttack(enemy, base, playerVuln) {
  let dmg = base + enemy.strength;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (playerVuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}
export function enemyIntent(enemy, player = null, blockPool = null, playerVuln = null) {
  const [kind, n] = enemy.pattern[enemy.intentIdx % enemy.pattern.length];
  if (kind !== 'attack') {
    const label = {
      defend: `${INTENT_ICON.defend} Block ${n}`,
      buff: `${INTENT_ICON.buff} +${n} STR`,
      debuff: `${INTENT_ICON.debuff} Weak+Vuln`,
      silt: `${INTENT_ICON.silt} Silt your deck`,
    }[kind];
    return { kind, amount: n, label, incoming: 0, blocked: 0 };
  }
  const dmg = rawAttack(enemy, n, playerVuln ?? (player ? player.vuln : 0));
  const pool = blockPool ?? (player ? player.block : 0);
  const blocked = Math.min(pool, dmg);
  const incoming = dmg - blocked;
  return {
    kind, amount: dmg, incoming, blocked,
    label: `${INTENT_ICON.attack} ${dmg}`,
    sub: player ? (incoming === 0 ? 'fully blocked' : `you take ${incoming}`) : '',
  };
}

// Per-foe forecast in acting order plus the honest total. Each entry carries
// the badge data the UI shows, so badge, pill and tooltip can never disagree.
export function intentForecast(combat) {
  let pool = combat.player.block;
  let vuln = combat.player.vuln;
  let total = 0;
  const perEnemy = combat.enemies.map(enemy => {
    if (enemy.hp <= 0) return { kind: 'dead', amount: 0, incoming: 0, blocked: 0, label: '', sub: '' };
    if (enemy.poison > 0 && enemy.hp - enemy.poison <= 0) {
      return {
        kind: 'poisoned', amount: 0, incoming: 0, blocked: 0,
        label: '☠ dies to Poison', sub: 'never swings',
      };
    }
    const intent = enemyIntent(enemy, combat.player, pool, vuln);
    if (intent.kind === 'attack') {
      pool -= intent.blocked;
      total += intent.incoming;
    } else if (intent.kind === 'debuff') {
      vuln += intent.amount; // later attackers hit a Vulnerable keeper
    }
    return intent;
  });
  return { perEnemy, total, blockLeft: pool };
}

// Early rooms teach, they do not execute: rows 1–2 draw single foes and the
// softest pairs, the full table (golems, cartographers) opens from row 3.
const EARLY_ENCOUNTERS = [['eel'], ['crab'], ['jelly', 'jelly'], ['eel', 'jelly'], ['crab', 'eel']];
export function startCombat(run, node) {
  const kinds = node.type === 'boss' ? ['meridian']
    : node.type === 'elite' ? run.rng.pick(ELITE_ENCOUNTERS)
    : run.rng.pick(node.row <= 1 ? EARLY_ENCOUNTERS : NORMAL_ENCOUNTERS);
  run.combat = {
    nodeType: node.type, turn: 0, energy: 3, maxEnergy: 3,
    enemies: kinds.map(kind => spawnEnemy(run, kind, node.row)),
    player: {
      block: holdsRelic(run, 'brasscompass') ? 6 : 0,
      strength: holdsRelic(run, 'stormlantern') ? 1 : 0,
      dex: holdsRelic(run, 'saltboots') ? 1 : 0,
      weak: 0, vuln: 0, regen: 0, strPerTurn: 0,
    },
    drawPile: run.rng.shuffle(run.deck.map(c => ({ ...c }))),
    hand: [], discard: [], exhaust: [], selected: null, over: null,
  };
  run.screen = 'combat';
  run.stats.battles++;
  return beginPlayerTurn(run, true);
}

function drawCards(run, count, fx) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
      fx.push({ kind: 'log', text: 'The discard is shuffled back into the draw pile.' });
    }
    if (c.hand.length >= 10) { c.discard.push(c.drawPile.pop()); continue; }
    c.hand.push(c.drawPile.pop());
    fx.push({ kind: 'draw' });
  }
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat, fx = [];
  c.turn++;
  run.stats.turns++;
  if (!first) c.player.block = 0;
  if (!first && c.player.regen > 0) {
    run.hp = Math.min(run.maxHp, run.hp + c.player.regen);
    fx.push({ kind: 'heal', target: 'hero', amount: c.player.regen });
  }
  if (!first && c.player.strPerTurn > 0) {
    c.player.strength += c.player.strPerTurn;
    fx.push({ kind: 'status', target: 'hero', text: `+${c.player.strPerTurn} STR` });
  }
  c.energy = c.maxEnergy + (first && holdsRelic(run, 'tidepearl') ? 1 : 0);
  drawCards(run, 5 + (holdsRelic(run, 'inkquill') ? 1 : 0), fx);
  fx.push({ kind: 'log', text: `Turn ${c.turn} — read the intents, chart your course.` });
  return fx;
}

const actorTag = (run, enemy) => `enemy${run.combat.enemies.indexOf(enemy)}`;

function dealDamage(run, fx, target, base, fromPlayer) {
  const c = run.combat;
  let dmg = base + (fromPlayer ? c.player.strength : target.strength || 0);
  const attackerWeak = fromPlayer ? c.player.weak > 0 : target.weak > 0;
  if (attackerWeak) dmg = Math.floor(dmg * 0.75);
  const victim = fromPlayer ? target : c.player;
  if (victim.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(victim.block, dmg);
  victim.block -= blocked;
  const dealt = dmg - blocked;
  if (fromPlayer) { target.hp -= dealt; run.stats.damageDealt += dealt; }
  else run.hp -= dealt;
  fx.push({
    kind: dealt > 0 ? 'dmg' : 'blocked',
    target: fromPlayer ? actorTag(run, target) : 'hero',
    amount: dealt, blocked, heavy: dealt >= 14,
  });
  if (fromPlayer && target.hp <= 0) {
    fx.push({ kind: 'kill', target: actorTag(run, target), name: target.name });
  }
  if (fromPlayer) maybeTearChart(run, fx, target);
  return dealt;
}

// Boss phase two: at half HP the Meridian tears its own chart — new pattern,
// a surge of Strength, and a banner the player cannot miss.
function maybeTearChart(run, fx, enemy) {
  if (!enemy.boss || enemy.phase !== 1 || enemy.hp <= 0) return;
  if (enemy.hp > enemy.maxHp / 2) return;
  enemy.phase = 2;
  enemy.pattern = enemy.pattern2;
  enemy.intentIdx = 0;
  enemy.strength += 2;
  fx.push({ kind: 'phase', target: actorTag(run, enemy), name: enemy.name });
}

export function playCard(run, uid, targetIdx = null) {
  const c = run.combat, fx = [];
  const handIdx = c.hand.findIndex(x => x.uid === uid);
  if (handIdx < 0 || c.over) return fx;
  const inst = c.hand[handIdx], def = cardDef(inst), cost = cardCost(inst);
  if (cost > c.energy) { fx.push({ kind: 'log', text: 'Not enough Energy for that chart.' }); return fx; }
  if (def.target === 'enemy' && (targetIdx === null || !c.enemies[targetIdx] || c.enemies[targetIdx].hp <= 0)) {
    c.selected = uid; // arm targeting; nothing is paid until a foe is chosen
    return fx;
  }
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  c.selected = null;
  run.stats.cardsPlayed++;
  fx.push({ kind: 'play', card: def.name, target: def.target === 'enemy' ? `enemy${targetIdx}` : 'hero' });
  const target = targetIdx !== null ? c.enemies[targetIdx] : c.enemies.find(e => e.hp > 0);
  for (const [op, n] of cardOps(inst)) {
    switch (op) {
      case 'dmg': if (target && target.hp > 0) dealDamage(run, fx, target, n, true); break;
      case 'aoe': for (const e of c.enemies) if (e.hp > 0) dealDamage(run, fx, e, n, true); break;
      case 'block': {
        const gained = n + c.player.dex;
        c.player.block += gained;
        fx.push({ kind: 'block', target: 'hero', amount: gained });
        break;
      }
      case 'draw': drawCards(run, n, fx); break;
      case 'energy': c.energy += n; fx.push({ kind: 'energy', amount: n }); break;
      case 'heal':
        run.hp = Math.min(run.maxHp, run.hp + n);
        fx.push({ kind: 'heal', target: 'hero', amount: n });
        break;
      case 'poison':
        target.poison += n;
        fx.push({ kind: 'status', target: actorTag(run, target), text: `Poison ${target.poison}` });
        break;
      case 'poisonAll': for (const e of c.enemies) if (e.hp > 0) e.poison += n; break;
      case 'weak': target.weak += n; break;
      case 'weakAll': for (const e of c.enemies) if (e.hp > 0) e.weak += n; break;
      case 'vuln': target.vuln += n; break;
      case 'vulnAll': for (const e of c.enemies) if (e.hp > 0) e.vuln += n; break;
      case 'strength': c.player.strength += n; break;
      case 'dex': c.player.dex += n; break;
      case 'regen': c.player.regen += n; break;
      // Payoff ops: each one cashes in a build the draft can actually make.
      case 'doublePoison':
        if (target && target.hp > 0) {
          target.poison *= 2;
          fx.push({ kind: 'status', target: actorTag(run, target), text: `Poison ${target.poison}` });
        }
        break;
      case 'dmgBlock':
        // The wall becomes the weapon; Block itself is not spent. The base
        // is pre-reduced so the printed promise (damage = Block) stays true
        // after dealDamage adds Strength.
        if (target && target.hp > 0) {
          dealDamage(run, fx, target, Math.max(0, c.player.block - c.player.strength), true);
        }
        break;
      case 'dmgStr':
        // dealDamage adds Strength once more, so n=3 reads as 4x Strength.
        if (target && target.hp > 0) dealDamage(run, fx, target, n * c.player.strength, true);
        break;
      case 'aoePoison':
        for (const e of c.enemies) {
          if (e.hp > 0 && e.poison > 0) dealDamage(run, fx, e, e.poison, true);
        }
        break;
      case 'strTurn': c.player.strPerTurn += n; break;
      case 'loseHp':
        run.hp = Math.max(1, run.hp - n); // the price is real, never lethal
        fx.push({ kind: 'status', target: 'hero', text: `-${n} HP` });
        break;
      case 'siltSelf':
        c.discard.push({ uid: uidSeq++, id: 'silt', up: false });
        fx.push({ kind: 'silt', target: 'hero', amount: 1 });
        break;
    }
  }
  // Powers and Exhaust cards leave the cycle; the rest wait in the discard.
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
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = null;
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      fx.push({ kind: 'poison', target: actorTag(run, enemy), amount: enemy.poison });
      enemy.poison = Math.max(0, enemy.poison - 1);
      maybeTearChart(run, fx, enemy);
      if (enemy.hp <= 0) {
        fx.push({ kind: 'kill', target: actorTag(run, enemy), name: enemy.name });
        continue;
      }
    }
    enemy.block = 0;
    const [kind, n] = enemy.pattern[enemy.intentIdx % enemy.pattern.length];
    enemy.intentIdx++;
    if (kind === 'attack') {
      fx.push({ kind: 'enemyAttack', target: actorTag(run, enemy) });
      dealDamage(run, fx, enemy, n, false);
    } else if (kind === 'defend') {
      enemy.block += n;
      fx.push({ kind: 'block', target: actorTag(run, enemy), amount: n });
    } else if (kind === 'buff') {
      enemy.strength += n;
      fx.push({ kind: 'status', target: actorTag(run, enemy), text: `+${n} STR` });
    } else if (kind === 'debuff') {
      c.player.weak += n;
      c.player.vuln += n;
      fx.push({ kind: 'status', target: 'hero', text: 'Weak + Vulnerable' });
    } else if (kind === 'silt') {
      for (let i = 0; i < n; i++) c.discard.push({ uid: uidSeq++, id: 'silt', up: false });
      fx.push({ kind: 'silt', target: 'hero', amount: n });
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
    if (run.hp <= 0) break;
  }
  if (c.player.weak > 0) c.player.weak--;
  if (c.player.vuln > 0) c.player.vuln--;
  checkCombatEnd(run, fx);
  if (!c.over) fx.push(...beginPlayerTurn(run));
  return fx;
}

// Self-test invariant: each card uid in exactly one zone. Silt added mid-fight
// joins the deck count, so compare against deck + silt created this combat.
export function zoneCheck(run) {
  const c = run.combat;
  if (!c) return true;
  const all = [...c.drawPile, ...c.hand, ...c.discard, ...c.exhaust];
  const uids = all.map(x => x.uid);
  const siltCount = all.filter(x => x.id === 'silt').length;
  return new Set(uids).size === uids.length && all.length === run.deck.length + siltCount;
}

// ---------------------------------------------------------------------------
// Rewards, shop, events
// ---------------------------------------------------------------------------
// Rarity deepens with the chart: floor 1 almost never shows a rare, elites
// always offer a richer draft. The choice should feel like building, not looting.
function rarityWeights(run, nodeType) {
  const depth = Math.min(run.floor, 7);
  if (nodeType === 'elite') return [['common', 40], ['uncommon', 35], ['rare', 25]];
  return [['common', 74 - depth * 3], ['uncommon', 24 + depth * 2], ['rare', 2 + depth]];
}
export function makeReward(run, nodeType) {
  const choices = [];
  while (choices.length < 3) {
    const rarity = run.rewardRng.weighted(rarityWeights(run, nodeType));
    const pool = REWARD_POOL.filter(id => CARDS[id].rarity === rarity && !choices.includes(id));
    choices.push(run.rewardRng.pick(pool));
  }
  let gold = nodeType === 'elite' ? run.rewardRng.int(45, 70) : run.rewardRng.int(18, 34);
  if (holdsRelic(run, 'goldenscale')) gold = Math.floor(gold * 1.5);
  const relicPool = RELIC_POOL.filter(id => !run.relics.includes(id));
  run.reward = {
    choices, gold,
    relic: nodeType === 'elite' && relicPool.length ? run.rewardRng.pick(relicPool) : null,
    skipGold: 15, skipHeal: 4, taken: false,
  };
  return run.reward;
}
export function claimReward(run, cardId) {
  const r = run.reward;
  if (!r || r.taken) return;
  r.taken = true;
  run.gold += r.gold;
  run.stats.goldEarned += r.gold;
  if (cardId) run.deck.push({ uid: uidSeq++, id: cardId, up: false });
  else {
    // Sailing on leaner pays: a little gold and a little breath.
    run.gold += r.skipGold;
    run.stats.goldEarned += r.skipGold;
    run.stats.skipped++;
    run.hp = Math.min(run.maxHp, run.hp + r.skipHeal);
  }
  if (r.relic) gainRelic(run, r.relic);
  if (holdsRelic(run, 'coralcharm')) run.hp = Math.min(run.maxHp, run.hp + 6);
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
    if (!cards.some(c => c.id === id)) {
      cards.push({
        id,
        price: { common: 45, uncommon: 75, rare: 130 }[CARDS[id].rarity] + run.rewardRng.int(-6, 10),
        sold: false,
      });
    }
  }
  const relicPool = RELIC_POOL.filter(id => !run.relics.includes(id));
  run.shop = {
    cards,
    relic: relicPool.length ? { id: run.rewardRng.pick(relicPool), price: 150, sold: false } : null,
    removePrice: 75, removed: false,
  };
  return run.shop;
}

export const EVENTS = [
  {
    title: 'The Sunken Observatory',
    body: 'A brass telescope still tracks a sky that no longer exists. Its lens hums with stored starlight.',
    choices: [
      { label: 'Look through the lens', hint: 'Upgrade a random card', apply(run) { const c = run.deck.filter(x => !x.up); if (c.length) run.rng.pick(c).up = true; return 'The starlight rewrites one of your charts — a card is upgraded.'; } },
      { label: 'Pry out the lens', hint: 'Gain 60 gold, lose 6 HP', apply(run) { run.gold += 60; run.hp = Math.max(1, run.hp - 6); return 'It sells well. The cuts sting.'; } },
    ],
  },
  {
    title: 'A Whale Fall Cathedral',
    body: 'Ribs arch like vaulted stone. Something glitters in the silt between them.',
    choices: [
      { label: 'Search the silt', hint: 'Gain a relic, lose 8 HP', apply(run) { const pool = RELIC_POOL.filter(id => !run.relics.includes(id)); if (pool.length) gainRelic(run, run.rng.pick(pool)); run.hp = Math.max(1, run.hp - 8); return 'You surface with a relic and a mouthful of silt.'; } },
      { label: 'Rest in the ribs', hint: 'Heal 14 HP', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 14); return 'The whale keeps watch while you sleep.'; } },
    ],
  },
  {
    title: "The Cartographer's Cache",
    body: 'A waterproof tube, sealed with wax and a warning: "For whoever charts next."',
    choices: [
      { label: 'Open it', hint: 'Add a rare card to your deck', apply(run) { const rares = REWARD_POOL.filter(id => CARDS[id].rarity === 'rare'); run.deck.push({ uid: uidSeq++, id: run.rng.pick(rares), up: false }); return 'A rare chart joins your deck.'; } },
      { label: 'Leave it sealed', hint: 'Heal 8 HP, gain 25 gold', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); run.gold += 25; return 'Some charts are warnings. You take the coins instead.'; } },
    ],
  },
  {
    title: 'Blood in the Current',
    body: 'A wounded rival chartkeeper begs for your poultice — or offers her charts in trade.',
    choices: [
      { label: 'Help her', hint: 'Lose 10 HP, gain a relic', apply(run) { const pool = RELIC_POOL.filter(id => !run.relics.includes(id)); if (pool.length) gainRelic(run, run.rng.pick(pool)); run.hp = Math.max(1, run.hp - 10); return 'She presses a relic into your glove and vanishes into the blue.'; } },
      { label: 'Trade charts', hint: 'Remove a card from your deck', apply(run) { const i = run.deck.findIndex(c => CARDS[c.id].rarity === 'starter'); if (i >= 0) run.deck.splice(i, 1); return 'Your deck is leaner for it.'; } },
    ],
  },
];
// ---------------------------------------------------------------------------
// Save / continue: a run is plain data plus two RNG stream positions, so the
// chart, deck and luck all resume exactly where the keeper left them. The
// save is taken on the map (never mid-combat) and cleared on win or death.
// ---------------------------------------------------------------------------
export function serializeRun(run) {
  return JSON.stringify({
    v: 1, seed: run.seed, hp: run.hp, maxHp: run.maxHp, gold: run.gold,
    floor: run.floor, deck: run.deck, relics: run.relics, map: run.map,
    currentNode: run.currentNode, visited: run.visited, stats: run.stats,
    rngState: run.rng.state, rewardRngState: run.rewardRng.state, uidSeq,
  });
}
export function restoreRun(json) {
  try {
    const d = JSON.parse(json);
    if (!d || d.v !== 1 || !Array.isArray(d.map) || !Array.isArray(d.deck)) return null;
    const run = createRun(d.seed);
    Object.assign(run, {
      screen: 'map', hp: d.hp, maxHp: d.maxHp, gold: d.gold, floor: d.floor,
      deck: d.deck, relics: d.relics, map: d.map, currentNode: d.currentNode,
      visited: d.visited || [], stats: d.stats, combat: null, reward: null,
      shop: null, event: null, message: 'The chart is unrolled where you left it.',
    });
    run.rng.state = d.rngState;
    run.rewardRng.state = d.rewardRngState;
    uidSeq = Math.max(uidSeq, d.uidSeq || 1);
    return run;
  } catch { return null; }
}
export { CARDS, RELICS, KEYWORDS };
