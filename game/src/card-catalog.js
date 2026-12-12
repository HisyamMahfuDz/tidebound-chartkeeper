// Tidebound Chartkeeper — card, relic and enemy catalog.
// Cards are pure data: a list of ops interpreted by one engine (combat-engine.js).
// Power budget (card-game skill): 1 energy ~= 6 damage or 5 block; rares may exceed it,
// 0-cost cards pay with a drawback or a small effect. Upgrades add roughly half again.
export const CARDS = {
  // --- starter deck ---
  harpoon:      { name:'Harpoon Cast',    type:'attack', rarity:'starter', cost:1, art:'harpoon', hue:199, target:'enemy', ops:[['dmg',6]], up:{ops:[['dmg',9]]}, text:'Deal 6 damage.' },
  chartguard:   { name:'Chartguard',      type:'skill',  rarity:'starter', cost:1, art:'shield',  hue:168, ops:[['block',5]], up:{ops:[['block',8]]}, text:'Gain 5 Block.' },
  sounding:     { name:'Sounding Line',   type:'attack', rarity:'starter', cost:1, art:'line',    hue:210, target:'enemy', ops:[['dmg',4],['vuln',1]], up:{ops:[['dmg',6],['vuln',2]]}, text:'Deal 4. Apply 1 Vulnerable.' },
  // --- common attacks ---
  riptide:      { name:'Riptide Slash',   type:'attack', rarity:'common', cost:1, art:'wave',    hue:190, target:'enemy', ops:[['dmg',8]], up:{ops:[['dmg',11]]}, text:'Deal 8 damage.' },
  kelpwhip:     { name:'Kelpwhip',        type:'attack', rarity:'common', cost:0, art:'kelp',    hue:140, target:'enemy', ops:[['dmg',3],['weak',1]], up:{ops:[['dmg',5],['weak',1]]}, text:'Deal 3. Apply 1 Weak.' },
  barnacle:     { name:'Barnacle Barrage',type:'attack', rarity:'common', cost:1, art:'shell',   hue:28,  target:'enemy', ops:[['dmg',3],['dmg',3]], up:{ops:[['dmg',4],['dmg',4]]}, text:'Deal 3 damage twice.' },
  anchorfall:   { name:'Anchorfall',      type:'attack', rarity:'common', cost:2, art:'anchor',  hue:222, target:'enemy', ops:[['dmg',14]], up:{ops:[['dmg',19]]}, text:'Deal 14 damage.' },
  brinespit:    { name:'Brine Spit',      type:'attack', rarity:'common', cost:1, art:'drop',    hue:120, target:'enemy', ops:[['dmg',4],['poison',3]], up:{ops:[['dmg',5],['poison',5]]}, text:'Deal 4. Apply 3 Poison.' },
  undertow:     { name:'Undertow',        type:'attack', rarity:'common', cost:1, art:'spiral',  hue:205, ops:[['aoe',5]], up:{ops:[['aoe',8]]}, text:'Deal 5 damage to ALL enemies.' },
  // --- common skills ---
  tidewall:     { name:'Tidewall',        type:'skill',  rarity:'common', cost:1, art:'wall',    hue:175, ops:[['block',8]], up:{ops:[['block',11]]}, text:'Gain 8 Block.' },
  sextant:      { name:'Sextant Reading', type:'skill',  rarity:'common', cost:1, art:'sextant', hue:42,  ops:[['draw',2]], up:{ops:[['draw',3]]}, text:'Draw 2 cards.' },
  lanternflare: { name:'Lantern Flare',   type:'skill',  rarity:'common', cost:0, art:'lantern', hue:36,  ops:[['energy',1]], exhaust:true, up:{ops:[['energy',2]]}, text:'Gain 1 Energy. Exhaust.' },
  inkcloud:     { name:'Ink Cloud',       type:'skill',  rarity:'common', cost:1, art:'ink',     hue:262, ops:[['block',4],['weakAll',1]], up:{ops:[['block',6],['weakAll',2]]}, text:'Gain 4 Block. ALL enemies Weak 1.' },
  ballast:      { name:'Drop Ballast',    type:'skill',  rarity:'common', cost:0, art:'weight',  hue:215, ops:[['block',3],['draw',1]], exhaust:true, up:{ops:[['block',5],['draw',1]]}, text:'Gain 3 Block. Draw 1. Exhaust.' },
  saltpoultice: { name:'Salt Poultice',   type:'skill',  rarity:'common', cost:1, art:'cross',   hue:150, ops:[['heal',4]], exhaust:true, up:{ops:[['heal',7]]}, text:'Heal 4 HP. Exhaust.' },
  // --- uncommon ---
  maelstrom:    { name:'Maelstrom',       type:'attack', rarity:'uncommon', cost:2, art:'vortex', hue:196, ops:[['aoe',9],['vulnAll',1]], up:{ops:[['aoe',12],['vulnAll',1]]}, text:'Deal 9 to ALL. ALL Vulnerable 1.' },
  coralblade:   { name:'Coral Blade',     type:'attack', rarity:'uncommon', cost:1, art:'blade',  hue:8,   target:'enemy', ops:[['dmg',7],['poison',2]], up:{ops:[['dmg',10],['poison',3]]}, text:'Deal 7. Apply 2 Poison.' },
  geyser:       { name:'Geyser Vent',     type:'attack', rarity:'uncommon', cost:2, art:'geyser', hue:185, target:'enemy', ops:[['dmg',10],['energy',1]], up:{ops:[['dmg',14],['energy',1]]}, text:'Deal 10. Gain 1 Energy.' },
  pressure:     { name:'Pressure Suit',   type:'power',  rarity:'uncommon', cost:1, art:'helm',   hue:200, ops:[['dex',2]], up:{ops:[['dex',3]]}, text:'Power: +2 Dexterity (Block cards).' },
  lanternheart: { name:'Lantern Heart',   type:'power',  rarity:'uncommon', cost:1, art:'heart',  hue:38,  ops:[['strength',2]], up:{ops:[['strength',3]]}, text:'Power: +2 Strength (attacks).' },
  chartcourse:  { name:'Chart a Course',  type:'skill',  rarity:'uncommon', cost:1, art:'compass',hue:45,  ops:[['draw',2],['block',4]], up:{ops:[['draw',2],['block',7]]}, text:'Draw 2. Gain 4 Block.' },
  abyssalward:  { name:'Abyssal Ward',    type:'skill',  rarity:'uncommon', cost:2, art:'ward',   hue:250, ops:[['block',14]], up:{ops:[['block',19]]}, text:'Gain 14 Block.' },
  venomtide:    { name:'Venom Tide',      type:'skill',  rarity:'uncommon', cost:1, art:'venom',  hue:110, ops:[['poisonAll',4]], up:{ops:[['poisonAll',6]]}, text:'Apply 4 Poison to ALL enemies.' },
  ripcurrent:   { name:'Rip Current',     type:'skill',  rarity:'uncommon', cost:0, art:'current',hue:188, ops:[['draw',2]], exhaust:true, up:{ops:[['draw',3]]}, text:'Draw 2. Exhaust.' },
  // --- rare ---
  leviathan:    { name:'Leviathan Wake',  type:'attack', rarity:'rare', cost:3, art:'whale',   hue:212, ops:[['aoe',16],['weakAll',1]], up:{ops:[['aoe',21],['weakAll',2]]}, text:'Deal 16 to ALL. ALL Weak 1.' },
  meridian:     { name:'Meridian Lance',  type:'attack', rarity:'rare', cost:2, art:'lance',   hue:48,  target:'enemy', ops:[['dmg',12],['dmg',12]], up:{ops:[['dmg',16],['dmg',16]]}, text:'Deal 12 damage twice.' },
  stormglass:   { name:'Stormglass',      type:'power',  rarity:'rare', cost:2, art:'glass',   hue:230, ops:[['strength',2],['dex',2],['draw',1]], up:{ops:[['strength',3],['dex',3],['draw',1]]}, text:'Power: +2 Strength, +2 Dexterity. Draw 1.' },
  secondtide:   { name:'Second Tide',     type:'skill',  rarity:'rare', cost:1, art:'moon',    hue:240, ops:[['energy',2],['draw',1]], exhaust:true, up:{cost:0,ops:[['energy',2],['draw',1]]}, text:'Gain 2 Energy. Draw 1. Exhaust.' },
  kingskelp:    { name:'Crown of Kelp',   type:'power',  rarity:'rare', cost:2, art:'crown',   hue:95,  ops:[['regen',3]], up:{ops:[['regen',5]]}, text:'Power: Heal 3 HP each turn.' },
  drownedbell:  { name:'Drowned Bell',    type:'attack', rarity:'rare', cost:1, art:'bell',    hue:35,  target:'enemy', ops:[['dmg',9],['vuln',2],['weak',1]], up:{ops:[['dmg',13],['vuln',2],['weak',2]]}, text:'Deal 9. Vulnerable 2, Weak 1.' },
};
export const REWARD_POOL = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'starter');
export const STARTER_DECK = ['harpoon','harpoon','harpoon','harpoon','chartguard','chartguard','chartguard','chartguard','sounding','sounding'];

