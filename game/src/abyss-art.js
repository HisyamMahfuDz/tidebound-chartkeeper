// All artwork is hand-drawn layered SVG written for this game — no image files.
// Characters are built from stacked shapes (silhouette, clothing, props, glow, detail)
// so they read at screenshot scale instead of looking like flat boxes.
const uid = (() => { let n = 0; return () => 'g' + (++n); })();

// The Chartkeeper: brass diving helm, teal greatcoat, lantern, rolled sea-chart.
export function heroSVG() {
  const id = uid();
  return `<svg viewBox="0 0 200 240" class="art" aria-hidden="true">
  <defs><radialGradient id="${id}l" cx="50%" cy="45%"><stop offset="0%" stop-color="#ffe9a8"/><stop offset="55%" stop-color="#ffb84d" stop-opacity=".55"/><stop offset="100%" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d7a7d"/><stop offset="1" stop-color="#0b3d4a"/></linearGradient></defs>
  <circle cx="158" cy="118" r="52" fill="url(#${id}l)"/>
  <path d="M62 226 L70 128 Q72 96 100 92 Q128 96 130 128 L138 226 Q100 236 62 226Z" fill="url(#${id}c)"/>
  <path d="M70 128 Q100 140 130 128 L134 190 Q100 200 66 190Z" fill="#0e5566" opacity=".8"/>
  <path d="M100 96 L100 228" stroke="#d9a441" stroke-width="3"/>
  <circle cx="100" cy="120" r="4" fill="#f2c14e"/><circle cx="100" cy="146" r="4" fill="#f2c14e"/><circle cx="100" cy="172" r="4" fill="#f2c14e"/>
  <path d="M66 196 Q100 206 134 196 L136 210 Q100 220 64 210Z" fill="#5a3a1e"/>
  <rect x="90" y="196" width="20" height="14" rx="3" fill="#d9a441"/>
  <path d="M70 110 Q44 128 40 162 L54 168 Q60 140 76 128Z" fill="#155e63"/>
  <path d="M130 110 Q150 122 156 142 L144 150 Q136 130 124 122Z" fill="#155e63"/>
  <g transform="rotate(-18 44 176)"><rect x="30" y="150" width="26" height="58" rx="12" fill="#e8d9ae"/><path d="M34 162 Q44 156 52 164 M34 180 Q44 174 52 182 M34 196 Q44 190 52 198" stroke="#8a6d3b" stroke-width="2.4" fill="none"/><circle cx="43" cy="152" r="6" fill="#c9b078"/></g>
  <g><path d="M146 128 h24 l-3 40 h-18Z" fill="#2b2b33"/><rect x="150" y="134" width="16" height="26" rx="4" fill="#ffd873"/><path d="M158 140 q6 8 0 15 q-6-7 0-15" fill="#ff9d2e"/><path d="M150 128 q8-12 16 0" stroke="#d9a441" stroke-width="3" fill="none"/></g>
  <circle cx="100" cy="62" r="38" fill="#c98f2e"/>
  <circle cx="100" cy="62" r="38" fill="none" stroke="#8a5f16" stroke-width="4"/>
  <circle cx="100" cy="62" r="27" fill="#123c4d"/>
  <circle cx="100" cy="62" r="27" fill="none" stroke="#f2c14e" stroke-width="3"/>
  <ellipse cx="100" cy="68" rx="15" ry="17" fill="#e8b48a"/>
  <path d="M84 58 Q100 46 116 58 L114 50 Q100 40 86 50Z" fill="#4a2f1d"/>
  <circle cx="93" cy="66" r="2.6" fill="#20242a"/><circle cx="107" cy="66" r="2.6" fill="#20242a"/>
  <path d="M93 78 Q100 83 107 78" stroke="#8a5a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="88" cy="52" rx="10" ry="5" fill="#bfe9ff" opacity=".45" transform="rotate(-24 88 52)"/>
  ${[0,60,120,180,240,300].map(a=>`<circle cx="${100+34*Math.cos(a*Math.PI/180)}" cy="${62+34*Math.sin(a*Math.PI/180)}" r="3.4" fill="#f2c14e"/>`).join('')}
  <path d="M64 84 Q100 98 136 84 L140 100 Q100 114 60 100Z" fill="#7a4a21"/>
  <path d="M78 226 l-4 12 h18 l2-12Z M108 226 l2 12 h18 l-6-12Z" fill="#3a2a18"/>
  </svg>`;
}

