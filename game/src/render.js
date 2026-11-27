// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. All art is flat canvas shapes in an autumn palette: the turkey, the farmer
// chasing behind, the farmyard, the kitchen and the woods, the oven and the carving
// knives. Canvas text for the HUD and the panels.
import { ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE, STAGES, TURKEY } from './config.js';
import {
  KIND_CORN,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_GOLDEN,
  KIND_HAYBALE,
  KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW,
  KIND_OVEN,
  KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };
const HEART_SIZE = 22;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function plainText(value, x, y, size, color, align, baseline = 'alphabetic') {
    if (!fonts.has(`p${size}`)) fonts.set(`p${size}`, `${size}px ${FONT}`);
    context.font = fonts.get(`p${size}`);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function heart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.wattle : 'rgba(255,246,221,0.25)';
    context.beginPath();
    context.moveTo(x, y + size * 0.9);
    context.bezierCurveTo(x - size, y + size * 0.2, x - size * 0.55, y - size * 0.7, x, y - size * 0.15);
    context.bezierCurveTo(x + size * 0.55, y - size * 0.7, x + size, y + size * 0.2, x, y + size * 0.9);
    context.fill();
  }

  // --- scenery ---------------------------------------------------------------

  function drawSky(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    if (state.stage === 1) {
      gradient.addColorStop(0, PALETTE.kitchenWall);
      gradient.addColorStop(1, '#d9c49a');
    } else {
      gradient.addColorStop(0, PALETTE.skyTop);
      gradient.addColorStop(0.55, PALETTE.skyMid);
      gradient.addColorStop(1, PALETTE.skyLow);
    }
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);

    if (state.stage !== 1) {
      // Sun and slow clouds, drifting with the scroll.
      context.fillStyle = PALETTE.sun;
      context.beginPath();
      context.arc(1080, 110, 52, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.cloud;
      for (let index = 0; index < 4; index += 1) {
        const cx = ((index * 380 - state.scroll * 0.12) % 1500 + 1500) % 1500 - 110;
        const cy = 70 + index * 46;
        context.beginPath();
        context.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
        context.ellipse(cx + 44, cy + 6, 52, 18, 0, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      // Kitchen window with the farm outside, and hanging pans.
      context.fillStyle = '#f7c873';
      context.fillRect(880, 90, 260, 190);
      context.fillStyle = PALETTE.skyLow;
      context.fillRect(896, 106, 228, 158);
      context.fillStyle = PALETTE.pine;
      context.beginPath();
      context.moveTo(930, 264);
      context.lineTo(960, 180);
      context.lineTo(990, 264);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.barn;
      context.fillRect(1030, 220, 70, 44);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(1022, 220);
      context.lineTo(1065, 196);
      context.lineTo(1108, 220);
      context.closePath();
      context.fill();
      context.strokeStyle = '#8a6a3a';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(896, 185);
      context.lineTo(1124, 185);
      context.moveTo(1010, 106);
      context.lineTo(1010, 264);
      context.stroke();
      // Hanging copper pans on the left.
      context.fillStyle = '#b87333';
      for (let index = 0; index < 3; index += 1) {
        const px = 120 + index * 90;
        context.beginPath();
        context.arc(px, 150, 34, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#8a5a2e';
        context.fillRect(px - 4, 110, 8, 12);
        context.fillStyle = '#b87333';
      }
    }
  }

  function drawDistant(state) {
    const offset = state.scroll * 0.25;
    context.save();
    if (state.stage === 0) {
      // Red barn and windmill on the horizon.
      const bx = 900 - (offset % 1600);
      context.fillStyle = PALETTE.barn;
      context.fillRect(bx, 430, 190, 130);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(bx - 14, 430);
      context.lineTo(bx + 95, 372);
      context.lineTo(bx + 204, 430);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.kitchenWall;
      context.fillRect(bx + 78, 490, 34, 70);
      // Windmill.
      const wx = 220 - (offset % 1600);
      context.fillStyle = '#8a6a3a';
      context.fillRect(wx - 8, 420, 16, 140);
      context.strokeStyle = '#6e4520';
      context.lineWidth = 7;
      for (let arm = 0; arm < 4; arm += 1) {
        const angle = arm * (Math.PI / 2) + state.elapsed * 0.6;
        context.beginPath();
        context.moveTo(wx, 420);
        context.lineTo(wx + Math.cos(angle) * 62, 420 + Math.sin(angle) * 62);
        context.stroke();
      }
    } else if (state.stage === 2) {
      // Pine forest closing in: the woods are near.
      for (let index = 0; index < 9; index += 1) {
        const tx = ((index * 170 - offset) % 1500 + 1500) % 1500 - 110;
        const th = 150 + (index % 3) * 40;
        context.fillStyle = index % 2 ? PALETTE.pine : PALETTE.pineDark;
        context.beginPath();
        context.moveTo(tx - 52, FIELD.groundY);
        context.lineTo(tx, FIELD.groundY - th);
        context.lineTo(tx + 52, FIELD.groundY);
        context.closePath();
        context.fill();
      }
    }
    context.restore();
  }

  function drawGround(state) {
    if (state.stage === 1) {
      // Kitchen checkered floor.
      context.fillStyle = PALETTE.kitchenFloor;
      context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
      context.fillStyle = PALETTE.kitchenTile;
      for (let index = 0; index < 16; index += 1) {
        const tx = ((index * 80 - state.scroll) % 1280 + 1280) % 1280;
        context.fillRect(tx, FIELD.groundY + 30, 80, 70);
      }
      context.fillStyle = PALETTE.kitchenWall;
      context.fillRect(0, FIELD.groundY - 8, FIELD.width, 8);
      return;
    }
    context.fillStyle = state.stage === 2 ? PALETTE.grassDark : PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = state.stage === 2 ? PALETTE.grass : PALETTE.groundDark;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Grass tufts and pebbles scrolling past.
    for (let index = 0; index < 24; index += 1) {
      const gx = ((index * 97 - state.scroll) % 1400 + 1400) % 1400 - 60;
      const gy = FIELD.groundY + 22 + (index % 5) * 14;
      context.fillStyle = state.stage === 2 ? PALETTE.grass : PALETTE.grassDark;
      context.beginPath();
      context.moveTo(gx, gy);
      context.lineTo(gx + 4, gy - 12);
      context.lineTo(gx + 8, gy);
      context.closePath();
      context.fill();
    }
  }

  // --- actors ----------------------------------------------------------------

  /** The turkey: a fan of autumn tail feathers, a plump brown body, a head with a
   *  wattle, and legs that run, tuck in a jump, or fold in a duck. */
  function drawTurkey(state) {
    const turkey = state.turkey;
    if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0) return;
    const cx = turkey.x + turkey.width / 2;
    const feet = turkey.y;
    const ducking = turkey.ducking;
    const air = !turkey.onGround;
    const phase = turkey.runPhase;
    const bodyY = feet - (ducking ? 26 : 40);
    const squash = ducking ? 0.62 : 1;

    context.save();
    context.translate(cx, feet);
    context.scale(1, squash);

    // Tail fan, fanned behind.
    for (let index = 0; index < 5; index += 1) {
      const angle = (-0.9 + index * 0.45) - Math.PI / 2;
      const length = 52 - Math.abs(index - 2) * 7;
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.ellipse(-26 + Math.cos(angle) * length * 0.4, -34 + Math.sin(angle) * length * 0.55, 13, length / 2, angle + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.turkey;
    context.beginPath();
    context.ellipse(0, -34, 34, 26, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(-6, -22, 24, 14, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping out in the air.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(6, -34 + (air ? -10 : 0), 20, air ? 16 : 10, air ? -0.7 : 0.2, 0, Math.PI * 2);
    context.fill();
    // Head, neck and wattle; the beak opens wide while gobbling.
    context.fillStyle = PALETTE.turkey;
    context.fillRect(20, -62, 10, 26);
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(28, -66, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    const gobbling = turkey.gobbleAnim > 0;
    context.beginPath();
    context.moveTo(38, -68);
    context.lineTo(54, gobbling ? -60 : -64);
    context.lineTo(38, -60);
    context.closePath();
    context.fill();
    if (gobbling) {
      context.fillStyle = PALETTE.wattle;
      context.beginPath();
      context.moveTo(38, -60);
      context.lineTo(50, -50);
      context.lineTo(38, -52);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#241a12';
    context.beginPath();
    context.arc(32, -70, 2.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(34, -56, 6, 12);
    // Legs: alternating run cycle, tucked in the air, folded while ducking.
    context.strokeStyle = PALETTE.leg;
    context.lineWidth = 5;
    context.lineCap = 'round';
    const swing = air ? 0 : Math.sin(phase) * 12;
    const swing2 = air ? 0 : Math.sin(phase + Math.PI) * 12;
    if (ducking) {
      context.beginPath();
      context.moveTo(-8, -8);
      context.lineTo(-14, 0);
      context.moveTo(8, -8);
      context.lineTo(14, 0);
      context.stroke();
    } else if (air) {
      context.beginPath();
      context.moveTo(-8, -10);
      context.lineTo(-12, 2);
      context.moveTo(8, -10);
      context.lineTo(4, 2);
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(-8, -10);
      context.lineTo(-8 + swing, 0);
      context.moveTo(8, -10);
      context.lineTo(8 + swing2, 0);
      context.stroke();
    }
    context.restore();

    if (gobbling) {
      text('GOBBLE!', cx + 40, feet - 96, 26, PALETTE.text, 'left');
    }
    void bodyY;
  }

  /** The farmer: straw hat, red plaid shirt, blue overalls, carving knife in hand,
   *  running a fixed visual distance behind the turkey that shrinks as the gap does. */
  function drawFarmer(state) {
    const gap = state.gap;
    // Compressed chase: the farmer stays on screen even at a 45 m gap, and
    // closes right up behind the turkey as the gap shrinks.
    const x = Math.max(-70, TURKEY.x - 60 - gap * 4);
    const feet = FIELD.groundY;
    const phase = state.elapsed * 11;
    const swing = Math.sin(phase) * 14;

    context.save();
    context.translate(x, feet);
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-6, -34);
    context.lineTo(-6 + swing, 0);
    context.moveTo(6, -34);
    context.lineTo(6 - swing, 0);
    context.stroke();
    // Body: overalls and plaid shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(-16, -66, 32, 36);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(-18, -92, 36, 30);
    context.fillStyle = '#7a241c';
    context.fillRect(-18, -80, 36, 5);
    context.fillRect(-2, -92, 5, 30);
    // Arm reaching forward with the carving knife.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(10, -84);
    context.lineTo(34, -66);
    context.stroke();
    context.save();
    context.translate(38, -64);
    context.rotate(0.5);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-4, -4, 14, 7);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(10, -5);
    context.lineTo(34, -5);
    context.lineTo(40, -1);
    context.lineTo(10, 3);
    context.closePath();
    context.fill();
    context.restore();
    // Head, beard and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(0, -104, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8e0c8';
    context.beginPath();
    context.arc(2, -94, 10, 0, Math.PI);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(0, -114, 26, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(-13, -128, 26, 14);
    context.fillStyle = '#241a12';
    context.beginPath();
    context.arc(7, -106, 2.5, 0, Math.PI * 2);
    context.fill();
    context.restore();

    if (gap < 8 && !state.over) {
      text('!', x + 44, feet - 140, 44, PALETTE.danger, 'center');
      context.fillStyle = 'rgba(229,83,75,0.10)';
      context.fillRect(0, 0, 160, FIELD.height);
    }
  }

  // --- obstacles and pickups ---------------------------------------------------

  function drawFence(item) {
    context.fillStyle = PALETTE.fenceWood;
    context.fillRect(item.x, item.y + 8, item.width, 10);
    context.fillRect(item.x, item.y + 34, item.width, 10);
    context.fillRect(item.x + 4, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 12, item.y, 8, item.height);
    context.fillStyle = '#e8e0c8';
    context.fillRect(item.x + 2, item.y - 4, 12, 6);
    context.fillRect(item.x + item.width - 14, item.y - 4, 12, 6);
  }

  function drawHaybale(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8, item.height / 2 - 8, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(item.x + 10, item.y + 10);
    context.lineTo(item.x + item.width - 10, item.y + item.height - 10);
    context.moveTo(item.x + item.width - 10, item.y + 10);
    context.lineTo(item.x + 10, item.y + item.height - 10);
    context.stroke();
  }

  function drawPumpkin(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.pumpkin;
    context.beginPath();
    context.ellipse(cx, cy, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.pumpkinDark;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(cx, cy, item.width / 4, item.height / 2 - 2, 0, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.grassDark;
    context.fillRect(cx - 3, item.y - 6, 6, 10);
    // A grinning jack-o'-lantern face: this one wants the turkey too.
    context.fillStyle = '#241a12';
    context.beginPath();
    context.moveTo(cx - 12, cy - 6);
    context.lineTo(cx - 5, cy - 12);
    context.lineTo(cx - 2, cy - 6);
    context.closePath();
    context.moveTo(cx + 12, cy - 6);
    context.lineTo(cx + 5, cy - 12);
    context.lineTo(cx + 2, cy - 6);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(cx - 10, cy + 8);
    context.lineTo(cx - 4, cy + 13);
    context.lineTo(cx, cy + 8);
    context.lineTo(cx + 4, cy + 13);
    context.lineTo(cx + 10, cy + 8);
    context.closePath();
    context.fill();
  }

  function drawOven(item, elapsed) {
    // A kitchen oven, door glowing, steam puffing: jump it, don't linger.
    const flicker = 0.75 + Math.sin(elapsed * 9) * 0.25;
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(item.x + 12, item.y + 12, item.width - 24, item.height - 24);
    context.fillStyle = `rgba(255,122,26,${0.55 * flicker})`;
    context.fillRect(item.x + 20, item.y + 20, item.width - 40, item.height - 40);
    context.fillStyle = PALETTE.ovenGlow;
    context.fillRect(item.x + 26, item.y + 26, item.width - 52, 8);
    context.fillStyle = '#d7dce3';
    context.fillRect(item.x + 14, item.y + 4, item.width - 28, 5);
    // Steam puffs above the door.
    context.fillStyle = 'rgba(255,246,221,0.55)';
    for (let index = 0; index < 3; index += 1) {
      const phase = (elapsed * 0.7 + index / 3) % 1;
      const sx = item.x + 24 + index * 34;
      const sy = item.y - phase * 46;
      context.beginPath();
      context.arc(sx, sy, 12 * (0.6 + phase * 0.6), 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawKnife(item) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(item.spin);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-23, -4, 12, 8);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-11, -6);
    context.lineTo(18, -6);
    context.lineTo(23, 0);
    context.lineTo(18, 6);
    context.lineTo(-11, 6);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawCorn(item, golden) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = golden ? PALETTE.golden : PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 9, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.35)';
    context.beginPath();
    context.ellipse(cx - 3, cy - 4, 3, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cx - 8, cy + 8);
    context.lineTo(cx - 12, cy + 16);
    context.lineTo(cx - 2, cy + 12);
    context.closePath();
    context.moveTo(cx + 8, cy + 8);
    context.lineTo(cx + 12, cy + 16);
    context.lineTo(cx + 2, cy + 12);
    context.closePath();
    context.fill();
    if (golden) {
      context.fillStyle = '#fff3c4';
      context.beginPath();
      context.arc(cx, cy - 16, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFeather(item, elapsed) {
    const bob = Math.sin(elapsed * 3 + item.x * 0.01) * 4;
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2 + bob);
    context.rotate(0.5);
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9bfa8';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -11);
    context.lineTo(0, 11);
    context.stroke();
    context.restore();
  }

  function drawItems(state) {
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_HAYBALE) drawHaybale(item);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
      else if (item.kind === KIND_KNIFE_HIGH || item.kind === KIND_KNIFE_LOW) drawKnife(item);
      else if (item.kind === KIND_CORN) drawCorn(item, false);
      else if (item.kind === KIND_GOLDEN) drawCorn(item, true);
      else if (item.kind === KIND_FEATHER) drawFeather(item, state.elapsed);
    }
  }

  // --- HUD and panels ----------------------------------------------------------

  function drawHud(state) {
    // A dark strip behind the top row keeps the HUD readable over any sky.
    context.fillStyle = 'rgba(43,29,18,0.38)';
    context.fillRect(0, 0, FIELD.width, 78);
    text(`SCORE ${Math.floor(state.score)}`, 24, 16, 28, PALETTE.text, 'left', 'top');
    const left = Math.max(0, ESCAPE_DISTANCE - Math.floor(state.distance));
    text(`${left} m to the woods`, FIELD.width / 2, 16, 28, PALETTE.text, 'center', 'top');
    plainText(STAGES[state.stage].name, FIELD.width / 2, 50, 18, PALETTE.muted, 'center', 'top');
    const firstHeart = FIELD.width - 24 - LIVES * (HEART_SIZE + 8) + 8;
    plainText('Lives', firstHeart - 14, 20, 20, PALETTE.text, 'right', 'top');
    for (let life = 0; life < LIVES; life += 1) {
      heart(firstHeart + life * (HEART_SIZE + 8) + HEART_SIZE / 2, 24 + HEART_SIZE / 2, HEART_SIZE / 2, life < state.lives);
    }

    // Farmer gap bar, bottom left: how far behind the farmer is, in metres.
    const barX = 24;
    const barY = FIELD.height - 46;
    const barW = 260;
    context.fillStyle = 'rgba(43,29,18,0.75)';
    context.fillRect(barX - 8, barY - 26, barW + 16, 58);
    plainText('FARMER', barX, barY - 20, 14, PALETTE.muted, 'left', 'top');
    context.fillStyle = 'rgba(255,246,221,0.25)';
    context.fillRect(barX, barY, barW, 12);
    const fill = Math.max(0, Math.min(1, state.gap / 45));
    context.fillStyle = state.gap < 8 ? PALETTE.danger : state.gap < 18 ? PALETTE.ovenGlow : PALETTE.good;
    context.fillRect(barX, barY, barW * fill, 12);
    plainText(state.gap < 8 ? 'HE IS RIGHT BEHIND YOU!' : `${Math.floor(state.gap)} m behind`, barX + barW + 10, barY - 2, 16, PALETTE.text, 'left');
    // Gobble cooldown, bottom right.
    const gobble = state.turkey.gobbleTimer;
    plainText(gobble === 0 ? 'G — GOBBLE! (scares him back)' : `Gobble in ${Math.ceil(gobble)}s`, FIELD.width - 24, barY - 2, 16, gobble === 0 ? PALETTE.good : PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20,12,6,0.28)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x + 2, y + 2, PANEL.width - 4, height - 4);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plainText(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — and you are the main course.',
    'Run 1,500 m: farmyard, kitchen, woods.',
    'Jump fences, hay bales, pumpkins and the hot oven.',
    'Duck high knives, jump low ones.',
    'Grab corn to pull ahead. Gobble (G) scares him back.',
    'Space / click — jump · ↓ — duck',
    '→ / Shift — sprint · G — gobble',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits for no turkey. Well — this once, he does.'];

  /** Paint one frame: the world, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, endKind) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawDistant(state);
    drawGround(state);
    drawItems(state);
    if (screen !== SCREEN_TITLE) drawFarmer(state);
    drawTurkey(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[7] = best > 0 ? `Best score ${best}` : 'Your first escape starts here.';
      drawPanel('GOBBLE DASH', TITLE_LINES, 'Press Space or click to run for it', PALETTE.panelEdge);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      if (endKind === 'escaped') {
        drawPanel(
          'ESCAPED!',
          [
            `You made the woods — ${Math.floor(state.score)} points, ${state.cornCaught} corn, ${state.goldenCaught} golden.`,
            `The farmer is still looking under the hay bales.`,
            `Best score ${best}`,
          ],
          'Press Space or click to run again',
          PALETTE.good,
        );
      } else {
        drawPanel(
          'CAUGHT FOR DINNER!',
          [
            `The farmer got you at ${Math.floor(state.distance)} m — score ${Math.floor(state.score)}.`,
            state.lives === 0 ? 'Three stumbles, and he was on you.' : 'He closed the gap and grabbed you.',
            `Best score ${best}`,
          ],
          'Press Space or click to try again',
          PALETTE.danger,
        );
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
