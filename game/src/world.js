// The game's rules and state, with no drawing and no browser in it: the turkey's run,
// the farmer closing in behind, the obstacles and thrown knives, the corn to grab, the
// three stages from farmyard to kitchen to woods, and the escape at 1500 m. step()
// advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  GOBBLE,
  LIVES,
  OBSTACLE,
  PICKUP,
  PX_PER_M,
  RUN,
  STAGES,
  TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAYBALE = 1;
export const KIND_PUMPKIN = 2;
export const KIND_OVEN = 3;
export const KIND_KNIFE_HIGH = 4;
export const KIND_KNIFE_LOW = 5;
export const KIND_CORN = 6;
export const KIND_GOLDEN = 7;
export const KIND_FEATHER = 8;

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_GOBBLE = 32;

const POOL_SIZE = 48;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function stageFor(distance) {
  for (let index = 0; index < STAGES.length; index += 1) {
    if (distance < STAGES[index].until) return index;
  }
  return STAGES.length - 1;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x,
    y: FIELD.groundY,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    ducking: false,
    onGround: true,
    invulnerable: 0,
    runPhase: 0,
    gobbleTimer: 0,
    gobbleAnim: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, speed: 0, spin: 0 });
  }
  const state = {
    turkey,
    items,
    distance: 0,
    score: 0,
    lives: LIVES,
    stage: 0,
    elapsed: 0,
    speed: RUN.base,
    gap: FARMER.startGap,
    scroll: 0,
    spawnTimer: 1.1,
    cornTimer: 1.6,
    throwTimer: FARMER.throwInterval[0],
    over: false,
    won: false,
    caught: false,
    cornCaught: 0,
    goldenCaught: 0,
    feathersCaught: 0,
    stumbles: 0,
    gobbles: 0,
  };

  function reset() {
    turkey.y = FIELD.groundY;
    turkey.vy = 0;
    turkey.ducking = false;
    turkey.onGround = true;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    turkey.gobbleTimer = 0;
    turkey.gobbleAnim = 0;
    for (const item of items) item.active = false;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.elapsed = 0;
    state.speed = RUN.base;
    state.gap = FARMER.startGap;
    state.scroll = 0;
    state.spawnTimer = 1.1;
    state.cornTimer = 1.6;
    state.throwTimer = FARMER.throwInterval[0];
    state.over = false;
    state.won = false;
    state.caught = false;
    state.cornCaught = 0;
    state.goldenCaught = 0;
    state.feathersCaught = 0;
    state.stumbles = 0;
    state.gobbles = 0;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnObstacle() {
    const item = freeItem();
    if (item === null) return;
    const stage = state.stage;
    const roll = random();
    let kind;
    if (stage === 1 && roll < 0.3) kind = KIND_OVEN;
    else if (roll < 0.35) kind = KIND_FENCE;
    else if (roll < 0.6) kind = KIND_HAYBALE;
    else kind = KIND_PUMPKIN;
    const size = OBSTACLE[kind === KIND_FENCE ? 'fence' : kind === KIND_HAYBALE ? 'haybale' : kind === KIND_PUMPKIN ? 'pumpkin' : 'oven'];
    item.active = true;
    item.kind = kind;
    item.width = size.width;
    item.height = size.height;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - size.height;
    item.speed = 0;
    item.spin = 0;
  }

  function spawnCornArc() {
    // A little arc of three cobs to jump for, or a low row to run through.
    const high = random() < 0.45;
    const golden = random() < 0.12;
    for (let index = 0; index < 3; index += 1) {
      const item = freeItem();
      if (item === null) return;
      item.active = true;
      item.kind = index === 1 && golden ? KIND_GOLDEN : KIND_CORN;
      item.width = PICKUP.corn.size;
      item.height = PICKUP.corn.size;
      item.x = FIELD.width + 60 + index * 52;
      item.y = high ? FIELD.groundY - 150 - Math.sin((index / 2) * Math.PI) * 30 : FIELD.groundY - 46;
      item.speed = 0;
      item.spin = 0;
    }
    // A lone feather sometimes floats just above the ground.
    if (random() < 0.3) {
      const item = freeItem();
      if (item !== null) {
        item.active = true;
        item.kind = KIND_FEATHER;
        item.width = PICKUP.feather.size;
        item.height = PICKUP.feather.size;
        item.x = FIELD.width + 260;
        item.y = FIELD.groundY - 90;
        item.speed = 0;
        item.spin = 0;
      }
    }
  }

  function throwKnife() {
    // Fairness: the farmer holds his throw while the turkey is dealing with a
    // fence, hay bale, pumpkin or oven, so a knife never arrives mid-jump.
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind !== KIND_FENCE && item.kind !== KIND_HAYBALE && item.kind !== KIND_PUMPKIN && item.kind !== KIND_OVEN) continue;
      if (item.x > turkey.x - 100 && item.x < turkey.x + 600) {
        state.throwTimer = 0.6;
        return;
      }
    }
    const item = freeItem();
    if (item === null) return;
    const high = random() < 0.5;
    item.active = true;
    item.kind = high ? KIND_KNIFE_HIGH : KIND_KNIFE_LOW;
    item.width = 46;
    item.height = 14;
    // Thrown from the farmer's hand, where he stands on screen.
    item.x = TURKEY.x - 20 - state.gap * 4;
    // High knife flies at head height: it clips a standing turkey but sails over a
    // ducking one. Low knife skims the ground: jump it, don't duck it.
    item.y = high ? FIELD.groundY - 64 : FIELD.groundY - 30;
    item.speed = FARMER.knifeSpeed;
    item.spin = 0;
  }

  function turkeyBox() {
    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    const inset = (TURKEY.width - TURKEY.hitWidth) / 2;
    return { x: turkey.x + inset, y: turkey.y - height, width: TURKEY.hitWidth, height };
  }

  /**
   * One fixed step. `input` is { jump, duck, sprint, gobble } for this step.
   * With `harmless` set (the title screen's backdrop) things move but nothing
   * touches the turkey and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;

    const targetSpeed = input.sprint ? RUN.sprint : input.duck ? RUN.duck : RUN.base;
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 6);
    const worldSpeed = state.speed * PX_PER_M;

    // The farmer: sprinting pulls away, ducking lets him close in, running
    // normally lets him gain a little every second. On the title backdrop
    // (harmless) the chase is frozen: nobody is caught before the run starts.
    const gain = input.sprint ? RUN.sprintGain : input.duck ? RUN.duckGain : RUN.farmerGain;
    if (!harmless) state.gap = Math.min(FARMER.maxGap, Math.max(0, state.gap + gain * dt));

    // Turkey vertical motion. Ducking in the air slams the turkey down fast, so a
    // high knife can still be ducked under after a jump.
    turkey.ducking = Boolean(input.duck) && turkey.onGround;
    if (input.jump && turkey.onGround) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
      turkey.ducking = false;
    }
    if (!turkey.onGround) {
      if (input.duck && turkey.vy < 1500) turkey.vy = 1500;
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY) {
        turkey.y = FIELD.groundY;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    }
    turkey.runPhase += (state.speed / RUN.base) * dt * 11;
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (turkey.gobbleTimer > 0) turkey.gobbleTimer = Math.max(0, turkey.gobbleTimer - dt);
    if (turkey.gobbleAnim > 0) turkey.gobbleAnim = Math.max(0, turkey.gobbleAnim - dt);

    if (input.gobble && turkey.gobbleTimer === 0 && !harmless) {
      turkey.gobbleTimer = GOBBLE.cooldown;
      turkey.gobbleAnim = 0.6;
      state.gap = Math.min(FARMER.maxGap, state.gap + GOBBLE.scare);
      state.gobbles += 1;
      events |= EVENT_GOBBLE;
    }

    // Distance and score: one point per metre run, plus pickups.
    state.distance += state.speed * dt;
    state.score += state.speed * dt;
    state.scroll += worldSpeed * dt;
    const nextStage = stageFor(state.distance);
    if (nextStage !== state.stage) {
      state.stage = nextStage;
      events |= EVENT_STAGE;
    }
    if (state.distance >= ESCAPE_DISTANCE && !harmless) {
      state.distance = ESCAPE_DISTANCE;
      state.over = true;
      state.won = true;
      return events | EVENT_ESCAPED;
    }

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer = OBSTACLE.interval[state.stage] + random() * OBSTACLE.intervalJitter;
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornArc();
      state.cornTimer = OBSTACLE.cornInterval + random() * 1.2;
    }
    state.throwTimer -= dt;
    if (state.throwTimer <= 0) {
      throwKnife();
      state.throwTimer = FARMER.throwInterval[state.stage] + random() * 1.1;
    }

    // Move and resolve everything.
    const box = turkeyBox();
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      const isKnife = item.kind === KIND_KNIFE_HIGH || item.kind === KIND_KNIFE_LOW;
      if (isKnife) {
        // A thrown knife flies forward through the world: on screen it moves right
        // at its throw speed minus the scrolling world (sprinting outruns it).
        item.x += (item.speed - worldSpeed) * dt;
        item.spin += dt * 14;
        if (item.x > FIELD.width + 40) {
          item.active = false;
          continue;
        }
      } else {
        item.x -= worldSpeed * dt;
        if (item.x + item.width < -40) {
          item.active = false;
          continue;
        }
      }
      if (harmless || !overlaps(item, box)) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_GOLDEN || item.kind === KIND_FEATHER) {
        item.active = false;
        const points = item.kind === KIND_CORN ? PICKUP.corn.points : item.kind === KIND_GOLDEN ? PICKUP.golden.points : PICKUP.feather.points;
        state.score += points;
        if (item.kind === KIND_CORN) {
          state.cornCaught += 1;
          state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.cornBonus);
        } else if (item.kind === KIND_GOLDEN) {
          state.goldenCaught += 1;
          state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.goldenBonus);
        } else {
          state.feathersCaught += 1;
        }
        events |= EVENT_PICKUP;
      } else if (turkey.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.stumbles += 1;
        turkey.invulnerable = 1.5;
        state.gap = Math.max(0, state.gap - FARMER.stumble);
        events |= EVENT_HIT;
        if (state.lives === 0) {
          state.over = true;
          state.caught = true;
          return events | EVENT_CAUGHT;
        }
      }
    }

    if (state.gap <= 0 && !harmless) {
      state.over = true;
      state.caught = true;
      return events | EVENT_CAUGHT;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