const ENEMY_ART = {
  eel: `<path d="M20 150 Q60 90 110 120 Q160 150 150 84 Q144 44 178 34" stroke="#2e8b7a" stroke-width="30" fill="none" stroke-linecap="round"/>
    <path d="M20 150 Q60 90 110 120 Q160 150 150 84" stroke="#57c7a5" stroke-width="12" fill="none" stroke-linecap="round" opacity=".7"/>
    <circle cx="182" cy="30" r="24" fill="#ffe9a8" opacity=".35"/><circle cx="182" cy="30" r="11" fill="#ffd873"/>
    <path d="M178 34 Q196 52 190 78 Q176 66 168 48Z" fill="#2e8b7a"/>
    <circle cx="182" cy="58" r="5" fill="#fff"/><circle cx="183" cy="59" r="2.6" fill="#14202a"/>
    <path d="M186 76 l5 9 M176 78 l2 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    ${[40,70,100,128].map(x=>`<circle cx="${x}" cy="${140-Math.abs(x-85)*.55}" r="4" fill="#a8f0d8"/>`).join('')}`,
  crab: `<ellipse cx="105" cy="128" rx="62" ry="44" fill="#b5522f"/><ellipse cx="105" cy="116" rx="52" ry="34" fill="#d96f3f"/>
    <path d="M58 104 Q105 84 152 104" stroke="#8a3a1e" stroke-width="5" fill="none"/>
    <circle cx="84" cy="86" r="9" fill="#f4e3c2"/><circle cx="126" cy="86" r="9" fill="#f4e3c2"/>
    <circle cx="84" cy="88" r="4" fill="#1c1c22"/><circle cx="126" cy="88" r="4" fill="#1c1c22"/>
    <path d="M84 94 L88 108 M126 94 L122 108" stroke="#8a3a1e" stroke-width="5"/>
    <path d="M46 118 Q14 108 10 76 Q34 66 48 88 Q62 70 58 102 Q50 116 46 118Z" fill="#d96f3f"/>
    <path d="M164 118 Q196 108 200 76 Q176 66 162 88 Q148 70 152 102 Q160 116 164 118Z" fill="#d96f3f"/>
    ${[0,1,2].map(i=>`<path d="M52 ${150+i*14} L22 ${166+i*16} M158 ${150+i*14} L188 ${166+i*16}" stroke="#8a3a1e" stroke-width="7" stroke-linecap="round"/>`).join('')}
    <path d="M82 138 Q105 150 128 138" stroke="#5e2712" stroke-width="4" fill="none"/><circle cx="105" cy="118" r="7" fill="#f2c14e"/>`,
  jelly: `<path d="M40 108 Q40 38 105 34 Q170 38 170 108 Q136 92 105 108 Q74 92 40 108Z" fill="#9a7fd4" opacity=".92"/>
    <path d="M58 96 Q58 52 105 48 Q152 52 152 96 Q126 84 105 96 Q84 84 58 96Z" fill="#c3aef0" opacity=".8"/>
    <circle cx="86" cy="76" r="5" fill="#241a3d"/><circle cx="124" cy="76" r="5" fill="#241a3d"/>
    <ellipse cx="105" cy="92" rx="8" ry="5" fill="#6d4fa8"/>
    ${[56,80,105,130,154].map((x,i)=>`<path d="M${x} 104 q${i%2?14:-14} 34 0 62 q${i%2?-12:12} 26 0 44" stroke="${i%2?'#b79ae8':'#8a68c9'}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>`).join('')}
    <circle cx="72" cy="58" r="6" fill="#e6dcff" opacity=".7"/><circle cx="140" cy="64" r="4" fill="#e6dcff" opacity=".6"/>`,
  golem: `<path d="M52 210 L58 108 L84 66 L128 66 L152 108 L158 210Z" fill="#7d6a58"/>
    <path d="M58 108 L84 66 L128 66 L152 108 L130 122 L80 122Z" fill="#97836c"/>
    <path d="M52 130 L18 196 L42 206 L64 152Z M158 130 L192 196 L168 206 L146 152Z" fill="#6b5947"/>
    <circle cx="88" cy="94" r="6" fill="#ffb84d"/><circle cx="122" cy="94" r="6" fill="#ffb84d"/>
    <path d="M84 112 h42" stroke="#3d2f22" stroke-width="6" stroke-linecap="round"/>
    ${[[70,60],[96,44],[124,52],[146,74],[56,92]].map(([x,y])=>`<path d="M${x} ${y} q-8-22 4-34 q4 14 10 18 q8-10 12-4 q-2 16-12 22Z" fill="#e8735a"/>`).join('')}
    <path d="M78 140 l18 14 M118 136 l-12 20 M96 172 l20 8" stroke="#4c3d2d" stroke-width="4"/>
    <circle cx="105" cy="158" r="13" fill="#57c7a5"/><circle cx="105" cy="158" r="7" fill="#c9fff0"/>`,
  carto: `<path d="M64 214 L72 120 Q76 92 105 90 Q134 92 138 120 L146 214 Q105 224 64 214Z" fill="#3d4a6b"/>
    <path d="M72 120 Q105 132 138 120 L142 176 Q105 186 68 176Z" fill="#2c3752"/>
    <circle cx="105" cy="62" r="30" fill="#9fb4a8"/><path d="M76 54 Q105 30 134 54 L130 40 Q105 22 80 40Z" fill="#24304d"/>
    <circle cx="94" cy="62" r="4" fill="#0e2a33"/><circle cx="116" cy="62" r="4" fill="#0e2a33"/>
    <path d="M94 80 Q105 74 116 80" stroke="#0e2a33" stroke-width="3.4" fill="none"/>
    <path d="M60 128 Q30 142 26 176 L44 180 Q50 152 68 142Z M150 128 Q180 142 184 176 L166 180 Q160 152 142 142Z" fill="#33415e"/>
    <g transform="rotate(8 105 158)"><rect x="66" y="132" width="78" height="52" rx="5" fill="#e8d9ae"/><path d="M74 168 Q94 142 112 156 Q126 168 136 148" stroke="#7a5a2e" stroke-width="2.6" fill="none" stroke-dasharray="5 4"/><path d="M128 140 l10 10 M138 140 l-10 10" stroke="#b03a2e" stroke-width="3.4"/><circle cx="84" cy="146" r="7" fill="none" stroke="#7a5a2e" stroke-width="2.4"/></g>
    <path d="M88 96 l17 18 17-18" stroke="#d9a441" stroke-width="4" fill="none"/>`,
  angler: `<ellipse cx="102" cy="132" rx="66" ry="52" fill="#4a3d6b"/><ellipse cx="102" cy="120" rx="54" ry="40" fill="#5d4d85"/>
    <path d="M52 148 Q102 186 152 148 Q140 196 102 198 Q64 196 52 148Z" fill="#3a2f55"/>
    ${[0,1,2,3,4,5].map(i=>`<path d="M${62+i*16} 156 l6 16 l6-16Z" fill="#f4ecd8"/>`).join('')}
    <circle cx="78" cy="108" r="8" fill="#ffe9a8"/><circle cx="78" cy="108" r="3.6" fill="#1c1c22"/>
    <path d="M110 84 Q140 40 172 44" stroke="#3a2f55" stroke-width="6" fill="none"/>
    <circle cx="176" cy="46" r="26" fill="#ffe9a8" opacity=".3"/><circle cx="176" cy="46" r="12" fill="#ffd873"/>
    <path d="M40 120 Q8 104 6 74 Q34 82 48 104Z M164 120 Q196 104 198 74 Q170 82 156 104Z" fill="#6d5a9e"/>
    <path d="M70 190 q32 16 64 0 l-8 24 h-48Z" fill="#5d4d85"/>`,
  kraken: `<path d="M44 118 Q44 40 105 36 Q166 40 166 118 Q132 100 105 118 Q78 100 44 118Z" fill="#8a3d5e"/>
    <path d="M62 104 Q62 54 105 50 Q148 54 148 104 Q124 90 105 104 Q86 90 62 104Z" fill="#b0527a"/>
    <circle cx="84" cy="82" r="7" fill="#ffe9a8"/><circle cx="126" cy="82" r="7" fill="#ffe9a8"/>
    <circle cx="84" cy="83" r="3.2" fill="#1c1c22"/><circle cx="126" cy="83" r="3.2" fill="#1c1c22"/>
    <path d="M88 102 Q105 94 122 102" stroke="#4d1f35" stroke-width="4" fill="none"/>
    ${[34,66,105,144,176].map((x,i)=>`<path d="M${x} 112 q${i%2?20:-20} 40 ${i%2?-6:6} 74 q${i%2?-16:16} 24 2 40" stroke="${i%2?'#a34a70':'#7d3454'}" stroke-width="15" fill="none" stroke-linecap="round"/>`).join('')}
    ${[30,72,138,180].map(x=>`<circle cx="${x}" cy="168" r="5" fill="#e8a8c4"/><circle cx="${x+4}" cy="196" r="4" fill="#e8a8c4"/>`).join('')}
    <path d="M78 40 l10-20 12 14 12-18 10 20" stroke="#f2c14e" stroke-width="6" fill="none" stroke-linejoin="round"/>`,
  siren: `<path d="M72 214 Q84 150 105 138 Q126 150 138 214 Q120 198 105 214 Q90 198 72 214Z" fill="#2e8b7a"/>
    <path d="M84 168 Q105 180 126 168 M88 192 Q105 202 122 192" stroke="#a8f0d8" stroke-width="3.4" fill="none"/>
    <path d="M76 140 L82 98 Q84 80 105 78 Q126 80 128 98 L134 140 Q105 150 76 140Z" fill="#e8b48a"/>
    <path d="M76 104 Q60 60 88 38 Q105 24 122 38 Q150 60 134 104 Q140 66 118 54 Q105 46 92 54 Q70 66 76 104Z" fill="#175e63"/>
    <circle cx="94" cy="72" r="3.6" fill="#14202a"/><circle cx="116" cy="72" r="3.6" fill="#14202a"/>
    <ellipse cx="105" cy="88" rx="6" ry="8" fill="#8a3d4d"/>
    <path d="M80 104 Q48 116 38 148 L54 154 Q62 128 84 118Z M130 104 Q162 116 172 148 L156 154 Q148 128 126 118Z" fill="#d99a6c"/>
    ${[0,1,2].map(i=>`<circle cx="${52+i*8}" cy="${52-i*14}" r="${9-i*2}" fill="none" stroke="#a8f0d8" stroke-width="2.6" opacity="${.8-i*.2}"/><circle cx="${158-i*8}" cy="${52-i*14}" r="${9-i*2}" fill="none" stroke="#a8f0d8" stroke-width="2.6" opacity="${.8-i*.2}"/>`).join('')}
    <path d="M92 46 l6-14 7 10 7-12 6 14" stroke="#f2c14e" stroke-width="4.4" fill="none"/>`,
  meridian: `<circle cx="105" cy="112" r="86" fill="none" stroke="#d9a441" stroke-width="7"/>
    <circle cx="105" cy="112" r="66" fill="#123c4d" stroke="#f2c14e" stroke-width="3"/>
    <ellipse cx="105" cy="112" rx="30" ry="66" fill="none" stroke="#57c7a5" stroke-width="2.6"/>
    <path d="M39 112 h132 M52 76 Q105 96 158 76 M52 148 Q105 128 158 148" stroke="#57c7a5" stroke-width="2.6" fill="none"/>
    <circle cx="105" cy="112" r="17" fill="#ffb84d"/><circle cx="105" cy="112" r="8" fill="#fff3cf"/>
    <path d="M105 6 L116 34 L105 26 L94 34Z M105 218 L116 190 L105 198 L94 190Z M6 112 L34 101 L26 112 L34 123Z M204 112 L176 101 L184 112 L176 123Z" fill="#f2c14e"/>
    ${[45,135,225,315].map(a=>`<circle cx="${105+86*Math.cos(a*Math.PI/180)}" cy="${112+86*Math.sin(a*Math.PI/180)}" r="7" fill="#d9a441"/>`).join('')}
    <path d="M58 186 Q34 216 14 220 M152 186 Q176 216 196 220" stroke="#2e8b7a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="82" cy="88" r="5" fill="#ffe9a8"/><circle cx="128" cy="88" r="5" fill="#ffe9a8"/>`,
};
export function enemySVG(kind) {
  return `<svg viewBox="0 0 210 240" class="art" aria-hidden="true">${ENEMY_ART[kind] || ENEMY_ART.eel}</svg>`;
}

