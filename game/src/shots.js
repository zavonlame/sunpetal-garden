// Staged scenes for screenshots: ?shot=cover|start|play|harvest with &seed=N
// builds a deterministic garden state, paints it twice, and sets
// window.__shotReady. Every scene shows the full game: beds at several
// growth stages, the watering can in hand, both inventories, the calendar.
import { GARDEN } from './config.js';
import { createRandom } from './random.js';
import {
  createGarden, endDay, harvestPlot, plantSeed, selectCrop, waterPlot,
} from './state.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a crop and water it, at bed b plot p. */
function sow(state, bed, plot, cropIndex) {
  selectCrop(state, cropIndex);
  plantSeed(state, bed * GARDEN.plotsPerBed + plot);
  waterPlot(state, bed * GARDEN.plotsPerBed + plot);
}

/** Run dawns while watering every planted plot, so crops grow evenly. */
function growDays(state, days) {
  for (let d = 0; d < days; d += 1) {
    for (let i = 0; i < state.plots.length; i += 1) {
      if (state.plots[i].crop !== null) waterPlot(state, i);
    }
    state.water = 12;
    endDay(state);
  }
}

/** A cover garden: every bed mixed, crops at all four stages, some ripe. */
function stageCover() {
  const state = createGarden(createRandom(7));
  state.coins = 64;
  state.seedsOwned = [6, 5, 4, 3, 2];
  // Bed 1: Sunpetal at every stage.
  sow(state, 0, 0, 0);
  sow(state, 0, 1, 0);
  growDays(state, 1);
  sow(state, 0, 2, 0);
  sow(state, 0, 3, 0);
  growDays(state, 1);
  sow(state, 0, 4, 0);
  sow(state, 0, 5, 0);
  // Bed 2: Ember Carrot and Dew Turnip, mid-growth.
  sow(state, 1, 0, 2);
  sow(state, 1, 1, 2);
  sow(state, 1, 2, 1);
  sow(state, 1, 3, 1);
  growDays(state, 1);
  sow(state, 1, 4, 2);
  sow(state, 1, 5, 1);
  // Bed 3: Moonberry and Cloud Melon, young.
  sow(state, 2, 0, 3);
  sow(state, 2, 1, 3);
  sow(state, 2, 2, 4);
  sow(state, 2, 3, 4);
  growDays(state, 1);
  sow(state, 2, 4, 3);
  sow(state, 2, 5, 4);
  // Bed 4: a fresh mixed row, one golden Sunpetal, one harvested plot.
  sow(state, 3, 0, 0);
  sow(state, 3, 1, 1);
  sow(state, 3, 2, 2);
  sow(state, 3, 3, 3);
  sow(state, 3, 4, 4);
  sow(state, 3, 5, 1);
  growDays(state, 2);
  state.plots[3 * GARDEN.plotsPerBed + 0].golden = true;
  harvestPlot(state, 0 * GARDEN.plotsPerBed + 0);
  harvestPlot(state, 0 * GARDEN.plotsPerBed + 1);
  state.tool = 'water';
  state.water = 9;
  return { state, screen: SCREEN_PLAY, pointer: { x: 700, y: 300, inside: true } };
}

/** Day 1: the title screen over a fresh garden. */
function stageStart() {
  const state = createGarden(createRandom(3));
  return { state, screen: SCREEN_TITLE, pointer: { x: 0, y: 0, inside: false } };
}

/** Early play: a few sprouts, the can in hand over a thirsty plot. */
function stagePlay() {
  const state = createGarden(createRandom(11));
  sow(state, 0, 0, 0);
  sow(state, 0, 1, 0);
  sow(state, 0, 2, 1);
  sow(state, 1, 0, 2);
  sow(state, 1, 1, 1);
  growDays(state, 1);
  sow(state, 2, 2, 3);
  state.tool = 'water';
  state.water = 8;
  return { state, screen: SCREEN_PLAY, pointer: { x: 420, y: 330, inside: true } };
}

/** Harvest day: several ripe crops glowing, the basket already filling. */
function stageHarvest() {
  const state = createGarden(createRandom(21));
  state.coins = 96;
  state.seedsOwned = [4, 4, 3, 2, 1];
  sow(state, 0, 0, 0);
  sow(state, 0, 1, 0);
  sow(state, 0, 2, 0);
  sow(state, 0, 3, 1);
  sow(state, 1, 0, 2);
  sow(state, 1, 1, 2);
  sow(state, 1, 2, 1);
  growDays(state, 3);
  sow(state, 2, 0, 3);
  sow(state, 2, 1, 4);
  growDays(state, 2);
  state.plots[1 * GARDEN.plotsPerBed + 0].golden = true;
  harvestPlot(state, 0 * GARDEN.plotsPerBed + 0);
  harvestPlot(state, 0 * GARDEN.plotsPerBed + 3);
  state.tool = 'harvest';
  return { state, screen: SCREEN_PLAY, pointer: { x: 560, y: 210, inside: true } };
}

/** The season's end: the itemised harvest summary. */
function stageEnd() {
  const state = createGarden(createRandom(31));
  state.harvested = [6, 4, 3, 2, 1];
  state.coinsEarned = 148;
  state.seasonBonus = 24;
  state.goldenExtra = 36;
  state.goldenCount = 2;
  state.rainDays = 5;
  state.coins = 112;
  state.over = true;
  state.day = 29;
  return { state, screen: SCREEN_OVER, pointer: { x: 0, y: 0, inside: false } };
}

export function stageShot(name) {
  if (name === 'cover') return stageCover();
  if (name === 'start') return stageStart();
  if (name === 'play') return stagePlay();
  if (name === 'harvest') return stageHarvest();
  if (name === 'end') return stageEnd();
  return stagePlay();
}
