// Tidebound Chartkeeper — boot, input routing, screenshot scenes, test hooks.
// Screens: title -> map -> (combat -> reward | shop | rest | event) -> ... -> boss -> win/lose.
import {
  createRun, startCombat, playCard, endTurn, makeReward, claimReward, makeShop, gainRelic,
  nodeById, reachableNodes, zoneCheck, EVENTS, CARDS,
} from './combat-engine.js';
import { render, playFx, flyCard, floater, burst, cardHTML } from './chart-ui.js';
import { startAnimator, advanceAnimator } from './tween-timeline.js';
import { initAudio, sfx, toggleMute } from './deep-audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
let run = createRun(params.has('seed') ? Number(params.get('seed')) : (Math.random() * 1e9) | 0);
let busy = false, deckOpen = false;

function fit() {
  const k = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${k})`;
}
addEventListener('resize', fit); fit();
startAnimator();

function draw() {
  render(run, stage);
  if (deckOpen) showDeck();
  document.getElementById('status').textContent =
    `${run.screen}. HP ${run.hp}/${run.maxHp}, gold ${run.gold}, deck ${run.deck.length} cards.`;
}
function afterFx(events, then) {
  const wait = playFx(run, stage, events);
  busy = true;
  setTimeout(() => { busy = false; then && then(); }, Math.min(wait + 240, 2600));
}
function combatSettled() {
  const c = run.combat;
  if (!c || !c.over) { draw(); return; }
  if (c.over === 'lose') { run.screen = 'lose'; draw(); return; }
  if (c.over === 'win-run') { run.screen = 'win'; draw(); return; }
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
      : node.type === 'elite' ? 'Something old and hungry guards this route.' : 'Shapes circle in the lantern light.';
    const fx = startCombat(run, node);
    draw(); playFx(run, stage, fx);
  } else if (node.type === 'shop') { makeShop(run); run.screen = 'shop'; draw(); }
  else if (node.type === 'rest') { run.screen = 'rest'; draw(); }
  else { run.event = run.rng.pick(EVENTS); run.screen = 'event'; draw(); }
}
function backToMap(message) {
  run.screen = 'map';
  run.message = message || '';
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
    // First click arms targeting; if only one foe lives, just play it.
    const alive = c.enemies.map((e, i) => e.hp > 0 ? i : -1).filter(i => i >= 0);
    if (alive.length === 1) return tryPlay(uid, alive[0], fromEl);
    c.selected = c.selected === uid ? null : uid;
    sfx.click(); draw(); return;
  }
  if (fromEl) flyCard(stage, fromEl, def.target === 'enemy' ? `enemy${targetIdx}` : 'hero', def.name);
  const events = playCard(run, uid, targetIdx);
  draw();
  afterFx(events, combatSettled);
}

stage.addEventListener('click', e => {
  initAudio();
  const cardEl = e.target.closest('[data-card]');
  const actionEl = e.target.closest('[data-action]');
  const action = actionEl?.dataset.action;
  if (run.screen === 'combat' && cardEl && !action) {
    return tryPlay(Number(cardEl.dataset.card), null, cardEl);
  }
  if (!action || busy) return;
  switch (action) {
    case 'start': sfx.bell(); backToMap(); break;
    case 'restart': run = createRun((Math.random() * 1e9) | 0); backToMap(); break;
    case 'node': {
      const node = nodeById(run, actionEl.dataset.node);
      if (node && reachableNodes(run).includes(node)) { sfx.click(); enterNode(node); }
      break;
    }
    case 'target': {
      const c = run.combat;
      if (c && c.selected !== null) tryPlay(c.selected, Number(actionEl.dataset.target),
        stage.querySelector(`[data-card="${c.selected}"]`));
      break;
    }
    case 'end-turn': {
      sfx.click();
      const events = endTurn(run);
      draw();
      afterFx(events, combatSettled);
      break;
    }
    case 'reward': claimReward(run, actionEl.dataset.card); sfx.coin(); backToMap(); break;
    case 'reward-skip': claimReward(run, null); sfx.coin(); backToMap(); break;
    case 'buy-card': {
      const item = run.shop.cards[Number(actionEl.dataset.index)];
      if (!item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true;
        run.deck.push({ uid: Math.max(0, ...run.deck.map(c => c.uid)) + 1 + ((Math.random() * 1e6) | 0), id: item.id, up: false });
        sfx.coin(); draw();
      } break;
    }
    case 'buy-relic': {
      const r = run.shop.relic;
      if (r && !r.sold && run.gold >= r.price) { run.gold -= r.price; r.sold = true; gainRelic(run, r.id); sfx.coin(); draw(); }
      break;
    }
    case 'remove-card': {
      const s = run.shop;
      const i = run.deck.findIndex(c => CARDS[c.id].rarity === 'starter');
      if (!s.removed && run.gold >= s.removePrice && i >= 0) {
        run.gold -= s.removePrice; s.removed = true; run.deck.splice(i, 1); sfx.coin(); draw();
      } break;
    }
    case 'leave': sfx.click(); backToMap(); break;
    case 'rest-heal': run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * .3)); sfx.heal(); backToMap(); break;
    case 'rest-upgrade': run.screen = 'upgrade'; draw(); break;
    case 'upgrade': {
      const card = run.deck.find(c => c.uid === Number(actionEl.dataset.uid));
      if (card) card.up = true;
      sfx.bell(); backToMap(); break;
    }
    case 'event-choice': {
      const choice = run.event.choices[Number(actionEl.dataset.index)];
      run.message = choice.apply(run);
      sfx.bell(); backToMap(run.message); break;
    }
    case 'deck': deckOpen = true; draw(); break;
    case 'close-deck': deckOpen = false; draw(); break;
    case 'mute': { const m = toggleMute(); actionEl.textContent = m ? 'Muted' : 'Sound'; break; }
  }
});

addEventListener('keydown', e => {
  initAudio();
  if (e.key === 'f' || e.key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
    return;
  }
  if (run.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { backToMap(); return; }
  if (run.screen !== 'combat' || busy) return;
  const c = run.combat;
  if (e.key >= '1' && e.key <= '9') {
    const inst = c.hand[Number(e.key) - 1];
    if (inst) tryPlay(inst.uid, null, stage.querySelector(`[data-card="${inst.uid}"]`));
  } else if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
    e.preventDefault();
    const events = endTurn(run); draw(); afterFx(events, combatSettled);
  } else if (e.key === 'Escape') { c.selected = null; deckOpen = false; draw(); }
});

// ---------- deterministic screenshot scenes (?shot=map|combat|reward|boss) ----------
// Each scene is the densest honest frame of that system: full hand, intents, statuses,
// relics, floaters and particles already in flight.
function shotScene(name) {
  stage.classList.add('shot-mode');
  run = createRun(20261212);
  run.relics = ['brasscompass', 'tidepearl', 'inkquill', 'stormlantern'];
  run.gold = 187;
  if (name === 'map') {
    run.deck.push({ uid: 9001, id: 'maelstrom', up: true }, { uid: 9002, id: 'lanternheart', up: false },
      { uid: 9003, id: 'riptide', up: false }, { uid: 9004, id: 'venomtide', up: false });
    run.hp = 58;
    const first = run.map.find(n => n.row === 0);
    run.currentNode = first.id; first.done = true; run.floor = 0;
    run.screen = 'map';
  } else if (name === 'reward') {
    run.deck.push({ uid: 9001, id: 'riptide', up: true }, { uid: 9002, id: 'tidewall', up: false });
    run.hp = 49;
    run.reward = { choices: ['maelstrom', 'stormglass', 'drownedbell'], gold: 64, relic: 'coralcharm', taken: false };
    run.screen = 'reward';
  } else {
    const boss = name === 'boss';
    run.deck = ['harpoon', 'chartguard', 'sounding', 'maelstrom', 'lanternheart', 'coralblade',
      'tidewall', 'sextant', 'venomtide', 'anchorfall', 'chartcourse', 'abyssalward']
      .map((id, i) => ({ uid: 9100 + i, id, up: i % 4 === 0 }));
    run.hp = boss ? 44 : 57;
    run.floor = boss ? 7 : 4;
    const node = { type: boss ? 'boss' : 'elite', row: boss ? 7 : 4 };
    startCombat(run, node);
    const c = run.combat;
    if (!boss) { // stage a three-foe elite brawl for the play shot
      c.enemies = [
        { kind: 'kraken', name: 'Kraken Quartermaster', hp: 71, maxHp: 101, block: 0, strength: 3, weak: 0, vuln: 2, poison: 4, pattern: [['attack', 14]], intentIdx: 0, elite: true },
        { kind: 'jelly', name: 'Vellum Jelly', hp: 19, maxHp: 30, block: 0, strength: 0, weak: 1, vuln: 0, poison: 6, pattern: [['debuff', 1]], intentIdx: 0 },
        { kind: 'eel', name: 'Lantern Eel', hp: 26, maxHp: 35, block: 6, strength: 0, weak: 0, vuln: 1, poison: 0, pattern: [['attack', 9]], intentIdx: 0 },
      ];
    } else {
      c.enemies[0].hp = 118; c.enemies[0].poison = 5; c.enemies[0].vuln = 2; c.enemies[0].strength = 3;
    }
    c.turn = boss ? 6 : 3;
    c.player.block = 11; c.player.strength = 3; c.player.dex = 1;
    c.hand = ['maelstrom', 'coralblade', 'lanternheart', 'tidewall', 'anchorfall', 'sextant']
      .map((id, i) => ({ uid: 9200 + i, id, up: i === 0 }));
    c.drawPile = run.deck.slice(0, 4); c.discard = run.deck.slice(4, 7);
    c.energy = 3;
    run.message = boss ? 'The Meridian turns. Its next blow is telegraphed — spend your Block wisely.'
      : 'Maelstrom is ready. Poison ticks, intents glow — chart the kill.';
  }
  draw();
  advanceAnimator(900); // settle deal-in tweens so the frame is complete
  if (name === 'combat' || name === 'boss') {
    floater(stage, 'enemy0', '-16', 'dmg');
    floater(stage, 'hero', '🛡 +11', 'block');
    if (name === 'combat') floater(stage, 'enemy1', '☠ -6', 'poison');
    burst(stage, 'enemy0', '#ffd873', 26);
    advanceAnimator(260); // freeze floaters/particles mid-flight for the frame
  }
}

// ---------- test hooks (develop-web-game skill) ----------
window.render_game_to_text = () => JSON.stringify({
  screen: run.screen, hp: run.hp, maxHp: run.maxHp, gold: run.gold, floor: run.floor,
  deckSize: run.deck.length, relics: run.relics,
  reachable: reachableNodes(run).map(n => n.type),
  combat: run.combat ? {
    turn: run.combat.turn, energy: run.combat.energy,
    hand: run.combat.hand.map(c => CARDS[c.id].name),
    draw: run.combat.drawPile.length, discard: run.combat.discard.length,
    playerBlock: run.combat.player.block,
    enemies: run.combat.enemies.map(e => ({ name: e.name, hp: e.hp, intent: e.hp > 0 ? undefined : 'dead' })),
    over: run.combat.over, zonesOk: zoneCheck(run),
  } : null,
  reward: run.reward ? run.reward.choices : null,
  note: 'Stage is 1280x720, origin top-left; hero left, enemies right, hand along the bottom.',
});
window.advanceTime = ms => advanceAnimator(ms);
window.__game = { get run() { return run; }, enterNode, tryPlay, endTurn: () => { const ev = endTurn(run); draw(); afterFx(ev, combatSettled); } };

const shot = params.get('shot');
if (shot) shotScene(shot); else draw();