// Small painted glyphs for card faces and relics, keyed by the catalog's art field.
const GLYPHS = {
  harpoon:'M8 44 L40 12 M40 12 l-12 2 M40 12 l-2 12 M16 36 l6 6',
  shield:'M26 6 L42 12 V26 Q42 40 26 46 Q10 40 10 26 V12Z M18 24 l6 6 l11-12',
  line:'M10 6 V34 M10 34 q0 10 10 8 q8-2 6-10 M10 14 h14',
  wave:'M4 20 Q14 8 26 20 Q38 32 48 20 M4 34 Q14 22 26 34 Q38 46 48 34',
  kelp:'M26 46 Q16 34 26 24 Q36 14 26 6 M26 30 Q14 28 10 18 M26 38 Q38 36 42 26',
  shell:'M10 38 Q10 14 26 12 Q42 14 42 38 M16 38 Q18 22 26 20 Q34 22 36 38 M8 42 h36',
  anchor:'M26 8 a5 5 0 1 1 .1 0 M26 14 V42 M12 30 Q12 44 26 44 Q40 44 40 30 M12 30 l-3-7 M12 30 l7-3 M40 30 l3-7 M40 30 l-7-3 M16 20 h20',
  drop:'M26 6 Q40 24 40 33 a14 13 0 1 1-28 0 Q12 24 26 6Z',
  spiral:'M26 26 m-4 0 a4 4 0 1 1 8 0 a9 9 0 1 1-18 0 a15 15 0 1 1 30 0',
  wall:'M8 44 V18 l9 6 V14 l9 7 9-7 v10 l9-6 v26Z M8 32 h36',
  sextant:'M12 42 L26 10 L40 42 M16 32 h20 M26 10 v32',
  lantern:'M18 12 h16 M20 12 v26 h12 V12 M26 20 q6 7 0 13 q-6-6 0-13 M16 42 h20 M21 12 q5-7 10 0',
  ink:'M14 38 Q8 20 26 12 Q46 18 40 34 Q34 46 20 44 Q12 44 14 38Z M20 30 a3 3 0 1 0 .1 0 M33 26 a3 3 0 1 0 .1 0',
  weight:'M18 16 a8 7 0 1 1 16 0 M12 24 h28 l4 20 H8Z',
  cross:'M21 8 h10 v12 h12 v10 H31 v12 H21 V30 H9 V20 h12Z',
  vortex:'M26 8 a18 18 0 1 1-18 18 a13 13 0 1 0 13-13 a8 8 0 1 1-8 8',
  blade:'M12 40 Q30 38 42 12 Q44 30 30 42 L16 44Z M12 40 l-4 6',
  geyser:'M14 46 h24 M20 46 V30 M32 46 V30 M26 30 V14 M18 20 q-6-6-2-12 M34 20 q6-6 2-12 M26 12 V4',
  helm:'M12 34 a14 16 0 1 1 28 0 M12 34 h28 M18 34 v8 h16 v-8 M26 18 a7 7 0 1 0 .1 0',
  heart:'M26 42 Q8 28 12 15 Q16 6 26 14 Q36 6 40 15 Q44 28 26 42Z',
  compass:'M26 6 a20 20 0 1 0 .1 0 M26 12 L31 26 L26 40 L21 26Z M12 26 h6 M34 26 h6',
  ward:'M26 6 L42 14 V28 Q42 40 26 46 Q10 40 10 28 V14Z M26 16 l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  venom:'M18 8 h16 M21 8 v12 L12 38 a4 4 0 0 0 4 6 h20 a4 4 0 0 0 4-6 L31 20 V8 M17 32 h18',
  current:'M6 16 h30 a7 7 0 1 0-7-7 M4 30 h36 a7 7 0 1 1-7 7',
  whale:'M6 30 Q18 14 36 16 Q46 18 46 26 L40 22 Q44 32 34 38 Q16 44 6 30Z M14 28 a2.4 2.4 0 1 0 .1 0 M20 14 q-2-6 3-8 M28 14 q0-7 5-8',
  lance:'M8 44 L38 14 M38 14 l6-8-2 12 M16 36 l5 5 M26 26 l5 5',
  glass:'M20 6 h12 M22 6 q0 14 4 18 q4-4 4-18 M22 46 q0-14 4-18 M30 46 q0-14-4-18 M20 46 h12',
  moon:'M36 8 a19 19 0 1 0 8 26 a15 15 0 1 1-8-26Z',
  crown:'M8 38 L12 16 L22 28 L26 12 L30 28 L40 16 L44 38Z M8 44 h36',
  bell:'M26 8 a4 4 0 1 1 .1 0 M14 38 Q16 20 26 18 Q36 20 38 38 M10 42 h32 M22 46 a4 4 0 0 0 8 0',
  pearl:'M10 34 Q26 20 42 34 Q36 46 26 46 Q16 46 10 34Z M26 14 a9 9 0 1 0 .1 0',
  coral:'M26 46 V24 M26 32 Q14 30 12 18 M26 26 Q38 24 40 12 M12 18 q-6-2-6-9 M40 12 q6-2 6-9 M26 24 q-2-10 4-16',
  quill:'M40 6 Q18 12 12 38 L8 46 L16 42 Q40 34 40 6Z M14 38 Q24 24 36 14',
  boot:'M18 6 h14 v22 l12 6 v8 H18Z M18 34 h26',
  scale:'M26 8 v30 M14 44 h24 M10 16 h32 M10 16 l-6 12 a8 5 0 0 0 12 0Z M42 16 l-6 12 a8 5 0 0 0 12 0Z',
};
export function glyphSVG(name, color = '#ffe9a8') {
  const d = GLYPHS[name] || GLYPHS.compass;
  return `<svg viewBox="0 0 52 52" class="glyph" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// Layered card-face painting (revision pass): a scene, not one icon on a
// gradient. Sun rays and chart rings behind, a big translucent motif glyph
// offset to the corner, rising bubbles, a wave floor, and the main glyph
// struck in brass on top — so a rare face looks painted at screenshot scale.
export function cardArtSVG(def) {
  const id = uid();
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = (-70 + i * 17.5) * Math.PI / 180;
    const x = 60 + Math.cos(a) * 96, y = 64 + Math.sin(a) * 96;
    return `<path d="M60 64 L${x.toFixed(0)} ${y.toFixed(0)}" stroke="#ffffff" stroke-width="7" opacity=".10"/>`;
  }).join('');
  const bubbles = [[18, 22, 3], [30, 40, 2.2], [96, 18, 2.6], [104, 38, 1.8], [84, 52, 1.5], [12, 54, 1.7]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dff6ff" opacity=".55"/>`).join('');
  const main = GLYPHS[def.art] || GLYPHS.compass;
  const motif = GLYPHS[def.motif] || GLYPHS.wave;
  return `<svg viewBox="0 0 120 84" class="card-art" aria-hidden="true">
  <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="hsl(${def.hue} 68% 52%)"/><stop offset="1" stop-color="hsl(${def.hue + 26} 72% 22%)"/>
  </linearGradient></defs>
  <rect width="120" height="84" fill="url(#${id}s)"/>
  ${rays}
  <circle cx="60" cy="64" r="40" fill="none" stroke="#ffe9a8" stroke-width="1.6" opacity=".4"/>
  <circle cx="60" cy="64" r="27" fill="none" stroke="#ffe9a8" stroke-width="1.2" opacity=".3"/>
  <g transform="translate(66 26) scale(1.05)" opacity=".34">
    <path d="${motif}" fill="none" stroke="#eafcff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <path d="M0 70 Q20 60 40 68 Q60 76 80 68 Q100 60 120 68 V84 H0Z" fill="hsl(${def.hue + 18} 70% 16%)" opacity=".65"/>
  <path d="M0 74 Q24 66 48 72 Q72 78 96 72 Q110 68 120 72" fill="none" stroke="#bfe9ff" stroke-width="1.8" opacity=".5"/>
  ${bubbles}
  <g transform="translate(34 12) scale(1.0)">
    <path d="${main}" fill="none" stroke="#2a1a05" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round" opacity=".45" transform="translate(1.6 2)"/>
    <path d="${main}" fill="none" stroke="#ffe9a8" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  </svg>`;
}

