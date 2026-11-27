// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// One metre of the escape is 26 px of scrolling world.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of world per metre of distance. */
export const PX_PER_M = 26;

/** How far the turkey must run to reach the woods and escape. */
export const ESCAPE_DISTANCE = 1500;

/** Stage borders, in metres: farmyard, then the kitchen, then the woods. */
export const STAGES = [
  { name: 'THE FARMYARD', until: 500 },
  { name: 'THE KITCHEN', until: 1000 },
  { name: 'THE WOODS', until: ESCAPE_DISTANCE },
];

export const TURKEY = {
  x: 300,
  width: 64,
  /** The collision box is narrower than the drawing: a fairer hitbox. */
  hitWidth: 48,
  height: 70,
  duckHeight: 38,
  jumpVelocity: -980,
  gravity: 2300,
};

export const RUN = {
  base: 9,
  sprint: 13.5,
  duck: 7,
  /** Gap change per second while running normally: the farmer slowly gains. */
  farmerGain: -0.18,
  /** Sprinting pulls away from the farmer; ducking lets him close in. */
  sprintGain: 0.9,
  duckGain: -0.45,
};

export const FARMER = {
  /** Gap in metres when a run starts; 0 means caught. */
  startGap: 30,
  maxGap: 45,
  /** Metres the farmer gains when the turkey stumbles into something. */
  stumble: 8,
  /** Metres a corn cob buys back; golden corn buys double. */
  cornBonus: 0.6,
  goldenBonus: 1.4,
  /** Seconds between thrown carving knives, per stage. */
  throwInterval: [3.6, 2.6, 2.1],
  /** Extra leftward speed of a thrown knife, px/s. */
  knifeSpeed: 430,
};

export const GOBBLE = {
  /** Metres the farmer is scared back by one gobble. */
  scare: 2.5,
  /** Seconds before the turkey can gobble again. */
  cooldown: 8,
};

export const LIVES = 3;

export const OBSTACLE = {
  fence: { width: 46, height: 64 },
  haybale: { width: 84, height: 52 },
  pumpkin: { width: 44, height: 40 },
  oven: { width: 88, height: 70 },
  /** Spawn interval in seconds, per stage, before the random jitter. */
  interval: [1.25, 1.0, 0.8],
  intervalJitter: 0.55,
  /** Seconds between corn arcs. */
  cornInterval: 2.4,
};

export const PICKUP = {
  corn: { size: 26, points: 10 },
  golden: { size: 30, points: 50 },
  feather: { size: 22, points: 5 },
};

export const PALETTE = {
  backdrop: '#241a12',
  skyTop: '#f2a65a',
  skyMid: '#f7c873',
  skyLow: '#fbe3a7',
  sun: '#fff3c4',
  cloud: '#fff6dd',
  ground: '#8a5a2e',
  groundDark: '#6e4520',
  grass: '#7d9b3a',
  grassDark: '#5d7a28',
  barn: '#a03d2d',
  barnRoof: '#6e2a1e',
  fenceWood: '#7a4a26',
  hay: '#e8c25a',
  hayDark: '#c9a13a',
  pumpkin: '#e07b24',
  pumpkinDark: '#b85e14',
  oven: '#3a3f47',
  ovenDoor: '#22252b',
  ovenFire: '#ff7a1a',
  ovenGlow: '#ffb347',
  kitchenWall: '#e8d9b8',
  kitchenFloor: '#c9b18a',
  kitchenTile: '#b89a6c',
  pine: '#2f6b3a',
  pineDark: '#24522c',
  turkey: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#8a4a1f'],
  head: '#e8dcc8',
  beak: '#e8a33c',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#3a5a8a',
  farmerSkin: '#e8b88a',
  farmerHat: '#e8c25a',
  knife: '#d7dce3',
  knifeHandle: '#4a2c14',
  corn: '#f2c94c',
  cornHusk: '#7d9b3a',
  golden: '#ffd94a',
  feather: '#f5efe0',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fff6dd',
  muted: '#d8b98a',
  danger: '#e5534b',
  good: '#8ac926',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
