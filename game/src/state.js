// The garden's state and rules: planting, watering, dawn, harvest, events.
// Nothing here touches the canvas; render.js draws whatever this holds.
import {
  CAN_CAPACITY, CROPS, GARDEN, MOISTURE_MAX, SEASON_DAYS, SEASON_NAME,
  START_COINS, WATER_GAIN, WEATHER,
} from './config.js';

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

/** A plot is empty, or holds one crop at a growth stage with soil moisture. */
export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0, golden: false, wilted: false };
}

export function createGarden(random) {
  const plots = [];
  for (let b = 0; b < GARDEN.beds; b += 1) {
    for (let p = 0; p < GARDEN.plotsPerBed; p += 1) plots.push(emptyPlot());
  }
  return {
    random,
    day: 1,
    coins: START_COINS,
    water: CAN_CAPACITY,
    selectedCrop: 0,
    tool: TOOL_SEED,
    plots,
    seedsOwned: CROPS.map(() => 2),
    harvested: CROPS.map(() => 0),
    coinsEarned: 0,
    seasonBonus: 0,
    goldenExtra: 0,
    goldenCount: 0,
    rainDays: 0,
    pestHits: 0,
    log: ['Welcome to Sunpetal Garden! Plant a seed to begin.'],
    over: false,
    muted: false,
    helpOpen: false,
    lastEvent: null,
    // Floating "+8" notes the renderer animates; each is {x, y, text, life}.
    floaters: [],
    // Water droplets and sparkles the renderer animates; each is {x, y, vx, vy, life, kind}.
    particles: [],
  };
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function plotIndex(bed, plot) {
  return bed * GARDEN.plotsPerBed + plot;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= cropById(plot.crop).growDays;
}

export function stageOf(plot) {
  if (plot.crop === null) return 0;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.growDays) return 3;
  if (plot.growth >= Math.ceil(crop.growDays * 0.66)) return 2;
  if (plot.growth >= 1) return 1;
  return 0;
}

/** Coins a ripe crop pays: season affinity pays half again, golden pays triple. */
export function harvestValue(state, plot) {
  const crop = cropById(plot.crop);
  let value = crop.yieldCoins;
  if (crop.affinity === SEASON_NAME) value = Math.round(value * 1.5);
  if (plot.golden) value *= 3;
  return value;
}

function note(state, text) {
  state.log.unshift(text);
  if (state.log.length > 5) state.log.pop();
}

export function selectCrop(state, index) {
  state.selectedCrop = index;
  state.tool = TOOL_SEED;
}

export function buySeed(state, index) {
  const crop = CROPS[index];
  if (state.coins < crop.seedCost) return false;
  state.coins -= crop.seedCost;
  state.seedsOwned[index] += 1;
  note(state, `Bought a ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (plot.crop !== null) return 'taken';
  const cropIndex = state.selectedCrop;
  const crop = CROPS[cropIndex];
  if (state.seedsOwned[cropIndex] <= 0) return 'noseed';
  state.seedsOwned[cropIndex] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = 1;
  plot.golden = false;
  plot.wilted = false;
  note(state, `Planted ${crop.name}. Keep it watered!`);
  return 'ok';
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (plot.crop === null) return 'empty';
  if (state.water <= 0) return 'dry';
  if (plot.moisture >= MOISTURE_MAX) return 'wet';
  state.water -= 1;
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + WATER_GAIN);
  plot.wilted = false;
  return 'ok';
}

export function refillCan(state) {
  if (state.water >= CAN_CAPACITY) return false;
  state.water = CAN_CAPACITY;
  note(state, 'Refilled the watering can at the well.');
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!isRipe(plot)) return 0;
  const crop = cropById(plot.crop);
  const base = crop.yieldCoins;
  const withSeason = crop.affinity === SEASON_NAME ? Math.round(base * 1.5) : base;
  const value = plot.golden ? withSeason * 3 : withSeason;
  const cropIndex = CROPS.indexOf(crop);
  state.harvested[cropIndex] += 1;
  state.coins += value;
  state.coinsEarned += value;
  state.seasonBonus += withSeason - base;
  state.goldenExtra += value - withSeason;
  if (plot.golden) state.goldenCount += 1;
  state.plots[index] = emptyPlot();
  note(state, `Harvested ${crop.name} for ${value} coins${plot.golden ? ' — GOLDEN!' : ''}.`);
  return value;
}

/** Advance one day: watered crops grow, dry ones wilt, rain waters all. */
export function endDay(state) {
  if (state.over) return;
  const weather = WEATHER[state.day - 1] ?? 'sun';
  if (weather === 'rain') {
    state.rainDays += 1;
    for (const plot of state.plots) {
      if (plot.crop !== null) plot.moisture = MOISTURE_MAX;
    }
    note(state, `Day ${state.day}: rain! Every bed is soaked.`);
  }
  for (const plot of state.plots) {
    if (plot.crop === null) continue;
    const crop = cropById(plot.crop);
    if (plot.moisture > 0) {
      plot.growth += 1;
      plot.moisture = Math.max(0, plot.moisture - crop.water);
      plot.wilted = false;
    } else {
      plot.wilted = true;
    }
  }
  // Pests nibble one growing crop on some dry days.
  if (weather === 'sun' && state.random.next() < 0.25) {
    const growing = state.plots.filter((p) => p.crop !== null && !isRipe(p));
    if (growing.length > 0) {
      const victim = growing[state.random.int(growing.length)];
      victim.growth = Math.max(0, victim.growth - 1);
      victim.wilted = true;
      state.pestHits += 1;
      note(state, 'Pests nibbled a young plant — it lost a day of growth.');
    }
  }
  // A golden crop appears on some mornings.
  if (state.random.next() < 0.3) {
    const growing = state.plots.filter((p) => p.crop !== null && !isRipe(p) && !p.golden);
    if (growing.length > 0) {
      const lucky = growing[state.random.int(growing.length)];
      lucky.golden = true;
      note(state, `A ${cropById(lucky.crop).name} turned GOLDEN — worth triple!`);
    }
  }
  state.day += 1;
  state.lastEvent = weather;
  if (state.day > SEASON_DAYS) {
    state.over = true;
    note(state, 'The season ends. Time for the harvest tally!');
  }
}

/** Itemised season summary: every line adds up to the total shown. */
export function seasonSummary(state) {
  const lines = [];
  for (let i = 0; i < CROPS.length; i += 1) {
    if (state.harvested[i] > 0) {
      lines.push({ label: `${CROPS[i].name} × ${state.harvested[i]}`, value: CROPS[i].yieldCoins * state.harvested[i] });
    }
  }
  if (state.seasonBonus > 0) lines.push({ label: 'Springbloom season bonus', value: state.seasonBonus });
  if (state.goldenExtra > 0) lines.push({ label: `Golden crops × ${state.goldenCount}`, value: state.goldenExtra });
  if (state.rainDays > 0) lines.push({ label: `Rain days × ${state.rainDays} (free water)`, value: 0 });
  return { lines, total: state.coinsEarned, coinsLeft: state.coins };
}

/** Score: coins on hand plus everything the harvest earned. */
export function scoreOf(state) {
  return state.coins + state.coinsEarned;
}
