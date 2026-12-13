# Tidebound Chartkeeper

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/HisyamMahfuDz/tidebound-chartkeeper/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/HisyamMahfuDz/tidebound-chartkeeper/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Chart the drowned meridian, one room at a time — your deck is your compass.**
Every foe telegraphs its next move and the badge counts your Block for you, in order,
so the number you read is the HP you will actually lose.
Draft payoff cards for Poison, Block and Strength builds, break the boss's second
phase on floor 8, and pick the run back up later — it saves itself on the chart.

![The branching chart](screenshots/1-map.jpg)
![Elite combat: full hand, intents, statuses](screenshots/2-combat.jpg)

## How to play

Play it now: **https://hisyammahfudz.github.io/tidebound-chartkeeper/game/**
Best on desktop; on phones use landscape (portrait shows a rotate notice
with a "Play anyway" escape — the stage always scales to fit, centred).
Or open `game/index.html` in a desktop browser — no build step, no downloads, no network.
Or serve it locally:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Chart your route** on the branching map: battles, elites, events, rests and shops,
  eight floors down to the boss, **The Sunken Meridian**.
- **Combat:** draw 5 cards, spend 3 Energy. Click a card (or press `1`–`9`); targeted
  cards ask you to pick a foe. `E` / `Space` ends the turn, `Esc` cancels targeting,
  `F` toggles fullscreen.
- **Enemy intents** are shown above every foe with their type — attack, defend, buff,
  debuff, or silt — and attack badges count your Block for you ("you take 6"), priced
  in acting order against one shared Block pool, with an honest total incoming pill.
  Every keyword, chip and intent explains itself on hover. Foes fight on short
  readable cycles; the boss tears its chart at half HP and changes pattern in phase two.
- **Build your deck:** after each win, draft 1 of 3 cards (rarity deepens with the
  chart) or skip for gold and healing. Payoff cards cash in archetypes — double a
  Poison stack, bash with your Block, strike for 4× Strength — and priced cards trade
  HP or deck cleanliness for tempo. Elites (never above floor 4, two or three per
  chart) drop relics; shops sell cards, relics and card removal; rests heal or
  upgrade a card; events trade blood for power. Jellyfish and sirens stuff
  **Silted Chart** curses into your discard pile.
- **36 original cards** plus the curse (attacks, skills, powers; common to rare;
  upgrades), **8 relics**, **9 enemy kinds**, statuses (Poison, Weak, Vulnerable,
  Strength, Dexterity, Regen), seeded non-crossing maps, permadeath, title screen
  with a 3-step guide, win/lose screens with a run score, and a **save/continue**
  run that persists on the chart between visits (mute choice remembered too).
- **Game feel:** trauma screen shake, hit-stop on heavy blows, foe lunges, dissolving
  deaths, layered painted card faces, procedural WebAudio — no audio files.

## What's inside

| File | Role |
| --- | --- |
| `game/index.html` + `game/style.css` | Stage, HUD, cards, map, combat layout |
| `game/src/card-catalog.js` | Cards, relics, enemies as data (one ops interpreter) |
| `game/src/combat-engine.js` | Seeded run/map generation, zones, combat resolution |
| `game/src/chart-ui.js` | Screens (title, map, combat, reward, shop, rest, event, end) + FX |
| `game/src/abyss-art.js` | Hand-drawn layered SVG: hero, 9 foes, glyphs, abyss backdrop |
| `game/src/tween-timeline.js` | Local tween/timeline animator (easing, stagger, sequencing) |
| `game/src/deep-audio.js` | Procedural WebAudio drone + effects, no audio files |
| `game/src/main.js` | Boot, input, deterministic screenshot scenes, test hooks |
| `main.ts` / `serve.ts` / `vendor/makefun-game.ts` | make.fun dossier hand-in + local server |

Screenshot scenes are reproducible: `game/index.html?shot=map|combat|reward|boss&seed=20261212`
(see `shots.json`). Tests hooks: `window.render_game_to_text()` and `window.advanceTime(ms)`.

Balance check (`game/index.html?autotest=60`, heuristic bot through the real
engine, final build): 60 runs, 31 wins (51.7% win rate), 55 reached the boss
(91.7%), 0 stuck, 0 errors.

## License

MIT — see `LICENSE`.

---

Built for a make.fun game bounty. Referral code: `0a6j83jv`
