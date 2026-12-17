// 3D Papercraft Pop-up Picture Book Ending & Thank-You Screen (Papercraft Cinema Edition)
// Uses MIT-licensed papercraft core (Copyright (c) 2026 Shikhar, ./papercraft/) lazy-loaded on demand.
// Wordless visual storytelling:
//   1. Heirloom crimson & gold hardcover opens -> entire Usapon Village stands up in a south-to-north wave
//   2. Camera zooms tightly onto Piyo & Strawberry Santa crossing the Stone Bridge past the spinning Watermill
//   3. Following the clear cobblestone streets: approaching a house pops it open; arriving flips its postcard-back
//      cutout upright to reveal each smiling villager's face for the first time
//   4. Sunlight shifts from morning -> golden sunset -> blue-hour twilight -> starry night as windows & street lamps blink ON
//   5. Below Usapon Castle, Fumio's sparrow plush pops out on the snowy sill ("ちゅん♪")
//   6. Returning to Tree Plaza, camera pulls out as 8 Strawberry Santas pop up one-by-one around the glowing Christmas tree

import * as T from 'three';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import {
  bounds as MAP_BOUNDS,
  bridge as MAP_BRIDGE,
  castle as MAP_CASTLE,
  court as MAP_COURT,
  hillGate as MAP_HILL_GATE,
  houses as MAP_HOUSES,
  paths as MAP_PATHS,
  riverWidth as mapRiverWidth,
  riverZ as mapRiverZ,
  squares as MAP_SQUARES,
  streetLamps as MAP_LAMPS,
  tree as MAP_TREE,
  treeSquare as MAP_TREE_SQUARE,
} from './layout.js';

// Centralized Japanese strings (book UI itself stays wordless during playback).
const TEXT = {
  dialogLabel: 'クリスマスの 飛び出す絵本',
  skip: 'スキップ',
  prev: '◀',
  prevAria: 'まえへ',
  next: '▶',
  nextAria: 'つぎへ',
  pause: '⏸',
  pauseAria: 'とめる',
  play: '▶',
  playAria: 'つづきから',
  sparrowBubble: 'ちゅん♪',
  coverTitle: 'うさぽん村の\nクリスマス',
  coverSubtitle: '— ピヨちゃんと いちごサンタ —',
  loadingBook: '飛び出す絵本を ひらいています…',
  thanksTitle: 'メリークリスマス！',
  thanksBody:
    'うさぽん村の みんなに\nお手紙を とどけてくれて ありがとう！\nピヨちゃんと いちごサンタの ものがたりは\nこれからも つづくよ。',
  thanksReturn: '町にもどる',
  thanksReplay: 'もういちど みる',
  thanksGift: 'プレゼントを あける',
  thanksGiftNote: 'いちごサンタから プレゼントが とどいたよ',
};

// Real Usapon Village (layout.js) -> Open Pop-Up Book (140 x 112 cm) coordinate transform!
// Keeps North (Castle) at top (-Z), South (North Gate) at bottom (+Z), matching the in-game map.
const BOOK_W = 140;
const HALF_W = BOOK_W / 2;
const BOOK_D = 112;
const PAGE_H = 2.6;
const COVER_T = 0.72;

const MAP_CX = 9.5;
const MAP_CZ = -89.0;
const MAP_SX = 1.08;
const MAP_SZ = 0.92;
const toBookX = (vx) => (vx - MAP_CX) * MAP_SX;
const toBookZ = (vz) => (vz - MAP_CZ) * MAP_SZ;

const HERO_SCALE = 0.78;
const TREE_V = [MAP_TREE.x, MAP_TREE.z];

const HERO_HOUSE_IDS = new Set([
  'letter', 'gift', 'rabbit-pair', 'chimney', 'lanterns', 'books', 'keeper', 'shelter', 'mill',
]);

// All 9 story stops placed at their REAL Usapon Village (layout.js) positions,
// with cutouts in the foreground beside Piyo & Santa and zero-occlusion camera angles!
const STOPS = [
  {
    id: 'gift',
    layoutId: 'gift',
    img: './assets/ending/gift.png',
    duration: 5.4,
    mood: 0.0, // crisp winter morning
    vRoad: [-1.2, -68.0],
    vHouse: [-6.35, -70.1, 0.68],
    vCut: [-6.8, -64.6, 0.34],
    cutSide: -1,
    cutoutHeight: 5.0,
    camDist: 24.0,
    camYaw: 0.34,
    camPitch: 0.44,
    walkPitch: 0.68,
  },
  {
    id: 'letter',
    layoutId: 'letter',
    img: './assets/ending/letter.png',
    duration: 4.8,
    mood: 0.28, // bright winter morning
    // House nudged back; Piyo, Santa & the cutout stand in the wide open snow beside it (east side).
    vRoad: [4.9, -77.4],
    vHouse: [6.2, -82.6, 0.08],
    vCut: [10.8, -77.6, -0.06],
    cutSide: 1,
    cutoutHeight: 5.0,
    camDist: 23.0,
    camYaw: 0.14,
    camPitch: 0.58,
    walkPitch: 1.0,
  },
  {
    id: 'rabbit-pair',
    layoutId: 'rabbit-pair',
    img: './assets/ending/rabbit-pair.png',
    duration: 5.6,
    mood: 0.85, // warm afternoon -> golden sunset begins!
    vRoad: [21.0, -68.4],
    vHouse: [24.0, -74.15, -0.10],
    vCut: [27.8, -68.8, -0.12],
    cutSide: 1,
    cutoutHeight: 5.3,
    camDist: 25.0,
    camYaw: 0.08,
    camPitch: 0.44,
    walkPitch: 0.66,
  },
  {
    id: 'firewood',
    layoutId: 'chimney',
    img: './assets/ending/firewood.png',
    duration: 5.0,
    mood: 1.25, // golden sunset glow + first street lamps blinking ON!
    vRoad: [24.8, -80.6],
    vHouse: [24.85, -86.8, -0.16],
    vCut: [28.8, -83.0, 0.46],
    cutSide: 1,
    cutoutHeight: 5.0,
    camDist: 23.0,
    camYaw: 0.95,
    camPitch: 0.64,
    walkPitch: 0.68,
  },
  {
    id: 'lanterns',
    layoutId: 'lanterns',
    img: './assets/ending/lanterns.png',
    duration: 4.8,
    mood: 1.72, // blue-hour twilight + lantern shop & lamps glowing warmly!
    vRoad: [33.4, -86.0],
    vHouse: [31.6, -91.7, -0.20],
    vCut: [37.6, -88.6, 0.50],
    cutSide: 1,
    cutoutHeight: 5.0,
    camDist: 23.5,
    camYaw: 0.66,
    camPitch: 0.48,
    walkPitch: 0.66,
  },
  {
    id: 'books',
    layoutId: 'books',
    img: './assets/ending/books.png',
    duration: 5.6,
    mood: 2.15, // deepening twilight + village windows illuminated!
    vRoad: [-1.2, -85.8],
    vHouse: [1.45, -91.96, 0.10],
    vCut: [4.4, -86.2, -0.38],
    cutSide: 1,
    cutoutHeight: 5.1,
    camDist: 23.5,
    camYaw: -0.46,
    camPitch: 0.54,
    walkPitch: 0.96,
  },
  {
    id: 'bell',
    layoutId: 'keeper',
    img: './assets/ending/bell.png',
    duration: 5.6,
    mood: 2.52, // starry night rising above the bell hill!
    vRoad: [5.0, -102.6],
    vHouse: [3.3, -108.5, 0.12],
    vCut: [-0.6, -103.0, -0.14],
    cutSide: -1,
    cutoutHeight: 5.2,
    camDist: 24.0,
    camYaw: -0.18,
    camPitch: 0.46,
    walkPitch: 0.72,
  },
  {
    id: 'sparrow',
    layoutId: 'shelter',
    img: './assets/ending/sparrow.png',
    duration: 6.6,
    mood: 2.82, // starry night right below Usapon Castle!
    vRoad: [34.4, -107.4],
    vHouse: [29.75, -113.4, 0.12],
    vCut: [25.4, -108.4, -0.16],
    cutSide: -1,
    cutoutHeight: 5.0,
    camDist: 25.5,
    camYaw: -0.18,
    camPitch: 0.43,
    walkPitch: 0.88,
  },
  {
    id: 'finale',
    layoutId: 'tree',
    img: null,
    duration: 11.5,
    mood: 3.0, // full magical Christmas Eve starry night!
    vRoad: [4.8, -68.5],
    vHouse: [TREE_V[0], TREE_V[1], 0],
    vCut: null,
    cutSide: 0,
    camDist: 43.5,
    camYaw: 0.0,
    camPitch: 0.55,
    walkPitch: 0.88,
  },
].map((s) => ({
  ...s,
  road: [toBookX(s.vRoad[0]), toBookZ(s.vRoad[1])],
  house: [toBookX(s.vHouse[0]), toBookZ(s.vHouse[1]), s.vHouse[2]],
  cutout: s.vCut ? [toBookX(s.vCut[0]), toBookZ(s.vCut[1]), s.vCut[2]] : null,
}));

const FINALE_WALK_END = 0.62;
const COVER_DURATION = 5.0;
const CLOSING_DURATION = 3.2;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};
const smootherstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const easeOutBack = (t, s = 1.65) => {
  const u = clamp01(t) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};

// 4 key lighting moods: 0 = crisp winter morning -> 1 = golden sunset -> 2 = blue-hour twilight -> 3 = starry Christmas night
const MOOD_TABLE = [
  {
    // 0: Crisp snowy morning (no lamps lit yet)
    key: 0xfff0d8, ki: 2.95,
    fill: 0xdce8ff, fi: 0.96,
    sky: 0xfff8ec, skyG: 0xa0b0d0, si: 0.60,
    leak: 0x6f82b8, wrap: 0.30, trans: 0.32, transTint: 0xffce96,
    haze: 0xdce4f4, hazeAmt: 0.20,
    aoTint: 0x4b5882, shadowTint: 0x2c3658, shadowLift: 0.028,
    exposure: 0.92, bgTop: 0x5c6d92,
  },
  {
    // 1: Warm golden sunset (amber sunbeams, first lamps blinking ON!)
    key: 0xffa85e, ki: 2.65,
    fill: 0xd2a4c8, fi: 0.80,
    sky: 0xffcfa0, skyG: 0x76526c, si: 0.46,
    leak: 0x864c56, wrap: 0.36, trans: 0.35, transTint: 0xff9f58,
    haze: 0xd09288, hazeAmt: 0.26,
    aoTint: 0x5e343e, shadowTint: 0x311926, shadowLift: 0.032,
    exposure: 0.86, bgTop: 0x623d58,
  },
  {
    // 2: Blue-hour twilight (cobalt shadows, golden cottage windows & street lamps blooming!)
    key: 0x9ab4f0, ki: 1.55,
    fill: 0x869cd8, fi: 0.72,
    sky: 0x8ca4de, skyG: 0x3b3860, si: 0.50,
    leak: 0x32468a, wrap: 0.42, trans: 0.22, transTint: 0x9ab8ff,
    haze: 0x384172, hazeAmt: 0.25,
    aoTint: 0x242e5c, shadowTint: 0x1c244a, shadowLift: 0.042,
    exposure: 0.88, bgTop: 0x293058,
  },
  {
    // 3: Starry Christmas Eve night (luminous deep indigo sky, radiant tree & starry glow!)
    key: 0x88a8ec, ki: 1.18,
    fill: 0x7c96dc, fi: 0.68,
    sky: 0x7c94d8, skyG: 0x27264a, si: 0.52,
    leak: 0x223370, wrap: 0.46, trans: 0.16, transTint: 0x8cb0ff,
    haze: 0x202854, hazeAmt: 0.22,
    aoTint: 0x18224c, shadowTint: 0x141c3c, shadowLift: 0.048,
    exposure: 0.92, bgTop: 0x161d3e,
  },
];

// Gentle synthesized Web Audio SFX (0 bytes of audio files; respects WinterAudio on/off).
function createPaperSfx() {
  let ctx = null;
  let noiseBuf = null;
  const enabled = () => window.WinterAudio?.on?.() !== false;
  function ensure() {
    if (!enabled()) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!noiseBuf && ctx) {
      const len = Math.floor(ctx.sampleRate * 0.45);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        d[i] = (b0 + b1 + b2 + w * 0.16) * 0.45;
      }
    }
    return ctx;
  }
  let lastFlapAt = 0;
  return {
    flap(strength = 1) {
      const nowMs = performance.now();
      if (nowMs - lastFlapAt < 140) return;
      lastFlapAt = nowMs;
      const c = ensure();
      if (!c || !noiseBuf) return;
      const t = c.currentTime + 0.005;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(520 + Math.random() * 220, t);
      filt.frequency.exponentialRampToValueAtTime(1180, t + 0.08);
      filt.Q.value = 1.6;
      const g = c.createGain();
      const peak = 0.055 * strength;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      src.connect(filt).connect(g).connect(c.destination);
      src.start(t);
      src.stop(t + 0.18);
    },
    bookOpen() {
      const c = ensure();
      if (!c || !noiseBuf) return;
      const t = c.currentTime + 0.01;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(340, t);
      filt.frequency.exponentialRampToValueAtTime(1400, t + 0.22);
      filt.Q.value = 1.2;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      src.connect(filt).connect(g).connect(c.destination);
      src.start(t);
      src.stop(t + 0.38);
    },
    chime() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + 0.02;
      [784, 1046.5, 1318.5].forEach((freq, i) => {
        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.055);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t + i * 0.055);
        g.gain.linearRampToValueAtTime(0.032, t + i * 0.055 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.42);
        osc.connect(g).connect(c.destination);
        osc.start(t + i * 0.055);
        osc.stop(t + i * 0.055 + 0.46);
      });
    },
    chirp() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + 0.01;
      [0, 0.15].forEach((off, i) => {
        const osc = c.createOscillator();
        osc.type = 'sine';
        const f0 = i === 0 ? 2350 : 2580;
        const f1 = i === 0 ? 3320 : 3560;
        osc.frequency.setValueAtTime(f0, t + off);
        osc.frequency.exponentialRampToValueAtTime(f1, t + off + 0.05);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.9, t + off + 0.11);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.linearRampToValueAtTime(0.072, t + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.12);
        osc.connect(g).connect(c.destination);
        osc.start(t + off);
        osc.stop(t + off + 0.14);
      });
    },
    sparkle() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + 0.01;
      [1318.5, 1568, 2093, 2637].forEach((freq, i) => {
        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + i * 0.045);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t + i * 0.045);
        g.gain.linearRampToValueAtTime(0.024, t + i * 0.045 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.045 + 0.28);
        osc.connect(g).connect(c.destination);
        osc.start(t + i * 0.045);
        osc.stop(t + i * 0.045 + 0.30);
      });
    },
  };
}

