// Tidebound Chartkeeper — screens and rendering.
// Every screen is dense by design: layered backdrop, HUD with relics, objective banner,
// status chips and a readable hand — the game must explain itself in one frame.
import { CARDS, RELICS, cardCost, cardText, enemyIntent, reachableNodes, nodeById } from './combat-engine.js';
import { heroSVG, enemySVG, glyphSVG, backdropSVG } from './abyss-art.js';
import { tween, setNow, stagger, timeline } from './tween-timeline.js';
import { sfx } from './deep-audio.js';

export const NODE_ICON = { battle: '⚔', elite: '☠', event: '?', rest: '🔥', shop: '⚖', boss: '♛' };
export const NODE_LABEL = { battle: 'Battle', elite: 'Elite', event: 'Event', rest: 'Rest', shop: 'Shop', boss: 'Boss' };
const TYPE_COLOR = { attack: '#b03a2e', skill: '#14624c', power: '#6d4fa8' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHTML(inst, { big = false, key = null, affordable = true, selected = false } = {}) {
  const d = CARDS[inst.id];
  return `<div class="card rarity-${d.rarity} ${big ? 'big' : ''} ${affordable ? '' : 'unaffordable'} ${selected ? 'selected' : ''}"
    data-card="${inst.uid ?? inst.id}" role="button" aria-label="${esc(d.name)}">
    <div class="cost">${cardCost(inst)}</div>
    <div class="cname">${esc(d.name)}${inst.up ? ' +' : ''}</div>
    <div class="cart" style="background:linear-gradient(160deg,hsl(${d.hue} 62% 46%),hsl(${d.hue + 24} 70% 24%))">${glyphSVG(d.art)}</div>
    <div class="ctype" style="background:${TYPE_COLOR[d.type]}">${d.type} · ${d.rarity}</div>
    <div class="ctext">${esc(cardText(inst))}</div>
    ${key !== null ? `<div class="key">${key}</div>` : ''}
  </div>`;
}

function hudHTML(run) {
  const relics = run.relics.map(id => `<div class="relic" data-tip="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${glyphSVG(RELICS[id].icon)}</div>`).join('');
  return `<div id="hud">
    <div class="brand">TIDEBOUND <b>CHARTKEEPER</b></div>
    <div class="hud-stat">❤ <div class="hpbar"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i><span>${run.hp} / ${run.maxHp}</span></div></div>
    <div class="hud-stat" style="color:#ffd873">◉ ${run.gold}</div>
    <div class="hud-stat">🂡 ${run.deck.length}</div>
    <div class="hud-stat">⚓ Floor ${run.floor + 1} / 8</div>
    <div class="relic-bar">${relics}</div>
    <button class="hud-btn" data-action="deck">Deck</button>
    <button class="hud-btn" data-action="mute" id="mute-btn">Sound</button>
  </div>`;
}

function titleHTML(run) {
  const preview = ['maelstrom', 'lanternheart', 'meridian'].map((id, i) =>
    `<div style="transform:rotate(${(i - 1) * 7}deg) translateY(${Math.abs(i - 1) * 12}px)">${cardHTML({ id, up: false })}</div>`).join('');
  return `<div class="title-wrap screen-fade">
    <div class="game-title">TIDEBOUND<span class="t2">CHARTKEEPER</span></div>
    <div class="tagline">Chart the drowned meridian. Your deck is your compass — death redraws the map.</div>
    <div class="title-row">
      <div class="title-hero">${heroSVG()}</div>
      <div class="howto"><h3>HOW A RUN WORKS</h3>
        Pick a route on the <b>branching chart</b> — battles, elites, shops, rests and events.<br>
        In combat you draw <b>5 cards</b> and spend <b>3 Energy</b> each turn. Enemy <b>intents</b> are telegraphed: plan your Block.<br>
        Win fights to <b>draft 1 of 3 cards</b>, collect <b>relics</b>, upgrade at rests — then face <b>The Sunken Meridian</b>.<br>
        <b>Keys:</b> 1–9 play a card · E end turn · Esc cancel target.</div>
      <div class="title-foe">${enemySVG('kraken')}</div>
    </div>
    <div style="display:flex;gap:16px;margin-top:2px;height:148px;overflow:hidden">${preview}</div>
    <button class="btn title-start" data-action="start">⚓ &nbsp;Begin the Descent</button>
  </div>`;
}

function mapHTML(run) {
  const reach = new Set(reachableNodes(run).map(n => n.id));
  const rowY = row => 11.5 + row * 10.7; // % from top, boss at the bottom of the chart
  const edges = run.map.flatMap(n => n.edges.map(to => {
    const t = nodeById(run, to);
    const hot = reach.has(to) && (run.currentNode === n.id || !run.currentNode);
    return `<path d="M${n.x * 7.4} ${rowY(n.row) * 6.1} Q${(n.x + t.x) * 3.7} ${(rowY(n.row) + rowY(t.row)) * 3.05} ${t.x * 7.4} ${rowY(t.row) * 6.1}"
      fill="none" stroke="${hot ? '#b03a2e' : '#7a5a2e'}" stroke-width="${hot ? 4 : 2.6}" stroke-dasharray="7 6" opacity="${hot ? .95 : .55}"/>`;
  })).join('');
  const nodes = run.map.map(n => `<button class="map-node ${n.type} ${n.done ? 'done' : ''} ${reach.has(n.id) ? 'reachable' : 'locked'}"
      style="left:${n.x}%;top:${rowY(n.row)}%" data-action="node" data-node="${n.id}" ${reach.has(n.id) ? '' : 'disabled'}
      aria-label="${NODE_LABEL[n.type]}">${NODE_ICON[n.type]}<small>${NODE_LABEL[n.type]}</small></button>`).join('');
  const marker = run.currentNode ? (() => { const n = nodeById(run, run.currentNode);
    return `<div class="map-hero-marker" style="left:calc(${n.x}% + 36px);top:calc(${rowY(n.row)}% - 34px)">${heroSVG()}</div>`; })() : '';
  const deckCounts = {};
  for (const c of run.deck) { const k = c.id + (c.up ? '+' : ''); deckCounts[k] = (deckCounts[k] || 0) + 1; }
  const deckList = Object.entries(deckCounts).sort().map(([k, n]) =>
    `<div class="${k.endsWith('+') ? 'up' : ''}"><span>${esc(CARDS[k.replace('+', '')].name)}${k.endsWith('+') ? ' +' : ''}</span><b>×${n}</b></div>`).join('');
  const legend = Object.keys(NODE_ICON).map(t =>
    `<div class="legend-row"><div class="legend-dot">${NODE_ICON[t]}</div><div><b>${NODE_LABEL[t]}</b><br><small>${{
      battle: 'Draft a card after', elite: 'Relic + richer draft', event: 'A choice, a price',
      rest: 'Heal or upgrade', shop: 'Buy cards & relics', boss: 'End the run — or you' }[t]}</small></div></div>`).join('');
  return `<div class="map-layout screen-fade">
    <div class="panel"><h2>YOUR DECK · ${run.deck.length}</h2><div class="deck-list">${deckList}</div>
      <p style="margin-top:14px"><b style="color:#7fe3c8">Drafting:</b> every win offers 1 of 3 cards. A lean deck draws its best charts more often — skipping is a real choice.</p>
      <p style="margin-top:10px"><b style="color:#7fe3c8">Intents:</b> foes telegraph their next move. Block the big hits, race the buffs.</p>
      <p style="margin-top:12px">Relics: <b style="color:#ffd873">${run.relics.map(id => RELICS[id].name).join(', ')}</b></p></div>
    <div class="chart"><div class="chart-title">✦ CHART OF THE DROWNED MERIDIAN ✦</div>
      <svg class="edges" viewBox="0 0 740 610" preserveAspectRatio="none">${edges}</svg>${nodes}${marker}</div>
    <div class="panel"><h2>CHOOSE YOUR ROUTE</h2><p>${run.currentNode
        ? 'The glowing routes are open. Every chart is redrawn each run — death is permanent.'
        : 'Begin at any glowing battle. Chart a path to the <b style="color:#ffd873">Sunken Meridian</b> at the bottom.'}</p>
      <div style="margin-top:10px">${legend}</div>
      <p style="margin-top:14px;border-top:1.5px solid rgba(217,164,65,.5);padding-top:12px"><b style="color:#ffd873">Objective:</b> reach the boss on floor 8 with enough HP, Block and Poison to break the Meridian.</p></div>
  </div>`;
}

function chipsHTML(actor, isHero) {
  const chips = [];
  if (actor.block > 0) chips.push(`<span class="chip block">🛡 Block ${actor.block}</span>`);
  if (actor.strength > 0) chips.push(`<span class="chip str">▲ STR ${actor.strength}</span>`);
  if (isHero && actor.dex > 0) chips.push(`<span class="chip str">▲ DEX ${actor.dex}</span>`);
  if (actor.poison > 0) chips.push(`<span class="chip poison">☠ Poison ${actor.poison}</span>`);
  if (actor.weak > 0) chips.push(`<span class="chip weak">Weak ${actor.weak}</span>`);
  if (actor.vuln > 0) chips.push(`<span class="chip vuln">Vulnerable ${actor.vuln}</span>`);
  if (isHero && actor.regen > 0) chips.push(`<span class="chip poison">Regen ${actor.regen}</span>`);
  return `<div class="chips">${chips.join('')}</div>`;
}

function combatHTML(run) {
  const c = run.combat;
  const objective = c.nodeType === 'boss'
    ? '♛ <b>THE SUNKEN MERIDIAN</b> — break the chart, end the run'
    : c.nodeType === 'elite' ? '☠ <b>ELITE</b> — win a relic and a richer draft'
    : `⚔ Turn <b>${c.turn}</b> — defeat ${c.enemies.filter(e => e.hp > 0).length} foe${c.enemies.length > 1 ? 's' : ''}, draft a card`;
  const foeX = c.enemies.length === 1 ? [852] : c.enemies.length === 2 ? [680, 950] : [584, 806, 1022];
  const foes = c.enemies.map((e, i) => {
    const intent = enemyIntent(e);
    return `<div class="actor enemy ${c.enemies.length === 1 ? 'solo' : ''} ${e.hp <= 0 ? 'dead' : ''} ${c.selected !== null && e.hp > 0 ? 'targetable' : ''}"
        style="left:${foeX[i]}px" data-actor="enemy${i}" data-action="target" data-target="${i}">
      ${e.hp > 0 ? `<div class="intent ${intent.kind === 'attack' ? '' : 'soft'}">${intent.label}</div>` : ''}
      ${enemySVG(e.kind)}
      <div class="actor-name">${esc(e.name)}</div>
      <div class="actor-hp"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i><span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      ${chipsHTML(e, false)}</div>`;
  }).join('');
  const hand = c.hand.map((inst, i) => {
    const mid = (c.hand.length - 1) / 2, rot = (i - mid) * 4.2, lift = Math.abs(i - mid) * 9;
    return `<div class="card-slot ${c.selected === inst.uid ? 'selected' : ''}" data-slot="${inst.uid}">
      <div style="transform:rotate(${rot}deg) translateY(${lift}px)" data-fan>
      ${cardHTML(inst, { key: i + 1, affordable: cardCost(inst) <= c.energy, selected: c.selected === inst.uid })}</div></div>`;
  }).join('');
  return `<div class="combat screen-fade">
    <div class="objective">${objective}</div>
    ${c.selected !== null ? '<div class="target-prompt">Choose a target — Esc to cancel</div>' : ''}
    <div class="actor hero" data-actor="hero">${heroSVG()}
      <div class="actor-name">The Chartkeeper</div>
      <div class="actor-hp"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i><span>${run.hp} / ${run.maxHp}</span></div>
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
  const cards = r.choices.map(id => `<div data-action="reward" data-card="${id}">${cardHTML({ id, up: false }, { big: true })}</div>`).join('');
  return `<div class="overlay screen-fade"><h1>✦ SPOILS OF THE DEEP ✦</h1>
    <div class="sub">The current settles. Add one chart to your deck — or sail on leaner.</div>
    <div class="reward-row">${cards}</div>
    <div class="loot-bar"><span class="loot" style="color:#ffd873">◉ +${r.gold} gold</span>
      ${r.relic ? `<span class="loot">Relic: ${esc(RELICS[r.relic].name)} — ${esc(RELICS[r.relic].text)}</span>` : ''}
      <button class="btn ghost" data-action="reward-skip">Skip card</button></div>
    <div class="sub" style="margin-top:18px;font-size:15px">Your deck (${run.deck.length}): ${run.deck.map(c=>esc(CARDS[c.id].name)+(c.up?' +':'')).join(' · ')}</div></div>`;
}

function shopHTML(run) {
  const s = run.shop;
  const items = s.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">
    ${cardHTML({ id: item.id, up: false })}
    <div class="price"><button class="btn small" data-action="buy-card" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
      ${item.sold ? 'Sold' : `◉ ${item.price}`}</button></div></div>`).join('');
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
  return `<div class="overlay screen-fade"><h1>🔥 A DRY POCKET OF AIR</h1>
    <div class="sub">Bioluminescent moss, a beached rowboat, silence. Rest, or sharpen your charts.</div>
    <div class="event-art">${heroSVG()}</div>
    <div class="choice-row">
      <button class="choice" data-action="rest-heal"><h3>Rest</h3><p>Sleep in the rowboat while the tide keeps watch.</p>
        <div class="hint">Heal ${Math.floor(run.maxHp * .3)} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * .3))})</div></button>
      <button class="choice" data-action="rest-upgrade"><h3>Re-chart</h3><p>Redraw one card by lantern light, stronger than before.</p>
        <div class="hint">Upgrade a card in your deck</div></button>
    </div></div>`;
}

