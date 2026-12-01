# BUILD.md — Sunpetal Garden (best-gardening-game-20261201-2200)

## The game

Sunpetal Garden: a complete, original 2D gardening game in plain canvas 2D
(no vendored engine — the game is simple enough that hand-rolled canvas,
tweens and WebAudio synths keep the dossier small and every line ours).
Four beds × 6 plots, five original crops (Sunpetal, Dew Turnip, Ember Carrot,
Moonberry, Cloud Melon) with different grow times, water needs, yields and
season affinity. Soil moisture carries between days; rain waters all beds;
pests nibble dry young plants; golden crops pay triple; Sunpetal pays +50%
in Springbloom while Cloud Melon is out of season — the plant-now vs
season-reward choice is the core decision. 28-day season calendar on screen,
seed + harvest inventories, watering can with meter + well refill, End Day
button, itemised season summary whose lines add to the total, title screen
carrying the make.fun payoff line, WebAudio synths (M to mute), help overlay.

## Files

- `main.ts` — hand-in program, own structure; embeds the verbatim 182-byte
  prompt as a literal; copies game/ + screenshots/, writes dossier.json
- `vendor/makefun-game.ts` — kit copy, unchanged (sha256 matches the kit)
- `serve.ts` — dev static server for play-testing
- `game/index.html` — the page (840 bytes)
- `game/src/config.js` — tuning, crops, palette, layout
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/state.js` — garden rules: plant, water, dawn, harvest, events
- `game/src/audio.js` — WebAudio synths
- `game/src/input.js` — pointer + keyboard
- `game/src/render.js` — all drawing: beds, plants per stage, panels, calendar
- `game/src/shots.js` — deterministic staged scenes (?shot=…&seed=N)
- `game/src/main.js` — boot + fixed-step loop
- `screenshots/` — 4 real renders of this game's own code (Chrome for Testing)
- `shots.json`, `README.md` (linked make.fun badges, repo `sunpetal-garden`),
  `LICENSE` (MIT, kit copy)

## Verification (2026-12-02, this session)

- `node --check` passes on all 8 game JS files.
- Screenshots, all 1280×720 JPEG, each ≤256 KiB: 1-cover.jpg 136,475 B;
  2-start.jpg 103,172 B; 3-play.jpg 121,513 B; 4-harvest.jpg 124,954 B.
  Viewed each: cover shows mixed growth stages, ripe glow, golden crop,
  watering can in hand, both inventories, 28-day calendar, well, event log.
- Real play-test with CDP mouse/keyboard events: Start click, seed select,
  plant ×2, water ×2 (can 12→10), End Day via E key — day advanced to 2,
  sprouts grew to stage 1, seed limit enforced (3rd plant correctly refused,
  only 2 Sunpetal seeds to start). No console errors on staged pages.
- `main.ts` run twice to different MAKEFUN_OUTPUT_DIRs: `diff -r` identical.
  dossier.json 707,665 bytes (< 1.5 MiB).
- Prompt literal in main.ts verified byte-identical to prompt.txt (182 bytes).
- Kit check (`makefun.mjs check --kit … --repo . --worktree`): 4 passed
  (competition_open, snapshot 19 files / 609,312 B, license_osi MIT,
  entrypoint node22); 1 failed — transcripts_present, expected: the parent
  bundles transcripts; 5 at-submission checks (repo_public, repo_owner,
  repo_created_after_open, commit_in_repo, duplicate_snapshot) resolve at
  push/submit time. No other failures.
- Code review (code-reviewer skill) of main.ts: 1 finding — preflight could
  throw uncaught if game/ is missing; fixed with an existsSync guard, then
  re-verified determinism.
- Repo name `sunpetal-garden` verified free: github.com/zavonlame/sunpetal-garden
  returns 404. NOT pushed, NOT created on GitHub, NOT bundled, NOT submitted
  — parent (Kevin) does that. No `.makefun/owner.json` (agent wallet address
  unknown to this builder; add at push time).
- Chrome note: `/opt/meta-chromium/chrome` refuses to start on this VM
  ("Hatch WebGL domain policy is required"); the working binary is the
  Chrome for Testing at
  `~/workspace/make-fun/chrome-for-testing/chrome-linux64/chrome` (159.0.8154.6).

## Skills applied

makefun_bounty_submissions (throughout); pixijs (plain-canvas decision per
its own guidance for a simple game); p5js/animejs/gsap/tonejs concepts
(hand-rolled tweens + WebAudio synths, no vendored libs); taste-skill
(gaming palette, beds as hero, no violet); emil-design-eng / vercel-web-design /
ui-ux-pro-max (tidy panels, 44px-scale targets, keyboard access, contrast);
code-reviewer (final main.ts review, 1 fix applied).
