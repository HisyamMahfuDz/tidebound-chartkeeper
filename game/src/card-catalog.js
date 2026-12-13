// Tidebound Chartkeeper — every card, relic and foe as plain data.
// Revision pass (13 Dec 2026) after an outside critique: the draft now has real
// trade-offs. Stormglass costs a whole turn and no longer draws, the Drowned Bell
// is priced like the rare it is, a Silt curse can clog the deck so skipping a
// reward is sometimes correct, and every foe fights on a short readable cycle
// while the boss changes its pattern halfway down.
//
// Power budget (card-game skill): one Energy buys roughly 6 damage or 5 Block.
// Rares may bend that line; zero-cost cards pay with Exhaust or a small effect.
// An upgrade adds about half again. `motif` is a second glyph layered behind the
// main art so card faces read as painted scenes, not one icon on a gradient.
export const CARDS = {
  // ---- starter deck: the charts you were issued ----
  harpoon:      { name: 'Harpoon Cast',   type: 'attack', rarity: 'starter', cost: 1, art: 'harpoon', motif: 'wave',   hue: 199, target: 'enemy', ops: [['dmg', 6]], up: { ops: [['dmg', 9]] }, text: 'Deal 6 damage.' },
  chartguard:   { name: 'Chartguard',     type: 'skill',  rarity: 'starter', cost: 1, art: 'shield',  motif: 'compass', hue: 168, ops: [['block', 5]], up: { ops: [['block', 8]] }, text: 'Gain 5 Block.' },
  sounding:     { name: 'Sounding Line',  type: 'attack', rarity: 'starter', cost: 1, art: 'line',    motif: 'drop',   hue: 210, target: 'enemy', ops: [['dmg', 4], ['vuln', 1]], up: { ops: [['dmg', 6], ['vuln', 2]] }, text: 'Deal 4. Apply 1 Vulnerable.' },

  // ---- common attacks ----
  riptide:      { name: 'Riptide Slash',  type: 'attack', rarity: 'common', cost: 1, art: 'wave',    motif: 'current', hue: 190, target: 'enemy', ops: [['dmg', 8]], up: { ops: [['dmg', 11]] }, text: 'Deal 8 damage.' },
  kelpwhip:     { name: 'Kelpwhip',       type: 'attack', rarity: 'common', cost: 0, art: 'kelp',    motif: 'coral',  hue: 140, target: 'enemy', ops: [['dmg', 3], ['weak', 1]], up: { ops: [['dmg', 5], ['weak', 1]] }, text: 'Deal 3. Apply 1 Weak.' },
  barnacle:     { name: 'Barnacle Barrage', type: 'attack', rarity: 'common', cost: 1, art: 'shell', motif: 'spiral', hue: 28, target: 'enemy', ops: [['dmg', 3], ['dmg', 3]], up: { ops: [['dmg', 4], ['dmg', 4]] }, text: 'Deal 3 damage twice.' },
  anchorfall:   { name: 'Anchorfall',     type: 'attack', rarity: 'common', cost: 2, art: 'anchor',  motif: 'wave',   hue: 222, target: 'enemy', ops: [['dmg', 14]], up: { ops: [['dmg', 19]] }, text: 'Deal 14 damage.' },
  brinespit:    { name: 'Brine Spit',     type: 'attack', rarity: 'common', cost: 1, art: 'drop',    motif: 'venom',  hue: 120, target: 'enemy', ops: [['dmg', 4], ['poison', 3]], up: { ops: [['dmg', 5], ['poison', 5]] }, text: 'Deal 4. Apply 3 Poison.' },
  undertow:     { name: 'Undertow',       type: 'attack', rarity: 'common', cost: 1, art: 'spiral',  motif: 'vortex', hue: 205, ops: [['aoe', 5]], up: { ops: [['aoe', 8]] }, text: 'Deal 5 damage to ALL enemies.' },

  // ---- common skills ----
  tidewall:     { name: 'Tidewall',       type: 'skill',  rarity: 'common', cost: 1, art: 'wall',    motif: 'wave',   hue: 175, ops: [['block', 8]], up: { ops: [['block', 11]] }, text: 'Gain 8 Block.' },
  sextant:      { name: 'Sextant Reading', type: 'skill', rarity: 'common', cost: 1, art: 'sextant', motif: 'compass', hue: 42, ops: [['draw', 2]], up: { ops: [['draw', 3]] }, text: 'Draw 2 cards.' },
  lanternflare: { name: 'Lantern Flare',  type: 'skill',  rarity: 'common', cost: 0, art: 'lantern', motif: 'heart',  hue: 36, ops: [['energy', 1]], exhaust: true, up: { ops: [['energy', 2]] }, text: 'Gain 1 Energy. Exhaust.' },
  inkcloud:     { name: 'Ink Cloud',      type: 'skill',  rarity: 'common', cost: 1, art: 'ink',     motif: 'spiral', hue: 262, ops: [['block', 4], ['weakAll', 1]], up: { ops: [['block', 6], ['weakAll', 2]] }, text: 'Gain 4 Block. ALL enemies Weak 1.' },
  ballast:      { name: 'Drop Ballast',   type: 'skill',  rarity: 'common', cost: 0, art: 'weight',  motif: 'anchor', hue: 215, ops: [['block', 3], ['draw', 1]], exhaust: true, up: { ops: [['block', 5], ['draw', 1]] }, text: 'Gain 3 Block. Draw 1. Exhaust.' },
  saltpoultice: { name: 'Salt Poultice',  type: 'skill',  rarity: 'common', cost: 1, art: 'cross',   motif: 'kelp',   hue: 150, ops: [['heal', 4]], exhaust: true, up: { ops: [['heal', 7]] }, text: 'Heal 4 HP. Exhaust.' },

  // ---- uncommon: where the build identities start ----
  maelstrom:    { name: 'Maelstrom',      type: 'attack', rarity: 'uncommon', cost: 2, art: 'vortex', motif: 'spiral', hue: 196, ops: [['aoe', 9], ['vulnAll', 1]], up: { ops: [['aoe', 12], ['vulnAll', 1]] }, text: 'Deal 9 to ALL. ALL Vulnerable 1.' },
  coralblade:   { name: 'Coral Blade',    type: 'attack', rarity: 'uncommon', cost: 1, art: 'blade',  motif: 'coral',  hue: 8, target: 'enemy', ops: [['dmg', 7], ['poison', 2]], up: { ops: [['dmg', 10], ['poison', 3]] }, text: 'Deal 7. Apply 2 Poison.' },
  geyser:       { name: 'Geyser Vent',    type: 'attack', rarity: 'uncommon', cost: 2, art: 'geyser', motif: 'drop',   hue: 185, target: 'enemy', ops: [['dmg', 10], ['energy', 1]], up: { ops: [['dmg', 14], ['energy', 1]] }, text: 'Deal 10. Gain 1 Energy.' },
  pressure:     { name: 'Pressure Suit',  type: 'power',  rarity: 'uncommon', cost: 1, art: 'helm',   motif: 'shield', hue: 200, ops: [['dex', 2]], up: { ops: [['dex', 3]] }, text: 'Power: +2 Dexterity (Block cards).' },
  lanternheart: { name: 'Lantern Heart',  type: 'power',  rarity: 'uncommon', cost: 1, art: 'heart',  motif: 'lantern', hue: 38, ops: [['strength', 2]], up: { ops: [['strength', 3]] }, text: 'Power: +2 Strength (attacks).' },
  chartcourse:  { name: 'Chart a Course', type: 'skill',  rarity: 'uncommon', cost: 1, art: 'compass', motif: 'line',  hue: 45, ops: [['draw', 2], ['block', 4]], up: { ops: [['draw', 2], ['block', 7]] }, text: 'Draw 2. Gain 4 Block.' },
  abyssalward:  { name: 'Abyssal Ward',   type: 'skill',  rarity: 'uncommon', cost: 2, art: 'ward',   motif: 'moon',   hue: 250, ops: [['block', 14]], up: { ops: [['block', 19]] }, text: 'Gain 14 Block.' },
  venomtide:    { name: 'Venom Tide',     type: 'skill',  rarity: 'uncommon', cost: 1, art: 'venom',  motif: 'wave',   hue: 110, ops: [['poisonAll', 4]], up: { ops: [['poisonAll', 6]] }, text: 'Apply 4 Poison to ALL enemies.' },
  ripcurrent:   { name: 'Rip Current',    type: 'skill',  rarity: 'uncommon', cost: 0, art: 'current', motif: 'wave',  hue: 188, ops: [['draw', 2]], exhaust: true, up: { ops: [['draw', 3]] }, text: 'Draw 2. Exhaust.' },

  // ---- rare: strong, but each one now asks for a real turn ----
  leviathan:    { name: 'Leviathan Wake', type: 'attack', rarity: 'rare', cost: 3, art: 'whale',   motif: 'wave',   hue: 212, ops: [['aoe', 16], ['weakAll', 1]], up: { ops: [['aoe', 21], ['weakAll', 2]] }, text: 'Deal 16 to ALL. ALL Weak 1.' },
  meridian:     { name: 'Meridian Lance', type: 'attack', rarity: 'rare', cost: 2, art: 'lance',   motif: 'compass', hue: 48, target: 'enemy', ops: [['dmg', 12], ['dmg', 12]], up: { ops: [['dmg', 16], ['dmg', 16]] }, text: 'Deal 12 damage twice.' },
  // Was 2 Energy for +2/+2 and a draw — an auto-pick. Now it eats the whole turn.
  stormglass:   { name: 'Stormglass',     type: 'power',  rarity: 'rare', cost: 3, art: 'glass',   motif: 'moon',   hue: 230, ops: [['strength', 2], ['dex', 2]], up: { cost: 2, ops: [['strength', 2], ['dex', 2]] }, text: 'Power: +2 Strength, +2 Dexterity.' },
  secondtide:   { name: 'Second Tide',    type: 'skill',  rarity: 'rare', cost: 1, art: 'moon',    motif: 'wave',   hue: 240, ops: [['energy', 2], ['draw', 1]], exhaust: true, up: { cost: 0, ops: [['energy', 2], ['draw', 1]] }, text: 'Gain 2 Energy. Draw 1. Exhaust.' },
  kingskelp:    { name: 'Crown of Kelp',  type: 'power',  rarity: 'rare', cost: 2, art: 'crown',   motif: 'kelp',   hue: 95, ops: [['regen', 3]], up: { ops: [['regen', 5]] }, text: 'Power: Heal 3 HP each turn.' },
  // Was 1 Energy for 9 + Vulnerable 2 + Weak 1. Now priced at 2 with a heavier hit.
  drownedbell:  { name: 'Drowned Bell',   type: 'attack', rarity: 'rare', cost: 2, art: 'bell',    motif: 'spiral', hue: 35, target: 'enemy', ops: [['dmg', 11], ['vuln', 2], ['weak', 1]], up: { ops: [['dmg', 15], ['vuln', 2], ['weak', 2]] }, text: 'Deal 11. Vulnerable 2, Weak 1.' },

  // ---- payoff cards (second revision): builds cash in, prices are paid ----
  // Poison, Block and Strength each get a card that only sings inside its
  // archetype, so a draft pick can be a plan instead of a bigger number.
  // Two cards carry an honest price: blood, or silt in your own discard.
  catalyst:     { name: 'Catalyst Current', type: 'skill', rarity: 'uncommon', cost: 1, art: 'venom', motif: 'spiral', hue: 125, target: 'enemy', ops: [['doublePoison', 0]], up: { cost: 0, ops: [['doublePoison', 0]] }, text: 'Double an enemy\'s Poison.' },
  bulwarkbash:  { name: 'Bulwark Bash',   type: 'attack', rarity: 'uncommon', cost: 1, art: 'wall',   motif: 'anchor', hue: 205, target: 'enemy', ops: [['dmgBlock', 1]], up: { ops: [['block', 4], ['dmgBlock', 1]] }, text: 'Deal damage equal to your Block.' },
  deepfocus:    { name: 'Deep Focus',     type: 'power',  rarity: 'uncommon', cost: 1, art: 'helm',   motif: 'moon',   hue: 235, ops: [['strTurn', 1]], up: { ops: [['strTurn', 2]] }, text: 'Power: +1 Strength each turn.' },
  overchart:    { name: 'Overchart',      type: 'skill',  rarity: 'uncommon', cost: 1, art: 'sextant', motif: 'ink',   hue: 55,  ops: [['draw', 3], ['siltSelf', 1]], up: { ops: [['draw', 4], ['siltSelf', 1]] }, text: 'Draw 3. Add a Silted Chart to your discard.' },
  lanternmight: { name: 'Lantern Might',  type: 'attack', rarity: 'rare',     cost: 2, art: 'lantern', motif: 'heart', hue: 30,  target: 'enemy', ops: [['dmgStr', 3]], up: { ops: [['dmgStr', 4]] }, text: 'Deal damage equal to 4× your Strength.' },
  abyssalrage:  { name: 'Abyssal Rage',   type: 'attack', rarity: 'rare',     cost: 2, art: 'vortex', motif: 'venom',  hue: 150, ops: [['aoePoison', 1]], up: { cost: 1, ops: [['aoePoison', 1]] }, text: 'Deal damage to ALL equal to their Poison.' },
  bloodchart:   { name: 'Blood Chart',    type: 'skill',  rarity: 'rare',     cost: 0, art: 'cross',  motif: 'drop',   hue: 355, exhaust: true, ops: [['loseHp', 3], ['energy', 2], ['draw', 2]], up: { ops: [['loseHp', 2], ['energy', 2], ['draw', 2]] }, text: 'Lose 3 HP. Gain 2 Energy. Draw 2. Exhaust.' },

  // ---- curse: the card that hurts. Foes stuff it into your discard pile. ----
  silt:         { name: 'Silted Chart',   type: 'curse',  rarity: 'curse', cost: 1, art: 'ink',     motif: 'shell',  hue: 60, ops: [['block', 2]], exhaust: true, text: 'Curse. Gain 2 Block. Exhaust. It clogs your deck until played.' },
};
export const REWARD_POOL = Object.keys(CARDS).filter(id => !['starter', 'curse'].includes(CARDS[id].rarity));
export const STARTER_DECK = ['harpoon', 'harpoon', 'harpoon', 'harpoon', 'chartguard', 'chartguard', 'chartguard', 'chartguard', 'sounding', 'sounding'];