// Heirloom velvet-crimson & triple hot-stamped gold-foil hardcover ("うさぽん村の クリスマス")
function makeCoverTexture() {
  const W = 1024, H = 1365;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Rich velvet-crimson leather gradient + vignette
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#9e1a2d');
  bg.addColorStop(0.45, '#781222');
  bg.addColorStop(1, '#4d0a15');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Fine pebble-grain bookcloth & leather stipple
  g.fillStyle = 'rgba(255, 224, 185, 0.035)';
  for (let i = 0; i < 1800; i++) {
    const x = ((i * 397) % W), y = ((i * 613) % H);
    g.fillRect(x, y, 2, 2);
  }
  const vig = g.createRadialGradient(W * 0.5, H * 0.48, W * 0.22, W * 0.5, H * 0.5, H * 0.72);
  vig.addColorStop(0, 'rgba(255, 200, 140, 0.06)');
  vig.addColorStop(0.65, 'rgba(38, 4, 10, 0.08)');
  vig.addColorStop(1, 'rgba(28, 2, 8, 0.48)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);

  // Hot-stamped metallic gold-leaf gradient
  const goldGrad = (y0, y1) => {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, '#fff7d4');
    gr.addColorStop(0.35, '#f4ca64');
    gr.addColorStop(0.7, '#d99e3c');
    gr.addColorStop(1, '#f8dc88');
    return gr;
  };
  const strokeGold = (pathFn, lw, y0 = 0, y1 = H) => {
    g.save();
    g.strokeStyle = 'rgba(34, 4, 8, 0.65)';
    g.lineWidth = lw + 4;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    pathFn();
    g.stroke();
    g.strokeStyle = goldGrad(y0, y1);
    g.lineWidth = lw;
    g.beginPath();
    pathFn();
    g.stroke();
    g.restore();
  };

  // Helper 8-pt & 5-pt stars
  const drawStar = (cx, cy, r, pts = 8, innerRatio = 0.36) => {
    g.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / pts;
      const rr = i % 2 === 0 ? r : r * innerRatio;
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  };

  // Triple ornate Victorian chamfered gold-foil border
  const chamferRect = (pad, ch) => {
    const x0 = pad, y0 = pad, x1 = W - pad, y1 = H - pad;
    g.moveTo(x0 + ch, y0); g.lineTo(x1 - ch, y0);
    g.lineTo(x1, y0 + ch); g.lineTo(x1, y1 - ch);
    g.lineTo(x1 - ch, y1); g.lineTo(x0 + ch, y1);
    g.lineTo(x0, y1 - ch); g.lineTo(x0, y0 + ch);
    g.closePath();
  };
  strokeGold(() => g.rect(48, 48, W - 96, H - 96), 8);
  strokeGold(() => chamferRect(70, 34), 4);
  strokeGold(() => chamferRect(88, 42), 2);

  // Scrolled corner filigree & medallions
  const corners = [
    [118, 118, 1, 1], [W - 118, 118, -1, 1],
    [118, H - 118, 1, -1], [W - 118, H - 118, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    strokeGold(() => {
      g.arc(cx, cy, 28, 0, Math.PI * 2);
      g.moveTo(cx + sx * 32, cy);
      g.quadraticCurveTo(cx + sx * 86, cy + sy * 10, cx + sx * 102, cy + sy * 48);
      g.moveTo(cx, cy + sy * 32);
      g.quadraticCurveTo(cx + sx * 10, cy + sy * 86, cx + sx * 48, cy + sy * 102);
    }, 3.5, cy - 40, cy + 40);
    g.fillStyle = goldGrad(cy - 18, cy + 18);
    drawStar(cx, cy, 18, 8, 0.34);
    g.fill();
  }

  // Spine-side gold hinge fillets & clasps impression
  for (const yPos of [220, 480, 682, 885, 1145]) {
    g.fillStyle = goldGrad(yPos - 14, yPos + 14);
    g.fillRect(0, yPos - 10, 42, 20);
    g.fillStyle = 'rgba(255, 250, 224, 0.5)';
    g.fillRect(4, yPos - 6, 30, 5);
  }

  // Embossed double-scallop gold title plaque ("うさぽん村の / クリスマス")
  const py0 = 175, ph = 290;
  g.fillStyle = 'rgba(54, 8, 16, 0.56)';
  g.beginPath(); g.roundRect(136, py0, W - 272, ph, 38); g.fill();
  strokeGold(() => g.roundRect(136, py0, W - 272, ph, 38), 6, py0, py0 + ph);
  strokeGold(() => g.roundRect(152, py0 + 16, W - 304, ph - 32, 28), 2.5, py0, py0 + ph);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lines = TEXT.coverTitle.split('\n');
  g.font = '900 76px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
  lines.forEach((ln, idx) => {
    const ty = py0 + 86 + idx * 88;
    g.fillStyle = 'rgba(32, 4, 8, 0.72)';
    g.fillText(ln, W * 0.5 + 3, ty + 4);
    g.fillStyle = goldGrad(ty - 38, ty + 38);
    g.fillText(ln, W * 0.5, ty);
  });
  g.font = '700 28px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
  g.fillStyle = 'rgba(32, 4, 8, 0.65)';
  g.fillText(TEXT.coverSubtitle, W * 0.5 + 2, py0 + ph - 40);
  g.fillStyle = '#fae0a0';
  g.fillText(TEXT.coverSubtitle, W * 0.5, py0 + ph - 42);

  // Grand Central Filigree Medallion: Castle on Hill + Village + Star-Crowned Tree
  const mx = W * 0.5, my = 805, mR = 235;
  const medGlow = g.createRadialGradient(mx, my - 20, 20, mx, my, mR);
  medGlow.addColorStop(0, 'rgba(255, 224, 138, 0.24)');
  medGlow.addColorStop(0.55, 'rgba(130, 32, 48, 0.35)');
  medGlow.addColorStop(1, 'rgba(46, 6, 14, 0.68)');
  g.fillStyle = medGlow;
  g.beginPath(); g.arc(mx, my, mR, 0, Math.PI * 2); g.fill();

  strokeGold(() => g.arc(mx, my, mR, 0, Math.PI * 2), 8, my - mR, my + mR);
  strokeGold(() => g.arc(mx, my, mR - 20, 0, Math.PI * 2), 3, my - mR, my + mR);

  // Botanical gold wreath dots around the medallion perimeter
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rx = mx + Math.cos(a) * (mR - 10);
    const ry = my + Math.sin(a) * (mR - 10);
    g.save();
    g.translate(rx, ry);
    g.rotate(a);
    g.fillStyle = i % 3 === 0 ? '#fff2be' : '#eab850';
    g.beginPath(); g.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Clipped illustrated gold silhouette scene inside medallion
  g.save();
  g.beginPath(); g.arc(mx, my, mR - 24, 0, Math.PI * 2); g.clip();
  // Horizon hill curve & castle spires in back
  g.fillStyle = 'rgba(244, 202, 100, 0.22)';
  g.beginPath();
  g.moveTo(mx - 230, my + 80);
  g.quadraticCurveTo(mx, my - 65, mx + 230, my + 80);
  g.lineTo(mx + 230, my + 240);
  g.lineTo(mx - 230, my + 240);
  g.closePath(); g.fill();
  // Distant castle spire silhouette
  g.fillStyle = '#cf943b';
  g.fillRect(mx - 42, my - 115, 84, 72);
  g.fillRect(mx - 64, my - 135, 24, 92);
  g.fillRect(mx + 40, my - 135, 24, 92);
  g.beginPath();
  g.moveTo(mx - 66, my - 135); g.lineTo(mx - 52, my - 172); g.lineTo(mx - 38, my - 135);
  g.moveTo(mx + 38, my - 135); g.lineTo(mx + 52, my - 172); g.lineTo(mx + 66, my - 135);
  g.moveTo(mx - 22, my - 115); g.lineTo(mx, my - 160); g.lineTo(mx + 22, my - 115);
  g.fill();

  // Twinkling embossed stars inside medallion sky
  for (const [sx, sy, sr] of [[-128, -108, 12], [-86, -152, 8], [94, -148, 10], [134, -96, 13], [-152, -26, 7], [150, -32, 8]]) {
    g.fillStyle = '#fff5ce';
    drawStar(mx + sx, my + sy, sr, 8, 0.30);
    g.fill();
  }

  // Grand embossed golden Christmas Tree front & center inside medallion
  g.fillStyle = goldGrad(my - 95, my + 145);
  const tiers = [
    [mx, my - 72, mx - 62, my + 12, mx + 62, my + 12],
    [mx, my - 22, mx - 84, my + 74, mx + 84, my + 74],
    [mx, my + 32, mx - 104, my + 136, mx + 104, my + 136],
  ];
  for (const [ax, ay, bx, by, cx, cy] of tiers) {
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.fill();
  }
  g.fillRect(mx - 18, my + 136, 36, 36);
  // Crown star
  g.fillStyle = '#fff7d4';
  drawStar(mx, my - 92, 28, 5, 0.42);
  g.fill();
  g.restore();

  // Bottom emerald holly + ruby berry clasp & gold scroll flourish
  const hy = 1138;
  strokeGold(() => {
    g.moveTo(mx - 220, hy);
    g.quadraticCurveTo(mx - 120, hy - 34, mx - 64, hy + 8);
    g.moveTo(mx + 220, hy);
    g.quadraticCurveTo(mx + 120, hy - 34, mx + 64, hy + 8);
  }, 4, hy - 40, hy + 40);
  for (const [dx, rot] of [[-58, -0.32], [58, 0.32], [-96, 0.14], [96, -0.14]]) {
    g.fillStyle = '#2e6844';
    g.strokeStyle = '#e5be63';
    g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(mx + dx, hy + 6, 42, 19, rot, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  for (const [bx, by, br] of [[mx, hy - 2, 15], [mx - 17, hy + 14, 13], [mx + 17, hy + 14, 13]]) {
    g.fillStyle = '#e83e54';
    g.strokeStyle = '#ffd982';
    g.lineWidth = 2;
    g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Gilded champagne-gold page edge texture so closed & open page stacks gleam like an heirloom gift book
function makeGildedPageEdgesTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, '#ead08a');
  bg.addColorStop(0.5, '#d5af57');
  bg.addColorStop(1, '#e7c676');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    g.fillStyle = y % 6 === 0 ? 'rgba(255, 248, 214, 0.36)' : 'rgba(136, 98, 34, 0.22)';
    g.fillRect(0, y, 256, 1.5);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}

// Crisp warm-kraft postcard back canvas for face-down rabbit cards ("裏向きに倒れていて、近づいたら立って初めて顔を出す!")
function makePostcardBackCanvas(variant = 1) {
  const W = 256, H = 320;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#f2e4ca');
  gr.addColorStop(1, '#e2cba6');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // Subtle rounded dashed postcard frame
  g.strokeStyle = 'rgba(156, 98, 66, 0.42)';
  g.lineWidth = 4;
  g.setLineDash([10, 7]);
  g.strokeRect(18, 18, W - 36, H - 36);
  g.setLineDash([]);
  // Small festive wax/postage seal in corner
  g.fillStyle = variant % 2 ? '#b84654' : '#4a7662';
  g.beginPath(); g.roundRect(W - 68, 30, 36, 44, 5); g.fill();
  g.strokeStyle = '#f8e8c8';
  g.lineWidth = 2;
  g.strokeRect(W - 63, 35, 26, 34);
  // Delicate 8-point holiday star motif in center
  g.fillStyle = 'rgba(182, 128, 74, 0.42)';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const rr = i % 2 === 0 ? 34 : 13;
    const x = W * 0.5 + Math.cos(a) * rr, y = H * 0.52 + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  return c;
}

// Crisp 4-point storybook sparkle texture (visible on both morning snow & starry night)
function makeSparkleStarTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2;
  const glow = g.createRadialGradient(cx, cy, 4, cx, cy, 58);
  glow.addColorStop(0, 'rgba(255, 244, 190, 0.85)');
  glow.addColorStop(0.42, 'rgba(246, 194, 72, 0.42)');
  glow.addColorStop(1, 'rgba(246, 194, 72, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, S, S);

  const traceFourPoint = (rx, ry) => {
    g.beginPath();
    g.moveTo(cx, cy - rx);
    g.quadraticCurveTo(cx + ry, cy - ry, cx + rx, cy);
    g.quadraticCurveTo(cx + ry, cy + ry, cx, cy + rx);
    g.quadraticCurveTo(cx - ry, cy + ry, cx - rx, cy);
    g.quadraticCurveTo(cx - ry, cy - ry, cx, cy - rx);
    g.closePath();
  };
  traceFourPoint(52, 11);
  g.fillStyle = '#ffe588';
  g.fill();
  g.strokeStyle = 'rgba(184, 115, 20, 0.65)';
  g.lineWidth = 3;
  g.stroke();

  traceFourPoint(34, 6);
  g.fillStyle = '#fffef2';
  g.fill();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeWarmHaloTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 224, 128, 0.92)');
  grad.addColorStop(0.45, 'rgba(255, 196, 86, 0.42)');
  grad.addColorStop(1, 'rgba(255, 184, 72, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Procedural warm walnut table texture
function makeTableTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#473026';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    g.fillStyle = i % 2 === 0 ? 'rgba(26,14,10,0.22)' : 'rgba(120,82,58,0.12)';
    g.fillRect(0, y, 512, 2 + (i % 4));
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// Hand-printed REAL Usapon Village map (directly from layout.js!) painted onto one cotton-paper spread!
function makePrintedGroundTexture(P2, paperSheet, roadPts, riverPts) {
  const W = 1536, H = Math.round((1536 * BOOK_D) / BOOK_W);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const toX = (x) => ((x + HALF_W) / BOOK_W) * W;
  const toY = (z) => ((z + BOOK_D / 2) / BOOK_D) * H;
  const pxPerUnit = W / BOOK_W;
  const r = P2.rng(202612);

  // Soft snow-cream paper base (matches the warm parchment tone of the in-game map!)
  g.fillStyle = '#f3efe6';
  g.fillRect(0, 0, W, H);

  // Subtle snowy-meadow watercolor tint south of the castle hillside (like makeMap in game.js!)
  const hillLineY = toY(toBookZ(MAP_COURT.z - 5));
  const hillGrad = g.createLinearGradient(0, 0, 0, hillLineY + 70);
  hillGrad.addColorStop(0, 'rgba(202, 212, 232, 0.34)');
  hillGrad.addColorStop(1, 'rgba(243, 239, 230, 0)');
  g.fillStyle = hillGrad;
  g.fillRect(0, 0, W, hillLineY + 70);

  // Subtle watercolor snow washes (cool pale lavender-blue & soft cream drifts)
  for (let i = 0; i < 42; i++) {
    const cx = r() * W, cy = r() * H;
    const rad = (90 + r() * 190);
    const grad = g.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
    const cool = i % 3 !== 0;
    grad.addColorStop(0, cool ? 'rgba(196, 208, 232, 0.22)' : 'rgba(235, 224, 210, 0.18)');
    grad.addColorStop(0.75, cool ? 'rgba(182, 198, 224, 0.12)' : 'rgba(224, 212, 198, 0.08)');
    grad.addColorStop(1, 'rgba(243, 239, 230, 0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
  }

  // Real Usapon Village curving river directly from layout.js (riverZ & riverWidth)!
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const strokePoly = (pts, width, color) => {
    g.strokeStyle = color;
    g.lineWidth = width * pxPerUnit;
    g.beginPath();
    pts.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
    g.stroke();
  };
  strokePoly(riverPts, 7.6, '#d9e3ec'); // snowy stone bank lip
  strokePoly(riverPts, 6.0, '#78a5b5'); // in-game river teal-blue
  strokePoly(riverPts, 4.1, '#8fb9c9'); // lighter winter current
  // Gentle white water ripples + waterwheel foam near mill
  g.strokeStyle = 'rgba(245, 250, 255, 0.52)';
  g.lineWidth = 1.8;
  for (let i = 0; i < riverPts.length - 1; i += 2) {
    const [x, z] = riverPts[i];
    const [nx, nz] = riverPts[i + 1];
    const mx = toX((x + nx) * 0.5), my = toY((z + nz) * 0.5);
    g.beginPath(); g.moveTo(mx - 10, my); g.lineTo(mx + 10, my + 2); g.stroke();
  }
  g.restore();

  // ALL real village squares (Tree Plaza outline, Castle Court, etc.) directly from layout.js!
  g.save();
  for (const sq of MAP_SQUARES) {
    g.beginPath();
    if (sq.outline) {
      sq.outline.forEach(([vx, vz], i) => {
        const sx = toX(toBookX(vx)), sy = toY(toBookZ(vz));
        if (i === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
      });
      g.closePath();
    } else {
      g.ellipse(
        toX(toBookX(sq.x)), toY(toBookZ(sq.z)),
        sq.rx * MAP_SX * pxPerUnit, sq.rz * MAP_SZ * pxPerUnit,
        0, 0, Math.PI * 2
      );
    }
    g.fillStyle = '#e5d4be';
    g.fill();
    g.strokeStyle = 'rgba(255, 252, 246, 0.85)';
    g.lineWidth = 5;
    g.stroke();
  }
  // Concentric cobblestone rings inside Tree Plaza
  const tpx = toX(toBookX(MAP_TREE_SQUARE.x)), tpy = toY(toBookZ(MAP_TREE_SQUARE.z));
  const tprx = MAP_TREE_SQUARE.rx * MAP_SX * pxPerUnit, tpry = MAP_TREE_SQUARE.rz * MAP_SZ * pxPerUnit;
  g.strokeStyle = 'rgba(132, 98, 72, 0.25)';
  g.lineWidth = 1.5;
  for (let ring = 1; ring <= 3; ring++) {
    const k = ring / 3.4;
    g.beginPath(); g.ellipse(tpx, tpy, tprx * k, tpry * k, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();

  // ALL real Usapon Village cobblestone paths directly from layout.js!
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const p of MAP_PATHS) {
    const bPts = p.points.map(([vx, vz]) => [toBookX(vx), toBookZ(vz)]);
    const w = Math.max(2.2, p.width * 0.96);
    strokePoly(bPts, w + 1.3, 'rgba(255, 252, 246, 0.80)');
    strokePoly(bPts, w, '#d8be9e');
    strokePoly(bPts, w * 0.78, '#e3ceb2');
  }

  // Stamp crisp cobblestones along Piyo & Santa's story walk route!
  for (let i = 0; i < roadPts.length - 1; i++) {
    const [x0, z0] = roadPts[i], [x1, z1] = roadPts[i + 1];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.round(seg / 0.95));
    const ang = Math.atan2(z1 - z0, x1 - x0);
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const cx = lerp(x0, x1, u), cz = lerp(z0, z1, u);
      for (const side of [-1.05, 0, 1.05]) {
        const ox = cx - Math.sin(ang) * (side + (r() - 0.5) * 0.35);
        const oz = cz + Math.cos(ang) * (side + (r() - 0.5) * 0.35);
        g.save();
        g.translate(toX(ox), toY(oz));
        g.rotate(ang + (r() - 0.5) * 0.25);
        g.fillStyle = r() > 0.5 ? 'rgba(196, 165, 134, 0.44)' : 'rgba(244, 232, 214, 0.48)';
        g.strokeStyle = 'rgba(130, 96, 74, 0.22)';
        g.lineWidth = 1;
        g.beginPath();
        g.roundRect(-4.5, -3, 9, 6, 2);
        g.fill(); g.stroke();
        g.restore();
      }
    }
  }

  // Vintage storybook map calligraphy labels (matching makeMap() in game.js!)
  g.font = '700 18px "Hiragino Maru Gothic ProN", "Rounded Mplus 1c", sans-serif';
  g.fillStyle = 'rgba(105, 77, 67, 0.45)';
  g.textAlign = 'center';
  const mapLabel = (txt, vx, vz) => g.fillText(txt, toX(toBookX(vx)), toY(toBookZ(vz)));
  mapLabel('北門', -8, -40.5);
  mapLabel('水車', -11.5, -57.2);
  mapLabel('ツリー広場', -8, -63.5);
  mapLabel('商店街', 28, -81.5);
  mapLabel('城門', 9.5, -118.5);
  mapLabel('うさぽん城', 18, -131.5);
  g.restore();

  // Soft center gutter crease shadow along x = 0 (makes it unmistakably an open picture book!)
  const gutX = toX(0);
  const gut = g.createLinearGradient(gutX - 38, 0, gutX + 38, 0);
  gut.addColorStop(0, 'rgba(92, 68, 56, 0)');
  gut.addColorStop(0.45, 'rgba(92, 68, 56, 0.14)');
  gut.addColorStop(0.5, 'rgba(66, 46, 38, 0.26)');
  gut.addColorStop(0.55, 'rgba(92, 68, 56, 0.12)');
  gut.addColorStop(1, 'rgba(92, 68, 56, 0)');
  g.fillStyle = gut;
  g.fillRect(gutX - 38, 0, 76, H);

  // Thin unprinted cream paper border margin around the whole spread
  g.strokeStyle = 'rgba(182, 164, 144, 0.35)';
  g.lineWidth = 4;
  g.strokeRect(18, 18, W - 36, H - 36);

  // Multiply subtle paper fiber sheet over the entire printed page
  if (paperSheet) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.42;
    const pat = g.createPattern(paperSheet, 'repeat');
    if (pat) {
      g.fillStyle = pat;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Build cumulative arc-length polyline helper for smooth constant-speed walking
function makePolylineSampler(pts) {
  const cum = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cum.push(total);
  }
  function atDist(d) {
    const clamped = Math.max(0, Math.min(total, d));
    let lo = 0, hi = cum.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= clamped) lo = mid; else hi = mid;
    }
    const segLen = Math.max(1e-5, cum[hi] - cum[lo]);
    const u = (clamped - cum[lo]) / segLen;
    const x = lerp(pts[lo][0], pts[hi][0], u);
    const z = lerp(pts[lo][1], pts[hi][1], u);
    const dx = pts[hi][0] - pts[lo][0];
    const dz = pts[hi][1] - pts[lo][1];
    return { x, z, yaw: Math.atan2(dx, dz), dist: clamped };
  }
  function nearestDist(tx, tz) {
    let bestD = 0, bestSq = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const sq = (pts[i][0] - tx) ** 2 + (pts[i][1] - tz) ** 2;
      if (sq < bestSq) { bestSq = sq; bestD = cum[i]; }
    }
    return bestD;
  }
    const distTo = (tx, tz) => {
    let bestSq = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const dx = bx - ax, dz = bz - az;
      const denom = dx * dx + dz * dz;
      const t = denom > 1e-8 ? Math.max(0, Math.min(1, ((tx - ax) * dx + (tz - az) * dz) / denom)) : 0;
      const px = ax + t * dx, pz = az + t * dz;
      const sq = (tx - px) ** 2 + (tz - pz) ** 2;
      if (sq < bestSq) bestSq = sq;
    }
    return Math.sqrt(bestSq);
  };
  // First arc distance (>= minD) at which the route passes within `r` of (tx, tz); -1 if it never does.
  const firstPassWithin = (tx, tz, r, minD) => {
    for (let i = 0; i < pts.length; i++) {
      if (cum[i] >= minD && Math.hypot(pts[i][0] - tx, pts[i][1] - tz) <= r) return cum[i];
    }
    return -1;
  };
  return { total, atDist, nearestDist, distTo, firstPassWithin };
}

export function createEndingBook({ onStateChange = null } = {}) {
  const sfx = createPaperSfx();

  // State
  let bookOpen = false;
  let thanksOpen = false;
  let closing = false;
  let paused = false;
  let rafId = 0;
  let lastFrameMs = 0;

  // Timeline clock: continuous `stage` (-1 = cover/open, 0..8 = stops, 9 = closing) + `localT` (0..1)
  let stage = -1;
  let localT = 0;
  let worldElapsed = 0;
  let inspectFrozen = false;
  let finaleFanfarePlayed = false;
  let bookPassNow = -1;

  // User camera tilt drag
  let tiltYaw = 0, tiltPitch = 0, targetTiltYaw = 0, targetTiltPitch = 0;
  let dragging = false, dragStartX = 0, dragStartY = 0, dragStartYaw = 0, dragStartPitch = 0;
  let swipeStartX = 0, swipeStartY = 0;

  let onBookDone = null;
  let onThanksReturn = null;
  let onThanksReplay = null;
  let onThanksGift = null;

  // Lazy-loaded modules & assets
  let depsPromise = null;
  let deps = null; // { P2, P3, PM, assets, images: Map, sparrowGLB }
  let sparrowReady = false;
  let chirpPlayedForVisit = false;
  let sparklePlayedForVisit = false;

  // Three.js scene objects (lazy-initialized on first open())
  let built = false;
  let renderer = null;
  let scene = null;
  let camera = null;
  let post = null;
  let lights = null;
  let paper = null;
  let bookRig = null; // { root, coverPivot, spine, pageSurface, closeSparkles, setOpenAmount }
  let roadSampler = null;
  let stopArcDists = [];
  let piyoDoll = null;
  let glowRouted = false;
  let santaDoll = null;
  let piyoHinge = null;
  let santaHinge = null;
  let charWasOpen = false;
  let popItems = []; // { h, x, z, triggerAt, phase, extra? }
  let glowTargets = [];
  let specialRig = {
    sparrowRoot: null,
    sparrowPivot: null,
    sparrowAnchor: null,
    sparrowModel: null,
    chirpBubble: null,
    bellPivot: null,
    smokePuffs: [],
    finaleTreeStar: null,
    finaleSantas: [],
    cutoutSparkles: [],
    snowParticles: null,
    stars: null,
    plazaLight: null,
    sparrowLight: null,
    lanternShopLight: null,
    travelLight: null,
    waterwheelPivot: null,
    wand: null,
  };

  // DOM elements
  let domReady = false;
  let overlay = null, canvas = null, dotsWrap = null, dotEls = [];
  let prevBtn = null, playBtn = null, nextBtn = null, skipBtn = null;
  let loadingEl = null;
  let thanksOverlay = null, thanksReturnBtn = null, thanksReplayBtn = null, thanksGiftBtn = null, thanksGiftNote = null;

  function notify() { onStateChange?.(); }

  function ensureDOM() {
    if (domReady) return;
    domReady = true;

    overlay = document.createElement('div');
    overlay.className = 'eb-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', TEXT.dialogLabel);
    overlay.hidden = true;

    canvas = document.createElement('canvas');
    canvas.className = 'eb-canvas';
    overlay.append(canvas);

    loadingEl = document.createElement('div');
    loadingEl.style.cssText =
      'position:absolute;inset:0;display:none;place-items:center;pointer-events:none;z-index:3;font-size:15px;font-weight:800;color:#fff3e5;text-shadow:0 2px 10px rgba(0,0,0,.55)';
    loadingEl.textContent = TEXT.loadingBook;
    loadingEl.hidden = true;
    overlay.append(loadingEl);

    const topBar = document.createElement('div');
    topBar.className = 'eb-top';
    const progress = document.createElement('div');
    progress.className = 'eb-progress';
    dotsWrap = document.createElement('div');
    dotsWrap.className = 'eb-dots';
    dotEls = STOPS.map(() => {
      const d = document.createElement('span');
      d.className = 'eb-dot';
      dotsWrap.append(d);
      return d;
    });
    progress.append(dotsWrap);

    skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'eb-skip';
    skipBtn.textContent = TEXT.skip;
    skipBtn.addEventListener('click', () => finishBook(true));

    topBar.append(progress, skipBtn);
    overlay.append(topBar);

    const bottom = document.createElement('div');
    bottom.className = 'eb-bottom';

    const controls = document.createElement('div');
    controls.className = 'eb-controls';
    prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'eb-ctrl';
    prevBtn.textContent = TEXT.prev;
    prevBtn.setAttribute('aria-label', TEXT.prevAria);
    prevBtn.addEventListener('click', () => stepStop(-1));

    playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'eb-ctrl eb-play';
    playBtn.textContent = TEXT.pause;
    playBtn.setAttribute('aria-label', TEXT.pauseAria);
    playBtn.addEventListener('click', () => {
      inspectFrozen = false;
      paused = !paused;
      syncUI();
    });

    nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'eb-ctrl';
    nextBtn.textContent = TEXT.next;
    nextBtn.setAttribute('aria-label', TEXT.nextAria);
    nextBtn.addEventListener('click', () => stepStop(1));

    controls.append(prevBtn, playBtn, nextBtn);
    bottom.append(controls);
    overlay.append(bottom);
    document.body.append(overlay);

    // Pointer tilt & touch swipe on canvas
    canvas.addEventListener('pointerdown', (e) => {
      if (!bookOpen) return;
      dragging = true;
      dragStartX = swipeStartX = e.clientX;
      dragStartY = swipeStartY = e.clientY;
      dragStartYaw = targetTiltYaw;
      dragStartPitch = targetTiltPitch;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      targetTiltYaw = Math.max(-0.42, Math.min(0.42, dragStartYaw - dx * 0.0028));
      targetTiltPitch = Math.max(-0.18, Math.min(0.22, dragStartPitch + dy * 0.0022));
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      const sdx = e.clientX - swipeStartX;
      const sdy = e.clientY - swipeStartY;
      if (e.pointerType === 'touch' && Math.abs(sdx) > 58 && Math.abs(sdx) > Math.abs(sdy) * 1.4) {
        stepStop(sdx < 0 ? 1 : -1);
      }
      if (!inspectFrozen) {
        targetTiltYaw = 0;
        targetTiltPitch = 0;
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Keyboard shortcuts while book is open
    window.addEventListener('keydown', (e) => {
      if (!bookOpen) return;
      if (e.code === 'ArrowRight') { e.preventDefault(); stepStop(1); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); stepStop(-1); }
      else if (e.code === 'Space') { e.preventDefault(); inspectFrozen = false; paused = !paused; syncUI(); }
      else if (e.code === 'Escape') { e.preventDefault(); finishBook(true); }
    });
    window.addEventListener('resize', () => { if (bookOpen) resizeRenderer(); });

    // Thank-You screen DOM (matching ending-book.css)
    thanksOverlay = document.createElement('div');
    thanksOverlay.className = 'eb-thanks';
    thanksOverlay.setAttribute('role', 'dialog');
    thanksOverlay.setAttribute('aria-modal', 'true');
    thanksOverlay.hidden = true;

    const flakes = document.createElement('div');
    flakes.className = 'eb-thanks-flakes';
    flakes.setAttribute('aria-hidden', 'true');
    const glyphs = ['✦', '★', '❄', '•', '✧'];
    for (let i = 0; i < 24; i++) {
      const f = document.createElement('span');
      f.className = 'eb-flake' + (i % 2 ? ' is-snow' : '');
      f.textContent = glyphs[i % glyphs.length];
      f.style.left = `${(i * 4.3 + (i % 3) * 2.1) % 98}%`;
      f.style.fontSize = `${12 + (i % 4) * 5}px`;
      f.style.setProperty('--dur', `${7 + (i % 5) * 1.8}s`);
      f.style.setProperty('--delay', `${-(i * 0.7)}s`);
      f.style.setProperty('--drift', `${(i % 2 ? 1 : -1) * (18 + (i % 4) * 12)}px`);
      f.style.setProperty('--sc', `${0.75 + (i % 3) * 0.25}`);
      flakes.append(f);
    }

    const card = document.createElement('div');
    card.className = 'eb-thanks-card';
    card.innerHTML =
      '<svg class="eb-thanks-emblem" viewBox="0 0 112 82" aria-hidden="true">' +
      '<ellipse cx="38" cy="52" rx="16" ry="7" fill="#3f7651" transform="rotate(-14 38 52)"/>' +
      '<ellipse cx="74" cy="52" rx="16" ry="7" fill="#3f7651" transform="rotate(14 74 52)"/>' +
      '<circle cx="56" cy="48" r="18" fill="#f7cf54" stroke="#4f3138" stroke-width="2.5"/>' +
      '<path d="M40 37 C44 21, 68 21, 72 37 Z" fill="#d43f4f" stroke="#4f3138" stroke-width="2.2"/>' +
      '<rect x="38" y="34" width="36" height="6" rx="3" fill="#fffaf0" stroke="#4f3138" stroke-width="1.8"/>' +
      '<circle cx="56" cy="21" r="4.5" fill="#fffaf0" stroke="#4f3138" stroke-width="1.8"/>' +
      '<circle cx="50" cy="47" r="2.2" fill="#4f3138"/><circle cx="62" cy="47" r="2.2" fill="#4f3138"/>' +
      '<polygon points="56,50 52,55 60,55" fill="#e67a2e"/>' +
      '<path d="M56 3 L58.4 9.2 L65 9.6 L59.8 13.6 L61.5 20 L56 16.2 L50.5 20 L52.2 13.6 L47 9.6 L53.6 9.2 Z" fill="#ffd878"/>' +
      '</svg>';

    const thTitle = document.createElement('h2');
    thTitle.className = 'eb-thanks-title';
    thTitle.textContent = TEXT.thanksTitle;

    const thBody = document.createElement('p');
    thBody.className = 'eb-thanks-body';
    thBody.textContent = TEXT.thanksBody;

    const actions = document.createElement('div');
    actions.className = 'eb-thanks-actions';
    thanksReturnBtn = document.createElement('button');
    thanksReturnBtn.type = 'button';
    thanksReturnBtn.className = 'eb-thanks-btn is-primary';
    thanksReturnBtn.textContent = TEXT.thanksReturn;
    thanksReturnBtn.addEventListener('click', () => {
      const fn = onThanksReturn;
      closeThanks();
      fn?.();
    });

    thanksReplayBtn = document.createElement('button');
    thanksReplayBtn.type = 'button';
    thanksReplayBtn.className = 'eb-thanks-btn is-secondary';
    thanksReplayBtn.textContent = TEXT.thanksReplay;
    thanksReplayBtn.addEventListener('click', () => {
      const fn = onThanksReplay;
      closeThanks();
      fn?.();
    });

    thanksGiftNote = document.createElement('p');
    thanksGiftNote.className = 'eb-thanks-gift-note';
    thanksGiftNote.textContent = TEXT.thanksGiftNote;
    thanksGiftNote.hidden = true;

    thanksGiftBtn = document.createElement('button');
    thanksGiftBtn.type = 'button';
    thanksGiftBtn.className = 'eb-thanks-btn is-gift';
    thanksGiftBtn.textContent = TEXT.thanksGift;
    thanksGiftBtn.hidden = true;
    thanksGiftBtn.addEventListener('click', () => {
      const fn = onThanksGift;
      closeThanks();
      fn?.();
    });

    actions.append(thanksGiftBtn, thanksReturnBtn, thanksReplayBtn);
    card.append(thTitle, thBody, thanksGiftNote, actions);
    thanksOverlay.append(flakes, card);
    document.body.append(thanksOverlay);
  }

  function loadImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = new URL(url, import.meta.url).href;
    });
  }

  function loadGlb(url) {
    return new GLTFLoader()
      .loadAsync(new URL(url, import.meta.url).href)
      .then((gltf) => gltf.scene)
      .catch(() => null);
  }

  function preload() {
    if (depsPromise) return depsPromise;
    depsPromise = (async () => {
      const [
        P2, P3, PM, assets, props,
        sparrowRes, gateRes, castleRes, firRes, lampRes, signRes, broomRes,
        piyoImg, santaImg,
        ...imgs
      ] = await Promise.all([
        import('./papercraft/paperkit-2d.js'),
        import('./papercraft/paperkit-3d.js'),
        import('./papercraft/paper-motion.js'),
        import('./ending-papercraft-assets.js'),
        import('./ending-village-props.js'),
        loadGlb('./assets/sparrow-plush.glb'),
        loadGlb('./assets/gate.glb'),
        loadGlb('./assets/castle.glb'),
        loadGlb('./assets/fir.glb'),
        loadGlb('./assets/lamp.glb'),
        loadGlb('./assets/chalk-sign.glb'),
        loadGlb('./assets/christmas-broom.glb'),
        loadImage('./assets/ending/piyo.png'),
        loadImage('./assets/ending/strawberry-santa.png'),
        ...STOPS.map((s) => (s.img ? loadImage(s.img) : Promise.resolve(null))),
      ]);
      const images = new Map();
      STOPS.forEach((s, idx) => { if (s.img && imgs[idx]) images.set(s.id, imgs[idx]); });
      deps = {
        P2, P3, PM, assets, props, images,
        piyoImg, santaImg,
        glbs: {
          sparrow: sparrowRes,
          gate: gateRes,
          castle: castleRes,
          fir: firRes,
          lamp: lampRes,
          sign: signRes,
          broom: broomRes,
        },
      };
      sparrowReady = true;
      return deps;
    })();
    return depsPromise;
  }

  function buildScene() {
    if (built || !deps) return;
    built = true;
    const { P2, P3, assets, props, images, piyoImg, santaImg, glbs } = deps;
    const sparrowGLB = glbs.sparrow;
    const isMobile = window.innerWidth < 600 || matchMedia('(pointer: coarse)').matches;

    renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.BasicShadowMap; // patched to PCSS by enableSoftShadows
    renderer.outputColorSpace = T.SRGBColorSpace;

    scene = new T.Scene();
    scene.background = new T.Color(0x3a2f44);

    // Macro pop-up lens (28 deg vertical FOV like xikhar/papercraft!)
    camera = new T.PerspectiveCamera(28, 16 / 9, 2, 420);

    // Shared fibrous paper textures (1 unit = 1 cm)
    paper = P3.paperTextures(renderer, {
      color: '#f5efe3',
      seed: 19,
      size: 512,
      unitsPerTile: 8,
      normalStrength: 2.2,
      fibres: 1.0,
      mottle: 0.045,
    });

    // Lights + contact-hardening PCSS soft shadows
    lights = P3.paperLights(scene, {
      key: '#ffe4be',
      keyIntensity: 2.85,
      keyDir: [-0.78, 0.96, 0.56],
      fill: '#dce6ff',
      fillIntensity: 0.92,
      fillDir: [0.45, 0.52, 1.0],
      sky: '#fff5e4',
      ground: '#9aa6c6',
      skyIntensity: 0.56,
      target: new T.Vector3(0, 0, 0),
      shadowExtent: 42,
      mapSize: isMobile ? 1024 : 2048,
      distance: 110,
    });
    P3.enableSoftShadows(lights.key, {
      softness: 0.24,
      maxPenumbra: 1.25,
      minPenumbra: 0.03,
      sheet: 0.28,
      blockerSamples: isMobile ? 8 : 14,
      filterSamples: isMobile ? 12 : 20,
    });

    // Warm festive practical lights positioned at Tree Plaza, Sparrow window, Lantern Shop & moving hero pair!
    const plazaLight = new T.PointLight(0xffcb72, 0, 62, 1.15);
    plazaLight.position.set(STOPS[8].house[0], 10.5, STOPS[8].house[1] + 2.5);
    scene.add(plazaLight);
    specialRig.plazaLight = plazaLight;

    const sparrowLight = new T.PointLight(0xffd282, 0, 26, 1.25);
    sparrowLight.position.set(STOPS[7].house[0], 4.2, STOPS[7].house[1] + 4.8);
    scene.add(sparrowLight);
    specialRig.sparrowLight = sparrowLight;

    const lanternShopLight = new T.PointLight(0xffbe64, 0, 28, 1.25);
    lanternShopLight.position.set(STOPS[4].house[0], 4.0, STOPS[4].house[1] + 3.6);
    scene.add(lanternShopLight);
    specialRig.lanternShopLight = lanternShopLight;

    const travelLight = new T.PointLight(0xffd592, 0, 24, 1.3);
    travelLight.position.set(STOPS[0].road[0], 4.2, STOPS[0].road[1]);
    scene.add(travelLight);
    specialRig.travelLight = travelLight;

    // Tilt-shift macro lens post-processing (DOF blur + contact AO + silhouette depth line + ACES grade)
    post = new P3.PaperPost(renderer, scene, camera, {
      taps: isMobile ? 20 : 32,
      focusBand: 0.30,
      ramp: 0.34,
      maxBlur: 17,
      nearGain: 1.55,
      farGain: 1.05,
      depthWeight: 0.82,
      falloff: 0.10,
      falloffTint: 0.06,
      ao: isMobile ? 0.65 : 1.05,
      aoRadius: 1.8,
      aoBias: 0.10,
      aoTint: '#4b5882',
      edgeLine: 0.26,
      edgeLineColor: '#b9a391',
      edgeLinePx: 1.05,
      exposure: 0.92,
      tint: [1.02, 0.99, 0.98],
      saturation: 0.96,
      contrast: 1.14,
      greenDesat: 0.18,
      shadowTint: '#2c3658',
      shadowLift: 0.028,
      haze: '#dce4f4',
      hazeStart: 42,
      hazeEnd: 135,
      hazeAmount: 0.20,
      vignette: 0.06,
      vignetteColor: '#1e1628',
      grain: 0.012,
      chroma: 0.4,
      sharpen: isMobile ? 0.15 : 0.28,
    });

    // Build REAL Usapon Village collision-free piecewise route!
    // Built leg-by-leg so stopArcDists[0..8] is exact even though Tree Plaza is visited at start & finale!
    const vLegs = [
      [[0.0, -39.5], [0.0, -42.5], [2.35, -47.0], [4.65, -50.6], [4.8, -54.0], [4.8, -60.0], [4.8, -65.8], [1.4, -66.4], [-1.4, -68.4], STOPS[0].vRoad],
      [[-1.4, -70.0], [1.8, -74.2], [3.6, -76.6], STOPS[1].vRoad],
      [[3.0, -74.0], [0.6, -69.8], [1.2, -66.2], [5.8, -65.8], [11.0, -65.8], [16.0, -66.6], [19.2, -67.8], STOPS[2].vRoad],
      [[23.4, -66.2], [28.2, -65.4], [33.6, -67.2], [37.2, -70.8], [37.2, -76.8], [33.6, -79.6], [29.0, -79.2], STOPS[3].vRoad],
      [[27.2, -79.0], [32.4, -79.6], [33.6, -82.8], STOPS[4].vRoad],
      [[33.4, -82.4], [32.2, -79.2], [25.6, -78.4], [20.6, -77.6], [18.2, -77.2], [16.0, -81.8], [14.2, -84.8], [12.4, -85.2], [8.8, -83.6], [4.6, -83.2], [1.4, -84.0], STOPS[5].vRoad],
      [[-4.4, -87.2], [-5.0, -92.5], [-4.8, -98.5], [-2.6, -100.2], [1.8, -100.8], STOPS[6].vRoad],
      [[8.6, -104.8], [15.6, -106.4], [22.0, -106.0], [28.6, -106.4], [32.0, -106.8], STOPS[7].vRoad],
      [[30.8, -103.6], [30.0, -98.4], [26.8, -95.0], [20.8, -92.2], [15.6, -88.0], [12.6, -83.4], [9.6, -79.0], [8.4, -73.6], [7.6, -69.2], STOPS[8].vRoad],
    ];
    const allRoadPts = [];
    stopArcDists = [];
    let runningDist = 0;
    let prevLegEnd = null;
    for (let leg = 0; leg < vLegs.length; leg++) {
      const ctrl = (prevLegEnd ? [prevLegEnd, ...vLegs[leg]] : vLegs[leg]).map(([vx, vz]) => [toBookX(vx), toBookZ(vz)]);
      const curve = P2.pathLine(ctrl, { step: 0.75 });
      for (let i = leg === 0 ? 0 : 1; i < curve.pts.length; i++) {
        if (allRoadPts.length > 0) {
          const p0 = allRoadPts[allRoadPts.length - 1];
          runningDist += Math.hypot(curve.pts[i][0] - p0[0], curve.pts[i][1] - p0[1]);
        }
        allRoadPts.push(curve.pts[i]);
      }
      stopArcDists.push(runningDist);
      prevLegEnd = vLegs[leg][vLegs[leg].length - 1];
    }
    roadSampler = makePolylineSampler(allRoadPts);

    // Real river spline directly from layout.js riverZ(x)!
    const riverCtrl = [];
    for (let vx = MAP_BOUNDS.west - 18; vx <= MAP_BOUNDS.east + 18; vx += 6) {
      riverCtrl.push([toBookX(vx), toBookZ(mapRiverZ(vx))]);
    }
    const riverCurve = P2.pathLine(riverCtrl, { step: 1.5 });

    // Warm wooden table underneath the book
    const tableMat = P3.paperMaterial({
      map: makeTableTexture(),
      normalMap: paper.normalMap,
      normalScale: 0.15,
    });
    const table = new T.Mesh(new T.PlaneGeometry(360, 260), tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.y = -PAGE_H - COVER_T - 0.05;
    table.receiveShadow = true;
    scene.add(table);

    // Physical heirloom hardcover pop-up book container
    const bookRoot = new T.Group();
    scene.add(bookRoot);

    const clothMat = P3.paperMaterial({ color: '#7e1424', normalMap: paper.normalMap, normalScale: 0.38 });
    const frontCoverTex = makeCoverTexture();
    const frontCoverMat = new T.MeshStandardMaterial({
      map: frontCoverTex,
      normalMap: paper.normalMap,
      normalScale: new T.Vector2(0.28, 0.28),
      roughness: 0.44,
      metalness: 0.08,
    });
    const goldMat = new T.MeshStandardMaterial({
      color: 0xe5be63,
      metalness: 0.68,
      roughness: 0.30,
      emissive: new T.Color(0x3a2608),
      emissiveIntensity: 0.18,
    });
    const edgeMat = P3.paperMaterial({
      map: makeGildedPageEdgesTexture(),
      normalMap: paper.normalMap,
      normalScale: 0.18,
    });
    const endpaperMat = P3.paperMaterial({ color: '#f3e5cc', normalMap: paper.normalMap, normalScale: 0.25 });

    // Printed full spread ground texture
    const groundTex = makePrintedGroundTexture(P2, paper.sheet, allRoadPts, riverCurve.pts);
    const groundMat = P3.paperMaterial({
      map: groundTex,
      normalMap: paper.normalMap,
      normalScale: 0.34,
    });

    const addCornerGuards = (parentMesh, halfX, yPos, halfZ, corners) => {
      const len = 7.4, arm = 1.75, h = COVER_T + 0.22;
      for (const [sx, sz] of corners) {
        const corner = new T.Group();
        const legX = new T.Mesh(new T.BoxGeometry(len, h, arm), goldMat);
        legX.position.set(sx * (halfX - len * 0.5 + 0.15), yPos, sz * (halfZ - arm * 0.5 + 0.15));
        const legZ = new T.Mesh(new T.BoxGeometry(arm, h, len), goldMat);
        legZ.position.set(sx * (halfX - arm * 0.5 + 0.15), yPos, sz * (halfZ - len * 0.5 + 0.15));
        const boss = new T.Mesh(new T.CylinderGeometry(1.15, 1.3, h + 0.08, 12), goldMat);
        boss.position.set(sx * (halfX - 1.35), yPos, sz * (halfZ - 1.35));
        corner.add(legX, legZ, boss);
        parentMesh.add(corner);
      }
    };

    // Right half (back cover + gilded right page block)
    const cw = HALF_W + 2.2, cd = BOOK_D + 3.2;
    const backCover = new T.Mesh(new T.BoxGeometry(cw, COVER_T, cd), [
      clothMat, clothMat, endpaperMat, clothMat, clothMat, clothMat,
    ]);
    backCover.position.set(cw / 2 - 0.2, -PAGE_H - COVER_T / 2, 0);
    backCover.receiveShadow = true;
    backCover.castShadow = true;
    addCornerGuards(backCover, cw * 0.5, 0, cd * 0.5, [[1, -1], [1, 1]]);
    bookRoot.add(backCover);

    const rightBlock = new T.Mesh(new T.BoxGeometry(HALF_W, PAGE_H, BOOK_D), edgeMat);
    rightBlock.position.set(HALF_W / 2, -PAGE_H / 2, 0);
    rightBlock.receiveShadow = true;
    rightBlock.castShadow = true;
    bookRoot.add(rightBlock);

    // Left cover pivot (opens from 0 rad closed on right -> Math.PI open on left!)
    const leftPivot = new T.Group();
    leftPivot.position.set(0, -PAGE_H * 0.5, 0);
    bookRoot.add(leftPivot);

    const frontCover = new T.Mesh(new T.BoxGeometry(cw, COVER_T, cd), [
      clothMat, clothMat, frontCoverMat, endpaperMat, clothMat, clothMat,
    ]);
    frontCover.position.set(cw / 2 - 0.2, PAGE_H / 2 + COVER_T / 2, 0);
    frontCover.castShadow = true;
    frontCover.receiveShadow = true;
    // Sculpted 3D brass corner guards + raised gold inlay bezel on front cover!
    addCornerGuards(frontCover, cw * 0.5, 0.04, cd * 0.5, [[-1, -1], [1, -1], [-1, 1], [1, 1]]);
    const rimY = COVER_T * 0.5 + 0.05;
    const rimH = 0.09, rimW = 0.72;
    const barZ1 = new T.Mesh(new T.BoxGeometry(cw - 4.4, rimH, rimW), goldMat);
    barZ1.position.set(0, rimY, cd * 0.5 - 2.3);
    const barZ2 = barZ1.clone();
    barZ2.position.z = -cd * 0.5 + 2.3;
    const barX1 = new T.Mesh(new T.BoxGeometry(rimW, rimH, cd - 4.4), goldMat);
    barX1.position.set(cw * 0.5 - 2.3, rimY, 0);
    const barX2 = barX1.clone();
    barX2.position.x = -cw * 0.5 + 2.3;
    frontCover.add(barZ1, barZ2, barX1, barX2);
    leftPivot.add(frontCover);

    const leftBlock = new T.Mesh(new T.BoxGeometry(HALF_W, PAGE_H * 0.96, BOOK_D), edgeMat);
    leftBlock.position.set(HALF_W / 2, 0, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    leftPivot.add(leftBlock);

    // Rounded leather spine with 5 raised gold-ribbed bookbinding bands!
    const spine = new T.Mesh(new T.CylinderGeometry(1.92, 1.92, BOOK_D + 3.4, 16), clothMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -PAGE_H * 0.5, 0);
    spine.castShadow = true;
    for (const zOff of [-38, -19, 0, 19, 38]) {
      const band = new T.Mesh(new T.CylinderGeometry(2.08, 2.08, 2.1, 16), goldMat);
      band.position.y = zOff;
      spine.add(band);
    }
    bookRoot.add(spine);

    // Double silk bookmark ribbons (champagne-gold + deep crimson) peeking from the front edge
    const ribbonGold = new T.Mesh(
      new T.BoxGeometry(2.5, 0.14, 12.5),
      P3.paperMaterial({ color: '#e6be60', normalMap: paper.normalMap, normalScale: 0.2 })
    );
    ribbonGold.position.set(13.5, -PAGE_H - 0.05, BOOK_D / 2 + 3.6);
    ribbonGold.rotation.y = 0.16;
    ribbonGold.castShadow = true;
    const ribbonRed = new T.Mesh(
      new T.BoxGeometry(2.2, 0.13, 10.5),
      P3.paperMaterial({ color: '#b8293b', normalMap: paper.normalMap, normalScale: 0.2 })
    );
    ribbonRed.position.set(17.5, -PAGE_H - 0.06, BOOK_D / 2 + 3.0);
    ribbonRed.rotation.y = 0.06;
    ribbonRed.castShadow = true;
    bookRoot.add(ribbonGold, ribbonRed);

    // Full printed spread ground sheet (reveals once cover opens past ~34%)
    const groundSheet = new T.Mesh(new T.PlaneGeometry(BOOK_W, BOOK_D), groundMat);
    groundSheet.rotation.x = -Math.PI / 2;
    groundSheet.position.y = 0.02;
    groundSheet.receiveShadow = true;
    bookRoot.add(groundSheet);

    // Container for all pop-up diorama pieces on top of the open spread
    const worldGroup = new T.Group();
    worldGroup.position.y = 0.04;
    bookRoot.add(worldGroup);

    // Helper to stamp individual staggered light turn-on thresholds onto newly pushed glowTargets
    function tagGlows(fromIdx, { minOn = 0.72, maxOn = 1.95, stopIdx = -1, fixedOn = null } = {}) {
      for (let i = fromIdx; i < glowTargets.length; i++) {
        const g = glowTargets[i];
        const frac = (Math.sin(i * 19.37 + 3.1) * 0.5 + 0.5);
        g.userData.lightOnAt = fixedOn != null ? fixedOn : lerp(minOn, maxOn, frac);
        g.userData.lightPhase = (i * 1.73) % (Math.PI * 2);
        if (stopIdx >= 0) g.userData.stopIdx = stopIdx;
      }
    }

    // Helper to register any piece on a papercraft FlapSpring hinge classified by choreography kind!
    function addPopup(node, {
      x, z, yaw = 0, size = 0.45, rest = 0,
      flat = -Math.PI / 2 + 0.015,
      kind = 'town', stopIdx = -1, santaIdx = 0, stagger = null, openAt = 0,
    } = {}) {
      const h = P3.hinge(node, {
        at: new T.Vector3(x, 0, z),
        yaw,
        open: 0,
        size,
        flat,
        rest,
      });
      h.reset(0);
      if (kind === 'finale-santa') h.group.visible = false;
      worldGroup.add(h.group);
      const seed = x * 13.7 + z * 7.3;
      const autoStagger = stagger != null
        ? stagger
        : kind === 'town'
          ? clamp01((52 - z) / 104) * 0.92 + Math.abs(Math.sin(seed)) * 0.14
          : kind === 'walk'
            ? 0.02
            : Math.abs(Math.sin(seed)) * 0.18;
      const item = { h, x, z, kind, stopIdx, santaIdx, stagger: autoStagger, wasOpen: false, seed, openAt };
      popItems.push(item);
      return item;
    }

    // Helper: turn Fumio's cute die-cut character PNG (piyo.png / strawberry-santa.png) into a crisp
    // thick papercraft standee with bouncy waddling hop-stride animation!
    function makeCharacterCutoutDoll(img, height, fallbackFn) {
      if (!img) return fallbackFn();
      const group = new T.Group();
      const body = new T.Group();
      const card = P3.imageCard(img, {
        height,
        paper,
        thickness: 0.12,
        back: 'kraft',
        edgeColor: '#fbf6ed',
        contact: 0.14,
        tooth: 0.18,
        alphaTest: 0.28,
        rim: 0.03,
        maxPx: 512,
      });
      body.add(card);
      group.add(body);
      return {
        group,
        body,
        stride(walked = 0, gait = 1) {
          const amp = clamp01(gait);
          const phase = walked * 5.2;
          const hop = Math.abs(Math.sin(phase));
          body.position.y = hop * 0.34 * amp;
          body.rotation.z = Math.sin(phase) * 0.11 * amp;
          body.rotation.x = Math.cos(phase * 2) * 0.05 * amp;
        },
      };
    }

    // 1. Build all 8 postcard houses (hero-house: pop up on approach), Fumio's 8 face-down rabbit cards
    //    (cutout: flip upright to reveal face on arrival with ✨ sparkles!), Tree Plaza Christmas Tree (town),
    //    and 8 finale Santas (finale-santa: hidden until Stage 8!)
    const propFactory = assets.createVillagePropFactories(paper, { glowTargets });
    const cutoutStarTex = makeSparkleStarTexture();
    const cutoutHaloTex = makeWarmHaloTexture();

    STOPS.forEach((stop, idx) => {
      if (stop.id !== 'finale') {
        const [hx, hz, hyaw] = stop.house;
        const gBefore = glowTargets.length;
        const builtHouse = assets.createHousePiece(stop.id, paper, { seed: 100 + idx * 17, glowTargets });
        // Attach unmistakable 3D in-game signature accents FLUSH on front wall!
        props.attachHouseSignature3D(stop.id, builtHouse, glowTargets);
        tagGlows(gBefore, { fixedOn: Math.max(0.62, stop.mood - 0.18), stopIdx: idx });

        // Scale to 0.78 and hinge along the front wall crease so hero houses fold razor-flat on the snow!
        const halfD = (builtHouse.depth || 4.0) * 0.5 * HERO_SCALE;
        builtHouse.group.scale.setScalar(HERO_SCALE);
        builtHouse.group.position.z = -halfD;
        const houseMount = new T.Group();
        houseMount.add(builtHouse.group);
        houseMount.userData.follow = (p) => builtHouse.group.userData.follow?.(p);

        const hingeX = hx + Math.sin(hyaw) * halfD;
        const hingeZ = hz + Math.cos(hyaw) * halfD;
        addPopup(houseMount, {
          x: hingeX, z: hingeZ, yaw: hyaw,
          size: 0.60, rest: idx % 2 ? 0.02 : -0.02,
          kind: 'hero-house', stopIdx: idx, stagger: 0.02,
        });

        if (stop.id === 'bell' && builtHouse.bellPivot) specialRig.bellPivot = builtHouse.bellPivot;
        if (stop.id === 'firewood' && builtHouse.smokePuffs) specialRig.smokePuffs = builtHouse.smokePuffs;

        // Special Sparrow Plush window greeting rig on house 8 (すずめのいるお家)!
        if (stop.id === 'sparrow') {
          const anchor = builtHouse.sparrowAnchor || (() => {
            const g = new T.Group();
            g.position.set(0, 2.2, 2.8);
            builtHouse.group.add(g);
            return g;
          })();
          specialRig.sparrowAnchor = anchor;
          const pivot = new T.Group();
          pivot.position.set(0, 0, 0.25);
          anchor.add(pivot);
          specialRig.sparrowPivot = pivot;

          if (sparrowGLB) {
            const clone = sparrowGLB.clone();
            const box = new T.Box3().setFromObject(clone);
            const hSpan = Math.max(0.01, box.max.y - box.min.y);
            // Two plush sparrows side by side, like in the Sorakun illustration.
            const targetH = 2.25 / HERO_SCALE;
            const sc = targetH / hSpan;
            [[-0.95, 0.2, 1.0], [0.85, -0.3, 0.92]].forEach(([ox, ry, k], n) => {
              const bird = n === 0 ? clone : sparrowGLB.clone();
              bird.scale.setScalar(sc * k);
              bird.position.set(ox / HERO_SCALE, -box.min.y * sc * k, 0);
              bird.rotation.y = ry;
              bird.traverse((o) => {
                if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
              });
              pivot.add(bird);
            });
            specialRig.sparrowModel = clone;
          } else {
            const fb = assets.createPaperSparrowFallback(paper);
            fb.group.scale.setScalar(1 / HERO_SCALE);
            pivot.add(fb.group);
            specialRig.sparrowModel = fb.group;
          }
          pivot.scale.setScalar(0.001);

          // Crisp papercraft "ちゅん♪" speech bubble beside the sparrow
          const bubble = assets.createChirpBubbleCard(paper, TEXT.sparrowBubble);
          bubble.group.position.set(0.1, 3.3, 0.55);
          bubble.group.scale.setScalar(0.001);
          anchor.add(bubble.group);
          specialRig.chirpBubble = bubble.group;
        }

        // Fumio's rabbit cutout starts FACE-DOWN (+PI/2) showing postcard back, and flips up to reveal its face on arrival!
        const img = images.get(stop.id);
        if (img && stop.cutout) {
          const [cx, cz, cyaw] = stop.cutout;
          const cutH = stop.cutoutHeight || 5.0;
          const card = P3.imageCard(img, {
            height: cutH,
            paper,
            thickness: 0.11,
            back: makePostcardBackCanvas(idx + 1),
            contact: 0.22,
            tooth: 0.32,
            alphaTest: 0.32,
            rim: 0.04,
            maxPx: 512,
          });
          addPopup(card, {
            x: cx, z: cz, yaw: cyaw,
            size: 0.44, rest: -0.04, flat: Math.PI / 2 - 0.015,
            kind: 'cutout', stopIdx: idx, stagger: 0.04,
          });

          // ✨ Hero arrival sparkle burst + subtle golden rim halo
          const cutAspect = (img.naturalWidth || img.width || 1) / Math.max(1, img.naturalHeight || img.height || 1);
          const cutW = cutH * cutAspect;
          const spGroup = new T.Group();
          spGroup.position.set(cx, 0, cz);
          spGroup.rotation.y = cyaw;
          spGroup.visible = false;
          worldGroup.add(spGroup);

          const halo = new T.Sprite(new T.SpriteMaterial({
            map: cutoutHaloTex,
            color: 0xffe494,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }));
          halo.position.set(0, cutH * 0.52, -0.22);
          halo.scale.setScalar(cutH * 1.55);
          spGroup.add(halo);

          const starSpecs = [
            [-0.56, 0.36, 0.24, 0.88, -0.45, 0.55, false],
            [-0.50, 0.78, 0.28, 1.12, -0.35, 0.75, true],
            [-0.24, 1.06, 0.32, 0.96, -0.15, 0.85, true],
            [0.00, 1.16, 0.38, 1.18, 0.00, 0.95, true],
            [0.26, 1.05, 0.30, 0.92, 0.18, 0.82, true],
            [0.52, 0.76, 0.26, 1.10, 0.38, 0.72, false],
            [0.58, 0.34, 0.22, 0.82, 0.45, 0.50, false],
            [-0.38, 0.56, 0.36, 0.54, -0.28, 0.65, false],
            [0.36, 0.58, 0.36, 0.58, 0.30, 0.68, false],
            [0.12, 0.92, 0.42, 0.48, 0.10, 0.70, false],
          ];
          const starColors = [0xfff6cf, 0xffe184, 0xffffff, 0xffd27a];
          const stars = starSpecs.map(([ux, uy, lz, sc, dx, dy, linger], k) => {
            const sp = new T.Sprite(new T.SpriteMaterial({
              map: cutoutStarTex,
              color: starColors[k % starColors.length],
              transparent: true,
              opacity: 0,
              depthWrite: false,
            }));
            const bx = ux * cutW;
            const by = uy * cutH;
            sp.position.set(bx, by, lz);
            spGroup.add(sp);
            return { sp, bx, by, lz, baseScale: sc, dx, dy, linger, delay: k * 0.024 };
          });
          specialRig.cutoutSparkles.push({ group: spGroup, halo, stars, cutH, stopIdx: idx });
        }
      } else {
        // Grand Finale Tree Plaza centerpiece: rises immediately with the town wave!
        const [tx, tz] = stop.house;
        const gBefore = glowTargets.length;
        const treePiece = glbs.fir
          ? props.makeGameGrandChristmasTree(glbs.fir, 11.4, glowTargets)
          : assets.createHousePiece('finale-tree', paper, { seed: 777, glowTargets });
        tagGlows(gBefore, { fixedOn: 1.15 });
        addPopup(treePiece.group, {
          x: tx, z: tz, yaw: 0, size: 0.85, rest: 0, kind: 'town',
        });
        specialRig.finaleTreeStar = treePiece.starPivot || null;

        // 8 cheering Strawberry Santas: strictly invisible until Finale, then pop up one-by-one (`ポコ・ポコ・ポコ`)!
        const santaAngles = [-2.35, -1.88, -1.42, -0.98, 0.98, 1.42, 1.88, 2.35];
        santaAngles.forEach((ang, s) => {
          const rad = 5.0 + (s % 2) * 0.9;
          const sx = tx + Math.sin(ang) * rad;
          const sz = tz + Math.cos(ang) * rad;
          const santa = makeCharacterCutoutDoll(
            santaImg, 2.55, () => assets.createPaperStrawberrySanta(paper, { seed: 50 + s })
          );
          const item = addPopup(santa.group, {
            x: sx, z: sz, yaw: -Math.sin(ang) * 0.24, size: 0.32, rest: 0,
            kind: 'finale-santa', santaIdx: s, stagger: s * 0.14,
          });
          specialRig.finaleSantas.push({ doll: santa, item, phase: s * 0.78 });
        });
      }
    });

    // 2. REAL IN-GAME USAPON VILLAGE LANDMARKS (all part of Beat 1 town rise!)
    if (glbs.gate) {
      const gateNode = props.normalizeGlb(glbs.gate, 6.2);
      addPopup(gateNode, {
        x: toBookX(0), z: toBookZ(-41), yaw: 0, size: 0.65, rest: 0, kind: 'town',
      });
    }

    // Iconic Stone Arch Bridge with 4 glowing pier lanterns crossing the real river!
    {
      const gBefore = glowTargets.length;
      const bridgeZ = toBookZ((MAP_BRIDGE.a + MAP_BRIDGE.b) * 0.5);
      const bridgeLen = Math.abs(toBookZ(MAP_BRIDGE.b) - toBookZ(MAP_BRIDGE.a)) + 1.2;
      const bridgeNode = props.makeGameStoneBridge(bridgeLen, MAP_BRIDGE.halfWidth * 2 * MAP_SX, glowTargets);
      tagGlows(gBefore, { minOn: 0.70, maxOn: 0.98 });
      addPopup(bridgeNode, {
        x: toBookX(MAP_BRIDGE.x), z: bridgeZ, yaw: 0, size: 0.52, rest: 0, kind: 'town',
      });
    }

    // Iconic Watermill & CONTINUOUSLY SPINNING 12-spoke wooden waterwheel right beside the bridge!
    const millHouse = MAP_HOUSES.find((h) => h.id === 'mill');
    if (millHouse) {
      const gBefore = glowTargets.length;
      const millRig = props.makeGameWatermill(paper, P3, { seed: 77, glowTargets });
      tagGlows(gBefore, { fixedOn: 0.82 });
      addPopup(millRig.group, {
        x: toBookX(millHouse.x), z: toBookZ(millHouse.z), yaw: millHouse.yaw, size: 0.62, rest: 0, kind: 'town',
      });
      specialRig.waterwheelPivot = millRig.wheelPivot;
    }

    // Stone Hill Gate (城門) on the road up to the Castle!
    {
      const gBefore = glowTargets.length;
      const hillGateNode = props.makeGameHillGate(glowTargets);
      tagGlows(gBefore, { fixedOn: 1.45 });
      addPopup(hillGateNode, {
        x: toBookX(MAP_HILL_GATE.x), z: toBookZ(MAP_HILL_GATE.z), yaw: 0, size: 0.58, rest: 0, kind: 'town',
      });
    }

    // ACTUAL Usapon Castle (castle.glb) towering majestically on the northern hill!
    const castleNode = glbs.castle
      ? props.normalizeGlb(glbs.castle, 19.5, { tintSnow: true, snowBias: 0.16 })
      : assets.createHousePiece('castle', paper, { seed: 404, glowTargets }).group;
    addPopup(castleNode, {
      x: toBookX(MAP_CASTLE.x), z: toBookZ(MAP_CASTLE.z + 8.5), yaw: 0, size: 0.92, rest: 0, kind: 'town',
    });

    // Real in-game chalk-sign.glb & christmas-broom.glb accents!
    if (glbs.sign) {
      const signNode = props.normalizeGlb(glbs.sign, 2.0);
      addPopup(signNode, {
        x: STOPS[8].house[0] + 6.4, z: STOPS[8].house[1] + 3.2, yaw: -0.32, size: 0.28, rest: 0, kind: 'town',
      });
    }
    // Helper: prevent tall trees/lamps/props from sitting directly in front of a stop's southern camera sightline!
    const inStopCameraCone = (x, z, perpMax = 3.4, alongMax = 14.5) => STOPS.some((s) => {
      if (s.id === 'finale') return false;
      const [rx, rz] = s.road;
      const dz = z - rz;
      if (dz < -1.0 || dz > alongMax - 0.5) return false;
      const camDirX = Math.sin(s.camYaw), camDirZ = Math.cos(s.camYaw);
      const along = (x - rx) * camDirX + (z - rz) * camDirZ;
      const perp = Math.abs((x - rx) * camDirZ - (z - rz) * camDirX);
      return along > 0.5 && along < alongMax && perp < perpMax;
    });

    // Supporting real Usapon Village town houses (bakery, tea, tailor, herbs, loom, cider, etc.) — built with full papercraft craft!
    const SIGHTLINE_SKIP = new Set(['tower', 'terrace']);
    let supIdx = 0;
    for (const h of MAP_HOUSES) {
      if (HERO_HOUSE_IDS.has(h.id) || SIGHTLINE_SKIP.has(h.id)) continue;
      const bx = toBookX(h.x), bz = toBookZ(h.z);
      if (STOPS.some((s) => s.cutout && Math.hypot(bx - s.cutout[0], bz - s.cutout[1]) < 5.0)) continue;
      if (STOPS.some((s) => s.road && Math.hypot(bx - s.road[0], bz - s.road[1]) < 5.0)) continue;
      if (inStopCameraCone(bx, bz, 8.0, 18.0)) continue; // never let a roof sit between the camera and the heroes
      if (Math.hypot(bx - STOPS[8].house[0], bz - STOPS[8].house[1]) < 7.2) continue;
      const gBefore = glowTargets.length;
      const piece = assets.createSupportingCottagePiece(h, paper, { seed: 200 + supIdx * 13, glowTargets });
      supIdx += 1;
      tagGlows(gBefore, { minOn: 0.78, maxOn: 2.05 });
      const halfD = piece.depth * 0.5;
      piece.group.position.z = -halfD;
      const mount = new T.Group();
      mount.add(piece.group);
      mount.userData.follow = (p) => piece.group.userData.follow?.(p);
      const hx = bx + Math.sin(h.yaw) * halfD;
      const hz = bz + Math.cos(h.yaw) * halfD;
      addPopup(mount, {
        x: hx, z: hz, yaw: h.yaw, size: 0.56, rest: 0, kind: 'town',
      });
    }

    // REAL in-game street lamps (lamp.glb) — ALL upright with town wave & staggered warm evening ignition!
    const usedLamps = [];
    for (let i = 0; i < MAP_LAMPS.length; i++) {
      const [lvx, lvz] = MAP_LAMPS[i];
      const lx = toBookX(lvx), lz = toBookZ(lvz);
      if (Math.abs(lx) > HALF_W - 6 || Math.abs(lz) > BOOK_D / 2 - 5) continue;
      if (roadSampler.distTo(lx, lz) < 3.1) continue;
      if (usedLamps.some(([ux, uz]) => Math.hypot(lx - ux, lz - uz) < 6.5)) continue;
      if (STOPS.some((s) => s.cutout && Math.hypot(lx - s.cutout[0], lz - s.cutout[1]) < 4.2)) continue;
      if (STOPS.some((s) => s.id !== 'finale' && (
        Math.hypot(lx - s.house[0], lz - s.house[1]) < 6.6 ||
        Math.hypot(lx - (s.house[0] - Math.sin(s.house[2]) * 4.0), lz - (s.house[1] - Math.cos(s.house[2]) * 4.0)) < 5.2
      ))) continue;
      if (inStopCameraCone(lx, lz)) continue;
      usedLamps.push([lx, lz]);
      const gBefore = glowTargets.length;
      const lampNode = glbs.lamp
        ? props.makeGameStreetLamp(glbs.lamp, 3.6, glowTargets)
        : propFactory.makeStreetLamp(300 + i);
      tagGlows(gBefore, { minOn: 0.68, maxOn: 1.85 });
      addPopup(lampNode, {
        x: lx, z: lz, yaw: i % 2 ? 0.3 : -0.3, size: 0.30, rest: 0, kind: 'town',
      });
    }

    // Lantern-lit way home: extra street lamps along the last leg back to Tree Plaza so the return glows warmly.
    {
      const homeFrom = stopArcDists[STOPS.length - 2] + 4;
      const homeTo = stopArcDists[STOPS.length - 1] - 7;
      let side = 1;
      let n = 0;
      for (let d = homeFrom; d < homeTo; d += 4.4) {
        const a = roadSampler.atDist(d);
        const lx = a.x + Math.cos(a.yaw) * 3.5 * side;
        const lz = a.z - Math.sin(a.yaw) * 3.5 * side;
        side = -side;
        if (Math.abs(lx) > HALF_W - 6 || Math.abs(lz) > BOOK_D / 2 - 5) continue;
        if (riverCurve.dist(lx, lz) < 4.8) continue;
        if (usedLamps.some(([ux, uz]) => Math.hypot(lx - ux, lz - uz) < 3.6)) continue;
        if (STOPS.some((s) => s.cutout && Math.hypot(lx - s.cutout[0], lz - s.cutout[1]) < 4.2)) continue;
        if (STOPS.some((s) => s.id !== 'finale' && Math.hypot(lx - s.house[0], lz - s.house[1]) < 6.0)) continue;
        if (MAP_HOUSES.some((h) => Math.hypot(lx - toBookX(h.x), lz - toBookZ(h.z)) < 4.6)) continue;
        if (Math.hypot(lx - STOPS[8].house[0], lz - STOPS[8].house[1]) < 6.5) continue;
        usedLamps.push([lx, lz]);
        const gBefore = glowTargets.length;
        const lampNode = glbs.lamp
          ? props.makeGameStreetLamp(glbs.lamp, 3.6, glowTargets)
          : propFactory.makeStreetLamp(340 + n);
        tagGlows(gBefore, { minOn: 0.68, maxOn: 1.85 });
        addPopup(lampNode, {
          x: lx, z: lz, yaw: n % 2 ? 0.3 : -0.3, size: 0.30, rest: 0, kind: 'town',
        });
        n += 1;
      }
    }

    // Keep-clear check for background snow hills & real snowy fir forest (fir.glb)
    const r = P2.rng(90210);
    const keepClear = (x, z, minRoad = 4.8) => {
      if (Math.abs(x) > HALF_W - 6 || Math.abs(z) > BOOK_D / 2 - 5) return false;
      if (roadSampler.distTo(x, z) < minRoad) return false;
      if (riverCurve.dist(x, z) < 4.8) return false;
      if (Math.hypot(x - STOPS[8].house[0], z - STOPS[8].house[1]) < 10.5) return false;
      if (Math.hypot(x - toBookX(0), z - toBookZ(-41)) < 7.5) return false; // North Gate
      if (Math.hypot(x - toBookX(MAP_CASTLE.x), z - toBookZ(MAP_CASTLE.z + 3.5)) < 13) return false; // Castle
      for (const s of STOPS) {
        if (s.house && Math.hypot(x - s.house[0], z - s.house[1]) < 6.8) return false;
        if (s.cutout && Math.hypot(x - s.cutout[0], z - s.cutout[1]) < 5.0) return false;
      }
      for (const h of MAP_HOUSES) {
        if (Math.hypot(x - toBookX(h.x), z - toBookZ(h.z)) < 5.4) return false;
      }
      if (inStopCameraCone(x, z)) return false;
      return true;
    };

    // Layered papercraft snow-drift hills framing the northern horizon & sides
    const hillConfigs = [
      [-52, 44, 15, 4.2, '#e4e8f2'], [-24, 46, 16, 4.4, '#dce2ef'], [16, 45, 16, 4.2, '#e6e8f0'], [48, 42, 16, 4.5, '#dde2ee'],
      [-54, 10, 14, 4.0, '#dfe5f1'], [52, 6, 14, 4.0, '#dce2ef'],
      [-52, -40, 18, 6.2, '#d3dbea'], [-24, -44, 18, 6.0, '#cfd8e8'], [44, -42, 18, 6.0, '#d2dae9'],
    ];
    hillConfigs.forEach(([hx, hz, hw, hh, tint], i) => {
      addPopup(propFactory.makeSnowHill(500 + i, hw, hh, tint), {
        x: hx, z: hz, yaw: (r() - 0.5) * 0.35, size: 0.55, rest: 0, kind: 'town',
      });
    });

    // Real snowy fir trees (fir.glb) ringing the village, riverbanks & Castle hillside!
    const placedTrees = [];
    for (let i = 0; i < 40; i++) {
      let tx = 0, tz = 0, ok = false;
      for (let tries = 0; tries < 24; tries++) {
        tx = (r() - 0.5) * (BOOK_W - 14);
        tz = (r() - 0.5) * (BOOK_D - 12);
        if (keepClear(tx, tz, 5.0) && placedTrees.every(([px, pz]) => Math.hypot(tx - px, tz - pz) > 5.2)) {
          ok = true; break;
        }
      }
      if (!ok) continue;
      placedTrees.push([tx, tz]);
      const h = 4.4 + r() * 2.8;
      const firNode = glbs.fir
        ? props.makeGameSnowFir(glbs.fir, h, 600 + i)
        : propFactory.makeFir(600 + i, h / 5.2);
      addPopup(firNode, {
        x: tx, z: tz, yaw: r() * Math.PI, size: 0.42, rest: (r() - 0.5) * 0.04, kind: 'town',
      });
    }

    // Pop-up-as-you-walk: firs and little decorated Christmas trees flip up just ahead of Piyo & Santa
    // all along the big loop, so the outer road never feels empty.
    {
      const rw = P2.rng(7311);
      const loopFrom = stopArcDists[1] + 3;
      const loopTo = stopArcDists[8] - 9;
      let side = 1;
      let n = 0;
      const walkSpots = [];
      for (let d = loopFrom; d < loopTo; d += 3.6 + rw() * 1.4) {
        const a = roadSampler.atDist(d);
        const off = (3.7 + rw() * 1.5) * side;
        side = -side;
        const lx = a.x + Math.cos(a.yaw) * off;
        const lz = a.z - Math.sin(a.yaw) * off;
        if (Math.abs(lx) > HALF_W - 6 || Math.abs(lz) > BOOK_D / 2 - 5) continue;
        if (roadSampler.distTo(lx, lz) < 3.1) continue;
        if (riverCurve.dist(lx, lz) < 4.4) continue;
        if (STOPS.some((st) => st.id !== 'finale' && (
          Math.hypot(lx - st.house[0], lz - st.house[1]) < 6.4 ||
          Math.hypot(lx - st.road[0], lz - st.road[1]) < 4.5 ||
          (st.cutout && Math.hypot(lx - st.cutout[0], lz - st.cutout[1]) < 5.0)))) continue;
        if (MAP_HOUSES.some((h) => Math.hypot(lx - toBookX(h.x), lz - toBookZ(h.z)) < 5.0)) continue;
        if (usedLamps.some(([ux, uz]) => Math.hypot(lx - ux, lz - uz) < 2.6)) continue;
        if (walkSpots.some(([ux, uz]) => Math.hypot(lx - ux, lz - uz) < 3.0)) continue;
        if (inStopCameraCone(lx, lz, 5.0, 16.0)) continue;
        if (Math.hypot(lx - STOPS[8].house[0], lz - STOPS[8].house[1]) < 9.5) continue;
        walkSpots.push([lx, lz]);
        const decorated = glbs.fir && n % 3 === 1;
        let node;
        if (decorated) {
          node = props.makeGameGrandChristmasTree(glbs.fir, 5.0 + rw() * 0.8, []).group;
        } else if (glbs.fir) {
          node = props.makeGameSnowFir(glbs.fir, 4.2 + rw() * 2.2, 900 + n);
        } else {
          node = propFactory.makeFir(900 + n, 0.9 + rw() * 0.4);
        }
        addPopup(node, {
          x: lx, z: lz, yaw: rw() * Math.PI, size: 0.42, rest: 0, kind: 'walk', openAt: d - 7.0,
        });
        n += 1;
      }
    }

    // Charming snowmen & holly bushes in open snowy clearings
    const extraKinds = ['bush', 'snowman', 'fence', 'bush'];
    for (let i = 0; i < 20; i++) {
      let px = 0, pz = 0, ok = false;
      for (let tries = 0; tries < 20; tries++) {
        px = (r() - 0.5) * (BOOK_W - 18);
        pz = (r() - 0.5) * (BOOK_D - 16);
        if (keepClear(px, pz, 4.4)) { ok = true; break; }
      }
      if (!ok) continue;
      const kind = extraKinds[i % extraKinds.length];
      let node;
      if (kind === 'bush') node = propFactory.makeBush(700 + i, 0.8 + r() * 0.4);
      else if (kind === 'fence') node = propFactory.makeFence(740 + i, 3.6 + r() * 1.2);
      else node = propFactory.makeSnowman(780 + i);
      addPopup(node, {
        x: px, z: pz, yaw: (r() - 0.5) * 0.6, size: 0.25, rest: (r() - 0.5) * 0.04, kind: 'town',
      });
    }

    // 3. Traveling Heroes: Fumio's super-cute die-cut Piyo-chan & Strawberry Santa standees!
    piyoDoll = makeCharacterCutoutDoll(piyoImg, 3.55, () => assets.createPaperPiyo(paper));
    santaDoll = makeCharacterCutoutDoll(santaImg, 2.65, () => assets.createPaperStrawberrySanta(paper, { seed: 1 }));
    piyoHinge = P3.hinge(piyoDoll.group, { at: new T.Vector3(toBookX(-1), 0, toBookZ(-40)), open: 0, size: 0.28, rest: 0 });
    santaHinge = P3.hinge(santaDoll.group, { at: new T.Vector3(toBookX(1.5), 0, toBookZ(-40)), open: 0, size: 0.25, rest: 0 });
    piyoHinge.reset(0);
    santaHinge.reset(0);
    worldGroup.add(piyoHinge.group, santaHinge.group);

    // Magic wand: Piyo carries it once the sun sets; its tip sparkles as lights bloom along the walk.
    {
      const wand = new T.Group();
      const stick = new T.Mesh(
        new T.CylinderGeometry(0.05, 0.07, 1.7, 10),
        new T.MeshStandardMaterial({ color: 0xe8b878, roughness: 0.92, metalness: 0 }),
      );
      stick.position.y = 0.85;
      stick.castShadow = true;
      const mitt = new T.Mesh(
        new T.SphereGeometry(0.2, 14, 10),
        new T.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.95 }),
      );
      mitt.scale.set(1, 0.9, 0.7);
      mitt.position.y = 0.4;
      const tipPos = new T.Vector3(0, 1.8, 0);
      const tipHalo = new T.Sprite(new T.SpriteMaterial({
        map: cutoutHaloTex, color: 0xffe494, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending,
      }));
      tipHalo.position.copy(tipPos);
      const tipStar = new T.Sprite(new T.SpriteMaterial({
        map: cutoutStarTex, color: 0xfff2b8, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      }));
      tipStar.position.copy(tipPos);
      wand.add(stick, mitt, tipHalo, tipStar);
      const sparks = [];
      for (let k = 0; k < 16; k++) {
        const sp = new T.Sprite(new T.SpriteMaterial({
          map: cutoutStarTex, color: k % 3 ? 0xffe9a0 : 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending,
        }));
        wand.add(sp);
        sparks.push(sp);
      }
      wand.position.set(-1.1, 0.8, 0.24);
      wand.rotation.z = 0.5;
      wand.visible = false;
      (piyoDoll.body || piyoDoll.group).add(wand);
      specialRig.wand = { group: wand, tipPos, tipHalo, tipStar, sparks };
    }

    // 4. Twinkling winter starfield (fades in smoothly as twilight turns to starry Christmas Eve night!)
    const starCount = 140;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (r() - 0.5) * 260;
      starPos[i * 3 + 1] = 28 + r() * 62;
      starPos[i * 3 + 2] = -48 - r() * 92;
    }
    const starGeo = new T.BufferGeometry();
    starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
    const snowCanvas = document.createElement('canvas');
    snowCanvas.width = snowCanvas.height = 32;
    const sg = snowCanvas.getContext('2d');
    const sgr = sg.createRadialGradient(16, 16, 1, 16, 16, 15);
    sgr.addColorStop(0, 'rgba(255,253,246,1)');
    sgr.addColorStop(0.55, 'rgba(255,250,240,0.85)');
    sgr.addColorStop(1, 'rgba(255,250,240,0)');
    sg.fillStyle = sgr; sg.fillRect(0, 0, 32, 32);
    const snowTex = new T.CanvasTexture(snowCanvas);
    snowTex.colorSpace = T.SRGBColorSpace;
    const starMat = new T.PointsMaterial({
      map: snowTex, size: 1.55, transparent: true, opacity: 0, depthWrite: false, color: 0xfff2c2,
    });
    const starPoints = new T.Points(starGeo, starMat);
    starPoints.castShadow = false;
    scene.add(starPoints);
    specialRig.stars = starPoints;

    // 5. Soft drifting paper snowflakes (never cast shadows)
    const snowCount = isMobile ? 75 : 130;
    const snowPos = new Float32Array(snowCount * 3);
    const snowMeta = [];
    for (let i = 0; i < snowCount; i++) {
      const sx = (r() - 0.5) * (BOOK_W * 1.15);
      const sy = 2 + r() * 42;
      const sz = (r() - 0.5) * (BOOK_D * 1.15);
      snowPos[i * 3] = sx; snowPos[i * 3 + 1] = sy; snowPos[i * 3 + 2] = sz;
      snowMeta.push({ x0: sx, y0: sy, z0: sz, speed: 1.8 + r() * 2.2, drift: 0.6 + r() * 1.4, phase: r() * 6.28 });
    }
    const snowGeo = new T.BufferGeometry();
    snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
    const snowMat = new T.PointsMaterial({
      map: snowTex, size: 0.85, transparent: true, opacity: 0.88, depthWrite: false, color: 0xfffcf4,
    });
    const snowPoints = new T.Points(snowGeo, snowMat);
    snowPoints.castShadow = false;
    worldGroup.add(snowPoints);
    specialRig.snowParticles = { points: snowPoints, meta: snowMeta, pos: snowPos };

    // Close-book golden sparkle sprites
    const sparkTex = snowTex;
    const closeSparkles = Array.from({ length: 14 }, (_, i) => {
      const sp = new T.Sprite(new T.SpriteMaterial({
        map: sparkTex, color: i % 2 ? 0xffe288 : 0xfff6d8, transparent: true, opacity: 0, depthWrite: false,
      }));
      sp.visible = false;
      bookRoot.add(sp);
      return { sp, ang: (i / 14) * Math.PI * 2, r: 10 + (i % 3) * 8 };
    });

    bookRig = {
      root: bookRoot,
      leftPivot,
      spine,
      groundSheet,
      worldGroup,
      closeSparkles,
      setOpenAmount(u) {
        const k = clamp01(u);
        // Center closed book at x=0, then slide smoothly to open spread center
        bookRoot.position.x = lerp(-HALF_W * 0.5, 0, k);
        // Front cover opens from closed on right (0) -> fully open flat on left (+Math.PI)
        leftPivot.rotation.z = lerp(0, Math.PI, k);
        // Hide red spine neatly beneath the open book pages
        spine.position.y = lerp(-PAGE_H * 0.45, -PAGE_H - COVER_T * 0.75, k);
        spine.scale.set(lerp(1, 0.7, k), 1, lerp(1, 0.45, k));
        groundSheet.visible = k > 0.34;
        worldGroup.visible = k > 0.45;
      },
      setCloseSparkles(p) {
        if (p <= 0 || p >= 1) {
          for (const c of closeSparkles) c.sp.visible = false;
          return;
        }
        const env = Math.sin(p * Math.PI);
        for (const c of closeSparkles) {
          c.sp.visible = true;
          const a = c.ang + p * 1.5;
          const rad = c.r * (0.4 + p * 1.4);
          c.sp.position.set(HALF_W * 0.48 + Math.cos(a) * rad, 3 + p * 14, Math.sin(a) * rad);
          c.sp.scale.setScalar(2.4 * env);
          c.sp.material.opacity = env * 0.9;
        }
      },
    };
    bookRig.setOpenAmount(0);
    resizeRenderer();
  }

  function resizeRenderer() {
    if (!renderer || !camera || !overlay) return;
    const w = overlay.clientWidth || window.innerWidth;
    const h = overlay.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    post?.setSize(w, h);
  }

  // Blend smoothly across Morning (0) -> Sunset (1) -> Blue-Hour Twilight (2) -> Starry Night (3),
  // lighting individual windows, street lamps & finale tree in a lively staggered rhythm!
  const tmpC1 = new T.Color(), tmpC2 = new T.Color();
  // After sunset each street lamp / cottage window lights as the heroes walk past it (first pass of the route),
  // so the town blooms along the walked road. Lights near ground covered earlier switch on in walking order as dusk deepens.
  function routeGlows() {
    glowRouted = true;
    const D0 = stopArcDists[2];
    const v = new T.Vector3();
    for (const item of popItems) {
      item.h.group.traverse((o) => {
        if (o.userData && o.userData.routeXZ === undefined) o.userData.routeXZ = [item.x, item.z];
      });
    }
    for (const g of glowTargets) {
      const ud = g.userData;
      if (!ud || ud.stopIdx != null || ud.glowKind === 'tree') continue;
      let xz = ud.routeXZ;
      if (!xz) {
        g.updateWorldMatrix(true, false);
        g.getWorldPosition(v);
        xz = [v.x, v.z];
      }
      const pd = roadSampler.distTo(xz[0], xz[1]);
      const passAd = roadSampler.firstPassWithin(xz[0], xz[1], pd + 3.0, D0);
      if (passAd >= 0) {
        ud.walkLitAt = passAd + Math.min(pd, 16) * 0.8;
      } else {
        ud.lightOnAt = 1.25 + clamp01(roadSampler.nearestDist(xz[0], xz[1]) / Math.max(1, D0)) * 0.6;
      }
    }
  }

  function applyMood(moodVal, heroOpenArr = [], finaleBurst = 0, roadDist = 0) {
    if (!lights || !post || !deps) return 0;
    if (!glowRouted && roadSampler) routeGlows();
    let igniteActivity = 0;
    const { P3 } = deps;
    const m = Math.max(0, Math.min(3, moodVal));
    const idx = Math.min(2, Math.floor(m));
    const k = m - idx;
    const A = MOOD_TABLE[idx], B = MOOD_TABLE[idx + 1];
    const mixHex = (a, b, out) => { tmpC1.setHex(a); tmpC2.setHex(b); return out.copy(tmpC1).lerp(tmpC2, k); };

    mixHex(A.key, B.key, lights.key.color);
    lights.key.intensity = lerp(A.ki, B.ki, k);
    mixHex(A.fill, B.fill, lights.fill.color);
    lights.fill.intensity = lerp(A.fi, B.fi, k);
    mixHex(A.sky, B.sky, lights.sky.color);
    mixHex(A.skyG, B.skyG, lights.sky.groundColor);
    lights.sky.intensity = lerp(A.si, B.si, k);

    mixHex(A.leak, B.leak, P3.PAPER_LIGHT.leak.value);
    P3.PAPER_LIGHT.wrap.value = lerp(A.wrap, B.wrap, k);
    P3.PAPER_LIGHT.trans.value = lerp(A.trans, B.trans, k);
    mixHex(A.transTint, B.transTint, P3.PAPER_LIGHT.transTint.value);

    // Individual staggered window & street lamp ignition ("明かりがポッポと灯っていく")!
    for (const g of glowTargets) {
      const th = g.userData?.lightOnAt ?? 1.0;
      const phase = g.userData?.lightPhase ?? 0;
      const sIdx = g.userData?.stopIdx;
      const openGate = sIdx == null || heroOpenArr[sIdx] !== false ? 1 : 0;
      const walkAt = g.userData?.walkLitAt;
      let u, flash = 0;
      if (walkAt != null) {
        const front = roadDist + 3.0;
        u = smoothstep(walkAt - 1.0, walkAt + 1.5, front) * openGate;
        if (u > 0.5 && !g.userData.pinged) {
          g.userData.pinged = true;
          if (!inspectFrozen && stage >= 0) window.WinterAudio?.ping?.();
        } else if (u < 0.05) g.userData.pinged = false;
        flash = (1 - clamp01((front - walkAt) / 7)) * u * 0.85;
        igniteActivity = Math.max(igniteActivity, flash);
      } else {
        u = smoothstep(th, th + 0.18, m) * openGate;
      }
      const treeBoost = g.userData?.glowKind === 'tree' ? finaleBurst * 0.95 : 0;
      const warmPulse = 1 + 0.05 * Math.sin(worldElapsed * 2.8 + phase);
      const gv = u * (1.55 + treeBoost) * warmPulse + flash * 1.2;
      g.userData?.setGlow?.(gv);
    }

    const duskWarm = smoothstep(0.95, 2.35, m);
    const nightBoost = smoothstep(1.35, 2.75, m);
    if (specialRig.plazaLight) specialRig.plazaLight.intensity = 5.4 * duskWarm + 4.4 * finaleBurst;
    if (specialRig.sparrowLight) specialRig.sparrowLight.intensity = 3.8 * nightBoost;
    if (specialRig.lanternShopLight) specialRig.lanternShopLight.intensity = 4.6 * duskWarm;
    if (specialRig.travelLight) specialRig.travelLight.intensity = 3.4 * smoothstep(1.05, 2.45, m);
    if (specialRig.stars) {
      const starEnv = smoothstep(1.45, 2.65, m);
      specialRig.stars.material.opacity = starEnv * (0.86 + 0.08 * Math.sin(worldElapsed * 1.9));
      specialRig.stars.visible = starEnv > 0.02;
    }

    mixHex(A.bgTop, B.bgTop, scene.background);
    post.o.exposure = lerp(A.exposure, B.exposure, k);
    post.o.hazeAmount = lerp(A.hazeAmt, B.hazeAmt, k);
    post.o.shadowLift = lerp(A.shadowLift, B.shadowLift, k);
    post.o.haze = '#' + mixHex(A.haze, B.haze, new T.Color()).getHexString();
    post.o.aoTint = '#' + mixHex(A.aoTint, B.aoTint, new T.Color()).getHexString();
    post.o.shadowTint = '#' + mixHex(A.shadowTint, B.shadowTint, new T.Color()).getHexString();
    post.apply();
    return igniteActivity;
  }

  function stageDuration(st) {
    if (st < 0) return COVER_DURATION;
    if (st >= STOPS.length) return CLOSING_DURATION;
    return STOPS[st].duration;
  }

  // Deterministic evaluation of the entire storybook world at (stage, localT, dt)
  const focusPos = new T.Vector3();
  const camTarget = new T.Vector3();
  function updateWorld(dt, snapHinges = false) {
    if (!built || !bookRig || !roadSampler) return;
    const { P3, PM } = deps;
    const aspect = camera.aspect || 1;
    const portrait = aspect < 0.85;
    const portraitScale = portrait ? 1.92 : 1.0;

    let openAmt = 1;
    let roadDist = 0;
    let walkingSpeed = 0;
    let moodVal = 0;
    let camDist = 92 * portraitScale;
    let camPitch = 0.72;
    let camYaw = 0;
    let maxBlur = 6;
    let lookX = 0, lookY = 1.6, lookZ = 2;
    let charPopOpen = false;
    let foldAllDown = false;
    let closeSparkleT = 0;

    if (stage === -1) {
      // Stage -1: Show entire ornate gold-embossed cover -> open wide -> whole village rises in a wave -> heroes stand up!
      openAmt = smootherstep(0.22, 0.54, localT);
      const startWalkU = smootherstep(0.78, 1.0, localT);
      roadDist = lerp(1.5, Math.max(4.0, stopArcDists[0] * 0.35), startWalkU);
      walkingSpeed = localT > 0.78 ? 1.0 : 0;
      charPopOpen = localT >= 0.74;
      moodVal = 0;

      const closedDist = portrait ? 345 : 225;
      const overviewDist = portrait ? 295 : 176;
      const openCamU = smootherstep(0.18, 0.62, localT);
      camDist = lerp(closedDist, overviewDist, openCamU);
      camPitch = lerp(0.88, 0.64, openCamU);
      camYaw = lerp(-0.10, -0.04, openCamU);
      lookX = lerp(0, -2, startWalkU * 0.5);
      lookY = portrait ? 0.0 : 0.6;
      lookZ = lerp(0, 4, startWalkU * 0.5);
      maxBlur = lerp(2.0, 5.5, startWalkU);
    } else if (stage >= 0 && stage < STOPS.length) {
      openAmt = 1;
      charPopOpen = true;
      const stop = STOPS[stage];
      const prevD = stage === 0 ? Math.max(4.0, stopArcDists[0] * 0.35) : stopArcDists[stage - 1];
      const currD = stopArcDists[stage];
      const isFinaleStage = stage === STOPS.length - 1;
      // Finale: a long, relaxed stroll home while the town lights up behind them; house scenes stay punchy.
      const walkEnd = isFinaleStage ? FINALE_WALK_END : 0.48;
      const walkU = smootherstep(0.0, walkEnd, localT);
      roadDist = lerp(prevD, currD, walkU);
      walkingSpeed = localT < walkEnd ? Math.sin(clamp01(localT / walkEnd) * Math.PI) : 0;

      const prevMood = stage === 0 ? 0 : STOPS[stage - 1].mood;
      moodVal = lerp(prevMood, stop.mood, smootherstep(0.0, 0.75, localT));

      const sample = roadSampler.atDist(roadDist);
      const arriveU = smootherstep(0.34, 0.70, localT);
      const houseX = stop.house[0], houseZ = stop.house[1];
      const cutX = stop.cutout ? stop.cutout[0] : houseX;
      const cutZ = stop.cutout ? stop.cutout[1] : houseZ;
      const midX = stop.id === 'finale' ? houseX + 0.7 : sample.x * 0.34 + cutX * 0.44 + houseX * 0.22;
      const midZ = stop.id === 'finale' ? houseZ + 1.8 : sample.z * 0.42 + cutZ * 0.40 + houseZ * 0.18;

      const walkArch = Math.sin(clamp01(localT / (stage === STOPS.length - 1 ? 0.7 : 0.54)) * Math.PI);
      if (stage === 0) {
        // Dramatic sweeping ZOOM-IN onto Piyo & Strawberry Santa crossing the Stone Bridge past spinning Waterwheel!
        const zoomU = smootherstep(0.0, 0.52, localT);
        const startDist = portrait ? 295 : 176;
        const heroPush = 1 - 0.06 * smootherstep(0.46, 0.85, localT);
        camDist = lerp(startDist, stop.camDist * portraitScale, zoomU) * heroPush;
        camPitch = lerp(0.64, stop.camPitch, zoomU) + walkArch * 0.16;
        camYaw = lerp(-0.04, stop.camYaw, zoomU);
        lookX = lerp(0, midX, zoomU);
        lookZ = lerp(4, midZ, zoomU);
        lookY = lerp(portrait ? 0.0 : 0.6, portrait ? 1.4 : 2.1, zoomU);
        maxBlur = lerp(5.5, 19, zoomU);
      } else if (stage === STOPS.length - 1) {
        // Grand Finale: crane up cleanly across town -> pull out to show starry Christmas tree & 8 popping Santas!
        const outU = smootherstep(0.3, 0.88, localT);
        const fromDist = STOPS[stage - 1].camDist * portraitScale;
        const toDist = stop.camDist * (portrait ? 1.32 : 1.0);
        camDist = lerp(fromDist, toDist, outU) + walkArch * 3.5;
        camPitch = lerp(STOPS[stage - 1].camPitch, stop.camPitch, outU) + walkArch * 0.22;
        camYaw = lerp(STOPS[stage - 1].camYaw, stop.camYaw + Math.sin(worldElapsed * 0.22) * 0.12, outU);
        lookX = lerp(sample.x, houseX + 0.7, smootherstep(0.5, 0.9, localT));
        lookZ = lerp(sample.z + 1.0, houseZ + 1.8, smootherstep(0.5, 0.9, localT));
        lookY = lerp(portrait ? 1.5 : 2.2, portrait ? 2.6 : 3.1, outU);
        maxBlur = lerp(18, 9, outU);
      } else {
        // Crane-arched follow-cam: rises gently over foreground roofs while walking, swoops down on arrival!
        const prevDist = STOPS[stage - 1].camDist;
        const prevYaw = STOPS[stage - 1].camYaw;
        const prevPitch = STOPS[stage - 1].camPitch;
        const heroPush = 1 - (stage === 7 ? 0.07 : 0.06) * smootherstep(0.46, 0.85, localT);
        camDist = (lerp(prevDist, stop.camDist, smootherstep(0.0, 0.55, localT)) * portraitScale + walkArch * 6.5) * heroPush;
        camPitch = lerp(prevPitch, stop.camPitch, smootherstep(0.0, 0.55, localT)) + walkArch * (stop.walkPitch - stop.camPitch);
        camYaw = lerp(prevYaw, stop.camYaw, smootherstep(0.0, 0.45, localT)) + Math.sin(worldElapsed * 0.35) * 0.035;
        lookX = lerp(sample.x, midX, arriveU);
        lookZ = lerp(sample.z + 1.0, midZ, arriveU);
        lookY = stage === 7 ? (portrait ? 1.5 : 2.2) : (portrait ? 1.4 : 2.1);
        maxBlur = 19;
      }
    } else {
      // Stage 9: Reverse fold all pop-ups, pull back to heirloom cover, close gently with sparkles!
      const closeT = stage > STOPS.length ? 1 : localT;
      const foldU = smootherstep(0.0, 0.36, closeT);
      openAmt = 1 - smootherstep(0.32, 0.84, closeT);
      foldAllDown = true;
      charPopOpen = closeT < 0.16;
      roadDist = stopArcDists[STOPS.length - 1];
      moodVal = lerp(3.0, 1.5, foldU);
      const closeCamU = smootherstep(0.0, 0.72, closeT);
      camDist = lerp(STOPS[STOPS.length - 1].camDist * (portrait ? 1.32 : 1.0), portrait ? 345 : 225, closeCamU);
      camPitch = lerp(STOPS[STOPS.length - 1].camPitch, 0.88, closeCamU);
      camYaw = lerp(0.04, -0.10, closeCamU);
      lookX = lerp(STOPS[8].house[0] + 0.7, 0, smootherstep(0.0, 0.65, closeT));
      lookY = lerp(portrait ? 2.6 : 3.1, portrait ? 0.0 : 0.6, closeCamU);
      lookZ = lerp(STOPS[8].house[1] + 1.8, 0, smootherstep(0.0, 0.65, closeT));
      maxBlur = lerp(9, 2.0, closeCamU);
      closeSparkleT = clamp01((closeT - 0.52) / 0.44);
    }

    // 4-Beat pop-up gates & glow choreography state
    const heroOpenArr = Array.from({ length: STOPS.length - 1 }, (_, i) => (
      !foldAllDown && openAmt > 0.55 && stage >= 0 && stage < STOPS.length && (stage > i || (stage === i && localT >= 0.14))
    ));
    const cutOpenArr = Array.from({ length: STOPS.length - 1 }, (_, i) => (
      !foldAllDown && openAmt > 0.55 && stage >= 0 && stage < STOPS.length && (stage > i || (stage === i && localT >= 0.46))
    ));
    const finaleBurst = stage === STOPS.length - 1
      ? smootherstep(0.64, 0.92, localT)
      : stage >= STOPS.length
        ? 1 - smootherstep(0.0, 0.35, localT)
        : 0;

    // BGM: same tune as the town, rearranged per scene (music box -> soft piano at night -> cheerful finale)
    {
      const wantPass = stage < 0 ? 0 : stage >= STOPS.length ? 0 : stage >= STOPS.length - 1 ? 1 : (stage >= 4 ? 2 : 0);
      if (wantPass !== bookPassNow && !inspectFrozen) {
        bookPassNow = wantPass;
        window.WinterAudio?.book?.(wantPass);
      }
      if (stage === STOPS.length - 1 && localT >= 0.64 && !finaleFanfarePlayed && !inspectFrozen && !snapHinges) {
        finaleFanfarePlayed = true;
        window.WinterAudio?.sfx?.('fanfare');
      }
    }

    // Apply book open/close, mood gradient & staggered individual lights
    bookRig.setOpenAmount(openAmt);
    bookRig.setCloseSparkles(closeSparkleT);
    const igniteActivity = applyMood(moodVal, heroOpenArr, finaleBurst, roadDist);

    // Position & animate traveling Piyo + Strawberry Santa along the collision-free street!
    const pSample = roadSampler.atDist(roadDist);
    const sSample = roadSampler.atDist(Math.max(0, roadDist - 2.2));
    let px = pSample.x - Math.cos(pSample.yaw) * 0.45;
    let pz = pSample.z + Math.sin(pSample.yaw) * 0.45;
    let sx = sSample.x + Math.cos(sSample.yaw) * 0.65;
    let sz = sSample.z - Math.sin(sSample.yaw) * 0.65;
    const sideT0 = stage === STOPS.length - 1 ? FINALE_WALK_END - 0.08 : 0.38;
    if (stage >= 0 && stage < STOPS.length && localT >= sideT0) {
      const sideU = smootherstep(sideT0, sideT0 + 0.18, localT);
      const stop = STOPS[stage];
      const fX = Math.sin(stop.camYaw), fZ = Math.cos(stop.camYaw);
      const rX = Math.cos(stop.camYaw), rZ = -Math.sin(stop.camYaw);
      if (stop.id === 'finale') {
        px = lerp(px, stop.road[0] - 0.15, sideU);
        pz = lerp(pz, stop.road[1] - 0.15, sideU);
        sx = lerp(sx, stop.road[0] + 1.55, sideU);
        sz = lerp(sz, stop.road[1] + 0.05, sideU);
      } else if ((stop.cutSide ?? 1) >= 0) {
        px = lerp(px, stop.road[0] - rX * 1.15, sideU);
        pz = lerp(pz, stop.road[1] - rZ * 1.15, sideU);
        sx = lerp(sx, stop.road[0] + rX * 0.85 + fX * 0.25, sideU);
        sz = lerp(sz, stop.road[1] + rZ * 0.85 + fZ * 0.25, sideU);
      } else {
        px = lerp(px, stop.road[0] - rX * 0.85, sideU);
        pz = lerp(pz, stop.road[1] - rZ * 0.85, sideU);
        sx = lerp(sx, stop.road[0] + rX * 1.15 + fX * 0.25, sideU);
        sz = lerp(sz, stop.road[1] + rZ * 1.15 + fZ * 0.25, sideU);
      }
    }

    piyoHinge.group.position.set(px, 0, pz);
    santaHinge.group.position.set(sx, 0, sz);
    if (specialRig.travelLight) {
      if (stage >= 0 && stage < STOPS.length - 1 && STOPS[stage].cutout) {
        const cutU = smootherstep(0.42, 0.64, localT);
        const [cutX, cutZ] = STOPS[stage].cutout;
        specialRig.travelLight.position.set(
          lerp((px + sx) * 0.5, ((px + sx) * 0.5 + cutX) * 0.5 + Math.sin(camYaw) * 2.2, cutU),
          4.6,
          lerp((pz + sz) * 0.5 + 1.5, ((pz + sz) * 0.5 + cutZ) * 0.5 + Math.cos(camYaw) * 2.2, cutU)
        );
      } else {
        specialRig.travelLight.position.set((px + sx) * 0.5, 4.2, (pz + sz) * 0.5 + 1.5);
      }
    }

    // Keep Piyo & Strawberry Santa facing warmly toward the viewer/house (never edge-on)
    const walkLean = Math.sin(worldElapsed * 2.2) * 0.08;
    const pYaw = camYaw + (stage >= 0 && localT >= 0.42 ? 0.18 : walkLean + 0.10);
    const sYaw = camYaw + (stage >= 0 && localT >= 0.42 ? -0.18 : -walkLean - 0.10);
    piyoHinge.group.rotation.y = pYaw;
    santaHinge.group.rotation.y = sYaw;

    // Stand up Piyo & Santa on their paper hinges
    if (snapHinges) {
      piyoHinge.reset(charPopOpen ? 1 : 0);
      santaHinge.reset(charPopOpen ? 1 : 0);
      charWasOpen = charPopOpen;
    } else {
      if (charPopOpen !== charWasOpen) {
        piyoHinge.set(charPopOpen ? 1 : 0, 0);
        santaHinge.set(charPopOpen ? 1 : 0, charPopOpen ? 0.08 : 0);
        charWasOpen = charPopOpen;
      }
      piyoHinge.update(dt);
      santaHinge.update(dt);
    }

    // Drive walking stride / happy arrival bounce on the 3D paper dolls!
    const cheerGait = stage >= 0 && stage < STOPS.length && localT >= 0.48 ? 0.35 : 0;
    const walkedPiyo = roadDist * 0.55 + (cheerGait > 0 ? worldElapsed * 1.4 : 0);
    const walkedSanta = roadDist * 0.55 + (cheerGait > 0 ? worldElapsed * 1.65 + 0.8 : 0.6);
    piyoDoll.stride(walkedPiyo, Math.max(walkingSpeed, cheerGait));

    // Wand appears at sunset; its sparkle shower grows while walking and whenever new lights bloom.
    const wr = specialRig.wand;
    if (wr) {
      const wandU = smoothstep(0.95, 1.25, moodVal);
      wr.group.visible = wandU > 0.01 && !foldAllDown;
      if (wr.group.visible) {
        wr.group.scale.setScalar(Math.max(0.001, easeOutBack(wandU, 1.6)));
        wr.group.rotation.z = 0.5 + Math.sin(worldElapsed * 3.1) * 0.05 + walkingSpeed * Math.sin(walkedPiyo * 5.2 * 2) * 0.12;
        const power = 0.35 + 0.65 * Math.min(1, igniteActivity + walkingSpeed * 0.6);
        const tw = 0.85 + 0.15 * Math.sin(worldElapsed * 6.0);
        wr.tipStar.scale.setScalar(0.9 * tw * (0.8 + power * 0.5));
        wr.tipHalo.scale.setScalar(1.8 * tw * (0.7 + power * 0.7));
        wr.tipHalo.material.opacity = 0.35 + 0.5 * power;
        wr.sparks.forEach((sp, k) => {
          const life = (worldElapsed * 0.85 + k / wr.sparks.length) % 1;
          const ang = k * 2.4 + Math.floor(worldElapsed * 0.85 + k / wr.sparks.length) * 1.7;
          sp.position.set(
            wr.tipPos.x + Math.cos(ang) * (0.15 + life * 0.75),
            wr.tipPos.y + 0.1 + life * 0.55 - life * life * 0.9,
            wr.tipPos.z + Math.sin(ang) * (0.1 + life * 0.35),
          );
          sp.scale.setScalar(0.34 * (1 - life) * (0.6 + 0.4 * Math.sin(k * 1.3 + 1)));
          sp.material.opacity = Math.max(0, (1 - life) * power * 0.95);
        });
      }
    }
    santaDoll.stride(walkedSanta, Math.max(walkingSpeed, cheerGait));

    // Drive 4-Beat classified FlapSpring pop-ups!
    const townOpen = !foldAllDown && openAmt > 0.52 && (stage >= 0 || localT >= 0.46);
    for (const item of popItems) {
      let wantOpen = false;
      if (item.kind === 'town') {
        wantOpen = townOpen;
      } else if (item.kind === 'walk') {
        // Trees & firs pop up one by one just ahead of Piyo and Santa as they stroll the big loop.
        wantOpen = townOpen && stage >= 0 && roadDist >= item.openAt;
      } else if (item.kind === 'hero-house') {
        wantOpen = heroOpenArr[item.stopIdx] ?? false;
      } else if (item.kind === 'cutout') {
        wantOpen = cutOpenArr[item.stopIdx] ?? false;
      } else if (item.kind === 'finale-santa') {
        wantOpen = !foldAllDown && stage === STOPS.length - 1 && localT >= 0.66;
        if (stage < STOPS.length - 1) {
          item.h.group.visible = false;
          if (item.wasOpen || item.h.p > 0.01) {
            item.h.reset(0);
            item.wasOpen = false;
          }
          continue;
        } else if (wantOpen) {
          item.h.group.visible = true;
        }
      }

      if (snapHinges) {
        item.h.reset(wantOpen ? 1 : 0);
        item.wasOpen = wantOpen;
        if (item.kind === 'finale-santa') item.h.group.visible = wantOpen;
      } else {
        if (wantOpen && !item.wasOpen) {
          item.h.set(1, item.stagger);
          item.wasOpen = true;
          sfx.flap(item.kind === 'finale-santa' ? 0.6 : 0.78);
        } else if (!wantOpen && item.wasOpen) {
          item.h.set(0, Math.abs(Math.cos(item.seed)) * 0.14);
          item.wasOpen = false;
        }
        item.h.sway = wantOpen ? PM.windSway(worldElapsed, item.x, item.z, { amp: 0.7, hz: 0.55, heroHeight: 3.4 }) : 0;
        item.h.update(dt);
        if (item.kind === 'finale-santa' && !wantOpen && item.h.p < 0.04) {
          item.h.group.visible = false;
        }
      }
    }

    // ✨ Sparkle burst & subtle golden halo when each cutout illustration stands up!
    for (const cs of specialRig.cutoutSparkles) {
      const active = !foldAllDown && openAmt > 0.55 && stage === cs.stopIdx && localT >= 0.44;
      if (!active) {
        cs.group.visible = false;
        continue;
      }
      cs.group.visible = true;
      if (localT >= 0.46 && !sparklePlayedForVisit && !inspectFrozen) {
        sparklePlayedForVisit = true;
        sfx.sparkle();
      }
      const haloIn = smoothstep(0.44, 0.62, localT);
      const haloSettle = smoothstep(0.64, 0.90, localT);
      cs.halo.material.opacity = lerp(0.42 * haloIn, 0.20, haloSettle);
      cs.halo.scale.setScalar(cs.cutH * (1.28 + 0.34 * haloIn));

      for (let k = 0; k < cs.stars.length; k++) {
        const st = cs.stars[k];
        const u = clamp01((localT - (0.44 + st.delay)) / 0.34);
        if (u <= 0) {
          st.sp.visible = false;
          continue;
        }
        st.sp.visible = true;
        const pop = Math.max(0.001, easeOutBack(u, 2.0));
        const tw = 0.72 + 0.28 * Math.sin(worldElapsed * 6.4 + k * 1.9);
        st.sp.position.set(st.bx + st.dx * u * 0.65, st.by + st.dy * u * 0.85, st.lz);
        st.sp.scale.setScalar(st.baseScale * pop * tw);
        const fadeOut = st.linger
          ? lerp(1.0, 0.58, smoothstep(0.70, 0.92, localT))
          : (1 - smoothstep(0.68, 0.98, u));
        st.sp.material.opacity = clamp01(fadeOut * tw);
      }
    }

    // Special House 7: Sparrow Plush "ぴょコっ！" greeting when Piyo & Santa arrive!
    if (specialRig.sparrowPivot) {
      let spScale = 0.001, spY = -0.6, spTilt = 0, bubScale = 0.001;
      if (stage === 7 && localT >= 0.44) {
        const popU = clamp01((localT - 0.44) / 0.16);
        const bounce = easeOutBack(popU, 2.2);
        spScale = Math.max(0.001, bounce);
        spY = lerp(-0.65, 0.0, clamp01(popU));
        if (localT >= 0.56) {
          const greetT = (localT - 0.56) / 0.40;
          const hop = Math.abs(Math.sin(greetT * Math.PI * 3.0)) * (greetT < 0.75 ? 0.36 : 0.14);
          spY += hop;
          spTilt = Math.sin(greetT * Math.PI * 2.5) * 0.22;
          bubScale = Math.max(0.001, easeOutBack(clamp01((localT - 0.52) / 0.14), 1.8) / HERO_SCALE);
          if (!chirpPlayedForVisit && !inspectFrozen) {
            chirpPlayedForVisit = true;
            sfx.chirp();
          }
        }
      } else if (stage > 7 && stage < 9) {
        spScale = 1; spY = 0; spTilt = Math.sin(worldElapsed * 2.2) * 0.1; bubScale = 0.001;
      }
      specialRig.sparrowPivot.scale.setScalar(spScale);
      specialRig.sparrowPivot.position.y = spY;
      specialRig.sparrowPivot.rotation.z = spTilt;
      if (specialRig.chirpBubble) {
        specialRig.chirpBubble.scale.setScalar(bubScale);
        specialRig.chirpBubble.position.y = 3.3 + Math.sin(worldElapsed * 4.5) * 0.08;
      }
    }

    // Continuously spinning wooden waterwheel beside the Stone Arch Bridge!
    if (specialRig.waterwheelPivot) {
      specialRig.waterwheelPivot.rotation.z = -worldElapsed * 0.95;
    }
    // House 6: Gentle swinging brass bell
    if (specialRig.bellPivot) {
      specialRig.bellPivot.rotation.z = Math.sin(worldElapsed * 3.4) * 0.28;
    }
    // House 3: Curling paper chimney smoke puffs
    specialRig.smokePuffs.forEach((puff, i) => {
      const u = (worldElapsed * 0.42 + i * 0.33) % 1;
      puff.position.y = 0.4 + u * 3.4;
      puff.position.x = Math.sin(u * 4.5 + i) * 0.45;
      puff.scale.setScalar(0.55 + Math.sin(u * Math.PI) * 0.65);
    });
    // Finale: Glowing spinning tree star & cheering Strawberry Santas!
    if (specialRig.finaleTreeStar) {
      specialRig.finaleTreeStar.rotation.y = worldElapsed * 0.9;
    }
    if (stage === STOPS.length - 1) {
      for (const fs of specialRig.finaleSantas) {
        const upGait = fs.item.h.p > 0.6 ? 0.75 : 0;
        fs.doll.stride(worldElapsed * 1.9 + fs.phase, upGait);
      }
    }

    // Gentle falling paper snowflakes
    if (specialRig.snowParticles) {
      const { meta, pos, points } = specialRig.snowParticles;
      for (let i = 0; i < meta.length; i++) {
        const m = meta[i];
        const y = ((m.y0 - worldElapsed * m.speed) % 42 + 42) % 42 + 1.0;
        pos[i * 3] = m.x0 + Math.sin(worldElapsed * 0.7 + m.phase) * m.drift;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = m.z0 + Math.cos(worldElapsed * 0.6 + m.phase) * m.drift * 0.6;
      }
      points.geometry.attributes.position.needsUpdate = true;
    }

    // Smooth camera orbit + tilt-shift focus + shadow box tracking!
    const damp = snapHinges ? 1 : 1 - Math.exp(-dt * 7);
    tiltYaw = lerp(tiltYaw, targetTiltYaw, damp);
    tiltPitch = lerp(tiltPitch, targetTiltPitch, damp);

    const finalPitch = Math.max(0.30, Math.min(1.18, camPitch + tiltPitch));
    const finalYaw = camYaw + tiltYaw;

    camTarget.set(lookX, lookY, lookZ);
    const horiz = Math.cos(finalPitch) * camDist;
    camera.position.set(
      lookX + Math.sin(finalYaw) * horiz,
      lookY + Math.sin(finalPitch) * camDist,
      lookZ + Math.cos(finalYaw) * horiz
    );
    camera.lookAt(camTarget);
    camera.updateMatrixWorld();

    // Point macro tilt-shift lens sharp focus directly at Piyo, Santa & hero illustration!
    if (stage >= 0 && stage < STOPS.length - 1 && STOPS[stage].cutout) {
      const cutU = smootherstep(0.42, 0.64, localT);
      const [cutX, cutZ] = STOPS[stage].cutout;
      focusPos.set(
        lerp(px * 0.65 + lookX * 0.35, px * 0.38 + cutX * 0.62, cutU),
        lerp(1.8, 2.3, cutU),
        lerp(pz * 0.65 + lookZ * 0.35, pz * 0.38 + cutZ * 0.62, cutU)
      );
    } else if (stage >= 0 && stage < STOPS.length - 1) {
      focusPos.set(px * 0.65 + lookX * 0.35, 1.8, pz * 0.65 + lookZ * 0.35);
    } else {
      focusPos.set(lookX, 2.2, lookZ);
    }
    post.focus.copy(focusPos);
    post.o.maxBlur = maxBlur;
    P3.fitShadow(lights, focusPos);
  }

  function syncUI() {
    if (!domReady) return;
    dotEls.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === stage);
      dot.classList.toggle('is-done', stage > i);
    });
    prevBtn.disabled = stage <= 0;
    nextBtn.disabled = stage >= STOPS.length - 1;
    playBtn.textContent = paused ? TEXT.play : TEXT.pause;
    playBtn.setAttribute('aria-label', paused ? TEXT.playAria : TEXT.pauseAria);
  }

  function stepStop(dir) {
    if (!bookOpen || closing) return;
    inspectFrozen = false;
    const next = Math.max(0, Math.min(STOPS.length - 1, stage + dir));
    stage = next;
    localT = 0.02;
    finaleFanfarePlayed = stage >= STOPS.length - 1 ? finaleFanfarePlayed : false;
    chirpPlayedForVisit = false;
    sparklePlayedForVisit = false;
    sfx.bookOpen();
    syncUI();
  }

  function loop(now) {
    if (!bookOpen) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameMs) / 1000));
    lastFrameMs = now;

    if (!built) return;
    if (!inspectFrozen) worldElapsed += dt;

    if (!paused && !inspectFrozen) {
      const prevStage = stage;
      localT += dt / stageDuration(stage);
      if (localT >= 1) {
        if (stage >= STOPS.length) {
          localT = 1;
          finishBook(false);
        } else {
          localT = 0;
          stage += 1;
          chirpPlayedForVisit = false;
          sparklePlayedForVisit = false;
          if (stage === 0) sfx.chime();
          else if (stage > 0 && stage < STOPS.length) sfx.chime();
          else if (stage === STOPS.length) sfx.bookOpen();
        }
      }
      if (stage !== prevStage) syncUI();
    }

    updateWorld(dt, false);
    post.render(worldElapsed);
  }

  function finishBook(skipped) {
    if (!bookOpen || closing) return;
    closing = true;
    paused = true;
    overlay.classList.add('is-closing');
    overlay.classList.remove('is-visible');
    const cb = onBookDone;
    onBookDone = null;
    setTimeout(() => {
      close();
      cb?.({ skipped });
    }, skipped ? 260 : 520);
  }

  function open(onDone) {
    ensureDOM();
    if (bookOpen) return;
    onBookDone = onDone || null;
    bookOpen = true;
    closing = false;
    paused = false;
    inspectFrozen = false;
    stage = -1;
    localT = 0;
    worldElapsed = 0;
    chirpPlayedForVisit = false;
    sparklePlayedForVisit = false;
    finaleFanfarePlayed = false;
    bookPassNow = -1;
    tiltYaw = tiltPitch = targetTiltYaw = targetTiltPitch = 0;

    overlay.hidden = false;
    overlay.classList.remove('is-closing');
    loadingEl.hidden = !!built;
    loadingEl.style.display = built ? 'none' : 'grid';
    syncUI();
    requestAnimationFrame(() => overlay.classList.add('is-visible'));
    notify();

    preload().then(() => {
      if (!bookOpen) return;
      buildScene();
      loadingEl.hidden = true;
      loadingEl.style.display = 'none';
      resizeRenderer();
      updateWorld(0, true);
      post.render(0);
      sfx.bookOpen();
      lastFrameMs = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    });
  }

  function close() {
    if (!bookOpen) return;
    bookOpen = false;
    closing = false;
    bookPassNow = -1;
    window.WinterAudio?.book?.(null);
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (overlay) {
      overlay.classList.remove('is-visible', 'is-closing');
      overlay.hidden = true;
    }
    notify();
  }

  function showThanks({ onReturn, onReplay, onGift } = {}) {
    ensureDOM();
    onThanksReturn = onReturn || null;
    onThanksReplay = onReplay || null;
    onThanksGift = onGift || null;
    const gift = !!onThanksGift;
    if (thanksGiftBtn) thanksGiftBtn.hidden = !gift;
    if (thanksGiftNote) thanksGiftNote.hidden = !gift;
    thanksReturnBtn?.classList.toggle('is-primary', !gift);
    thanksReturnBtn?.classList.toggle('is-secondary', gift);
    thanksOpen = true;
    thanksOverlay.hidden = false;
    requestAnimationFrame(() => thanksOverlay.classList.add('is-visible'));
    (onThanksGift ? thanksGiftBtn : thanksReturnBtn)?.focus();
    notify();
  }

  function closeThanks() {
    if (!thanksOpen) return;
    thanksOpen = false;
    if (thanksOverlay) {
      thanksOverlay.classList.remove('is-visible');
      thanksOverlay.hidden = true;
    }
    notify();
  }

  return {
    open,
    close,
    active: () => bookOpen,
    showThanks,
    closeThanks,
    thanksActive: () => thanksOpen,
    busy: () => bookOpen || thanksOpen,
    preload,
    inspect: {
      goTo(pageIndex, t = 0.72) {
        if (!bookOpen) return;
        stage = Math.max(-1, Math.min(STOPS.length + 1, Math.round(pageIndex)));
        localT = clamp01(t);
        paused = true;
        inspectFrozen = true;
        chirpPlayedForVisit = true;
        sparklePlayedForVisit = true;
        syncUI();
        if (built) {
          updateWorld(0, true);
          post.render(worldElapsed);
        }
      },
      setTilt(yaw = 0, pitch = 0) {
        targetTiltYaw = tiltYaw = yaw;
        targetTiltPitch = tiltPitch = pitch;
        if (built && bookOpen) {
          updateWorld(0, true);
          post.render(worldElapsed);
        }
      },
      state: () => ({
        active: bookOpen,
        thanksActive: thanksOpen,
        page: stage,
        localT,
        paused,
        sparrowReady,
        built,
      }),
    },
  };
}