function upgradeHTML(run) {
  const cards = run.deck.filter(c => !c.up).map(c => `<button class="mini-card" data-action="upgrade" data-uid="${c.uid}">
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
    <div class="choice-row">${ev.choices.map((ch, i) => `<button class="choice" data-action="event-choice" data-index="${i}">
      <h3>${esc(ch.label)}</h3><div class="hint">${esc(ch.hint)}</div></button>`).join('')}</div></div>`;
}

function endHTML(run, won) {
  const s = run.stats;
  return `<div class="overlay screen-fade">
    <h1>${won ? '✦ THE MERIDIAN IS CHARTED ✦' : 'THE TIDE TAKES THE CHART'}</h1>
    <div class="sub">${won
      ? 'The Sunken Meridian folds into your atlas. Somewhere above, a lighthouse relights itself.'
      : 'Your charts drift down to join the archive. The next keeper will find them — and begin again.'}</div>
    <div class="event-art">${won ? heroSVG() : enemySVG('meridian')}</div>
    <div class="end-stats">
      <div class="end-stat"><b>${run.floor + 1}</b><small>FLOORS CHARTED</small></div>
      <div class="end-stat"><b>${s.battles}</b><small>BATTLES</small></div>
      <div class="end-stat"><b>${s.cardsPlayed}</b><small>CARDS PLAYED</small></div>
      <div class="end-stat"><b>${s.damageDealt}</b><small>DAMAGE DEALT</small></div>
      <div class="end-stat"><b>${run.deck.length}</b><small>FINAL DECK</small></div>
      <div class="end-stat"><b>${run.relics.length}</b><small>RELICS</small></div>
    </div>
    <div class="loot-bar"><button class="btn" data-action="restart" style="font-size:22px;padding:14px 44px">↻ &nbsp;New Run — Redraw the Chart</button></div></div>`;
}

export function render(run, stage) {
  const screens = {
    title: () => titleHTML(run), map: () => mapHTML(run), combat: () => combatHTML(run),
    reward: () => rewardHTML(run), shop: () => shopHTML(run), rest: () => restHTML(run),
    upgrade: () => upgradeHTML(run), event: () => eventHTML(run),
    win: () => endHTML(run, true), lose: () => endHTML(run, false),
  };
  stage.innerHTML = backdropSVG(run.seed % 97 + 3) + `<div id="screen">${(screens[run.screen] || screens.title)()}</div>`
    + (run.screen === 'title' ? '' : hudHTML(run)) + '<div id="fx"></div>';
  // Cards deal in with a centre-out stagger (transform only, back.out overshoot).
  const slots = [...stage.querySelectorAll('.hand .card-slot')];
  slots.forEach(el => setNow(el, { y: 90, opacity: 0, rotation: 6 }));
  stagger(slots, { y: 0, opacity: 1, rotation: 0, duration: .42, ease: 'back.out' }, .055);
  const rewardCards = [...stage.querySelectorAll('.reward-row > div, .shop-grid .shop-item')];
  rewardCards.forEach(el => setNow(el, { y: 60, opacity: 0, scale: .9 }));
  stagger(rewardCards, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'back.out' }, .09);
}

