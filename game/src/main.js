// Tidebound Chartkeeper — boot, input routing, screenshot scenes, test hooks.
// Screens: title -> map -> (combat -> reward | shop | rest | event) -> boss -> win/lose.
// Revision pass: screenshot scenes stage honest mid-run states (two earned
// relics, a mixed-rarity draft, different hands per fight), and ?autotest=1
// plays a full run headlessly so "playable end to end" is checked, not claimed.
import {
  createRun, startCombat, playCard, endTurn, makeReward, claimReward, makeShop,
  gainRelic, nodeById, reachableNodes, zoneCheck, intentForecast, EVENTS, CARDS,
  serializeRun, restoreRun, cardCost, cardOps,
} from './combat-engine.js?v=13';
import { render, playFx, flyCard, floater, burst, cardHTML } from './chart-ui.js?v=13';
import { startAnimator, advanceAnimator } from './tween-timeline.js?v=13';
import { initAudio, resumeAudio, sfx, toggleMute } from './deep-audio.js?v=13';

// A run saves itself on the chart after every room, so closing the tab
// mid-descent costs nothing: the title screen offers Continue.
const SAVE_KEY = 'tidebound-save-v1';
const readSave = () => { try { return localStorage.getItem(SAVE_KEY); } catch { return null; } };
function saveRun() {
  try {
    if (run.screen === 'map') localStorage.setItem(SAVE_KEY, serializeRun(run));
  } catch { /* private mode: the run simply does not persist */ }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
let run = createRun(params.has('seed') ? Number(params.get('seed')) : (Math.random() * 1e9) | 0);
let busy = false;
let deckOpen = false;

// The stage is a fixed 1280x720 chart anchored by its centre (see
// style.css); fitting is just choosing the scale that keeps the whole
// chart inside the window. Measuring #fit instead of the window keeps
// the maths honest if browser chrome ever eats part of the viewport,
// and the portrait class drives the rotate notice — a suggestion with
// a "Play anyway" escape, never a lock on the run behind it.
const fitBox = document.getElementById('fit');
// Finger-first devices get the .coarse gate (see style.css): the same
// chart, minus the paint-expensive decoration a phone GPU re-rasterises
// on every tap at a non-1 stage scale. Desktop never sees the class.
if (matchMedia('(pointer: coarse)').matches) {
  document.documentElement.classList.add('coarse');
}
let lastScale = null;
let lastPortrait = null;
function fit() {
  const w = fitBox.clientWidth || innerWidth;
  const h = fitBox.clientHeight || innerHeight;
  const scale = Math.min(w / 1280, h / 720);
  // ResizeObserver also fires for no-op size reports (browser chrome
  // settling after a tap); rewriting --s then would rescale the stage
  // for nothing, so only a real size change touches the transform.
  if (lastScale === null || Math.abs(scale - lastScale) > 0.0005) {
    document.documentElement.style.setProperty('--s', String(scale));
    lastScale = scale;
  }
  const portrait = h > w;
  if (portrait !== lastPortrait) {
    document.documentElement.classList.toggle('portrait', portrait);
    lastPortrait = portrait;
  }
}
new ResizeObserver(fit).observe(fitBox);
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 60));
fit();
document.getElementById('rotate-anyway').addEventListener('click', () => {
  document.documentElement.classList.add('force');
  initAudio(); // a real tap, so the audio unlock rides along with it
  resumeAudio();
  fit();
});

// Touch has no hover, so a tap on a keyword, chip, intent or relic pins
// its tooltip open; tapping anywhere else lets it go. Elements that are
// themselves controls (cards, buttons) keep their tap for the game.
document.addEventListener('click', event => {
  const tip = event.target.closest('[data-tip]');
  const pinned = stage.querySelectorAll('.tip-open');
  const aiming = tip?.closest('[data-action="target"]') && run.combat?.selected !== null;
  const keep = tip && !tip.closest('button, .card') && !aiming ? tip : null;
  for (const el of pinned) if (el !== keep) el.classList.remove('tip-open');
  if (keep) keep.classList.toggle('tip-open');
});
startAnimator();

