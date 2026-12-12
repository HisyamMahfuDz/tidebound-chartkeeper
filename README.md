# Tidebound Chartkeeper

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/HisyamMahfuDz/tidebound-chartkeeper/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/HisyamMahfuDz/tidebound-chartkeeper/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete **roguelike deckbuilder** set beneath the sea. You are the Chartkeeper, a
brass-helmed cartographer descending to chart the drowned meridian. Your deck is your
compass, every enemy telegraphs its next move, and death redraws the map.

![The branching chart](screenshots/1-map.jpg)
![Elite combat: full hand, intents, statuses](screenshots/2-combat.jpg)

## How to play

Open `game/index.html` in a desktop browser — no build step, no downloads, no network.
Or serve it locally:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Chart your route** on the branching map: battles, elites, events, rests and shops,
  eight floors down to the boss, **The Sunken Meridian**.
- **Combat:** draw 5 cards, spend 3 Energy. Click a card (or press `1`–`9`); targeted
  cards ask you to pick a foe. `E` / `Space` ends the turn, `Esc` cancels targeting,
  `F` toggles fullscreen.
- **Enemy intents** are shown above every foe — attack, defend, buff or debuff — so
  every turn is a planning puzzle: spend Energy on damage, or Block the telegraphed hit?
- **Build your deck:** after each win, draft 1 of 3 cards (or skip and stay lean).
  Elites drop relics; shops sell cards, relics and card removal; rests heal or upgrade
  a card; events trade blood for power.
- **29 original cards** (attacks, skills, powers; common to rare; upgrades), **8 relics**,
  **9 enemy kinds**, statuses (Poison, Weak, Vulnerable, Strength, Dexterity, Regen),
  seeded maps, permadeath, and win/lose screens with run statistics.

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

## License

MIT — see `LICENSE`.

---

Built for a make.fun game bounty. Referral code: `0a6j83jv`