// Keyword glossary — the same words the tooltips show on hover.
export const KEYWORDS = {
  Block: 'Absorbs damage this turn. Leftover Block fades at the start of your next turn.',
  Vulnerable: 'Takes 50% more damage from attacks. Loses 1 stack each turn.',
  Weak: 'Deals 25% less attack damage. Loses 1 stack each turn.',
  Poison: 'Loses that much HP at the end of the turn, then Poison drops by 1. Ignores Block.',
  Strength: 'Each attack deals that much extra damage.',
  Dexterity: 'Each Block card grants that much extra Block.',
  Energy: 'Spent to play cards. Refills to 3 at the start of your turn.',
  Exhaust: 'Removed for the rest of this combat once played.',
  Power: 'Stays in effect for the whole combat once played.',
  Curse: 'A dead card foes add to your deck. Play it to Exhaust it away.',
  Regen: 'Heals that much HP at the start of each of your turns.',
};

export const RELICS = {
  brasscompass: { name: 'Brass Compass', icon: 'compass', text: 'Start each combat with 6 Block.' },
  tidepearl:    { name: 'Tide Pearl',    icon: 'pearl',   text: 'Gain 1 extra Energy on turn 1.' },
  coralcharm:   { name: 'Coral Charm',   icon: 'coral',   text: 'Heal 6 HP after each battle.' },
  inkquill:     { name: 'Ink Quill',     icon: 'quill',   text: 'Draw 1 extra card each turn.' },
  anchorheart:  { name: 'Anchor Heart',  icon: 'anchor',  text: '+12 Max HP.' },
  stormlantern: { name: 'Storm Lantern', icon: 'lantern', text: '+1 Strength in combat.' },
  saltboots:    { name: 'Salt Boots',    icon: 'boot',    text: '+1 Dexterity in combat.' },
  goldenscale:  { name: 'Golden Scale',  icon: 'scale',   text: 'Enemies drop 50% more gold.' },
};
export const RELIC_POOL = Object.keys(RELICS);