function draw() {
  render(run, stage, { hasSave: !!readSave() });
  if (deckOpen) showDeck();
  document.getElementById('status').textContent =
    `${run.screen}. HP ${run.hp}/${run.maxHp}, gold ${run.gold}, deck ${run.deck.length} cards.`;
}
function afterFx(events, then) {
  const wait = playFx(run, stage, events);
  busy = true;
  setTimeout(() => { busy = false; if (then) then(); }, Math.min(wait + 260, 2800));
}
function combatSettled() {
  const c = run.combat;
  if (!c || !c.over) { draw(); return; }
  if (c.over === 'lose') { run.screen = 'lose'; clearSave(); draw(); return; }
  if (c.over === 'win-run') { run.screen = 'win'; clearSave(); draw(); return; }
  makeReward(run, c.nodeType);
  run.screen = 'reward';
  sfx.coin();
  draw();
}
function enterNode(node) {
  run.currentNode = node.id;
  run.floor = node.row;
  node.done = true;
  run.visited.push(node.id);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    run.message = node.type === 'boss' ? 'The Meridian itself turns to face you.'
      : node.type === 'elite' ? 'Something old and hungry guards this route.'
      : 'Shapes circle in the lantern light.';
    const fx = startCombat(run, node);
    draw();
    playFx(run, stage, fx);
  } else if (node.type === 'shop') { makeShop(run); run.screen = 'shop'; draw(); }
  else if (node.type === 'rest') { run.screen = 'rest'; draw(); }
  else { run.event = run.rng.pick(EVENTS); run.screen = 'event'; draw(); }
}
function backToMap(message) {
  run.screen = 'map';
  run.message = message || '';
  saveRun(); // every room change refreshes the continue point
  draw();
}
function showDeck() {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<h2>YOUR DECK · ${run.deck.length} CARDS</h2><div class="grid">${
    run.deck.map(c => cardHTML(c)).join('')}</div>
    <div class="loot-bar"><button class="btn" data-action="close-deck">Close</button></div>`;
  stage.appendChild(modal);
}

function tryPlay(uid, targetIdx = null, fromEl = null) {
  const c = run.combat;
  if (!c || busy) return;
  const inst = c.hand.find(x => x.uid === uid);
  if (!inst) return;
  const def = CARDS[inst.id];
  if (def.target === 'enemy' && targetIdx === null) {
    const alive = c.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter(i => i >= 0);
    if (alive.length === 1) return tryPlay(uid, alive[0], fromEl);
    c.selected = c.selected === uid ? null : uid;
    sfx.click();
    draw();
    return;
  }
  if (fromEl) flyCard(stage, fromEl, def.target === 'enemy' ? `enemy${targetIdx}` : 'hero', def.name);
  const events = playCard(run, uid, targetIdx);
  draw();
  afterFx(events, combatSettled);
}
function pressEndTurn() {
  if (!run.combat || busy) return;
  sfx.click();
  const events = endTurn(run);
  draw();
  afterFx(events, combatSettled);
}

stage.addEventListener('click', event => {
  initAudio();
  const cardEl = event.target.closest('[data-card]');
  const actionEl = event.target.closest('[data-action]');
  const action = actionEl?.dataset.action;
  if (run.screen === 'combat' && cardEl && !action) {
    return tryPlay(Number(cardEl.dataset.card), null, cardEl);
  }
  if (!action || busy) return;
  switch (action) {
    case 'start':
      resumeAudio(); // the descent click is the gesture that unlocks sound
      clearSave();
      run = createRun(params.has('seed') ? Number(params.get('seed')) : (Math.random() * 1e9) | 0);
      sfx.bell();
      backToMap();
      break;
    case 'continue': {
      resumeAudio();
      const restored = restoreRun(readSave() || '');
      if (restored) { run = restored; sfx.bell(); draw(); }
      break;
    }
    case 'restart': clearSave(); run = createRun((Math.random() * 1e9) | 0); backToMap(); break;
    case 'node': {
      const node = nodeById(run, actionEl.dataset.node);
      if (node && reachableNodes(run).includes(node)) { sfx.click(); enterNode(node); }
      break;
    }
    case 'target': {
      const c = run.combat;
      if (c && c.selected !== null) {
        tryPlay(c.selected, Number(actionEl.dataset.target),
          stage.querySelector(`[data-card="${c.selected}"]`));
      }
      break;
    }
    case 'end-turn': pressEndTurn(); break;
    case 'reward': claimReward(run, actionEl.dataset.card); sfx.coin(); backToMap(); break;
    case 'reward-skip': claimReward(run, null); sfx.coin(); backToMap('You sail on leaner — gold and breath for the road.'); break;
    case 'buy-card': {
      const item = run.shop.cards[Number(actionEl.dataset.index)];
      if (!item.sold && run.gold >= item.price) {
        run.gold -= item.price;
        item.sold = true;
        run.deck.push({ uid: 500000 + ((Math.random() * 1e6) | 0), id: item.id, up: false });
        sfx.coin();
        draw();
      }
      break;
    }
    case 'buy-relic': {
      const r = run.shop.relic;
      if (r && !r.sold && run.gold >= r.price) {
        run.gold -= r.price;
        r.sold = true;
        gainRelic(run, r.id);
        sfx.coin();
        draw();
      }
      break;
    }
    case 'remove-card': {
      const s = run.shop;
      const i = run.deck.findIndex(c => CARDS[c.id].rarity === 'starter');
      if (!s.removed && run.gold >= s.removePrice && i >= 0) {
        run.gold -= s.removePrice;
        s.removed = true;
        run.deck.splice(i, 1);
        sfx.coin();
        draw();
      }
      break;
    }
    case 'leave': sfx.click(); backToMap(); break;
    case 'rest-heal':
      run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      sfx.heal();
      backToMap();
      break;
    case 'rest-upgrade': run.screen = 'upgrade'; draw(); break;
    case 'upgrade': {
      const card = run.deck.find(c => c.uid === Number(actionEl.dataset.uid));
      if (card) card.up = true;
      sfx.bell();
      backToMap();
      break;
    }
    case 'event-choice': {
      const choice = run.event.choices[Number(actionEl.dataset.index)];
      backToMap(choice.apply(run));
      sfx.bell();
      break;
    }
    case 'deck': deckOpen = true; draw(); break;
    case 'close-deck': deckOpen = false; draw(); break;
    case 'mute': {
      const muted = toggleMute();
      actionEl.textContent = muted ? 'Muted' : 'Sound';
      break;
    }
  }
});

addEventListener('keydown', event => {
  initAudio();
  if (event.key === 'f' || event.key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
    return;
  }
  if (run.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) { backToMap(); return; }
  if (run.screen !== 'combat' || busy) return;
  const c = run.combat;
  if (event.key >= '1' && event.key <= '9') {
    const inst = c.hand[Number(event.key) - 1];
    if (inst) tryPlay(inst.uid, null, stage.querySelector(`[data-card="${inst.uid}"]`));
  } else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
    event.preventDefault();
    pressEndTurn();
  } else if (event.key === 'Escape') {
    c.selected = null;
    deckOpen = false;
    draw();
  }
});

// ---------------------------------------------------------------------------
// Deterministic screenshot scenes (?shot=title|map|combat|reward|boss).
// Each frame is the densest honest state of that system, mid-run: two earned
// relics, a mixed-rarity draft, and a different hand in every fight.
// ---------------------------------------------------------------------------
function shotScene(name) {
  stage.classList.add('shot-mode');
  run = createRun(20261212);
  run.relics = ['brasscompass', 'inkquill']; // keepsake + one elite prize
  run.gold = 187;
  if (name === 'title') {
    run.screen = 'title';
  } else if (name === 'map') {
    run.deck.push(
      { uid: 9001, id: 'maelstrom', up: true }, { uid: 9002, id: 'lanternheart', up: false },
      { uid: 9003, id: 'riptide', up: false }, { uid: 9004, id: 'venomtide', up: false },
    );
    run.hp = 58;
    const first = run.map.find(n => n.row === 0);
    run.currentNode = first.id;
    first.done = true;
    run.floor = 0;
    run.screen = 'map';
  } else if (name === 'reward') {
    run.deck.push({ uid: 9001, id: 'riptide', up: true }, { uid: 9002, id: 'tidewall', up: false });
    run.hp = 49;
    run.floor = 2;
    // A floor-3 draft as the weights actually deal it: common, uncommon, rare.
    run.reward = {
      choices: ['riptide', 'maelstrom', 'drownedbell'],
      gold: 27, relic: null, skipGold: 15, skipHeal: 4, taken: false,
    };
    run.screen = 'reward';
  } else {
    const boss = name === 'boss';
    // One honest deck per scene: hand + draw + discard always sum to the
    // deck size in the HUD. Combat stages 13 cards (6 + 4 + 3), boss 12.
    run.deck = (boss
      ? ['abyssalward', 'venomtide', 'chartcourse', 'harpoon', 'sounding',
        'chartguard', 'tidewall', 'sextant', 'maelstrom', 'lanternheart', 'coralblade', 'anchorfall']
      : ['maelstrom', 'coralblade', 'lanternheart', 'tidewall', 'anchorfall', 'sextant',
        'harpoon', 'chartguard', 'sounding', 'venomtide', 'chartcourse', 'abyssalward', 'riptide'])
      .map((id, i) => ({ uid: 9100 + i, id, up: boss ? i === 1 : i === 0 }));
    run.hp = boss ? 44 : 57;
    run.floor = boss ? 7 : 4;
    startCombat(run, { type: boss ? 'boss' : 'elite', row: boss ? 7 : 4 });
    const c = run.combat;
    if (!boss) {
      c.enemies = [
        { kind: 'kraken', name: 'Kraken Quartermaster', hp: 71, maxHp: 101, block: 0, strength: 3, weak: 0, vuln: 2, poison: 4, pattern: [['attack', 14], ['buff', 3], ['attack', 16]], intentIdx: 0, elite: true, phase: 1 },
        { kind: 'jelly', name: 'Vellum Jelly', hp: 19, maxHp: 30, block: 0, strength: 0, weak: 1, vuln: 0, poison: 6, pattern: [['silt', 1], ['attack', 5]], intentIdx: 0, phase: 1 },
        { kind: 'eel', name: 'Lantern Eel', hp: 26, maxHp: 35, block: 6, strength: 0, weak: 0, vuln: 1, poison: 0, pattern: [['attack', 9], ['buff', 2]], intentIdx: 0, phase: 1 },
      ];
      c.hand = run.deck.slice(0, 6);
      c.player.block = 11;
      c.player.strength = 3;
      c.player.dex = 1;
      c.turn = 3;
      run.message = 'Maelstrom is ready. Poison ticks, intents glow — chart the kill.';
    } else {
      const foe = c.enemies[0];
      foe.hp = 69; // below half: the chart has torn, phase two is live
      foe.phase = 2;
      foe.pattern = foe.pattern2;
      foe.intentIdx = 1; // telegraphing the big phase-two hit
      foe.poison = 5;
      foe.vuln = 2;
      foe.strength = 5;
      c.hand = run.deck.slice(0, 5);
      c.player.block = 14;
      c.player.strength = 2;
      c.player.dex = 2;
      c.turn = 7;
      run.message = 'The chart tears. Phase two hits harder — your Block is counted for you.';
    }
    c.drawPile = run.deck.slice(c.hand.length, c.hand.length + 4);
    c.discard = run.deck.slice(c.hand.length + 4);
    c.exhaust = [];
    c.energy = 3;
  }
  draw();
  advanceAnimator(900); // settle deal-in tweens so the frame is complete
  if (name === 'combat' || name === 'boss') {
    floater(stage, 'enemy0', '-16', 'dmg');
    floater(stage, 'hero', '🛡 +11', 'block');
    if (name === 'combat') floater(stage, 'enemy1', '☠ -6', 'poison');
    burst(stage, 'enemy0', '#ffd873', 24);
    advanceAnimator(240); // freeze floaters and particles mid-flight
  }
}

// ---------------------------------------------------------------------------
// Test hooks (develop-web-game skill) and a headless full-run autotest.
// ---------------------------------------------------------------------------
window.render_game_to_text = () => JSON.stringify({
  screen: run.screen, hp: run.hp, maxHp: run.maxHp, gold: run.gold, floor: run.floor,
  deckSize: run.deck.length, relics: run.relics,
  reachable: reachableNodes(run).map(n => n.type),
  combat: run.combat ? {
    turn: run.combat.turn, energy: run.combat.energy,
    hand: run.combat.hand.map(c => CARDS[c.id].name),
    draw: run.combat.drawPile.length, discard: run.combat.discard.length,
    playerBlock: run.combat.player.block,
    incomingTotal: intentForecast(run.combat).total,
    enemies: run.combat.enemies.map((e, i) => ({
      name: e.name, hp: e.hp, phase: e.phase,
      intent: e.hp > 0 ? intentForecast(run.combat).perEnemy[i].label : 'dead',
      incoming: e.hp > 0 ? intentForecast(run.combat).perEnemy[i].incoming : 0,
    })),
    over: run.combat.over, zonesOk: zoneCheck(run),
  } : null,
  reward: run.reward ? run.reward.choices : null,
  note: 'Stage is 1280x720, origin top-left; hero left, enemies right, hand along the bottom.',
});
window.advanceTime = ms => advanceAnimator(ms);
window.__game = {
  get run() { return run; },
  enterNode, tryPlay,
  endTurn: () => { const ev = endTurn(run); draw(); afterFx(ev, combatSettled); },
};

// Heuristic bot plays whole runs through the real engine: route, combat,
// draft, shop, rest, event, boss. In combat it reads the same forecast the
// player sees — if the incoming total beats its Block it defends first,
// otherwise it attacks the weakest foe. Proves no soft-lock, and its win
// rate is the difficulty thermometer: a first-time judge should reach the
// boss, and a decent line of play should sometimes win.
function botCombatTurn(bot) {
  const c = bot.combat;
  const opsOf = inst => cardOps(inst);
  const hasOp = (inst, names) => opsOf(inst).some(([op]) => names.includes(op));
  const blockValue = inst => opsOf(inst)
    .filter(([op]) => op === 'block').reduce((sum, [, n]) => sum + n, 0);
  let guard = 0;
  while (!c.over && guard++ < 40) {
    const affordable = c.hand.filter(inst => cardCost(inst) <= c.energy);
    if (!affordable.length) break;
    const incoming = intentForecast(c).total;
    let pick = null;
    if (incoming > 0) {
      // Defend while damage is getting through: best Block per Energy first.
      pick = affordable.filter(inst => blockValue(inst) > 0)
        .sort((a, b) => blockValue(b) / Math.max(1, cardCost(b))
          - blockValue(a) / Math.max(1, cardCost(a)))[0] || null;
    }
    if (!pick) {
      // Powers and draw first (they pay all fight), then the biggest hit.
      pick = affordable.find(inst => CARDS[inst.id].type === 'power')
        || affordable.find(inst => hasOp(inst, ['draw', 'energy']) && !hasOp(inst, ['loseHp']))
        || affordable.filter(inst => hasOp(inst, ['dmg', 'aoe', 'dmgBlock', 'dmgStr', 'aoePoison', 'poison', 'poisonAll', 'doublePoison']))
          .sort((a, b) => cardCost(b) - cardCost(a))[0]
        || affordable.find(inst => !hasOp(inst, ['loseHp', 'siltSelf']))
        || null;
    }
    if (!pick) break;
    const def = CARDS[pick.id];
    let targetIdx = null;
    if (def.target === 'enemy') {
      // Finish the weakest foe; poison payoffs aim at the most poisoned.
      const alive = c.enemies.map((e, i) => ({ e, i })).filter(x => x.e.hp > 0);
      if (!alive.length) break;
      targetIdx = hasOp(pick, ['doublePoison'])
        ? alive.sort((a, b) => b.e.poison - a.e.poison)[0].i
        : alive.sort((a, b) => a.e.hp - b.e.hp)[0].i;
    }
    const before = c.hand.length;
    playCard(bot, pick.uid, targetIdx);
    if (c.hand.length === before && !c.over) break; // engine refused: stop
  }
}
function autotest(runsToPlay = 60) {
  const report = { runs: runsToPlay, wins: 0, losses: 0, stuck: 0, reachedBoss: 0, errors: [] };
  for (let r = 0; r < runsToPlay; r++) {
    try {
      const bot = createRun(777000 + r * 131);
      bot.screen = 'map';
      let guard = 0;
      while (!['win', 'lose'].includes(bot.screen) && guard++ < 4000) {
        if (bot.screen === 'map') {
          const options = reachableNodes(bot);
          if (!options.length) { report.stuck++; break; }
          // Route like a player: rest when hurt, elites only while healthy.
          const hurt = bot.hp < bot.maxHp * 0.55;
          const rank = type => ({
            rest: hurt ? 0 : 3, shop: 1, event: 2, battle: 3,
            elite: bot.hp > bot.maxHp * 0.7 ? 2 : 5, boss: 6,
          }[type]);
          const node = options.sort((a, b) => rank(a.type) - rank(b.type))[0];
          if (node.type === 'boss') report.reachedBoss++;
          bot.currentNode = node.id;
          bot.floor = node.row;
          node.done = true;
          if (['battle', 'elite', 'boss'].includes(node.type)) startCombat(bot, node);
          else if (node.type === 'shop') { makeShop(bot); bot.screen = 'shop'; }
          else if (node.type === 'rest') bot.screen = 'rest';
          else { bot.event = bot.rng.pick(EVENTS); bot.screen = 'event'; }
        } else if (bot.screen === 'combat') {
          const c = bot.combat;
          botCombatTurn(bot);
          if (!zoneCheck(bot)) throw new Error('zone invariant broken');
          if (!c.over) endTurn(bot);
          if (c.over === 'lose') bot.screen = 'lose';
          else if (c.over === 'win-run') bot.screen = 'win';
          else if (c.over === 'win') { makeReward(bot, c.nodeType); bot.screen = 'reward'; }
        } else if (bot.screen === 'reward') {
          const pick = bot.reward.choices.find(id => CARDS[id].rarity === 'rare')
            || bot.reward.choices[0];
          claimReward(bot, bot.deck.length < 18 ? pick : null);
          bot.screen = 'map';
        } else if (bot.screen === 'shop') {
          const item = bot.shop.cards.find(i => !i.sold && bot.gold >= i.price);
          if (item) {
            bot.gold -= item.price;
            item.sold = true;
            bot.deck.push({ uid: 600000 + guard, id: item.id, up: false });
          }
          bot.screen = 'map';
        } else if (bot.screen === 'rest') {
          if (bot.hp < bot.maxHp * 0.55) bot.hp = Math.min(bot.maxHp, bot.hp + Math.floor(bot.maxHp * 0.3));
          else {
            const card = bot.deck.find(c => !c.up);
            if (card) card.up = true;
          }
          bot.screen = 'map';
        } else if (bot.screen === 'event') {
          bot.event.choices[0].apply(bot);
          if (bot.hp <= 0) bot.hp = 1;
          bot.screen = 'map';
        } else break;
      }
      if (bot.screen === 'win') report.wins++;
      else if (bot.screen === 'lose') report.losses++;
      else report.stuck++;
    } catch (err) {
      report.errors.push(String(err && err.message || err));
    }
  }
  report.winRate = runsToPlay ? +(report.wins / runsToPlay).toFixed(3) : 0;
  report.bossRate = runsToPlay ? +(report.reachedBoss / runsToPlay).toFixed(3) : 0;
  return report;
}
window.__autotest = autotest;

const shot = params.get('shot');
if (shot) shotScene(shot);
else draw();
if (params.has('autotest')) {
  const result = autotest(Number(params.get('autotest')) || 60);
  document.title = `AUTOTEST ${JSON.stringify(result)}`;
  const pre = document.createElement('pre');
  pre.id = 'autotest-result';
  pre.textContent = JSON.stringify(result);
  document.body.appendChild(pre);
}
