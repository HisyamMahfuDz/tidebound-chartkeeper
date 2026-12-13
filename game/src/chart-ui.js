// Tidebound Chartkeeper — screens, rendering and juice.
// Revision pass (13 Dec 2026) answering the outside critique point by point:
// the hand sits fully on stage, intents show their type and the exact HP you
// will lose after Block, keywords explain themselves on hover, narration lives
// in its own panel instead of over the sprites, damage numbers keep to their
// own lane, map labels sit on parchment pills, and hits land with trauma
// shake, hit-stop, a foe lunge and a dissolving death.
import {
  CARDS, RELICS, KEYWORDS, cardCost, cardText, intentForecast,
  reachableNodes, nodeById, runScore,
} from './combat-engine.js?v=13';
import { heroSVG, enemySVG, glyphSVG, cardArtSVG, backdropSVG } from './abyss-art.js?v=13';
import { tween, setNow, stagger, timeline } from './tween-timeline.js?v=13';
import { sfx, isMuted } from './deep-audio.js?v=13';

export const NODE_ICON = { battle: '⚔', elite: '☠', event: '?', rest: '🔥', shop: '⚖', boss: '♛' };
export const NODE_LABEL = { battle: 'Battle', elite: 'Elite', event: 'Event', rest: 'Rest', shop: 'Shop', boss: 'Boss' };
const TYPE_COLOR = { attack: '#b03a2e', skill: '#14624c', power: '#6d4fa8', curse: '#5e4a1e' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Wrap glossary words in card text so the keyword explains itself in
// place — hover on desktop, tap or keyboard focus everywhere else.
function keyworded(text) {
  let out = esc(text);
  for (const word of Object.keys(KEYWORDS)) {
    out = out.replace(new RegExp(`\\b(${word})\\b`, 'g'),
      `<span class="kw" tabindex="0" data-tip="${esc(word)} — ${esc(KEYWORDS[word])}">$1</span>`);
  }
  return out;
}

export function cardHTML(inst, { big = false, key = null, affordable = true, selected = false } = {}) {
  const def = CARDS[inst.id];
  const classes = ['card', `rarity-${def.rarity}`, big ? 'big' : '',
    affordable ? '' : 'unaffordable', selected ? 'selected' : ''].join(' ');
  return `<div class="${classes}" data-card="${inst.uid ?? inst.id}" role="button" aria-label="${esc(def.name)}">
    <div class="cost" data-tip="Energy — ${esc(KEYWORDS.Energy)}">${cardCost(inst)}</div>
    <div class="cname">${esc(def.name)}${inst.up ? ' +' : ''}</div>
    <div class="cart">${cardArtSVG(def)}</div>
    <div class="ctype" style="background:${TYPE_COLOR[def.type]}">${def.type} · ${def.rarity}</div>
    <div class="ctext">${keyworded(cardText(inst))}</div>
    ${key !== null ? `<div class="key">${key}</div>` : ''}
  </div>`;
}

function hudHTML(run) {
  const relics = run.relics.map(id =>
    `<div class="relic" tabindex="0" data-tip="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${glyphSVG(RELICS[id].icon)}</div>`).join('');
  const hpPct = Math.max(0, run.hp / run.maxHp * 100);
  return `<div id="hud">
    <div class="brand">TIDEBOUND <b>CHARTKEEPER</b></div>
    <div class="hud-stat">❤ <div class="hpbar"><i style="width:${hpPct}%"></i><span>${run.hp} / ${run.maxHp}</span></div></div>
    <div class="hud-stat" style="color:#ffd873">◉ ${run.gold}</div>
    <div class="hud-stat">🂡 ${run.deck.length}</div>
    <div class="hud-stat">⚓ Floor ${run.floor + 1} / 8</div>
    <div class="relic-bar">${relics}</div>
    <button class="hud-btn" data-action="deck">Deck</button>
    <button class="hud-btn" data-action="mute" id="mute-btn">${isMuted() ? 'Muted' : 'Sound'}</button>
  </div>`;
}

function titleHTML(hasSave = false) {
  const preview = ['maelstrom', 'lanternheart', 'meridian'].map((id, i) =>
    `<div style="transform:rotate(${(i - 1) * 6}deg) translateY(${Math.abs(i - 1) * 10}px)">${cardHTML({ id, up: false })}</div>`).join('');
  return `<div class="title-wrap screen-fade">
    <div class="build-tag" aria-hidden="true">v1.3</div>
    <div class="game-title">TIDEBOUND<span class="t2">CHARTKEEPER</span></div>
    <div class="tagline">Chart the drowned meridian. Your deck is your compass — death redraws the map.</div>
    <div class="title-row">
      <div class="title-hero">${heroSVG()}</div>
      <div class="howto"><h3>HOW A RUN WORKS</h3>
        <div class="step"><b class="step-no">1</b><span>Pick a route on the <b>branching chart</b> — battles, elites, shops, rests, events. Elites pay relics; rests keep you alive.</span></div>
        <div class="step"><b class="step-no">2</b><span>Draw <b>5 cards</b>, spend <b>3 Energy</b>. Every foe <b>telegraphs its next move</b> — the badge even counts your Block for you.</span></div>
        <div class="step"><b class="step-no">3</b><span>Win to <b>draft 1 of 3 cards</b> (or skip for gold and breath), then break <b>The Sunken Meridian</b> on floor 8.</span></div>
        <div class="keys"><b>Keys:</b> 1–9 play a card · E end turn · Esc cancel · F fullscreen</div></div>
      <div class="title-foe">${enemySVG('kraken')}</div>
    </div>
    <div class="title-cards">${preview}</div>
    <div class="title-actions">
      <button class="btn title-start" data-action="start">⚓ &nbsp;Begin the Descent</button>
      ${hasSave ? '<button class="btn ghost title-continue" data-action="continue">↻ &nbsp;Continue the Chart</button>' : ''}
    </div>
  </div>`;
}

function mapHTML(run) {
  const reach = new Set(reachableNodes(run).map(n => n.id));
  const rowY = row => 11 + row * 11.1;
  const edges = run.map.flatMap(node => node.edges.map(toId => {
    const target = nodeById(run, toId);
    const hot = reach.has(toId) && (run.currentNode === node.id || !run.currentNode);
    const x1 = node.x * 7.4, y1 = rowY(node.row) * 6.1;
    const x2 = target.x * 7.4, y2 = rowY(target.row) * 6.1;
    return `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2} ${x2} ${y2}" fill="none"
      stroke="${hot ? '#b03a2e' : '#7a5a2e'}" stroke-width="${hot ? 4.4 : 2.6}"
      stroke-dasharray="7 6" opacity="${hot ? .95 : .5}"/>`;
  })).join('');
  const nodes = run.map.map(node => {
    const open = reach.has(node.id);
    return `<button class="map-node ${node.type} ${node.done ? 'done' : ''} ${open ? 'reachable' : 'locked'}"
      style="left:${node.x}%;top:${rowY(node.row)}%" data-action="node" data-node="${node.id}"
      ${open ? '' : 'disabled'} aria-label="${NODE_LABEL[node.type]}">${NODE_ICON[node.type]}</button>`;
  }).join('');
  const labels = run.map.map(node =>
    `<div class="node-label ${node.type}${node.x > 70 && node.type !== 'boss' ? ' flip' : ''}" style="left:${node.x}%;top:${rowY(node.row)}%">${NODE_LABEL[node.type]}</div>`).join('');
  const marker = run.currentNode ? (() => {
    const node = nodeById(run, run.currentNode);
    return `<div class="map-hero-marker" style="left:calc(${node.x}% + 40px);top:calc(${rowY(node.row)}% - 36px)">${heroSVG()}</div>`;
  })() : '';
  const counts = {};
  for (const card of run.deck) {
    const k = card.id + (card.up ? '+' : '');
    counts[k] = (counts[k] || 0) + 1;
  }
  const deckList = Object.entries(counts).sort().map(([k, n]) =>
    `<div class="${k.endsWith('+') ? 'up' : ''}"><span>${esc(CARDS[k.replace('+', '')].name)}${k.endsWith('+') ? ' +' : ''}</span><b>×${n}</b></div>`).join('');
  const legendText = {
    battle: 'Draft a card after', elite: 'Relic + richer draft', event: 'A choice, a price',
    rest: 'Heal or upgrade', shop: 'Buy cards & relics', boss: 'End the run — or you',
  };
  const legend = Object.keys(NODE_ICON).map(type =>
    `<div class="legend-row"><div class="legend-dot">${NODE_ICON[type]}</div>
     <div><b>${NODE_LABEL[type]}</b><br><small>${legendText[type]}</small></div></div>`).join('');
  return `<div class="map-layout screen-fade">
    <div class="panel"><h2>YOUR DECK · ${run.deck.length}</h2><div class="deck-list">${deckList}</div>
      <p class="panel-note"><b>Drafting:</b> every win offers 1 of 3 cards. A lean deck draws its best charts more often — skipping pays gold and heals.</p>
      <p class="panel-note"><b>Intents:</b> foes telegraph their next move and the badge counts your Block. Block the big hits, race the buffs.</p>
      <p class="panel-note">Relics: <b style="color:#ffd873">${run.relics.map(id => RELICS[id].name).join(', ')}</b></p></div>
    <div class="chart"><div class="chart-title">✦ CHART OF THE DROWNED MERIDIAN ✦</div>
      <svg class="edges" viewBox="0 0 740 610" preserveAspectRatio="none">${edges}</svg>${nodes}${labels}${marker}</div>
    <div class="panel"><h2>CHOOSE YOUR ROUTE</h2><p>${run.currentNode
        ? 'The glowing routes are open. Lines never cross — what you see is the wager you take.'
        : 'Begin at any glowing battle. Chart a path to the <b style="color:#ffd873">Sunken Meridian</b> at the bottom.'}</p>
      <div style="margin-top:10px">${legend}</div>
      <p class="objective-note"><b>Objective:</b> reach the boss on floor 8 with enough HP, Block and Poison to break the Meridian.</p></div>
  </div>`;
}

function chipsHTML(actor, isHero) {
  const chip = (cls, word, label) =>
    `<span class="chip ${cls}" tabindex="0" data-tip="${esc(word)} — ${esc(KEYWORDS[word] || '')}">${label}</span>`;
  const chips = [];
  if (actor.block > 0) chips.push(chip('block', 'Block', `🛡 Block ${actor.block}`));
  if (actor.strength > 0) chips.push(chip('str', 'Strength', `▲ STR ${actor.strength}`));
  if (isHero && actor.dex > 0) chips.push(chip('str', 'Dexterity', `▲ DEX ${actor.dex}`));
  if (actor.poison > 0) chips.push(chip('poison', 'Poison', `☠ Poison ${actor.poison}`));
  if (actor.weak > 0) chips.push(chip('weak', 'Weak', `Weak ${actor.weak}`));
  if (actor.vuln > 0) chips.push(chip('vuln', 'Vulnerable', `Vulnerable ${actor.vuln}`));
  if (isHero && actor.regen > 0) chips.push(chip('poison', 'Regen', `Regen ${actor.regen}`));
  return `<div class="chips">${chips.join('')}</div>`;
}

// The badge shows this foe's slice of the shared-Block forecast: foes act
// in order, so "you take X" already accounts for Block earlier foes ate.
function intentBadge(intent) {
  const tip = {
    attack: `Next turn it attacks for ${intent.amount}. Foes strike in order against one Block pool — after the foes before it, you take ${intent.incoming} from this hit.`,
    defend: `Next turn it gains ${intent.amount} Block.`,
    buff: `Next turn it gains +${intent.amount} Strength — every later hit grows.`,
    debuff: 'Next turn you gain Weak and Vulnerable — later attackers this turn hit harder.',
    silt: 'Next turn a Silted Chart curse is stuffed into your discard pile.',
    poisoned: 'Poison finishes it at the end of your turn. It never swings.',
  }[intent.kind];
  const danger = intent.kind === 'attack' && intent.incoming >= 12 ? ' danger' : '';
  return `<div class="intent intent-${intent.kind}${danger}" tabindex="0" data-tip="${esc(tip)}">
    <span class="intent-main">${intent.label}</span>${intent.sub ? `<span class="intent-sub">${intent.sub}</span>` : ''}
  </div>`;
}

function combatHTML(run) {
  const c = run.combat;
  const aliveCount = c.enemies.filter(e => e.hp > 0).length;
  const objective = c.nodeType === 'boss'
    ? '♛ <b>THE SUNKEN MERIDIAN</b> — break the chart, end the run'
    : c.nodeType === 'elite' ? '☠ <b>ELITE</b> — win a relic and a richer draft'
    : `⚔ Turn <b>${c.turn}</b> — defeat ${aliveCount} foe${aliveCount > 1 ? 's' : ''}, draft a card`;
  const forecast = intentForecast(c);
  const incomingTotal = forecast.total;
  const foeX = c.enemies.length === 1 ? [806] : c.enemies.length === 2 ? [636, 906] : [536, 752, 964];
  const foes = c.enemies.map((enemy, i) => `
    <div class="actor enemy ${c.enemies.length === 1 ? 'solo' : ''} ${enemy.hp <= 0 ? 'dead' : ''}
        ${c.selected !== null && enemy.hp > 0 ? 'targetable' : ''}"
        style="left:${foeX[i]}px" data-actor="enemy${i}" data-action="target" data-target="${i}">
      ${enemy.hp > 0 ? intentBadge(forecast.perEnemy[i]) : ''}
      ${enemySVG(enemy.kind)}
      <div class="actor-name">${esc(enemy.name)}</div>
      <div class="actor-hp"><i style="width:${Math.max(0, enemy.hp / enemy.maxHp * 100)}%"></i>
        <span>${Math.max(0, enemy.hp)} / ${enemy.maxHp}</span></div>
      ${chipsHTML(enemy, false)}
      ${enemy.phase === 2 && enemy.hp > 0 ? '<div class="phase-tag">CHART TORN · PHASE II</div>' : ''}
    </div>`).join('');
  const hand = c.hand.map((inst, i) => {
    const mid = (c.hand.length - 1) / 2;
    const rot = (i - mid) * 3.4;
    const lift = Math.abs(i - mid) * 6;
    return `<div class="card-slot ${c.selected === inst.uid ? 'selected' : ''}" data-slot="${inst.uid}">
      <div style="transform:rotate(${rot}deg) translateY(${lift}px)" data-fan>
      ${cardHTML(inst, { key: i + 1, affordable: cardCost(inst) <= c.energy, selected: c.selected === inst.uid })}
      </div></div>`;
  }).join('');
  return `<div class="combat screen-fade">
    <div class="objective">${objective}</div>
    ${incomingTotal > 0
      ? `<div class="incoming" tabindex="0" data-tip="Total HP you will lose next turn at your current Block. Play Block cards to cut it.">⚠ Incoming after Block: <b>${incomingTotal}</b></div>`
      : '<div class="incoming safe">✓ Nothing gets through your Block</div>'}
    ${c.selected !== null ? '<div class="target-prompt">Choose a target — Esc to cancel</div>' : ''}
    <div class="actor hero" data-actor="hero">${heroSVG()}
      <div class="actor-name">The Chartkeeper</div>
      <div class="actor-hp"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i>
        <span>${run.hp} / ${run.maxHp}</span></div>
      ${chipsHTML(c.player, true)}</div>
    ${foes}
    <div class="combat-log" id="combat-log">${esc(run.message || '')}</div>
    <div class="energy-orb"><div><b>${c.energy}</b><small>ENERGY</small></div></div>
    <div class="pile draw"><div class="stack">${glyphSVG('compass')}</div><b>Draw ${c.drawPile.length}</b></div>
    <div class="pile discard"><div class="stack">${glyphSVG('ink')}</div><b>Discard ${c.discard.length}</b></div>
    <button class="btn end-turn" data-action="end-turn">End Turn ⏵</button>
    <div class="hand">${hand}</div>
  </div>`;
}

function rewardHTML(run) {
  const r = run.reward;
  const cards = r.choices.map(id =>
    `<div data-action="reward" data-card="${id}">${cardHTML({ id, up: false }, { big: true })}</div>`).join('');
  return `<div class="overlay screen-fade"><h1>✦ SPOILS OF THE DEEP ✦</h1>
    <div class="sub">The current settles. Add one chart to your deck — or sail on leaner and get paid for it.</div>
    <div class="reward-row">${cards}</div>
    <div class="loot-bar"><span class="loot" style="color:#ffd873">◉ +${r.gold} gold</span>
      ${r.relic ? `<span class="loot">Relic: ${esc(RELICS[r.relic].name)} — ${esc(RELICS[r.relic].text)}</span>` : ''}
      <button class="btn ghost" data-action="reward-skip">Skip card · +${r.skipGold} gold · heal ${r.skipHeal}</button></div>
    <div class="sub deck-line">Your deck (${run.deck.length}): ${run.deck.map(c => esc(CARDS[c.id].name) + (c.up ? ' +' : '')).join(' · ')}</div></div>`;
}

function shopHTML(run) {
  const s = run.shop;
  const items = s.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">
    ${cardHTML({ id: item.id, up: false })}
    <div class="price"><button class="btn small" data-action="buy-card" data-index="${i}"
      ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `◉ ${item.price}`}</button></div></div>`).join('');
  return `<div class="overlay screen-fade"><h1>⚖ THE SALVAGE MARKET</h1>
    <div class="sub">A crab merchant clicks her claws. “Charts, relics, no refunds below the thermocline.” &nbsp;·&nbsp; You hold <b style="color:#ffd873">◉ ${run.gold}</b></div>
    <div class="shop-grid">${items}</div>
    <div class="loot-bar">
      ${s.relic ? `<button class="btn ghost" data-action="buy-relic" ${s.relic.sold || run.gold < s.relic.price ? 'disabled' : ''}>
        ${s.relic.sold ? 'Relic sold' : `Relic: ${esc(RELICS[s.relic.id].name)} — ◉ ${s.relic.price}`}</button>` : ''}
      <button class="btn ghost" data-action="remove-card" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>
        ${s.removed ? 'Card removed' : `Remove a starter card — ◉ ${s.removePrice}`}</button>
      <button class="btn" data-action="leave">Sail on ⏵</button></div></div>`;
}

function restHTML(run) {
  const heal = Math.floor(run.maxHp * 0.3);
  return `<div class="overlay screen-fade"><h1>🔥 A DRY POCKET OF AIR</h1>
    <div class="sub">Bioluminescent moss, a beached rowboat, silence. Rest, or sharpen your charts.</div>
    <div class="event-art">${heroSVG()}</div>
    <div class="choice-row">
      <button class="choice" data-action="rest-heal"><h3>Rest</h3>
        <p>Sleep in the rowboat while the tide keeps watch.</p>
        <div class="hint">Heal ${heal} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + heal)})</div></button>
      <button class="choice" data-action="rest-upgrade"><h3>Re-chart</h3>
        <p>Redraw one card by lantern light, stronger than before.</p>
        <div class="hint">Upgrade a card in your deck</div></button>
    </div></div>`;
}

function upgradeHTML(run) {
  const cards = run.deck.filter(c => !c.up).map(c =>
    `<button class="mini-card" data-action="upgrade" data-uid="${c.uid}">
      <b>${esc(CARDS[c.id].name)} +</b><span>${esc(cardText({ ...c, up: true }))}</span></button>`).join('');
  return `<div class="overlay screen-fade"><h1>✦ RE-CHART A CARD ✦</h1>
    <div class="sub">Choose the card to upgrade for the rest of the run.</div>
    <div class="upgrade-grid">${cards || '<p>Every card is already upgraded.</p>'}</div>
    <div class="loot-bar"><button class="btn ghost" data-action="leave">Back</button></div></div>`;
}

function eventHTML(run) {
  const ev = run.event;
  return `<div class="overlay screen-fade"><h1>${esc(ev.title).toUpperCase()}</h1>
    <div class="event-art">${enemySVG('jelly')}</div>
    <div class="event-body">${esc(ev.body)}</div>
    <div class="choice-row">${ev.choices.map((choice, i) =>
      `<button class="choice" data-action="event-choice" data-index="${i}">
        <h3>${esc(choice.label)}</h3><div class="hint">${esc(choice.hint)}</div></button>`).join('')}</div></div>`;
}

function endHTML(run, won) {
  const s = run.stats;
  const stat = (value, label) => `<div class="end-stat"><b>${value}</b><small>${label}</small></div>`;
  return `<div class="overlay screen-fade">
    <h1>${won ? '✦ THE MERIDIAN IS CHARTED ✦' : 'THE TIDE TAKES THE CHART'}</h1>
    <div class="sub">${won
      ? 'The Sunken Meridian folds into your atlas. Somewhere above, a lighthouse relights itself.'
      : 'Your charts drift down to join the archive. The next keeper will find them — and begin again.'}</div>
    <div class="event-art">${won ? heroSVG() : enemySVG('meridian')}</div>
    <div class="end-score">RUN SCORE <b>${runScore(run, won).toLocaleString('en-US')}</b></div>
    <div class="end-stats">
      ${stat(run.floor + 1, 'FLOORS CHARTED')}${stat(s.battles, 'BATTLES')}${stat(s.turns, 'TURNS')}
      ${stat(s.cardsPlayed, 'CARDS PLAYED')}${stat(s.damageDealt, 'DAMAGE DEALT')}
      ${stat(run.deck.length, 'FINAL DECK')}${stat(run.relics.length, 'RELICS')}
    </div>
    <div class="loot-bar"><button class="btn" data-action="restart" style="font-size:22px;padding:14px 44px">↻ &nbsp;New Run — Redraw the Chart</button></div></div>`;
}

// Rendering keeps its layers alive between draws. The backdrop, HUD shell,
// fx layer and banner are built once and only touched when their content
// actually changes, so a click never repaints the whole sea or wipes
// floaters mid-flight. The screen fade and the deal-in stagger belong to
// arriving somewhere new: replaying them on every same-screen update (play
// a card, end the turn, buy an item) read as the whole game blinking,
// worst on a phone GPU. Same-screen draws now swap content in place, and
// only cards that were not already in hand deal in.
let lastScreen = null;
let lastBackdropKey = null;
let lastHudHTML = null;
let prevHandUids = new Set();

// Looping CSS animations (bobbing actors, pulsing intents) restart from
// phase zero whenever their element is rebuilt, which made every click
// visibly jump the cast. A negative delay taken from the page clock keeps
// each loop at the phase it would have reached had it never been rebuilt.
const LOOP_DURATIONS = [
  ['.actor.hero', 3.8], ['.actor.enemy', 4.4], ['.title-hero', 3.4],
  ['.title-foe', 4.1], ['.event-art', 4], ['.intent', 1.6],
  ['.incoming', 1.2], ['.energy-orb', 2.2], ['.map-node.reachable', 1.5],
];
function syncLoopPhases(stage) {
  const now = performance.now() / 1000;
  for (const [selector, duration] of LOOP_DURATIONS) {
    for (const el of stage.querySelectorAll(selector)) {
      el.style.animationDelay = `${-(now % duration).toFixed(3)}s`;
    }
  }
}

function ensureLayers(stage) {
  if (stage.querySelector('#screen')) return;
  stage.innerHTML = '<div id="backdrop-layer"></div><div id="screen"></div>'
    + '<div id="hud-layer"></div><div id="fx"></div><div id="banner"></div>';
  lastScreen = null;
  lastBackdropKey = null;
  lastHudHTML = null;
  prevHandUids = new Set();
}

export function render(run, stage, opts = {}) {
  const screens = {
    title: () => titleHTML(!!opts.hasSave), map: () => mapHTML(run), combat: () => combatHTML(run),
    reward: () => rewardHTML(run), shop: () => shopHTML(run), rest: () => restHTML(run),
    upgrade: () => upgradeHTML(run), event: () => eventHTML(run),
    win: () => endHTML(run, true), lose: () => endHTML(run, false),
  };
  ensureLayers(stage);
  const backdropKey = run.seed % 97 + 3;
  if (backdropKey !== lastBackdropKey) {
    stage.querySelector('#backdrop-layer').innerHTML = backdropSVG(backdropKey);
    lastBackdropKey = backdropKey;
  }
  const arrived = run.screen !== lastScreen;
  let html = (screens[run.screen] || screens.title)();
  if (!arrived) html = html.replace(' screen-fade', '');
  stage.querySelector('#screen').innerHTML = html;
  const hud = run.screen === 'title' ? '' : hudHTML(run);
  if (hud !== lastHudHTML) {
    stage.querySelector('#hud-layer').innerHTML = hud;
    lastHudHTML = hud;
  }
  for (const modal of stage.querySelectorAll(':scope > .modal')) modal.remove();
  syncLoopPhases(stage);
  // Cards deal in centre-out with a back.out overshoot; transforms only.
  // Cards already in hand stay exactly where they were.
  const slots = [...stage.querySelectorAll('.hand .card-slot')];
  const fresh = slots.filter(el => !prevHandUids.has(Number(el.dataset.slot)));
  fresh.forEach(el => setNow(el, { y: 80, opacity: 0, rotation: 5 }));
  stagger(fresh, { y: 0, opacity: 1, rotation: 0, duration: 0.42, ease: 'back.out' }, 0.055);
  prevHandUids = new Set(slots.map(el => Number(el.dataset.slot)));
  if (arrived) {
    const picks = [...stage.querySelectorAll('.reward-row > div, .shop-grid .shop-item')];
    picks.forEach(el => setNow(el, { y: 56, opacity: 0, scale: 0.92 }));
    stagger(picks, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out' }, 0.09);
  }
  lastScreen = run.screen;
}

// ---------------------------------------------------------------------------
// Juice: trauma shake, hit-stop, lunges, floaters in their own lane, bursts.
// Tiers follow the game-feel skill: small / medium / large bundles per event,
// shake decays in real time, only the newest hit-stop owns the restore.
// ---------------------------------------------------------------------------
let trauma = 0;
let shakeRaf = null;
export function addTrauma(stage, amount) {
  trauma = Math.min(1, trauma + amount);
  if (shakeRaf) return;
  const screen = stage.querySelector('#screen');
  if (!screen) { trauma = 0; return; }
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    trauma = Math.max(0, trauma - 1.6 * dt);
    const shake = trauma * trauma;
    const t = now / 1000;
    screen.style.transform = shake > 0.001
      ? `translate(${(Math.sin(t * 47) * 13 * shake).toFixed(1)}px, ${(Math.cos(t * 39) * 9 * shake).toFixed(1)}px) rotate(${(Math.sin(t * 31) * 0.7 * shake).toFixed(2)}deg)`
      : '';
    if (trauma > 0) shakeRaf = requestAnimationFrame(frame);
    else { shakeRaf = null; screen.style.transform = ''; }
  };
  shakeRaf = requestAnimationFrame(frame);
}

let hitStopId = 0;
export function hitStop(stage, ms = 80) {
  const id = ++hitStopId;
  stage.classList.add('hit-stop');
  setTimeout(() => { if (id === hitStopId) stage.classList.remove('hit-stop'); }, ms);
}

function actorEl(stage, name) { return stage.querySelector(`[data-actor="${name}"]`); }
function centre(stage, el) {
  const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect();
  const k = 1280 / b.width;
  return { x: (a.left + a.width / 2 - b.left) * k, y: (a.top + a.height / 3 - b.top) * k };
}

// Floaters rise in a lane beside the actor, never across the intent badge.
let floaterLane = 0;
export function floater(stage, target, text, cls) {
  const el = actorEl(stage, target), fx = stage.querySelector('#fx');
  if (!el || !fx) return;
  const p = centre(stage, el);
  const lane = (floaterLane++ % 3 - 1) * 46;
  const f = document.createElement('div');
  f.className = `floater ${cls}`;
  f.textContent = text;
  f.style.left = `${p.x - 34 + lane}px`;
  f.style.top = `${p.y + 58}px`;
  fx.appendChild(f);
  setNow(f, { y: 14, opacity: 0, scale: 0.6 });
  timeline()
    .add(() => tween(f, { y: -34, opacity: 1, scale: 1.18, duration: 0.3, ease: 'back.out' }))
    .add(() => tween(f, {
      y: -86, opacity: 0, scale: 1, duration: 0.55, ease: 'power1.out',
      onComplete: () => f.remove(),
    }), '+=0.36')
    .play();
}

export function burst(stage, target, color = '#ffd873', count = 22) {
  const el = actorEl(stage, target), fx = stage.querySelector('#fx');
  if (!el || !fx) return;
  const p = centre(stage, el);
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    const size = 4 + Math.random() * 8;
    dot.className = 'particle';
    dot.style.cssText = `left:${p.x}px;top:${p.y}px;width:${size}px;height:${size}px;`
      + `background:${color};box-shadow:0 0 12px ${color}`;
    fx.appendChild(dot);
    const ang = Math.random() * Math.PI * 2;
    const dist = 46 + Math.random() * 120;
    setNow(dot, { opacity: 1, scale: 1 });
    tween(dot, {
      x: Math.cos(ang) * dist, y: Math.sin(ang) * dist - 34,
      opacity: 0, scale: 0.25, duration: 0.55 + Math.random() * 0.45,
      ease: 'power2.out', onComplete: () => dot.remove(),
    });
  }
}

export function shakeActor(stage, target) {
  const el = actorEl(stage, target);
  if (!el) return;
  el.classList.remove('shake', 'flash');
  void el.offsetWidth;
  el.classList.add('shake', 'flash');
  setTimeout(() => el.classList.remove('flash'), 190);
  setTimeout(() => el.classList.remove('shake'), 460);
}

// The foe lunges toward the hero before its blow lands; the hero answers in kind.
export function lunge(stage, target, towardHero = true) {
  const el = actorEl(stage, target);
  if (!el) return;
  const dir = towardHero ? -1 : 1;
  timeline()
    .add(() => tween(el, { x: dir * 16, rotation: dir * -2, duration: 0.16, ease: 'power2.out' }))
    .add(() => tween(el, { x: dir * 64, scale: 1.06, duration: 0.13, ease: 'power2.in' }), '+=0.02')
    .add(() => tween(el, { x: 0, rotation: 0, scale: 1, duration: 0.34, ease: 'back.out' }), '+=0.05')
    .play();
}

export function deathDissolve(stage, target) {
  const el = actorEl(stage, target);
  if (!el) return;
  burst(stage, target, '#c9fff0', 36);
  burst(stage, target, '#ffd873', 22);
  el.classList.add('dying');
}

export function phaseBanner(stage, name) {
  const banner = stage.querySelector('#banner');
  if (!banner) return;
  banner.innerHTML = `<div class="phase-banner">✦ THE CHART TEARS ✦<small>${esc(name)} fights differently now — read the new intent</small></div>`;
  const el = banner.firstElementChild;
  setNow(el, { y: -26, opacity: 0, scale: 0.94 });
  timeline()
    .add(() => tween(el, { y: 0, opacity: 1, scale: 1, duration: 0.38, ease: 'back.out' }))
    .add(() => tween(el, { y: -18, opacity: 0, duration: 0.4, ease: 'power1.out', onComplete: () => el.remove() }), '+=1.5')
    .play();
  addTrauma(stage, 0.75);
  sfx.bell();
}

export function flyCard(stage, fromEl, target, label) {
  const fx = stage.querySelector('#fx'), dest = actorEl(stage, target);
  if (!fx || !dest || !fromEl) return;
  const a = centre(stage, fromEl), b = centre(stage, dest);
  const ghost = document.createElement('div');
  ghost.className = 'flying-card';
  ghost.textContent = label;
  ghost.style.left = `${a.x - 46}px`;
  ghost.style.top = `${a.y - 65}px`;
  fx.appendChild(ghost);
  setNow(ghost, { scale: 1, rotation: -6, opacity: 1 });
  tween(ghost, {
    x: b.x - a.x, y: b.y - a.y, scale: 0.42, rotation: 14, opacity: 0.25,
    duration: 0.38, ease: 'power2.in', onComplete: () => ghost.remove(),
  });
}

// Engine events become animation and sound, sequenced with real spacing so a
// multi-hit card reads as separate blows, each with its own tier of juice.
export function playFx(run, stage, events) {
  let delay = 0;
  const fire = (fn, at) => setTimeout(fn, at);
  for (const ev of events) {
    const at = delay;
    switch (ev.kind) {
      case 'log': {
        run.message = ev.text;
        const log = stage.querySelector('#combat-log');
        if (log) log.textContent = ev.text;
        break;
      }
      case 'draw': fire(() => sfx.draw(), at); break;
      case 'play': fire(() => sfx.play(), at); delay += 170; break;
      case 'dmg':
        fire(() => {
          floater(stage, ev.target, `-${ev.amount}`, ev.target === 'hero' ? 'hurt' : 'dmg');
          burst(stage, ev.target, ev.target === 'hero' ? '#ff8a6b' : '#ffd873', ev.heavy ? 30 : 20);
          shakeActor(stage, ev.target);
          addTrauma(stage, ev.heavy ? 0.62 : 0.34);
          if (ev.heavy) hitStop(stage, 90);
          if (ev.target === 'hero') sfx.hurt();
          else if (ev.heavy) sfx.heavy();
          else sfx.hit();
        }, at);
        delay += 280;
        break;
      case 'blocked':
        fire(() => { floater(stage, ev.target, 'BLOCKED', 'block'); sfx.block(); }, at);
        delay += 210;
        break;
      case 'block':
        fire(() => { floater(stage, ev.target, `🛡 +${ev.amount}`, 'block'); sfx.block(); }, at);
        delay += 170;
        break;
      case 'heal':
        fire(() => {
          floater(stage, ev.target, `+${ev.amount} HP`, 'heal');
          burst(stage, ev.target, '#8bf09a', 14);
          sfx.heal();
        }, at);
        delay += 210;
        break;
      case 'poison':
        fire(() => {
          floater(stage, ev.target, `☠ -${ev.amount}`, 'poison');
          burst(stage, ev.target, '#6fce4e', 16);
          sfx.poison();
        }, at);
        delay += 270;
        break;
      case 'status':
        fire(() => floater(stage, ev.target, ev.text, 'status'), at);
        delay += 170;
        break;
      case 'silt':
        fire(() => {
          floater(stage, 'hero', '≋ Silted Chart!', 'status');
          burst(stage, 'hero', '#c9b078', 18);
          sfx.poison();
        }, at);
        delay += 240;
        break;
      case 'energy': fire(() => floater(stage, 'hero', `+${ev.amount} Energy`, 'block'), at); break;
      case 'enemyAttack':
        fire(() => lunge(stage, ev.target, true), at);
        delay += 240;
        break;
      case 'phase':
        fire(() => phaseBanner(stage, ev.name), at);
        delay += 500;
        break;
      case 'kill':
        fire(() => {
          deathDissolve(stage, ev.target);
          run.message = `${ev.name} sinks into the dark.`;
          const log = stage.querySelector('#combat-log');
          if (log) log.textContent = run.message;
          addTrauma(stage, 0.5);
          sfx.bell();
        }, at);
        delay += 360;
        break;
      case 'win': case 'win-run': fire(() => sfx.win(), at); break;
      case 'lose': fire(() => sfx.lose(), at); break;
    }
  }
  return delay;
}
export { esc };
