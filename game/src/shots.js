// The screenshot scenes behind ?shot=cover|play|kitchen|escape|caught. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the ground obstacles in time, duck the high knives, sprint when the
// road is clear, gobble when the farmer creeps close), so the frame is what a real
// run looks like and the same seed always gives the same frame. The caught scene's
// pilot never jumps and never sprints, so the farmer catches it, as he catches a
// hurried player.
import { ESCAPE_DISTANCE, FIELD, STEP, TURKEY } from './config.js';
import {
  EVENT_CAUGHT,
  EVENT_ESCAPED,
  KIND_FENCE,
  KIND_HAYBALE,
  KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW,
  KIND_OVEN,
  KIND_PUMPKIN,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 4;
const PLAY_SECONDS = 24;
const KITCHEN_HEADSTART = 620;
const KITCHEN_SECONDS = 7;
const LIMIT_SECONDS = 600;

function isGroundHazard(kind) {
  return kind === KIND_FENCE || kind === KIND_HAYBALE || kind === KIND_PUMPKIN || kind === KIND_OVEN;
}

function isKnife(kind) {
  return kind === KIND_KNIFE_HIGH || kind === KIND_KNIFE_LOW;
}

/** Seconds until the turkey's jump stops being above `height` px (the far end of the jump arc). */
function jumpClearsUntil(height) {
  const v = -TURKEY.jumpVelocity;
  const g = TURKEY.gravity;
  const disc = v * v - 2 * g * height;
  if (disc <= 0) return 0;
  return (v + Math.sqrt(disc)) / g;
}

/**
 * The threat that reaches the turkey soonest, with its time to reach and the
 * jump lead that clears it: the turkey must be airborne above the obstacle for
 * the whole overlap, so it jumps late enough to still be up when its tail
 * clears, and early enough to be up when its beak arrives.
 */
function soonestThreat(state) {
  const turkey = state.turkey;
  const worldSpeed = state.speed * 26;
  const hitLeft = turkey.x + (TURKEY.width - TURKEY.hitWidth) / 2;
  const hitRight = hitLeft + TURKEY.hitWidth;
  let best = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    if (!isGroundHazard(item.kind) && !isKnife(item.kind)) continue;
    let gapPx;
    let closing;
    if (isKnife(item.kind)) {
      // Knives fly in from the left, from the farmer's hand.
      gapPx = hitLeft - (item.x + item.width);
      closing = 430 - worldSpeed;
      if (gapPx < -item.width) continue; // Already past the turkey.
    } else {
      gapPx = item.x - hitRight;
      closing = worldSpeed;
      if (gapPx < -item.width) continue; // Already behind the turkey.
    }
    if (closing <= 0) continue;
    const timeToReach = Math.max(0, gapPx / closing);
    if (best === null || timeToReach < best.timeToReach) {
      const overlap = (TURKEY.hitWidth + item.width) / closing;
      best = { item, timeToReach, overlap };
    }
  }
  return best;
}

function autopilot(state) {
  const turkey = state.turkey;
  const threat = soonestThreat(state);
  let jump = false;
  let duck = false;
  let sprint = false;
  if (threat !== null) {
    const { item, timeToReach, overlap } = threat;
    if (item.kind === KIND_KNIFE_HIGH) {
      // A high knife is coming at head height: duck under it as it arrives.
      if (timeToReach < 0.45) duck = true;
      else sprint = true;
    } else if (item.kind === KIND_KNIFE_LOW) {
      // A low knife skims the ground: jump it just before it arrives.
      const lead = Math.min(0.3, Math.max(0.12, jumpClearsUntil(30) - overlap - 0.02));
      if (timeToReach < lead && turkey.onGround) jump = true;
      else sprint = true;
    } else if (isGroundHazard(item.kind)) {
      const lead = Math.min(0.3, Math.max(0.12, jumpClearsUntil(item.height) - overlap - 0.02));
      if (timeToReach < lead && turkey.onGround) jump = true;
      else if (timeToReach > 0.6) sprint = true;
    }
  } else {
    sprint = true;
  }
  const gobble = state.gap < 12 && turkey.gobbleTimer === 0;
  return { jump, duck, sprint, gobble };
}

function lazyPilot() {
  return { jump: false, duck: false, sprint: false, gobble: false };
}

function runFor(world, seconds, pilot) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const events = world.step(STEP, pilot(world.state), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the end
 * kind for the over screen (escaped, caught or null) and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'cover') {
    for (let index = 0; index < COVER_SECONDS / STEP; index += 1) world.step(STEP, { jump: false, duck: false, sprint: false, gobble: false }, true);
    return { screen: SCREEN_TITLE, endKind: null, best: 0 };
  }
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, autopilot);
    return { screen: SCREEN_PLAY, endKind: null, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    // Fast-forward the turkey into the kitchen, then play a few real seconds there.
    world.state.distance = KITCHEN_HEADSTART;
    world.state.score = KITCHEN_HEADSTART;
    runFor(world, KITCHEN_SECONDS, autopilot);
    return { screen: SCREEN_PLAY, endKind: null, best: Math.floor(world.state.score) };
  }
  if (name === 'escape') {
    runFor(world, LIMIT_SECONDS, autopilot);
    const won = world.state.won;
    return { screen: won ? SCREEN_OVER : SCREEN_PLAY, endKind: won ? 'escaped' : null, best: Math.floor(world.state.score) };
  }
  if (name === 'caught') {
    runFor(world, LIMIT_SECONDS, lazyPilot);
    const caught = world.state.caught;
    return { screen: caught ? SCREEN_OVER : SCREEN_PLAY, endKind: caught ? 'caught' : null, best: Math.floor(world.state.score) };
  }
  return { screen: SCREEN_TITLE, endKind: null, best: 0 };
}

export { ESCAPE_DISTANCE, FIELD, TURKEY, autopilot };
