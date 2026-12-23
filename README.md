# Saffron Caldera GP

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/hioraeriska/saffron-caldera-gp/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/hioraeriska/saffron-caldera-gp/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

A 12-kart sunset volcano racer that plays offline in a desktop browser from
its own files. You start 12th on the grid and fight through the field over
3 laps: drift to charge a boost (blue, orange, purple tiers), tuck into a
rival's slipstream to slingshot past, grab item boxes for comeback items
(Turbo Chili, Coconut Bomb, Bubble Shield, Banana Peel, Starfruit, Magnet),
and risk the lava-bridge shortcut that opens on lap 2. Three circuits —
Saffron Caldera at sunset, Turquoise Lagoon at midday, Aurora Caldera at
night — each with its own hills, hairpins and roadside: grandstands, palm
trees, tiki torches, waterfalls, hot-air balloons and a smoking volcano.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step.

- A/D or ←/→ steer · W/↑ gas · S/↓ brake
- SHIFT + steer: drift, release for boost · SPACE: use item
- Mouse hold = gas, pointer steers · P pause · M mute · R restart
- 1/2/3 choose circuit · ENTER start

## Layout

- `game/src/track.js` — circuits: segment road, hills, props, shortcut
- `game/src/karts.js` — the 12-kart field and rival AI
- `game/src/items.js` — comeback item roulette and hits
- `game/src/render.js` — sky, volcano, pseudo-3D road, karts, HUD
- `game/src/audio.js` — WebAudio engine and effects, no audio files
- `game/src/main.js` — race director: input, physics, laps, finish
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes the dossier
- `screenshots/` — real renders of the game (grid, drift, item, finish)

MIT licensed. Original art, names and code.
