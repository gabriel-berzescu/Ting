// Act four, scene sixteen: TEA. The hut, the next dawn. The last scene.
//
// The bowl climbs back in through the window, empty and chipped as it left, and makes tea, using everything it learnt:
//   a coal to the stove (it carries);  water to the kettle (the ladle fills it, the chip pours);  leaves to the pot.
// Then the hermit's hand comes. It pours the kettle into the pot and hovers over the cups, and the three whole cups jostle
// to be chosen. The last touch of the game is the same as the first: the player touches the bowl. Ting.
// The hand stops, and fills the chipped bowl. The jackdaw brings a button. The bowl is lifted, and in the tea, seen from
// above, is the opened Circle, reflected: the rim with its chip and the ring with its gap, one shape inside the other.

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, line, wash, quickStroke, glow, sharp, makeCanvas } from '../art/brush.js';
import { TAU, clamp } from '../art/rng.js';
import { Actor, Spirit, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { seal } from '../art/hanzi.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { Enso } from '../cast/enso.js';
import { HUT } from './s01_hut.js';

const { WIN, SILL, TABLE, STOVE, KETTLE, JAR, SCROLL, SKY } = HUT;
const TOP = { x: TABLE.x + 108, y: TABLE.y }; // where the bowl sits on the table, among the others
const CADDY = { x: TABLE.x - 245, y: TABLE.y };

registerIcon('teapot', (c) => {
  c.fillStyle = PAL.sienna;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.ellipse(-2, 6, 20, 15, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(16, 2);
  c.lineTo(28, -8);
  c.moveTo(-20, 0);
  c.quadraticCurveTo(-32, 6, -20, 14);
  c.stroke();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(-2, -11, 3.4, 0, TAU);
  c.fill();
});
registerIcon('tealeaf', (c) => {
  c.fillStyle = PAL.mossDeep;
  for (const [x, y, a] of [[-10, 4, 0.5], [8, -6, -0.6], [6, 12, 1.2]]) {
    c.beginPath();
    c.ellipse(x, y, 14, 5.5, a, 0, TAU);
    c.fill();
  }
});

async function hopUp(s) {
  const t = s.ting;
  await t.hopTo(TOP.x, TOP.y, { h: 150, dur: 0.6, s: 0.8 });
  t.z = 752;
  t.pos = s.walk.at('top');
  s.f.onTable = true;
}
async function hopDown(s) {
  const t = s.ting;
  const n = s.walk.node('mid');
  t.z = null;
  await t.hopTo(n.x, n.y, { h: 70, dur: 0.5, node: 'mid' });
  s.f.onTable = false;
}

/** All three are done: fire and water (so the kettle boils), and leaves in the pot. */
async function maybeReady(s) {
  if (s.f.finale || !s.f.boiling || !s.f.leaves) return;
  s.f.finale = true;
  await s.cut(async () => {
    const t = s.ting;
    if (!s.f.onTable) {
      await t.goTo('mid', {});
      await hopUp(s);
    }
    t.dir = -1;
    await s.wait(0.9);
    await pourKettle(s);
    await chooseACup(s);
  });
  s.f.choose = true;
}

async function pourKettle(s) {
  const hand = s.f.hand;
  const k = s.f.kettle;
  const lid = s.f.lid;
  const pot = s.get('teapot');
  // the hand comes for the kettle
  s.music({ mode: 'gong', mood: 'home', density: 0.3 });
  await s.tween(hand, { x: KETTLE.x + 4, y: KETTLE.y - 330 }, 1.6, ease.io);
  await s.tween(hand, { y: KETTLE.y - 262, grip: 0.8 }, 0.5, ease.io);
  s.f.boiling = false; // off the fire
  const carry = s.every(() => {
    k.x = hand.x - 4;
    k.y = hand.y + 262;
    // the lid stays on the kettle as it tips
    const a = k.rot;
    lid.x = k.x - 6 * Math.cos(a) + 128 * Math.sin(a);
    lid.y = k.y - 6 * Math.sin(a) - 128 * Math.cos(a);
    lid.rot = a;
    lid.baseY = lid.y;
  });
  k.z = 4000;
  lid.z = 4001;
  await s.tween(hand, { x: pot.x - 150, y: pot.y - 470 }, 1.3, ease.io);
  await s.tween(k, { baseRot: 0.55 }, 0.5, ease.io);
  // hot water into the pot
  s.f.stream = { x0: k.x + 116, y0: k.y - 150, x1: pot.x + 4, y1: pot.y - 96, color: PAL.waterPale };
  s.sfx('pour', { x: pot.x });
  pot.wake(8);
  pot.mood = 'happy';
  for (let i = 0; i < 6; i++) {
    s.burst('steam', pot.x, pot.y - 100, { n: 3, spread: 18, scale: 1.1 });
    await s.wait(0.3);
  }
  s.f.stream = null;
  s.voice('lid', 'happy', { x: pot.x });
  await s.tween(k, { baseRot: 0 }, 0.4, ease.io);
  await s.tween(hand, { x: KETTLE.x + 4, y: KETTLE.y - 262 }, 1.2, ease.io);
  carry();
  k.x = KETTLE.x;
  k.y = KETTLE.y;
  k.z = 610;
  lid.x = KETTLE.x - 6;
  lid.y = lid.baseY = KETTLE.y - 128;
  lid.rot = 0;
  lid.z = 612;
  s.sfx('tok', { x: KETTLE.x });
  await s.tween(hand, { grip: 0, y: KETTLE.y - 330 }, 0.4, ease.out);
  // the tea draws
  s.f.brewing = true;
  await s.wait(2.2);
}

async function chooseACup(s) {
  const hand = s.f.hand;
  const cups = s.f.cups;
  // the hand comes over to the cups, and cannot decide; every whole cup knows it should be the one
  await s.tween(hand, { x: cups[1].x + 8, y: cups[1].y - 300 }, 1.4, ease.io);
  for (const c of cups) {
    c.sleepy = false;
    c.awake = true;
    c.mood = 'happy';
  }
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 3; i++) {
      const c = cups[round ? 2 - i : i];
      c.bounce(1.3);
      s.voice('cup', 'happy', { x: c.x });
      await s.tween(hand, { x: c.x + 8 }, 0.45, ease.io);
      await s.wait(0.12);
    }
  }
  await s.tween(hand, { x: cups[1].x + 8, y: cups[1].y - 280 }, 0.6, ease.io);
}

