// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=cover|play|kitchen|escape|caught (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?test=1&seed=N runs the scripted self-checks
// and writes the JSON result to the page title.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_CAUGHT,
  EVENT_ESCAPED,
  EVENT_GOBBLE,
  EVENT_HIT,
  EVENT_PICKUP,
  EVENT_STAGE,
  KIND_CORN,
  KIND_FENCE,
  KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW,
  createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_GOBBLE, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot, autopilot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const testMode = params.get('test') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.endKind);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// --- scripted self-checks -----------------------------------------------------
// Runs the world headlessly (no rendering) and checks the rules: jumping clears a
// fence, ducking clears a high knife, jumping clears a low knife, corn scores,
// a hit costs a life and closes the farmer's gap, a closed gap catches the turkey,
// 1500 m escapes it, stages advance, sprinting pulls away, and reset restores a
// fresh run. The result goes to the page title as JSON for the test driver.

function placeItem(kind, x, y, width, height) {
  const item = world.state.items.find((candidate) => !candidate.active);
  item.active = true;
  item.kind = kind;
  item.x = x;
  item.y = y;
  item.width = width;
  item.height = height;
  item.speed = 430;
  item.spin = 0;
  return item;
}

function clearItems() {
  for (const item of world.state.items) item.active = false;
}

