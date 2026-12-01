// Sunpetal Garden — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size. Change a number
// here and the whole game retunes: nothing else holds a magic constant.
export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One season lasts this many days; day 28 ends with the harvest summary. */
export const SEASON_DAYS = 28;
export const SEASON_NAME = 'Springbloom';

/** Watering can capacity, in water units. One watering costs 1 unit. */
export const CAN_CAPACITY = 12;

/** Starting coins for a new garden. */
export const START_COINS = 20;

/** Soil moisture runs 0..3; a watered plot gains 2, and each dawn spends 1. */
export const MOISTURE_MAX = 3;
export const WATER_GAIN = 2;

/**
 * The five crops. Each is original to this game: its own name, colours and
 * schedule. growDays is dawns from seed to ripe; water is moisture a dawn
 * spends; affinity is the season that pays it a bonus, out-of-season crops
 * pay a little less — the choice between planting now and waiting for the
 * season to reward is the game's central decision.
 */
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', seedCost: 3, yieldCoins: 8, growDays: 2, water: 1,
    affinity: 'Springbloom', petal: '#f6c453', leaf: '#4e9b47', stem: '#3d7a37',
    blurb: 'Quick gold. Loves Springbloom.',
  },
  {
    id: 'dewturnip', name: 'Dew Turnip', seedCost: 2, yieldCoins: 5, growDays: 2, water: 1,
    affinity: 'Rainfall', petal: '#cfe8ff', leaf: '#5da85f', stem: '#3d7a37',
    blurb: 'Cheap and thirsty for rain.',
  },
  {
    id: 'embercarrot', name: 'Ember Carrot', seedCost: 5, yieldCoins: 14, growDays: 3, water: 2,
    affinity: 'Emberfall', petal: '#e86a33', leaf: '#6fae4e', stem: '#4a7d3a',
    blurb: 'Slow ember, warm payout.',
  },
  {
    id: 'moonberry', name: 'Moonberry', seedCost: 8, yieldCoins: 24, growDays: 4, water: 1,
    affinity: 'Moonrise', petal: '#7d9bff', leaf: '#3f7d5a', stem: '#2f5d43',
    blurb: 'Ripens under the moon.',
  },
  {
    id: 'cloudmelon', name: 'Cloud Melon', seedCost: 12, yieldCoins: 40, growDays: 5, water: 2,
    affinity: 'Cloudreach', petal: '#a8d8a8', leaf: '#4e9b47', stem: '#3d7a37',
    blurb: 'A week of patience, a feast.',
  },
];

/** Garden geometry: 4 beds of 6 plots. */
export const GARDEN = {
  beds: 4, plotsPerBed: 6,
  x: 228, y: 96, plotW: 96, plotH: 92, gapX: 10, gapY: 14, bedGap: 18,
};

/** Panel rectangles, in logical pixels. */
export const PANELS = {
  top: { x: 0, y: 0, w: 1280, h: 64 },
  seeds: { x: 12, y: 76, w: 204, h: 268 },
  can: { x: 12, y: 352, w: 204, h: 118 },
  harvest: { x: 12, y: 478, w: 204, h: 150 },
  calendar: { x: 1064, y: 76, w: 204, h: 268 },
  events: { x: 1064, y: 352, w: 204, h: 150 },
  actions: { x: 1064, y: 510, w: 204, h: 118 },
  help: { x: 228, y: 668, w: 824, h: 40 },
};

export const PALETTE = {
  sky: '#dcecc8',
  lawn: '#b9d89a',
  panel: '#fff8e7',
  panelEdge: '#6b4f2a',
  panelSoft: '#f3e6c8',
  ink: '#2e3d23',
  muted: '#6d7a5e',
  soilDry: '#8a5f38',
  soilWet: '#5f4126',
  soilEdge: '#4a3018',
  grass: '#69a84f',
  grassDark: '#4e8a3a',
  gold: '#d9a521',
  water: '#4aa8dd',
  waterDeep: '#2b7fb8',
  danger: '#c0392b',
  ripeGlow: '#ffd94d',
  button: '#4e9b47',
  buttonEdge: '#2f6b2a',
  buttonText: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunpetal-garden.best';

/** Season calendar weather: a fixed, seeded pattern so screenshots are stable. */
export const WEATHER = [
  'sun', 'sun', 'rain', 'sun', 'sun', 'rain', 'sun',
  'sun', 'rain', 'sun', 'sun', 'sun', 'rain', 'sun',
  'sun', 'sun', 'rain', 'sun', 'sun', 'sun', 'rain',
  'sun', 'rain', 'sun', 'sun', 'sun', 'rain', 'sun',
];