export const RELICS = {
  brasscompass:{ name:'Brass Compass', icon:'compass', text:'Start each combat with 6 Block.' },
  tidepearl:   { name:'Tide Pearl',    icon:'pearl',   text:'Gain 1 extra Energy on turn 1.' },
  coralcharm:  { name:'Coral Charm',   icon:'coral',   text:'Heal 6 HP after each battle.' },
  inkquill:    { name:'Ink Quill',     icon:'quill',   text:'Draw 1 extra card each turn.' },
  anchorheart: { name:'Anchor Heart',  icon:'anchor',  text:'+12 Max HP.' },
  stormlantern:{ name:'Storm Lantern', icon:'lantern', text:'+1 Strength in combat.' },
  saltboots:   { name:'Salt Boots',    icon:'boot',    text:'+1 Dexterity in combat.' },
  goldenscale: { name:'Golden Scale',  icon:'scale',   text:'Enemies drop 50% more gold.' },
};
export const RELIC_POOL = Object.keys(RELICS);

// Enemy intent patterns cycle in order; every intent is telegraphed above the head
// (roguelike skill: deaths must never feel cheap — show the next action).
export const ENEMIES = {
  eel:      { name:'Lantern Eel',        kind:'eel',      hp:[26,33], pattern:[['attack',6],['attack',8],['buff',2],['attack',10]] },
  crab:     { name:'Chart Crab',         kind:'crab',     hp:[32,40], pattern:[['defend',9],['attack',7],['attack',7],['defend',12]] },
  jelly:    { name:'Vellum Jelly',       kind:'jelly',    hp:[22,29], pattern:[['debuff',1],['attack',5],['attack',5],['buff',2]] },
  golem:    { name:'Coral Golem',        kind:'golem',    hp:[46,55], pattern:[['attack',10],['defend',14],['attack',12],['attack',10]] },
  carto:    { name:'Drowned Cartographer',kind:'carto',   hp:[38,46], pattern:[['attack',8],['debuff',1],['attack',11],['buff',3]] },
  angler:   { name:'Angler Archivist',   kind:'angler',   hp:[34,42], pattern:[['attack',9],['attack',6],['defend',10],['attack',13]] },
  // elites
  kraken:   { name:'Kraken Quartermaster',kind:'kraken',  hp:[84,94], elite:true, pattern:[['attack',12],['attack',8],['buff',3],['attack',16],['defend',16]] },
  siren:    { name:'Siren of the Shallows',kind:'siren',  hp:[72,82],  elite:true, pattern:[['debuff',2],['attack',10],['attack',10],['buff',3],['attack',15]] },
  // boss
  meridian: { name:'The Sunken Meridian', kind:'meridian',hp:[148,158], boss:true, pattern:[['attack',13],['defend',16],['debuff',2],['attack',17],['buff',3],['attack',20]] },
};
export const NORMAL_ENCOUNTERS = [['eel'],['crab'],['jelly','jelly'],['eel','jelly'],['crab','eel'],['golem'],['carto'],['angler','jelly'],['golem','jelly'],['carto','eel'],['angler'],['crab','crab']];
export const ELITE_ENCOUNTERS = [['kraken'],['siren'],['kraken','jelly']];