// ---------- FX: floaters, particles, flying cards, shake ----------
function actorEl(stage, name) { return stage.querySelector(`[data-actor="${name}"]`); }
function centre(stage, el) {
  const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(), k = 1280 / b.width;
  return { x: (a.left + a.width / 2 - b.left) * k, y: (a.top + a.height / 3 - b.top) * k };
}
export function floater(stage, target, text, cls) {
  const el = actorEl(stage, target), fx = stage.querySelector('#fx');
  if (!el || !fx) return;
  const p = centre(stage, el);
  const f = document.createElement('div');
  f.className = `floater ${cls}`; f.textContent = text;
  f.style.left = `${p.x - 30 + Math.random() * 40}px`; f.style.top = `${p.y - 30}px`;
  fx.appendChild(f);
  setNow(f, { y: 10, opacity: 0, scale: .6 });
  timeline()
    .add(() => tween(f, { y: -64, opacity: 1, scale: 1.15, duration: .32, ease: 'back.out' }))
    .add(() => tween(f, { y: -104, opacity: 0, scale: 1, duration: .55, ease: 'power1.out', onComplete: () => f.remove() }), '+=0.34')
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
    dot.style.cssText = `left:${p.x}px;top:${p.y}px;width:${size}px;height:${size}px;background:${color};box-shadow:0 0 12px ${color}`;
    fx.appendChild(dot);
    const ang = Math.random() * Math.PI * 2, dist = 46 + Math.random() * 120;
    setNow(dot, { opacity: 1, scale: 1 });
    tween(dot, { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist - 34, opacity: 0, scale: .25,
      duration: .55 + Math.random() * .45, ease: 'power2.out', onComplete: () => dot.remove() });
  }
}
export function shakeActor(stage, target) {
  const el = actorEl(stage, target);
  if (!el) return;
  el.classList.remove('shake', 'flash'); void el.offsetWidth;
  el.classList.add('shake', 'flash');
  setTimeout(() => el.classList.remove('flash'), 190);
  setTimeout(() => el.classList.remove('shake'), 460);
}
export function flyCard(stage, fromEl, target, label) {
  const fx = stage.querySelector('#fx'), dest = actorEl(stage, target);
  if (!fx || !dest || !fromEl) return;
  const a = centre(stage, fromEl), b = centre(stage, dest);
  const ghost = document.createElement('div');
  ghost.className = 'flying-card'; ghost.textContent = label;
  ghost.style.left = `${a.x - 46}px`; ghost.style.top = `${a.y - 65}px`;
  fx.appendChild(ghost);
  setNow(ghost, { scale: 1, rotation: -6, opacity: 1 });
  tween(ghost, { x: b.x - a.x, y: b.y - a.y, scale: .42, rotation: 14, opacity: .25,
    duration: .38, ease: 'power2.in', onComplete: () => ghost.remove() });
}