async function lastTouch(s) {
  if (!s.f.choose || s.f.chosen || s.busy) return;
  s.f.chosen = true;
  await s.cut(async () => {
    const t = s.ting;
    const hand = s.f.hand;
    const pot = s.get('teapot');
    const cups = s.f.cups;
    s.music(null, { fade: 1.5 });
    // ting
    await t.ring();
    for (const c of cups) {
      c.mood = 'surprised';
      c.lookAt(t.x, t.y - 60);
    }
    await s.wait(0.9);
    // the hand stops. It comes over the chipped one.
    await s.tween(hand, { x: t.x + 8, y: t.y - 300 }, 1.5, ease.io);
    await s.wait(1.0);
    for (const c of cups) c.mood = 'sad';
    // the pot is lifted, and pours
    await s.tween(hand, { x: pot.x + 6, y: pot.y - 250 }, 0.9, ease.io);
    await s.tween(hand, { y: pot.y - 186, grip: 0.8 }, 0.4, ease.io);
    const px = pot.x;
    const py = pot.y;
    const carry = s.every(() => {
      pot.x = hand.x - 6;
      pot.y = hand.y + 186;
    });
    pot.z = 4000;
    await s.tween(hand, { x: t.x - 96, y: t.y - 360 }, 0.9, ease.io);
    await s.tween(pot, { baseRot: 0.6 }, 0.5, ease.io);
    s.f.stream = { x0: pot.x + 82, y0: pot.y - 74, x1: t.x, y1: t.y - 76, color: '#9db56a' };
    s.sfx('pour', { x: t.x });
    await s.wait(0.5);
    t.item = { kind: 'tea', level: 1 };
    await s.wait(0.7);
    t.item.level = 2;
    await s.wait(0.5);
    s.f.stream = null;
    t.mood = 'happy';
    t.bounce(0.6);
    await s.tween(pot, { baseRot: 0 }, 0.4, ease.io);
    await s.tween(hand, { x: px + 6, y: py - 186 }, 0.9, ease.io);
    carry();
    pot.x = px;
    pot.y = py;
    pot.z = 750;
    await s.tween(hand, { grip: 0, y: py - 250 }, 0.4, ease.out);
    for (const c of cups) {
      c.mood = 'calm';
      c.lookAt(null);
      c.sleepy = true;
      c.wake(3);
    }
    s.stinger('wonder');
    await s.wait(1.2);
    // somebody at the window: a gift
    const jd = s.f.jackdaw;
    jd.visible = true;
    jd.pose = 'fly';
    jd.carry = 'button';
    s.sfx('flap', { x: SILL.x });
    await s.run(
      0.9,
      (k) => {
        jd.x = 1050 + (SILL.x - 30 - 1050) * k;
        jd.y = 300 + (SILL.y - 300) * k - Math.sin(Math.PI * k) * 26;
        jd.s = 0.2 + 0.62 * k;
      },
      ease.out,
    );
    jd.pose = 'perch';
    jd._qv -= 4;
    t.lookAt(jd.x, jd.y - 40);
    await s.wait(0.5);
    await jd.caw(s, 1);
    await s.wait(0.4);
    jd.carry = null;
    s.f.button = true;
    s.sfx('tick', { x: SILL.x });
    s.burst('glint', SILL.x - 74, SILL.y - 18, { n: 7, spread: 10 });
    t.lookAt(SILL.x - 74, SILL.y - 18);
    await jd.hopTo(s, jd.x + 50, jd.y);
    jd.dir = -1;
    await s.wait(1.0);
    t.lookAt(null);
    // the bowl is lifted
    await s.tween(hand, { x: t.x + 6, y: t.y - 250 }, 1.0, ease.io);
    await s.tween(hand, { y: t.y - 118 * t.s - 76, grip: 0.7 }, 0.5, ease.io);
    hand.holding = t;
    t.z = 4500;
    s.tween(hand, { y: hand.y - 150, x: hand.x - 30 }, 3.2, ease.io);
    await s.wait(0.9);
    // and we look down into it. Nothing in the room answers a touch any more: the picture is all there is.
    for (const a of s.actors) a.enabled = false;
    s.f.hideUi = true;
    await s.tween(s.f, { close: 1 }, 2.6, ease.io);
    s.ambience({ room: 0.2 }, { fade: 3 });
    await s.wait(2.6);
    // one last time
    s.sfx('ting', { tone: 'zhi', soft: true });
    s.f.ripple = s.t;
    await s.wait(3.0);
    s.sfx('seal');
    await s.tween(s.f, { seal: 1 }, 0.18, ease.out);
    s.game.state.done = true;
    s.game.state.scene = 'tea';
    s.game.save();
    await s.wait(3.5);
    s.f.over = true;
    // a touch anywhere, now, goes back to the beginning
    s.actor({ name: 'again', x: 960, y: 540, z: 90000, cursor: 'none', hit: { w: 2200, h: 1300 }, onClick: () => s.game.goto('title') });
  });
}