// Foes fight on a short, readable cycle that always starts at the top, so a
// second meeting is a pattern you can plan around — not a dice roll. The next
// step of the cycle is telegraphed above the head with its type icon.
// 'debuff' applies Weak + Vulnerable; 'silt' stuffs a Silted Chart into your
// discard pile. The boss carries a second, meaner pattern for phase two.
export const ENEMIES = {
  eel:     { name: 'Lantern Eel',         kind: 'eel',     hp: [26, 33], pattern: [['attack', 6], ['attack', 8], ['buff', 2]] },
  crab:    { name: 'Chart Crab',          kind: 'crab',    hp: [32, 40], pattern: [['defend', 9], ['attack', 7], ['attack', 9]] },
  jelly:   { name: 'Vellum Jelly',        kind: 'jelly',   hp: [22, 29], pattern: [['silt', 1], ['attack', 5], ['debuff', 1]] },
  golem:   { name: 'Coral Golem',         kind: 'golem',   hp: [46, 55], pattern: [['attack', 10], ['defend', 14], ['attack', 13]] },
  carto:   { name: 'Drowned Cartographer', kind: 'carto',  hp: [38, 46], pattern: [['attack', 8], ['debuff', 1], ['attack', 11]] },
  angler:  { name: 'Angler Archivist',    kind: 'angler',  hp: [34, 42], pattern: [['attack', 9], ['defend', 10], ['attack', 13]] },
  kraken:  { name: 'Kraken Quartermaster', kind: 'kraken', hp: [84, 94], elite: true, pattern: [['attack', 12], ['buff', 3], ['attack', 16], ['defend', 16]] },
  siren:   { name: 'Siren of the Shallows', kind: 'siren', hp: [72, 82], elite: true, pattern: [['silt', 1], ['attack', 10], ['debuff', 2], ['attack', 15]] },
  meridian: {
    name: 'The Sunken Meridian', kind: 'meridian', hp: [148, 158], boss: true,
    pattern: [['attack', 13], ['defend', 16], ['debuff', 2], ['attack', 17]],
    // Below half HP the chart tears: bigger hits, a buff, and silt in the water.
    pattern2: [['buff', 3], ['attack', 19], ['silt', 1], ['attack', 15], ['defend', 18]],
  },
};
export const NORMAL_ENCOUNTERS = [['eel'], ['crab'], ['jelly', 'jelly'], ['eel', 'jelly'], ['crab', 'eel'], ['golem'], ['carto'], ['angler', 'jelly'], ['golem', 'jelly'], ['carto', 'eel'], ['angler'], ['crab', 'crab']];
export const ELITE_ENCOUNTERS = [['kraken'], ['siren'], ['kraken', 'jelly']];