function runTest() {
  const results = {};
  const step = (input, seconds) => {
    let events = 0;
    for (let index = 0; index < seconds / STEP; index += 1) events |= world.step(STEP, input, false);
    return events;
  };
  const idle = { jump: false, duck: false, sprint: false, gobble: false };

  // 1. Jumping clears a fence placed just ahead (0.3 s out: the jump's window).
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  placeItem(KIND_FENCE, 430, 620 - 64, 46, 64);
  step({ ...idle, jump: true }, 1 / 60);
  step(idle, 2.5);
  results.jumpClearsFence = world.state.lives === 3 && world.state.items.every((item) => !item.active);

  // 2. Ducking clears a high knife; standing into one costs a life.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  placeItem(KIND_KNIFE_HIGH, 200, 620 - 64, 46, 14);
  step({ ...idle, duck: true }, 1.2);
  const duckedLives = world.state.lives;
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  placeItem(KIND_KNIFE_HIGH, 200, 620 - 64, 46, 14);
  step(idle, 1.2);
  results.duckClearsHighKnife = duckedLives === 3;
  results.highKnifeHitsStanding = world.state.lives === 2;

  // 3. Jumping clears a low knife.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  placeItem(KIND_KNIFE_LOW, 200, 620 - 30, 46, 14);
  step({ ...idle, jump: true }, 1 / 60);
  step(idle, 0.9);
  results.jumpClearsLowKnife = world.state.lives === 3;

  // 4. Corn scores and buys the farmer back.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  const gapBefore = world.state.gap;
  placeItem(KIND_CORN, 330, 620 - 40, 26, 26);
  const events = step(idle, 0.4);
  results.cornScores = world.state.score >= 10 && (events & EVENT_PICKUP) !== 0 && world.state.cornCaught === 1;
  results.cornBuysGap = world.state.gap > gapBefore;

  // 5. A hit costs a life, stumbles the turkey and closes the gap.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  placeItem(KIND_FENCE, 330, 620 - 64, 46, 64);
  const gapBeforeHit = world.state.gap;
  step(idle, 0.4);
  results.hitCostsLife = world.state.lives === 2;
  results.hitClosesGap = world.state.gap < gapBeforeHit;
  results.hitStumbles = world.state.stumbles === 1;

  // 6. A closed gap catches the turkey; 1500 m escapes it.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  world.state.gap = 0.5;
  const caughtEvents = step(idle, 3);
  results.closedGapCatches = world.state.caught && (caughtEvents & EVENT_CAUGHT) !== 0;
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  world.state.distance = 1499;
  const escapedEvents = step({ ...idle, sprint: true }, 0.5);
  results.escapeAt1500 = world.state.won && (escapedEvents & EVENT_ESCAPED) !== 0;

  // 7. Stages advance farmyard -> kitchen -> woods.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  world.state.distance = 499;
  step(idle, 0.5);
  const kitchen = world.state.stage === 1;
  world.state.distance = 999;
  step(idle, 0.5);
  results.stagesAdvance = kitchen && world.state.stage === 2;

  // 8. Sprinting pulls away from the farmer; ducking lets him close in.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  step({ ...idle, sprint: true }, 2);
  const sprintGap = world.state.gap;
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  step({ ...idle, duck: true }, 2);
  results.sprintPullsAway = sprintGap > 30;
  results.duckLetsHimClose = world.state.gap < 30;

  // 9. Gobbling scares the farmer back, then needs its cooldown.
  world.reset();
  clearItems();
  world.state.spawnTimer = 999;
  world.state.cornTimer = 999;
  world.state.throwTimer = 999;
  const gobbleEvents = step({ ...idle, gobble: true }, 1 / 60);
  results.gobbleScares = (gobbleEvents & EVENT_GOBBLE) !== 0 && world.state.gap > 30 && world.state.gobbles === 1;
  const gobbleAgain = step({ ...idle, gobble: true }, 1 / 60);
  results.gobbleCooldown = (gobbleAgain & EVENT_GOBBLE) === 0;

  // 10. Reset restores a fresh run.
  world.reset();
  results.resetRestores = world.state.lives === 3 && world.state.distance === 0 && world.state.score === 0 && world.state.gap === 30 && !world.state.over;

  // 11. The autopilot can escape: a full play-through with the same pilot the
  // screenshots use.
  world.reset();
  let autopilotEscaped = false;
  for (let index = 0; index < 600 / STEP; index += 1) {
    const ev = world.step(STEP, autopilot(world.state), false);
    if (ev & EVENT_ESCAPED) {
      autopilotEscaped = true;
      break;
    }
    if (ev & EVENT_CAUGHT) break;
  }
  results.autopilotEscapes = autopilotEscaped;
  results.autopilotDistance = Math.floor(world.state.distance);
  results.autopilotLivesLeft = world.state.lives;

  results.pass = Object.values(results).every((value) => value === true || typeof value === 'number');
  document.title = JSON.stringify(results);
  window.__testResult = results;
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let endKind = null;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The live game handle the test driver uses: state, start, and input injection.
  window.__gobble = {
    get state() {
      return world.state;
    },
    get screen() {
      return screen;
    },
    start() {
      world.reset();
      accumulator = 0;
      endKind = null;
      screen = SCREEN_PLAY;
    },
    pressJump() {
      world.step(STEP, { jump: true, duck: false, sprint: false, gobble: false }, false);
    },
  };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    endKind = null;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Running! Jump the fences, duck the knives, reach the woods.');
  }

  function endGame(won) {
    screen = SCREEN_OVER;
    endKind = won ? 'escaped' : 'caught';
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (won) audio.win();
    else audio.lose();
    announce(won ? `Escaped! Score ${score}. Best ${best}.` : `Caught for dinner. Score ${score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_GOBBLE && screen === SCREEN_PLAY) {
      // Gobble is applied in step() via the read input; queue it by faking a press.
      pendingGobble = true;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  let pendingGobble = false;

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, duck: false, sprint: false, gobble: false }, true);
      return;
    }
    const read = input.read();
    read.gobble = pendingGobble;
    pendingGobble = false;
    const wasAirborne = !world.state.turkey.onGround;
    const events = world.step(STEP, read, false);
    if (!wasAirborne && read.jump) audio.jump();
    if (events & EVENT_PICKUP) {
      if (world.state.goldenCaught > 0 && world.state.score > 0) audio.pickup();
      else audio.pickup();
    }
    if (events & EVENT_HIT) {
      audio.hit();
      audio.farmerYell();
      announce(world.state.lives === 1 ? 'Hit! 1 life left — the farmer is closing in.' : `Hit! ${world.state.lives} lives left.`);
    }
    if (events & EVENT_GOBBLE) audio.gobble();
    if (events & EVENT_STAGE) {
      audio.stage();
      announce(`Now in ${['the farmyard', 'the kitchen', 'the woods'][world.state.stage]}.`);
    }
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_CAUGHT) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, endKind);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to run for it.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (testMode) runTest();
else runGame();