let CLOSE = null;
/** The still parts of the last picture, painted once with the brush: sleeves and hands, the bowl, its rim and its chip. */
function closeLayers() {
  if (CLOSE) return CLOSE;
  const cx = 960;
  const cy = 560;
  const R = 330;
  const ca = 0.77; // where the chip is: lower right, as on the bowl we have known all along
  const P = (ang, rad) => [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
  const bite = [P(ca - 0.19, R + 16), P(ca - 0.19, R - 4), P(ca - 0.07, R - 26), P(ca + 0.01, R - 40), P(ca + 0.1, R - 22), P(ca + 0.19, R - 4), P(ca + 0.19, R + 16)];
  const cut = (g) => {
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.moveTo(bite[0][0], bite[0][1]);
    for (const p of bite) g.lineTo(p[0], p[1]);
    g.closePath();
    g.fill();
    g.restore();
  };

  // ---- behind the bowl: two sleeves coming in from the sides, and the heels of two old hands
  const back = makeCanvas(1920, 1080);
  let g = back.getContext('2d');
  for (const side of [-1, 1]) {
    g.save();
    g.translate(cx, cy);
    g.scale(side, 1);
    const sl = [[R + 150, -150], [R + 330, -236], [R + 560, -256], [R + 720, -214], [R + 720, 430], [R + 520, 404], [R + 300, 300], [R + 170, 196]];
    wash(g, sl, { color: '#34485c', alpha: 0.94, spread: 0.03, layers: 18, seed: 3 + side, grain: 0.5, fade: { from: [R + 160, 0], to: [R + 700, 0], a0: 1, mid: 0.85, a1: 0.1 } });
    for (const [y0, y1, sd] of [[-110, -180, 1], [-6, -40, 2], [120, 150, 3], [200, 290, 4]]) stroke(g, [[R + 200, y0], [R + 380, (y0 + y1) / 2 - 10], [R + 580, y1]], { w: 5, color: PAL.ink, alpha: 0.3, dry: 0.5, seed: sd + side * 7, taper: [0.1, 0.6] });
    stroke(g, [[R + 152, -150], [R + 164, 20], [R + 172, 194]], { w: 10, color: '#202d3b', alpha: 0.88, dry: 0.35, seed: 9 + side });
    const palm = [[R - 8, -30], [R + 60, -84], [R + 152, -112], [R + 174, 30], [R + 164, 172], [R + 60, 178], [R - 4, 120], [R + 8, 40]];
    wash(g, palm, { color: '#dab88f', alpha: 0.97, spread: 0.02, layers: 14, seed: 11 + side, grain: 0.3 });
    wash(g, [[R - 4, 120], [R + 60, 178], [R + 164, 172], [R + 150, 110], [R + 50, 122]], { color: PAL.umber, alpha: 0.26, spread: 0.1, seed: 13 + side });
    stroke(g, [[R - 8, -30], [R + 60, -84], [R + 152, -112]], { w: 4, color: PAL.umber, alpha: 0.85, dry: 0.35, seed: 15 + side });
    stroke(g, [[R + 164, 172], [R + 60, 178], [R - 4, 120], [R + 8, 40]], { w: 4.5, color: PAL.umber, alpha: 0.85, dry: 0.35, seed: 17 + side });
    for (const [x0, y0] of [[R + 40, 150], [R + 80, 160], [R + 118, 158]]) line(g, [[x0, y0], [x0 - 14, y0 + 16]], { w: 2, color: PAL.umber, alpha: 0.5, seed: x0 });
    g.restore();
  }

  // ---- the bowl: white porcelain, shaded inside toward the upper left, with the bite out of its lip
  const bowl = makeCanvas(1920, 1080);
  g = bowl.getContext('2d');
  g.fillStyle = PAL.glaze;
  g.beginPath();
  g.arc(cx, cy, R, 0, TAU);
  g.fill();
  const wg = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  wg.addColorStop(0, rgba(PAL.indigoPale, 0.55));
  wg.addColorStop(0.6, rgba(PAL.indigoPale, 0.06));
  wg.addColorStop(1, rgba('#ffffff', 0.3));
  g.strokeStyle = wg;
  g.lineWidth = 44;
  g.beginPath();
  g.arc(cx, cy, R - 22, 0, TAU);
  g.stroke();
  cut(g);

  // ---- over the tea: the rim in one loaded stroke, the blue line inside the lip, the raw clay of the chip, two thumbs
  const rim = makeCanvas(1920, 1080);
  g = rim.getContext('2d');
  const ring = (rad, from, to) => {
    const pts = [];
    for (let ang = from; ang <= to; ang += 0.045) pts.push(P(ang, rad));
    return pts;
  };
  stroke(g, ring(R - 2, ca + 0.19, ca - 0.19 + TAU), { w: 13, alpha: 0.94, dry: 0.28, taper: [0.01, 0.01], tip: [0.9, 0.9], seed: 4, wobble: 0.6 });
  stroke(g, ring(R - 17, ca + 0.2, ca - 0.2 + TAU), { w: 5, color: PAL.cobalt, alpha: 0.9, dry: 0.3, taper: [0.02, 0.02], tip: [0.8, 0.8], seed: 6 });
  stroke(g, ring(R - 44, 0, TAU + 0.05), { w: 2.6, color: PAL.inkSoft, alpha: 0.55, taper: [0, 0], tip: [1, 1], seed: 8, core: 0 });
  cut(g);
  const edge = sharp(bite.slice(1, 6), 3);
  stroke(g, edge, { w: 9, color: PAL.biscuit, alpha: 1, taper: [0, 0], tip: [1, 1], seed: 10, core: 0, grain: 0.2 });
  line(g, edge, { w: 2.2, alpha: 0.9, seed: 11, jitter: 0 });
  for (const side of [-1, 1]) {
    g.save();
    g.translate(cx, cy);
    g.scale(side, 1);
    const th = [[R + 44, -78], [R - 16, -120], [R - 84, -148], [R - 100, -126], [R - 60, -90], [R + 14, -40]];
    wash(g, th, { color: '#dab88f', alpha: 0.98, spread: 0.03, seed: 19 + side, grain: 0.3 });
    stroke(g, [[R + 44, -78], [R - 16, -120], [R - 84, -148], [R - 102, -128], [R - 60, -90], [R + 8, -44]], { w: 3.6, color: PAL.umber, alpha: 0.85, dry: 0.3, seed: 21 + side });
    line(g, [[R - 90, -138], [R - 72, -126]], { w: 2, color: PAL.umber, alpha: 0.6, seed: 2 });
    g.restore();
  }
  CLOSE = { back, bowl, rim, cx, cy, R };
  return CLOSE;
}

function drawCloseUp(ctx, s) {
  // the bowl seen from above, held in two hands; in the tea, the opened Circle
  const k = s.f.close;
  if (k <= 0) return;
  const t = s.t;
  const { back, bowl, rim, cx, cy, R } = closeLayers();
  ctx.save();
  ctx.globalAlpha = k;
  ctx.drawImage(s.game.paper('rice'), 0, 0, 1920, 1080);
  ctx.drawImage(back, 0, 0);
  ctx.drawImage(bowl, 0, 0);
  // the tea
  const g = ctx.createRadialGradient(cx - 40, cy - 50, 30, cx, cy, R - 42);
  g.addColorStop(0, '#cdd391');
  g.addColorStop(0.7, '#a6b56a');
  g.addColorStop(1, '#7f9452');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 44, 0, TAU);
  ctx.fill();
  // ripples from the last ring
  if (s.f.ripple) {
    const age = t - s.f.ripple;
    for (let i = 0; i < 4; i++) {
      const rr = (age * 110 - i * 46) % 280;
      if (rr <= 0 || age > 5) continue;
      ctx.strokeStyle = rgba('#ffffff', 0.5 * (1 - rr / 280) * clamp(1 - age / 5));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, TAU);
      ctx.stroke();
    }
  }
  // the reflection: the opened Circle, trembling a little on the surface
  const wob = s.f.ripple ? Math.sin((t - s.f.ripple) * 9) * 0.03 * clamp(1 - (t - s.f.ripple) / 4) : 0;
  const en = s.f.reflection;
  ctx.save();
  ctx.translate(cx - 30, cy - 36);
  ctx.scale(1 + wob, 1 - wob);
  ctx.globalAlpha = k * 0.94;
  glow(ctx, 0, 0, 180, '#ffffff', 0.22);
  ctx.drawImage(en.canvas, -en.w * 0.95, -en.h * 0.95, en.w * 1.9, en.h * 1.9);
  ctx.restore();
  if (s.game.state.flags.gentle) {
    // for a player who never used the heavy touch: a firefly has come to look
    const fx = cx + 130 + Math.sin(t * 1.3) * 16;
    const fy = cy + 70 + Math.sin(t * 1.9) * 10;
    glow(ctx, fx, fy, 40, '#e6f08a', 0.6 + 0.3 * Math.sin(t * 3));
    ctx.fillStyle = '#f8ffc0';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.drawImage(rim, 0, 0);
  // a thread of steam
  for (let i = 0; i < 3; i++) {
    const sp = [];
    for (let j = 0; j <= 8; j++) sp.push([cx - 120 + i * 130 + Math.sin(t * 0.9 + j * 0.8 + i * 2) * (10 + j * 5), cy - 60 - j * 46 - ((t * 20 + i * 40) % 60)]);
    quickStroke(ctx, sp, { w: 16, color: '#ffffff', alpha: 0.16, taper: [0.3, 0.6] });
  }
  if (s.f.seal > 0) seal(ctx, 1338, 946, 84 * (1.5 - 0.5 * s.f.seal), Math.min(1, s.f.seal * 2));
  ctx.restore();
}

