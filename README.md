# 🌻 Sunpetal Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/zavonlame/sunpetal-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/zavonlame/sunpetal-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game built for the [make.fun bounty "Make the best gardening game"](https://make.fun/bounty/best-gardening-game-20261201-2200) ($100, 50 paid places).

## The game

Grow a garden through a 28-day Springbloom season. Four beds, 24 plots, five
original crops — Sunpetal, Dew Turnip, Ember Carrot, Moonberry and Cloud Melon
— each with its own grow time, water need and payout. Soil moisture carries
between days, rain waters every bed for free, pests nibble dry young plants,
and a golden crop pays triple. Sunpetal pays half again in Springbloom; Cloud
Melon is out of season, so the real choice is what to plant now versus what
the season rewards.

- **Plant** seeds from the seed inventory (click or keys 1–5), buy more with coins
- **Water** with the can (W) — it holds 12 units, refill at the well (R)
- **Harvest** ripe crops when they glow gold; the harvest inventory tracks every crop
- **End the day** (E) to grow everything watered; the season calendar shows all 28 days
- **Season summary** at day 28 with an itemised breakdown that adds up to the total

Keyboard and mouse, WebAudio synth sounds (M to mute), title screen, pause,
help overlay — all offline, no network, plain canvas 2D.

## Screenshots

Four real renders of this game's own code, in `screenshots/`: the cover
(`1-cover.jpg`, a full mid-season garden), the title screen, early play, and
a harvest day. They are staged deterministically — see `game/src/shots.js`
(`?shot=cover|start|play|harvest&seed=N`).

## Play it

```bash
node serve.ts   # then open http://localhost:8080
```

## Hand it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the kit's vendored
`vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning, crops, palette, layout
- `game/src/random.js` — seeded random source
- `game/src/state.js` — garden rules: planting, watering, dawn, harvest, events
- `game/src/audio.js` — WebAudio synths for every garden action
- `game/src/input.js` — pointer and keyboard input
- `game/src/render.js` — every pixel: beds, plants, panels, calendar, can in hand
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — boot and the fixed-step loop
- `screenshots/` — real renders of this game's own code
- `main.ts` — the hand-in program

## License

MIT — see [LICENSE](LICENSE).