// Translate engine fx events into animation + sound, sequenced on a timeline.
export function playFx(run, stage, events) {
  let delay = 0;
  for (const ev of events) {
    const at = delay;
    const fire = fn => setTimeout(fn, at);
    switch (ev.kind) {
      case 'log': run.message = ev.text; { const log = stage.querySelector('#combat-log'); if (log) log.textContent = ev.text; } break;
      case 'draw': fire(() => sfx.draw()); break;
      case 'play': fire(() => sfx.play()); delay += 160; break;
      case 'dmg': fire(() => { floater(stage, ev.target, `-${ev.amount}`, ev.target === 'hero' ? 'hurt' : 'dmg');
        burst(stage, ev.target, ev.target === 'hero' ? '#ff8a6b' : '#ffd873'); shakeActor(stage, ev.target);
        ev.amount >= 14 ? sfx.heavy() : sfx.hit(); }); delay += 260; break;
      case 'blocked': fire(() => { floater(stage, ev.target, 'BLOCKED', 'block'); sfx.block(); }); delay += 200; break;
      case 'block': fire(() => { floater(stage, ev.target, `🛡 +${ev.amount}`, 'block'); sfx.block(); }); delay += 160; break;
      case 'heal': fire(() => { floater(stage, ev.target, `+${ev.amount} HP`, 'heal'); burst(stage, ev.target, '#8bf09a', 14); sfx.heal(); }); delay += 200; break;
      case 'poison': fire(() => { floater(stage, ev.target, `☠ -${ev.amount}`, 'poison'); burst(stage, ev.target, '#6fce4e', 16); sfx.poison(); }); delay += 260; break;
      case 'status': fire(() => floater(stage, ev.target, ev.text, 'status')); delay += 160; break;
      case 'energy': fire(() => floater(stage, 'hero', `+${ev.amount} Energy`, 'block')); break;
      case 'enemyAttack': delay += 120; break;
      case 'kill': fire(() => { burst(stage, ev.target, '#ffe9a8', 34); run.message = `${ev.name} sinks into the dark.`; sfx.bell(); }); delay += 320; break;
      case 'win': case 'win-run': fire(() => sfx.win()); break;
      case 'lose': fire(() => sfx.lose()); break;
    }
  }
  return delay;
}
export { esc };