export default {
  id: 'tea',
  act: 4,
  last: true,

  paint(P) {
    HUT.paintOutside(P.far, { circle: false });
    HUT.paintRoom(P.mid);
    HUT.paintFurniture(P.mid);
    const n = P.near;
    stroke(n, [[-60, 10], [600, -10], [1300, 6], [1980, -4]], { w: 70, color: PAL.ink, alpha: 0.92, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 3 });
    for (let i = 0; i < 9; i++) {
      const x = 150 + i * 9;
      stroke(n, [[190, 30], [x - 10, 110], [x - 30 + i * 6, 200 + (i % 3) * 16]], { w: 7, color: mix(PAL.mossDeep, PAL.umber, (i % 4) * 0.25), alpha: 0.9, dry: 0.4, taper: [0, 0.6], seed: i + 5 });
    }
    line(n, [[190, 20], [190, 60]], { w: 3, color: PAL.umber, seed: 2 });
  },

  setup(s) {
    Object.assign(s.f, { fire: false, boiling: false, kettleDry: true, leaves: false, onTable: false, finale: false, choose: false, chosen: false, over: false, close: 0, seal: 0, stream: null, button: false, brewing: false, opened: true });
    s.setWalk({
      nodes: {
        jar: [1240, 912, 1],
        mid: [1080, 930, 1.04],
        table: [760, 940, 1.04],
        stove: [640, 916, 1],
        basket: [330, 926, 1],
        sill: [SILL.x, SILL.y, 0.72],
        top: [TOP.x, TOP.y, 0.8],
      },
      edges: [
        ['jar', 'mid'],
        ['mid', 'table'],
        ['table', 'stove'],
        ['stove', 'basket'],
      ],
    });
    // the Circle, opened, small in the window's sky
    s.add(new Enso({ x: SKY.x, y: SKY.y, r: SKY.r, z: 1, glow: 0.6 }));
    s.f.reflection = new Enso({ r: 60, seed: 11 });
    s.sprite({ name: 'scroll', x: SCROLL.x, y: SCROLL.y, w: SCROLL.w, h: SCROLL.h, ay: 0, z: 3, paint: HUT.paintScroll, hit: { r: 0 } });

    HUT.makeCups(s);
    HUT.makeHearth(s);
    HUT.makeShelfThings(s);
    s.f.stove.fire = 0.12;
    const ladle = (s.f.ladle = s.add(new HUT.Ladle(s)));
    s.f.hand = s.add(new HUT.Hand());

    // from the table, any errand begins with a hop down
    const approach = s.approach.bind(s);
    s.approach = async (target, o) => {
      if (s.f.onTable) await s.cut(() => hopDown(s));
      return approach(target, o);
    };

    // the ladle fills the bowl from the jar
    ladle.onClick = async () => {
      if (s.busy) return;
      const t = s.ting;
      if (!t.empty) {
        ladle.awake = true;
        ladle._qv -= 4;
        s.voice('ladle', 'chat', { x: ladle.x });
        return;
      }
      if (!(await s.approach('jar'))) return;
      await s.cut(async () => {
        t.face(JAR.x);
        ladle.awake = true;
        s.voice('ladle', 'wake', { x: ladle.x });
        await s.tween(ladle, { y: ladle.home.y + 60 }, 0.4, ease.io);
        s.sfx('scoop', { x: JAR.x });
        s.burst('drop', ladle.x, ladle.y - 20, { n: 6, spread: 20 });
        await s.tween(ladle, { y: ladle.home.y - 40 }, 0.4, ease.io);
        await s.tween(ladle, { x: t.x + 30, y: t.y - 250 }, 0.9, ease.io);
        s.sfx('pour', { x: t.x });
        s.f.stream = { x0: ladle.x - 30, y0: ladle.y + 30, x1: t.x, y1: t.y - 90, color: PAL.water };
        await s.wait(0.6);
        t.item = { kind: 'water', level: 2 };
        t.bounce(0.6);
        s.f.stream = null;
        s.voice('ladle', 'happy', { x: ladle.x });
        s.tween(ladle, { x: ladle.home.x, y: ladle.home.y }, 1.1, ease.io);
        await t.emote('yes');
      });
    };

    // the kettle wants water, then fire
    const kettle = s.f.kettle;
    kettle.onClick = async () => {
      const t = s.ting;
      if (s.busy) return;
      if (t.has('water') && s.f.kettleDry) {
        if (!(await s.approach('stove'))) return;
        await s.cut(async () => {
          const lid = s.f.lid;
          await t.hopTo(STOVE.x + 150, STOVE.y - 186, { h: 120, dur: 0.5, s: 0.9 });
          await s.tween(lid, { y: lid.baseY - 70, rot: -0.3 }, 0.3, ease.out);
          await t.pourAt(KETTLE.x + 10, KETTLE.y - 150, { all: true });
          s.sfx('plop', { x: KETTLE.x });
          await s.tween(lid, { y: lid.baseY, rot: 0 }, 0.3, ease.in);
          s.sfx('tok', { x: KETTLE.x });
          s.f.kettleDry = false;
          kettle.mood = 'happy';
          kettle.poke(s, 'happy');
          const n = s.walk.node('stove');
          await t.hopTo(n.x, n.y, { h: 60, dur: 0.5, node: 'stove' });
          if (s.f.fire) await HUT.boil(s);
        });
        maybeReady(s);
        return;
      }
      kettle.poke(s, s.f.boiling ? 'happy' : 'sad');
      if (s.f.kettleDry) await s.think(kettle, ['drop', 'q'], { up: 260 });
      else if (!s.f.fire) await s.think(kettle, ['flame', 'q'], { up: 260 });
    };
    // (the stove, fed, boils the kettle by itself if there is water in it; then we may be ready)
    const stoveClick = s.f.stove.onClick;
    s.f.stove.onClick = async (...a) => {
      await stoveClick(...a);
      maybeReady(s);
    };

    // the tea caddy: a face on the green tin
    const caddy = s.spirit({
      name: 'caddy',
      x: CADDY.x,
      y: CADDY.y,
      z: 760,
      w: 60,
      h: 70,
      stay: 3,
      voice: 'spoon',
      eyes: { x: 30, y: 30, s: 0.7, gap: 15, color: PAL.goldPale, glint: PAL.ink },
      paint() {},
    });
    caddy.onClick = async () => {
      if (s.busy) return;
      const t = s.ting;
      if (!t.empty || s.f.leaves) return caddy.poke(s);
      if (!(await s.approach('table'))) return;
      await s.cut(async () => {
        t.face(CADDY.x);
        caddy.poke(s, 'happy');
        s.sfx('rustle', { x: CADDY.x });
        // a pinch of leaves, thrown down from the table into the bowl
        const r = t.rim;
        for (let i = 0; i < 7; i++) {
          const leaf = s.actor({
            x: CADDY.x,
            y: CADDY.y - 66,
            z: 3000,
            rot: Math.random() * 6,
            draw(ctx) {
              ctx.fillStyle = PAL.mossDeep;
              ctx.beginPath();
              ctx.ellipse(this.x, this.y, 11, 4.4, this.rot, 0, TAU);
              ctx.fill();
            },
          });
          const x0 = leaf.x;
          const y0 = leaf.y;
          const tx = r.x + (Math.random() - 0.5) * 40;
          s.run(0.55, (k) => {
            leaf.x = x0 + (tx - x0) * k;
            leaf.y = y0 + (r.y - y0) * k - Math.sin(Math.PI * k) * (70 + i * 8);
            leaf.rot += 0.2;
          }).then(() => s.remove(leaf));
          await s.wait(0.07);
        }
        await s.wait(0.5);
        t.item = { kind: 'tealeaf' };
        t.bounce(0.6);
        await t.emote('yes');
      });
    };

    // the teapot takes the leaves; the bowl stays up on the table beside it
    const pot = s.get('teapot');
    const potToy = pot.onClick;
    pot.onClick = async () => {
      if (s.busy) return;
      const t = s.ting;
      if (!t.has('tealeaf')) {
        if (!s.f.leaves) {
          pot.poke(s, 'sleepy');
          return s.think(pot, ['tealeaf', 'q'], { up: 150 });
        }
        return potToy();
      }
      if (!(await s.approach('mid'))) return;
      await s.cut(async () => {
        await hopUp(s);
        t.face(pot.x);
        pot.wake(5);
        pot.bounce(1);
        await s.tween(t, { lean: 0.7 }, 0.25, ease.io);
        s.burst('leaf', pot.x - 10, pot.y - 110, { n: 8, spread: 14, color: PAL.mossDeep, scale: 0.7, dir: [0, 30] });
        t.clear();
        await s.tween(t, { lean: 0 }, 0.3, ease.back);
        s.f.leaves = true;
        pot.mood = 'happy';
        s.voice('lid', 'happy', { x: pot.x });
        s.stinger('step');
      });
      maybeReady(s);
    };

    // the window lets in the morning; the jar answers a knock
    s.actor({
      name: 'jarbody',
      x: JAR.x,
      y: JAR.y - 130,
      z: 3,
      hit: { w: 200, h: 240 },
      onClick: () => {
        s.sfx('plop', { x: JAR.x });
        s.ripple(JAR.x, JAR.y - 300, { r0: 10, r1: 60, squash: 0.24, color: PAL.water, dur: 0.8 });
      },
    });

    s.placeTing('sill', { item: null });
    const t = s.ting;
    t.dir = -1;
    const ring = t.onClick;
    t.onClick = async () => {
      if (s.f.choose && !s.f.chosen) return lastTouch(s);
      if (s.f.finale) return;
      return ring(s);
    };
    s.f.jackdaw = s.add(new Jackdaw({ x: 1050, y: 300, s: 0.2, dir: -1, visible: false, z: 480 }));
    s.ambience({ room: 0.4, fire: 0.15, birds: 0.2 });
    s.music({ mode: 'gong', mood: 'home', density: 0.2 });
    s.space('room');
  },

  async enter(s) {
    const t = s.ting;
    await s.wait(1.0);
    // home. Everybody is asleep.
    t.lookAt(TABLE.x, TABLE.y);
    await s.wait(0.9);
    t.lookAt(KETTLE.x, KETTLE.y - 100);
    await s.wait(0.8);
    t.lookAt(null);
    const n = s.walk.node('mid');
    await t.hopTo(n.x, n.y, { h: 110, dur: 0.75, node: 'mid' });
    await s.think(t, ['kettle', 'plus', 'teapot'], { dur: 3 });
  },

  onGround(s) {
    if (s.f.onTable && !s.busy && !s.f.finale) {
      s.cut(() => hopDown(s));
      return true;
    }
    if (s.f.over) {
      s.game.goto('title');
      return true;
    }
    return s.f.finale;
  },

  update(s, dt) {
    // waiting to be chosen: the whole cups cannot keep still
    if (s.f.choose && !s.f.chosen) {
      s.f.fidget = (s.f.fidget || 0) - dt;
      if (s.f.fidget <= 0) {
        s.f.fidget = 0.9 + Math.random() * 0.8;
        const c = s.f.cups[Math.floor(Math.random() * 3)];
        c.bounce(1);
        if (Math.random() < 0.5) s.voice('cup', 'happy', { x: c.x });
      }
    }
    if (s.f.brewing && Math.random() < dt * 2.5) {
      const pot = s.get('teapot');
      if (pot && pot.z < 1000) s.burst('steam', pot.x + 78, pot.y - 96, { n: 1, scale: 0.7 });
    }
  },

  drawFront(ctx, s) {
    // firelight
    const f = s.f.stove.fire;
    const fl = 0.85 + 0.15 * Math.sin(s.t * 9) * Math.sin(s.t * 3.7);
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    glow(ctx, STOVE.x, STOVE.y - 20, 420 + 260 * f, PAL.ember, (0.25 + 0.5 * f) * fl);
    ctx.restore();
    // whatever is being poured
    const st = s.f.stream;
    if (st) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        pts.push([st.x0 + (st.x1 - st.x0) * u * (0.35 + 0.65 * u), st.y0 + (st.y1 - st.y0) * u * u]);
      }
      quickStroke(ctx, pts, { w: 6, color: st.color, alpha: 0.92, taper: [0.1, 0.1], tip: [0.7, 0.7] });
      quickStroke(ctx, pts, { w: 1.8, color: '#f6fbff', alpha: 0.8, taper: [0.1, 0.1], tip: [0.7, 0.7] });
    }
    // the gift on the sill
    if (s.f.button && s.f.close < 1) {
      // a brass button, propped against the window frame so its face shows: a rim and four holes
      const bx = SILL.x - 74;
      const by = SILL.y - 15;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(0.25);
      ctx.fillStyle = PAL.gamboge;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 15, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = rgba(PAL.umber, 0.85);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.6, 10, 0, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = PAL.ink;
      for (const [hx, hy] of [[-3, -3.4], [3, -3.4], [-3, 3.4], [3, 3.4]]) {
        ctx.beginPath();
        ctx.arc(hx, hy, 1.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      // it catches the morning now and then
      const tw = Math.max(0, Math.sin(s.t * 1.7));
      ctx.strokeStyle = rgba('#ffffff', 0.9 * tw * tw);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - 4 - 8, by - 9);
      ctx.lineTo(bx - 4 + 8, by - 9);
      ctx.moveTo(bx - 4, by - 17);
      ctx.lineTo(bx - 4, by - 1);
      ctx.stroke();
    }
    // the last touch is asked for the way the first was
    if (s.f.choose && !s.f.chosen) {
      const t = s.ting;
      const k = (s.t * 0.4) % 1;
      ctx.save();
      ctx.strokeStyle = rgba(PAL.gold, 0.6 * (1 - k));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(t.x, t.y - 40, 62 + k * 40, (62 + k * 40) * 0.8, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    drawCloseUp(ctx, s);
  },

  hint(s) {
    const t = s.ting;
    if (s.f.finale) return s.f.choose && !s.f.chosen ? ['ring'] : null;
    if (t.has('coal')) return ['coal', 'arrow', 'stove'];
    if (t.has('water')) return ['cupWater', 'arrow', 'kettle'];
    if (t.has('tealeaf')) return ['tealeaf', 'arrow', 'teapot'];
    if (!s.f.fire) return ['coal', 'arrow', 'stove'];
    if (s.f.kettleDry) return ['ladle', 'arrow', 'cup', 'arrow', 'kettle'];
    if (!s.f.leaves) return ['tealeaf', 'arrow', 'teapot'];
    return null;
  },

  solve: [
    async (s) => {
      await s.click('basket');
      await s.click('stove');
    },
    async (s) => {
      await s.click('ladle');
      await s.click('kettle');
      await s.until(() => s.f.boiling);
    },
    async (s) => {
      await s.click('caddy');
      await s.click('teapot');
      await s.until(() => s.f.choose);
    },
    async (s) => {
      await s.click('ting');
      await s.until(() => s.f.over);
    },
  ],
};
