// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and season summary.
//
// ?seed=N fixes the garden's random events. ?shot=cover|start|play|harvest|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, CAN_CAPACITY, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  buySeed, createGarden, endDay, harvestPlot, isRipe, plantSeed, refillCan,
  selectCrop, waterPlot,
} from './state.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_MUTE, ACTION_PAUSE,
  ACTION_REFILL, ACTION_WATER_TOOL, createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer, pick,
  plotRect,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name);
  let painted = 0;
  function paint() {
    renderer.draw(scene.state, scene.screen, 0, scene.pointer, 0.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const state = createGarden(createRandom(seed));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    // A fresh garden each time: the old state's object is reused so the
    // renderer's reference stays valid, but every field is replaced.
    const fresh = createGarden(createRandom(seed));
    Object.assign(state, fresh);
    screen = SCREEN_PLAY;
    announce('Playing. Plant a seed, water it, harvest when it glows.');
  }

  function finishSeason() {
    screen = SCREEN_OVER;
    const score = state.coins + state.coinsEarned;
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(`Season complete. Final score ${score}. Best ${best}.`);
  }

  /** Water droplets bursting from the can over a plot. */
  function splash(plotIndex) {
    const r = plotRect(Math.floor(plotIndex / 6), plotIndex % 6);
    for (let i = 0; i < 10; i += 1) {
      state.particles.push({
        x: r.x + 20 + Math.random() * (r.w - 40),
        y: r.y + 10 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 30,
        vy: 40 + Math.random() * 40,
        life: 0.7,
        kind: 'water',
      });
    }
  }

  function sparkle(plotIndex) {
    const r = plotRect(Math.floor(plotIndex / 6), plotIndex % 6);
    for (let i = 0; i < 8; i += 1) {
      state.particles.push({
        x: r.x + 20 + Math.random() * (r.w - 40),
        y: r.y + 20 + Math.random() * 40,
        vx: 0,
        vy: -20 - Math.random() * 20,
        life: 0.9,
        kind: 'spark',
      });
    }
  }

  function usePlot(plotIndex) {
    const plot = state.plots[plotIndex];
    if (state.tool === 'water') {
      const result = waterPlot(state, plotIndex);
      if (result === 'ok') {
        audio.water();
        splash(plotIndex);
      } else if (result === 'dry') {
        audio.error();
        announce('The can is empty — refill at the well (R).');
      } else if (result === 'wet') {
        announce('That soil is already soaked.');
      } else {
        announce('Nothing grows there yet — plant a seed first.');
      }
      return;
    }
    if (state.tool === 'harvest' || isRipe(plot)) {
      const value = harvestPlot(state, plotIndex);
      if (value > 0) {
        audio.harvest();
        audio.coin();
        sparkle(plotIndex);
        const r = plotRect(Math.floor(plotIndex / 6), plotIndex % 6);
        state.floaters.push({ x: r.x + r.w / 2, y: r.y + 20, text: `+${value}`, life: 1 });
      } else if (plot.crop !== null) {
        announce('Not ripe yet — it needs more watered days.');
      } else {
        announce('Nothing to pick there — plant a seed first.');
      }
      return;
    }
    const result = plantSeed(state, plotIndex);
    if (result === 'ok') {
      audio.plant();
    } else if (result === 'noseed') {
      audio.error();
      announce(`No ${CROPS[state.selectedCrop].name} seeds left — buy one with +.`);
    } else {
      announce('That plot is already planted.');
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (click === null) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const hit = pick(click.x, click.y, state);
    if (hit === null) return;
    if (hit.kind === 'plot') usePlot(hit.index);
    else if (hit.kind === 'seed') selectCrop(state, hit.index);
    else if (hit.kind === 'buy') {
      if (buySeed(state, hit.index)) audio.coin();
      else audio.error();
    } else if (hit.kind === 'refill') {
      if (refillCan(state)) audio.water();
    } else if (hit.kind === 'endday') {
      endDay(state);
      audio.dawn();
      if (state.over) finishSeason();
    } else if (hit.kind === 'tool') {
      state.tool = hit.tool;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const seedKey = input.takeSeedKey();
    if (seedKey >= 0 && screen === SCREEN_PLAY) selectCrop(state, seedKey);
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      announce(state.muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_HELP && screen === SCREEN_PLAY) {
      state.helpOpen = !state.helpOpen;
    }
    if (actions & ACTION_WATER_TOOL && screen === SCREEN_PLAY) {
      state.tool = state.tool === 'water' ? 'seed' : 'water';
    }
    if (actions & ACTION_REFILL && screen === SCREEN_PLAY) {
      if (refillCan(state)) audio.water();
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      endDay(state);
      audio.dawn();
      if (state.over) finishSeason();
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function step(dt) {
    time += dt;
    for (const f of state.floaters) f.life -= dt * 0.8;
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    if (state.water > CAN_CAPACITY) state.water = CAN_CAPACITY;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(state, screen, best, input.pointer, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpetal Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