// Layered abyss backdrop: chart grid, god rays, ruins, kelp forest, fish, bubbles.
// Deterministic pseudo-random scatter so screenshots are stable.
export function backdropSVG(seed = 7) {
  let s = seed * 2654435761 >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const bubbles = Array.from({ length: 46 }, () => `<circle cx="${(rnd() * 1280).toFixed(0)}" cy="${(rnd() * 720).toFixed(0)}" r="${(1.5 + rnd() * 4).toFixed(1)}" fill="#bfe9ff" opacity="${(.12 + rnd() * .3).toFixed(2)}"/>`).join('');
  const fish = Array.from({ length: 14 }, (_, i) => {
    const x = 60 + rnd() * 1160, y = 60 + rnd() * 300, sc = .6 + rnd() * 1.1, flip = i % 2 ? -1 : 1;
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${flip * sc} ${sc})" opacity=".5"><path d="M0 0 Q16-9 32 0 Q16 9 0 0Z M0 0 L-11-8 V8Z" fill="#0d3a4d"/><circle cx="24" cy="-1.6" r="1.8" fill="#9fd8e8"/></g>`;
  }).join('');
  const kelp = Array.from({ length: 26 }, (_, i) => {
    const x = i * 52 + rnd() * 26, h = 130 + rnd() * 210, sway = (rnd() * 44 - 22).toFixed(0);
    return `<path d="M${x.toFixed(0)} 720 Q${(x + +sway).toFixed(0)} ${720 - h * .55} ${(x - sway * .6).toFixed(0)} ${(720 - h).toFixed(0)}" stroke="${i % 3 ? '#0f5c4d' : '#177a5e'}" stroke-width="${(5 + rnd() * 6).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".75"/>`;
  }).join('');
  const grid = Array.from({ length: 17 }, (_, i) => `<path d="M${i * 80} 0 V720" stroke="#7fd4c9" stroke-width="1" opacity=".07"/>`).join('')
    + Array.from({ length: 10 }, (_, i) => `<path d="M0 ${i * 80} H1280" stroke="#7fd4c9" stroke-width="1" opacity=".07"/>`).join('');
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14657a"/><stop offset=".45" stop-color="#0b4258"/><stop offset="1" stop-color="#041e30"/></linearGradient>
  <radialGradient id="glow" cx="50%" cy="0%"><stop offset="0" stop-color="#9fe8ff" stop-opacity=".5"/><stop offset="1" stop-color="#9fe8ff" stop-opacity="0"/></radialGradient></defs>
  <rect width="1280" height="720" fill="url(#sea)"/><rect width="1280" height="460" fill="url(#glow)"/>
  ${grid}
  <g opacity=".10" fill="#c9f4ff"><path d="M240 0 L360 0 L520 720 L330 720Z"/><path d="M620 0 L700 0 L880 720 L740 720Z"/><path d="M980 0 L1080 0 L1240 720 L1100 720Z"/></g>
  <g fill="#07303f" opacity=".85"><path d="M-20 720 V470 h54 v-70 h40 v70 h46 v250Z"/><path d="M1160 720 V430 h44 v-56 h38 v56 h58 v290Z"/>
  <path d="M120 720 v-120 q60-70 120 0 v120 h-34 v-104 q-26-34-52 0 v104Z"/><path d="M1020 720 v-96 q48-56 96 0 v96 h-28 v-82 q-20-26-40 0 v82Z"/></g>
  <g stroke="#d9a441" fill="none" opacity=".28"><circle cx="1120" cy="128" r="64"/><circle cx="1120" cy="128" r="44"/>
  <path d="M1120 52 L1132 128 L1120 204 L1108 128Z M1044 128 L1120 116 L1196 128 L1120 140Z" fill="#d9a441" stroke="none"/></g>
  ${fish}${kelp}
  <path d="M0 720 Q220 664 460 692 Q720 722 960 688 Q1140 664 1280 694 V720Z" fill="#03202f"/>
  <g fill="#0a3d4d">${Array.from({ length: 22 }, () => `<ellipse cx="${(rnd() * 1280).toFixed(0)}" cy="${(688 + rnd() * 26).toFixed(0)}" rx="${(14 + rnd() * 40).toFixed(0)}" ry="${(5 + rnd() * 9).toFixed(0)}"/>`).join('')}</g>
  ${bubbles}</svg>`;
}
