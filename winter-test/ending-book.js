// 3D Papercraft Pop-up Picture Book Ending & Thank-You Screen (Papercraft Cinema Edition)
// Uses MIT-licensed papercraft core (Copyright (c) 2026 Shikhar, ./papercraft/) lazy-loaded on demand.
// Story flow:
//   1. Hardcover book opens wide on a warm wooden table -> village pops up in overview as Piyo & Strawberry Santa start walking
//   2. Camera zooms tightly onto Piyo & Strawberry Santa with macro tilt-shift DOF (blurred foreground/background)
//   3. As the two walk along the winding snowy cobblestone road, houses, trees, lamps, bridges & rabbit cutouts pop up ahead of them
//   4. Time of day shifts seamlessly from bright winter morning -> golden twilight -> starry night
//   5. At house 8 (すずめのいるお家), Fumio's sparrow plush (sparrow-plush.glb) pops up on the window shelf to greet them ("ちゅん♪")
//   6. At Tree Plaza (finale), camera glides back out to reveal the grand Christmas tree, 8 cheering Santas & the glowing village -> book closes gently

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

// Centralized Japanese strings for future localization.
const TEXT = {
  dialogLabel: 'クリスマスの 飛び出す絵本',
  skip: 'スキップ',
  prev: '◀ まえへ',
  next: 'つぎへ ▶',
  pause: '⏸ とめる',
  play: '▶ つづきから',
  hint: 'ドラッグで 角度をかえられるよ · 矢印キーで 移動できるよ',
  sparrowBubble: 'ちゅん♪',
  coverTitle: 'うさぽん村の\nクリスマス',
  loadingBook: '飛び出す絵本を ひらいています…',
  counterFormat: (n, total) => `${n} / ${total}`,
  thanksTitle: 'メリークリスマス！',
  thanksBody:
    'うさぽん村の みんなに\nお手紙を とどけてくれて ありがとう！\nピヨちゃんと いちごサンタの ものがたりは\nこれからも つづくよ。',
  thanksReturn: '町にもどる',
  thanksReplay: 'もういちど みる',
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

const HERO_HOUSE_IDS = new Set([
  'letter', 'gift', 'rabbit-pair', 'chimney', 'lanterns', 'books', 'keeper', 'shelter', 'mill',
]);

// All 9 story stops placed at their REAL Usapon Village (layout.js) positions!
const STOPS = [
  {
    id: 'letter',
    layoutId: 'letter',
    img: './assets/ending/letter.png',
    title: '緑のドアのお家',
    caption: 'いちばん さいしょに お手紙を とどけたよ',
    duration: 7.4,
    mood: 0.0, // morning
    road: [toBookX(-1.4), toBookZ(-74.2)],
    house: [toBookX(-0.82), toBookZ(-79.6), 0.08],
    cutout: [toBookX(4.8), toBookZ(-79.2), -0.22],
    camDist: 25,
    camYaw: -0.32,
  },
  {
    id: 'gift',
    layoutId: 'gift',
    img: './assets/ending/gift.png',
    title: 'くまさんのいるお家',
    caption: 'くまさんも 「おかえり」って よろこんでいたね',
    duration: 6.4,
    mood: 0.10,
    road: [toBookX(-1.4), toBookZ(-63.4)],
    house: [toBookX(-6.35), toBookZ(-70.1), 0.36],
    cutout: [toBookX(-13.8), toBookZ(-67.8), 0.24],
    camDist: 21.5,
    camYaw: 0.56,
  },
  {
    id: 'rabbit-pair',
    layoutId: 'rabbit-pair',
    img: './assets/ending/rabbit-pair.png',
    title: 'ふたりのお家',
    caption: '青緑と 紫の 玄関。ふたり なかよしだね！',
    duration: 7.0,
    mood: 0.34,
    road: [toBookX(24.0), toBookZ(-67.6)],
    house: [toBookX(24.0), toBookZ(-74.15), -0.10],
    cutout: [toBookX(33.2), toBookZ(-71.2), -0.26],
    cutoutHeight: 6.0,
    camDist: 28.5,
    camYaw: 0.14,
  },
  {
    id: 'firewood',
    layoutId: 'chimney',
    img: './assets/ending/firewood.png',
    title: '軒下に薪のお家',
    caption: '軒下の 薪と ぽかぽか あったかい お家',
    duration: 6.4,
    mood: 0.62, // warm afternoon -> dusk
    road: [toBookX(20.6), toBookZ(-81.2)],
    house: [toBookX(24.85), toBookZ(-86.8), -0.46],
    cutout: [toBookX(16.6), toBookZ(-86.0), 0.22],
    camDist: 25.5,
    camYaw: -0.28,
  },
  {
    id: 'lanterns',
    layoutId: 'lanterns',
    img: './assets/ending/lanterns.png',
    title: 'ランタン屋さん',
    caption: 'ランタンの あかりみたいに こころが ぽかぽか',
    duration: 6.6,
    mood: 0.90, // warm golden dusk
    road: [toBookX(28.2), toBookZ(-85.5)],
    house: [toBookX(31.6), toBookZ(-91.7), -0.45],
    cutout: [toBookX(38.6), toBookZ(-89.2), -0.28],
    camDist: 25.5,
    camYaw: -0.24,
  },
  {
    id: 'books',
    layoutId: 'books',
    img: './assets/ending/books.png',
    title: '本屋さん',
    caption: 'すてきな 絵本の においが いっぱいだったよ',
    duration: 6.4,
    mood: 1.18, // deep golden twilight
    road: [toBookX(2.0), toBookZ(-85.6)],
    house: [toBookX(1.45), toBookZ(-91.96), 0.12],
    cutout: [toBookX(8.6), toBookZ(-90.4), -0.20],
    camDist: 25.5,
    camYaw: 0.08,
  },
  {
    id: 'bell',
    layoutId: 'keeper',
    img: './assets/ending/bell.png',
    title: '真鍮の鐘のお家',
    caption: '坂の 上まで いっしょに のぼったね！',
    duration: 6.6,
    mood: 1.48, // twilight -> night
    road: [toBookX(3.8), toBookZ(-101.8)],
    house: [toBookX(3.3), toBookZ(-108.5), 0.16],
    cutout: [toBookX(10.6), toBookZ(-106.5), -0.18],
    camDist: 26,
    camYaw: -0.08,
  },
  {
    id: 'sparrow',
    layoutId: 'shelter',
    img: './assets/ending/sparrow.png',
    title: 'すずめのいるお家',
    caption: 'まどべの すずめさんも 「ちゅん♪ ありがとう」',
    duration: 8.6,
    mood: 1.76, // starry night right below the Castle!
    road: [toBookX(29.2), toBookZ(-106.4)],
    house: [toBookX(29.75), toBookZ(-113.4), 0.16],
    cutout: [toBookX(37.6), toBookZ(-110.8), -0.18],
    camDist: 21.0,
    camYaw: 0.48,
  },
  {
    id: 'finale',
    layoutId: 'tree',
    img: null,
    title: 'ツリー広場',
    caption: 'みんなの お手紙が そろって、大きな ツリーが かがやいたよ！',
    duration: 8.6,
    mood: 2.0, // full starry Christmas night!
    road: [toBookX(3.2), toBookZ(-66.8)],
    house: [toBookX(MAP_TREE.x + 1.8), toBookZ(MAP_TREE.z + 0.6), 0],
    cutout: null,
    camDist: 44,
    camYaw: 0.04,
  },
];

const COVER_DURATION = 5.6;
const CLOSING_DURATION = 3.4;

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

// 3 key lighting moods: 0 = crisp snowy winter morning, 1 = golden twilight, 2 = starry Christmas night
const MOOD_TABLE = [
  {
    // 0: Snowy winter morning (lilac-blue snow shadows, crisp warm sun)
    key: 0xffe4be, ki: 2.85,
    fill: 0xdce6ff, fi: 0.92,
    sky: 0xfff5e4, skyG: 0x9aa6c6, si: 0.56,
    leak: 0x6c7db4, wrap: 0.30, trans: 0.32, transTint: 0xffc68a,
    glow: 0.30,
    haze: 0xd8e0ee, hazeAmt: 0.22,
    aoTint: 0x4b5882, shadowTint: 0x2c3658, shadowLift: 0.028,
    exposure: 0.88, bgTop: 0x4f435a,
  },
  {
    // 1: Warm golden dusk (amber shadows, glowing windows & lanterns)
    key: 0xffb676, ki: 2.65,
    fill: 0xbda4d8, fi: 0.78,
    sky: 0xffd5ae, skyG: 0x6f5578, si: 0.44,
    leak: 0x824c58, wrap: 0.35, trans: 0.34, transTint: 0xffa460,
    glow: 1.25,
    haze: 0xc29596, hazeAmt: 0.26,
    aoTint: 0x5c3640, shadowTint: 0x2e1a28, shadowLift: 0.032,
    exposure: 0.84, bgTop: 0x3f2f47,
  },
  {
    // 2: Starry Christmas night (deep luminous indigo sky, jewel-bright golden windows & tree star)
    key: 0xaac4ff, ki: 1.75,
    fill: 0x8ea4e4, fi: 0.78,
    sky: 0x8ca2e0, skyG: 0x353258, si: 0.56,
    leak: 0x283a7c, wrap: 0.44, trans: 0.18, transTint: 0x8cb0ff,
    glow: 1.85,
    haze: 0x2c3462, hazeAmt: 0.24,
    aoTint: 0x1e2854, shadowTint: 0x182044, shadowLift: 0.044,
    exposure: 0.90, bgTop: 0x242c54,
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
  };
}

// Procedural hardcover texture ("うさぽん村の クリスマス" in gold foil over crimson bookcloth)
function makeCoverTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 1024;
  const g = c.getContext('2d');
  // Rich crimson linen base
  const bg = g.createLinearGradient(0, 0, 768, 1024);
  bg.addColorStop(0, '#a62637');
  bg.addColorStop(0.5, '#8f1e2e');
  bg.addColorStop(1, '#731624');
  g.fillStyle = bg;
  g.fillRect(0, 0, 768, 1024);
  // Subtle cloth weave
  g.strokeStyle = 'rgba(255, 232, 200, 0.05)';
  g.lineWidth = 1;
  for (let y = 0; y < 1024; y += 6) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(768, y); g.stroke();
  }
  for (let x = 0; x < 768; x += 6) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke();
  }
  // Gold foil double border
  g.strokeStyle = '#f2cc78';
  g.lineWidth = 6;
  g.strokeRect(46, 46, 676, 932);
  g.strokeStyle = 'rgba(255, 224, 146, 0.65)';
  g.lineWidth = 2;
  g.strokeRect(62, 62, 644, 900);
  // Corner stars
  const drawStar = (cx, cy, r) => {
    g.fillStyle = '#f6d584';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.36;
      if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  };
  [[92, 92], [676, 92], [92, 932], [676, 932]].forEach(([x, y]) => drawStar(x, y, 16));
  // Title cartouche
  g.fillStyle = 'rgba(72, 12, 22, 0.38)';
  g.strokeStyle = '#f2cc78';
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(108, 172, 552, 236, 26);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff1cf';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 58px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
  const lines = TEXT.coverTitle.split('\n');
  lines.forEach((ln, idx) => g.fillText(ln, 384, 256 + idx * 74));
  // Center gold emblem: layered Christmas tree in circle
  g.strokeStyle = '#f2cc78';
  g.lineWidth = 4;
  g.beginPath(); g.arc(384, 610, 126, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#f6d584';
  const tiers = [
    [384, 514, 330, 584, 438, 584],
    [384, 556, 314, 636, 454, 636],
    [384, 604, 298, 688, 470, 688],
  ];
  for (const [ax, ay, bx, by, cx, cy] of tiers) {
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.fill();
  }
  g.fillRect(368, 688, 32, 26);
  drawStar(384, 502, 20);
  // Holly leaves + berries below
  g.fillStyle = '#3f7651';
  g.beginPath(); g.ellipse(342, 796, 40, 18, -0.25, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(426, 796, 40, 18, 0.25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e54658';
  [[384, 792], [372, 804], [396, 804]].forEach(([x, y]) => {
    g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
  });
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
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
  return { total, atDist, nearestDist };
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

  // User camera tilt drag
  let tiltYaw = 0, tiltPitch = 0, targetTiltYaw = 0, targetTiltPitch = 0;
  let dragging = false, dragStartX = 0, dragStartY = 0, dragStartYaw = 0, dragStartPitch = 0;
  let swipeStartX = 0, swipeStartY = 0;

  let onBookDone = null;
  let onThanksReturn = null;
  let onThanksReplay = null;

  // Lazy-loaded modules & assets
  let depsPromise = null;
  let deps = null; // { P2, P3, PM, assets, images: Map, sparrowGLB }
  let sparrowReady = false;
  let chirpPlayedForVisit = false;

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
    snowParticles: null,
    plazaLight: null,
    sparrowLight: null,
    waterwheelPivot: null,
  };

  // DOM elements
  let domReady = false;
  let overlay = null, canvas = null, counterEl = null, dotsWrap = null, dotEls = [];
  let captionCard = null, titleEl = null, captionEl = null;
  let prevBtn = null, playBtn = null, nextBtn = null, skipBtn = null;
  let loadingEl = null;
  let thanksOverlay = null, thanksReturnBtn = null, thanksReplayBtn = null;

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
    counterEl = document.createElement('span');
    counterEl.className = 'eb-counter';
    counterEl.textContent = TEXT.counterFormat(1, STOPS.length);
    progress.append(dotsWrap, counterEl);

    skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'eb-skip';
    skipBtn.textContent = TEXT.skip;
    skipBtn.addEventListener('click', () => finishBook(true));

    topBar.append(progress, skipBtn);
    overlay.append(topBar);

    const bottom = document.createElement('div');
    bottom.className = 'eb-bottom';

    captionCard = document.createElement('div');
    captionCard.className = 'eb-caption-card is-hidden';
    titleEl = document.createElement('p');
    titleEl.className = 'eb-title';
    captionEl = document.createElement('p');
    captionEl.className = 'eb-caption';
    captionCard.append(titleEl, captionEl);

    const controls = document.createElement('div');
    controls.className = 'eb-controls';
    prevBtn = document.createElement('button');
    prevBtn.type = 'button'; prevBtn.className = 'eb-ctrl'; prevBtn.textContent = TEXT.prev;
    prevBtn.addEventListener('click', () => stepStop(-1));

    playBtn = document.createElement('button');
    playBtn.type = 'button'; playBtn.className = 'eb-ctrl eb-play'; playBtn.textContent = TEXT.pause;
    playBtn.addEventListener('click', () => {
      inspectFrozen = false;
      paused = !paused;
      syncUI();
    });

    nextBtn = document.createElement('button');
    nextBtn.type = 'button'; nextBtn.className = 'eb-ctrl'; nextBtn.textContent = TEXT.next;
    nextBtn.addEventListener('click', () => stepStop(1));

    controls.append(prevBtn, playBtn, nextBtn);

    const hint = document.createElement('div');
    hint.className = 'eb-hint';
    hint.textContent = TEXT.hint;

    bottom.append(captionCard, controls, hint);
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

    actions.append(thanksReturnBtn, thanksReplayBtn);
    card.append(thTitle, thBody, actions);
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

    // Warm festive practical lights positioned at REAL Tree Plaza & Sparrow house coordinates!
    const plazaLight = new T.PointLight(0xffcb78, 0, 56, 1.2);
    plazaLight.position.set(STOPS[8].house[0], 9.5, STOPS[8].house[1] + 2.5);
    scene.add(plazaLight);
    specialRig.plazaLight = plazaLight;

    const sparrowLight = new T.PointLight(0xffd68e, 0, 24, 1.3);
    sparrowLight.position.set(STOPS[7].house[0], 4.2, STOPS[7].house[1] + 4.8);
    scene.add(sparrowLight);
    specialRig.sparrowLight = sparrowLight;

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
      exposure: 0.88,
      tint: [1.02, 0.99, 0.98],
      saturation: 0.96,
      contrast: 1.14,
      greenDesat: 0.18,
      shadowTint: '#2c3658',
      shadowLift: 0.028,
      haze: '#d8e0ee',
      hazeStart: 42,
      hazeEnd: 135,
      hazeAmount: 0.22,
      vignette: 0.06,
      vignetteColor: '#1e1628',
      grain: 0.012,
      chroma: 0.4,
      sharpen: isMobile ? 0.15 : 0.28,
    });

    // Build REAL Usapon Village walking route (from North Gate -> Stone Bridge past Waterwheel -> 8 houses -> Tree Plaza!)
    const roadControl = [
      [toBookX(0.0), toBookZ(-39.5)],        // Start at 北門 (gate.glb)!
      [toBookX(2.4), toBookZ(-46.5)],
      [toBookX(MAP_BRIDGE.x), toBookZ(-52.5)],
      [toBookX(MAP_BRIDGE.x), toBookZ(-60.0)], // Crossing 石のアーチ橋 right beside 回る水車!
      [toBookX(MAP_BRIDGE.x), toBookZ(-67.0)],
      STOPS[0].road,                          // 1. 緑のドアのお家 (letter)
      STOPS[1].road,                          // 2. くまさんのいるお家 (gift)
      [toBookX(7.5), toBookZ(-66.5)],
      [toBookX(16.0), toBookZ(-66.8)],
      STOPS[2].road,                          // 3. ふたりのお家 (rabbit-pair)
      [toBookX(21.5), toBookZ(-74.5)],
      STOPS[3].road,                          // 4. 軒下に薪のお家 (chimney)
      STOPS[4].road,                          // 5. ランタン屋さん (lanterns)
      [toBookX(16.0), toBookZ(-86.5)],
      STOPS[5].road,                          // 6. 本屋さん (books)
      [toBookX(1.5), toBookZ(-94.0)],
      STOPS[6].road,                          // 7. 真鍮の鐘のお家 (keeper)
      [toBookX(14.5), toBookZ(-105.0)],
      STOPS[7].road,                          // 8. すずめのいるお家 (shelter, below 城門 & うさぽん城!)
      [toBookX(16.5), toBookZ(-96.0)],
      [toBookX(10.5), toBookZ(-82.5)],
      STOPS[8].road,                          // 9. ツリー広場 フィナーレ!
    ];
    const roadCurve = P2.pathLine(roadControl, { step: 0.85 });
    roadSampler = makePolylineSampler(roadCurve.pts);
    stopArcDists = STOPS.map((s) => roadSampler.nearestDist(s.road[0], s.road[1]));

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

    // Physical hardcover pop-up book container
    const bookRoot = new T.Group();
    scene.add(bookRoot);

    const clothMat = P3.paperMaterial({ color: '#962233', normalMap: paper.normalMap, normalScale: 0.35 });
    const frontCoverTex = makeCoverTexture();
    const frontCoverMat = P3.paperMaterial({ map: frontCoverTex, normalMap: paper.normalMap, normalScale: 0.22 });
    const edgeMat = P3.paperMaterial({ color: '#ece1cc', normalMap: paper.normalMap, normalScale: 0.25 });
    const endpaperMat = P3.paperMaterial({ color: '#f3e5cc', normalMap: paper.normalMap, normalScale: 0.25 });

    // Printed full spread ground texture
    const groundTex = makePrintedGroundTexture(P2, paper.sheet, roadCurve.pts, riverCurve.pts);
    const groundMat = P3.paperMaterial({
      map: groundTex,
      normalMap: paper.normalMap,
      normalScale: 0.34,
    });

    // Right half (back cover + right page block)
    const backCover = new T.Mesh(new T.BoxGeometry(HALF_W + 2.2, COVER_T, BOOK_D + 3.2), [
      clothMat, clothMat, endpaperMat, clothMat, clothMat, clothMat,
    ]);
    backCover.position.set((HALF_W + 2.2) / 2 - 0.2, -PAGE_H - COVER_T / 2, 0);
    backCover.receiveShadow = true;
    backCover.castShadow = true;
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

    const frontCover = new T.Mesh(new T.BoxGeometry(HALF_W + 2.2, COVER_T, BOOK_D + 3.2), [
      clothMat, clothMat, frontCoverMat, endpaperMat, clothMat, clothMat,
    ]);
    frontCover.position.set((HALF_W + 2.2) / 2 - 0.2, PAGE_H / 2 + COVER_T / 2, 0);
    frontCover.castShadow = true;
    frontCover.receiveShadow = true;
    leftPivot.add(frontCover);

    const leftBlock = new T.Mesh(new T.BoxGeometry(HALF_W, PAGE_H * 0.96, BOOK_D), edgeMat);
    leftBlock.position.set(HALF_W / 2, 0, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    leftPivot.add(leftBlock);

    // Rounded spine (visible on left edge when closed, tucked cleanly below when open!)
    const spine = new T.Mesh(new T.CylinderGeometry(1.85, 1.85, BOOK_D + 3.2, 14), clothMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -PAGE_H * 0.5, 0);
    spine.castShadow = true;
    bookRoot.add(spine);

    // Golden silk bookmark ribbon peeking from the front edge
    const ribbon = new T.Mesh(
      new T.BoxGeometry(2.6, 0.14, 11),
      P3.paperMaterial({ color: '#e6b858', normalMap: paper.normalMap, normalScale: 0.2 })
    );
    ribbon.position.set(14, -PAGE_H - 0.05, BOOK_D / 2 + 3.2);
    ribbon.rotation.y = 0.14;
    ribbon.castShadow = true;
    bookRoot.add(ribbon);

    // Full printed spread ground sheet (fades/reveals once cover opens past ~35%)
    const groundSheet = new T.Mesh(new T.PlaneGeometry(BOOK_W, BOOK_D), groundMat);
    groundSheet.rotation.x = -Math.PI / 2;
    groundSheet.position.y = 0.02;
    groundSheet.receiveShadow = true;
    bookRoot.add(groundSheet);

    // Container for all pop-up diorama pieces on top of the open spread
    const worldGroup = new T.Group();
    worldGroup.position.y = 0.04;
    bookRoot.add(worldGroup);

    // Helper to register any piece on a papercraft FlapSpring hinge!
    // triggerDist: road arc distance at which this piece pops up! (Negative = pops right when book opens!)
    function addPopup(node, { x, z, yaw = 0, size = 0.45, rest = 0, triggerDist = -1, flat = -Math.PI / 2 + 0.015 } = {}) {
      const h = P3.hinge(node, {
        at: new T.Vector3(x, 0, z),
        yaw,
        open: 0,
        size,
        flat,
        rest,
      });
      h.reset(0);
      worldGroup.add(h.group);
      const item = { h, x, z, triggerDist, wasOpen: false, seed: (x * 13.7 + z * 7.3) };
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

    // 1. Build all 8 postcard houses (with in-game 3D signature features!), Tree Plaza Grand Christmas Tree (fir.glb),
    //    and Fumio's 8 rabbit die-cut illustrations at their REAL Usapon Village (layout.js) positions!
    const propFactory = assets.createVillagePropFactories(paper, { glowTargets });

    STOPS.forEach((stop, idx) => {
      const roadD = stopArcDists[idx];
      // Pop up ahead of Piyo & Santa so the town rises magically as they walk!
      const lead = idx === 0 ? -1 : idx === STOPS.length - 1 ? -1 : roadD - 26;

      if (stop.id !== 'finale') {
        const [hx, hz, hyaw] = stop.house;
        const builtHouse = assets.createHousePiece(stop.id, paper, { seed: 100 + idx * 17, glowTargets });
        // Attach unmistakable 3D in-game signature accents (teddy bear showcase, books, lanterns, firewood, brass bell!)
        props.attachHouseSignature3D(stop.id, builtHouse, glowTargets);
        addPopup(builtHouse.group, {
          x: hx, z: hz, yaw: hyaw, size: 0.62, rest: (idx % 2 ? 0.02 : -0.02), triggerDist: lead,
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
            const targetH = 2.05;
            const sc = targetH / hSpan;
            clone.scale.setScalar(sc);
            clone.position.set(0, -box.min.y * sc, 0);
            clone.traverse((o) => {
              if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
            });
            pivot.add(clone);
            specialRig.sparrowModel = clone;
          } else {
            const fb = assets.createPaperSparrowFallback(paper);
            pivot.add(fb.group);
            specialRig.sparrowModel = fb.group;
          }
          pivot.scale.setScalar(0.001);

          // Crisp papercraft "ちゅん♪" speech bubble beside the sparrow
          const bubble = assets.createChirpBubbleCard(paper, TEXT.sparrowBubble);
          bubble.group.position.set(1.55, 2.15, 0.55);
          bubble.group.scale.setScalar(0.001);
          anchor.add(bubble.group);
          specialRig.chirpBubble = bubble.group;
        }

        // Fumio's hand-drawn rabbit + Buche de Noel die-cut illustration as a true papercraft imageCard!
        const img = images.get(stop.id);
        if (img && stop.cutout) {
          const [cx, cz, cyaw] = stop.cutout;
          const card = P3.imageCard(img, {
            height: stop.cutoutHeight || 5.2,
            paper,
            thickness: 0.11,
            back: 'kraft',
            contact: 0.22,
            tooth: 0.32,
            alphaTest: 0.32,
            rim: 0.04,
            maxPx: 512,
          });
          addPopup(card, {
            x: cx, z: cz, yaw: cyaw, size: 0.42, rest: -0.04, triggerDist: lead + 4.0,
          });
        }
      } else {
        // Grand Finale Tree Plaza centerpiece: ACTUAL in-game fir.glb decorated like tree-celebration.js!
        const [tx, tz] = stop.house;
        const treePiece = glbs.fir
          ? props.makeGameGrandChristmasTree(glbs.fir, 11.4, glowTargets)
          : assets.createHousePiece('finale-tree', paper, { seed: 777, glowTargets });
        addPopup(treePiece.group, {
          x: tx, z: tz, yaw: 0, size: 0.85, rest: 0, triggerDist: -1,
        });
        specialRig.finaleTreeStar = treePiece.starPivot || null;

        // 8 cheering Strawberry Santa die-cut standees (Fumio's strawberry-santa.png!) around the grand tree,
        // leaving the south bridge entrance wide open for Piyo & Santa!
        const santaAngles = [-2.35, -1.85, -1.35, -0.82, 0.82, 1.35, 1.85, 2.35];
        santaAngles.forEach((ang, s) => {
          const rad = 5.4 + (s % 2) * 1.15;
          const sx = tx + Math.sin(ang) * rad;
          const sz = tz + Math.cos(ang) * rad;
          const santa = makeCharacterCutoutDoll(
            santaImg, 2.55, () => assets.createPaperStrawberrySanta(paper, { seed: 50 + s })
          );
          const item = addPopup(santa.group, {
            x: sx, z: sz, yaw: -Math.sin(ang) * 0.24, size: 0.32, rest: 0, triggerDist: roadD - 12 + s * 0.7,
          });
          specialRig.finaleSantas.push({ doll: santa, item, phase: s * 0.78 });
        });
      }
    });

    // 2. REAL IN-GAME USAPON VILLAGE LANDMARKS (from layout.js + browser-cached GLB models!)
    //    北門 (gate.glb), 石のアーチ橋 (bridge), 回る水車小屋 (mill), 城門 (hillGate), うさぽん城 (castle.glb),
    //    チョーク看板 (chalk-sign.glb), クリスマスほうき (christmas-broom.glb)!
    if (glbs.gate) {
      const gateNode = props.normalizeGlb(glbs.gate, 6.2);
      addPopup(gateNode, {
        x: toBookX(0), z: toBookZ(-41), yaw: 0, size: 0.65, rest: 0, triggerDist: -1,
      });
    }

    // Iconic Stone Arch Bridge with 4 glowing pier lanterns crossing the real river!
    const bridgeZ = toBookZ((MAP_BRIDGE.a + MAP_BRIDGE.b) * 0.5);
    const bridgeLen = Math.abs(toBookZ(MAP_BRIDGE.b) - toBookZ(MAP_BRIDGE.a)) + 1.2;
    const bridgeNode = props.makeGameStoneBridge(bridgeLen, MAP_BRIDGE.halfWidth * 2 * MAP_SX, glowTargets);
    addPopup(bridgeNode, {
      x: toBookX(MAP_BRIDGE.x), z: bridgeZ, yaw: 0, size: 0.52, rest: 0, triggerDist: -1,
    });

    // Iconic Watermill & CONTINUOUSLY SPINNING 12-spoke wooden waterwheel right beside the bridge!
    const millHouse = MAP_HOUSES.find((h) => h.id === 'mill');
    if (millHouse) {
      const millRig = props.makeGameWatermill(paper, P3, { seed: 77, glowTargets });
      addPopup(millRig.group, {
        x: toBookX(millHouse.x), z: toBookZ(millHouse.z), yaw: millHouse.yaw, size: 0.62, rest: 0, triggerDist: -1,
      });
      specialRig.waterwheelPivot = millRig.wheelPivot;
    }

    // Stone Hill Gate (城門) on the road up to the Castle!
    const hillGateNode = props.makeGameHillGate(glowTargets);
    addPopup(hillGateNode, {
      x: toBookX(MAP_HILL_GATE.x), z: toBookZ(MAP_HILL_GATE.z), yaw: 0, size: 0.58, rest: 0,
      triggerDist: stopArcDists[6] - 14,
    });

    // ACTUAL Usapon Castle (castle.glb) towering majestically on the northern hill behind すずめのいるお家!
    const castleNode = glbs.castle
      ? props.normalizeGlb(glbs.castle, 19.5, { tintSnow: true, snowBias: 0.16 })
      : assets.createHousePiece('castle', paper, { seed: 404, glowTargets }).group;
    addPopup(castleNode, {
      x: toBookX(MAP_CASTLE.x), z: toBookZ(MAP_CASTLE.z + 8.5), yaw: 0, size: 0.92, rest: 0,
      triggerDist: -1,
    });

    // Real in-game chalk-sign.glb & christmas-broom.glb accents at Tree Plaza!
    if (glbs.sign) {
      const signNode = props.normalizeGlb(glbs.sign, 2.0);
      addPopup(signNode, {
        x: STOPS[8].house[0] + 4.8, z: STOPS[8].house[1] + 2.8, yaw: -0.32, size: 0.28, rest: 0, triggerDist: -1,
      });
    }
    if (glbs.broom) {
      const broomNode = props.normalizeGlb(glbs.broom, 1.35);
      addPopup(broomNode, {
        x: STOPS[0].house[0] + 3.2, z: STOPS[0].house[1] + 1.8, yaw: 0.35, size: 0.24, rest: 0, triggerDist: -1,
      });
    }

    // Supporting real Usapon Village town houses from layout.js (bakery, tea, tailor, herbs, loom, cider, etc.)!
    // Skip any supporting house that sits directly inside a hero stop's foreground camera sightline!
    const SIGHTLINE_SKIP = new Set(['tower']);
    for (const h of MAP_HOUSES) {
      if (HERO_HOUSE_IDS.has(h.id) || SIGHTLINE_SKIP.has(h.id)) continue;
      const bx = toBookX(h.x), bz = toBookZ(h.z);
      // Skip if right on top of a hero cutout card, hero stop road, or Tree Plaza center
      if (STOPS.some((s) => s.cutout && Math.hypot(bx - s.cutout[0], bz - s.cutout[1]) < 5.4)) continue;
      if (STOPS.some((s) => s.road && Math.hypot(bx - s.road[0], bz - s.road[1]) < 5.8)) continue;
      if (Math.hypot(bx - STOPS[8].house[0], bz - STOPS[8].house[1]) < 7.5) continue;
      const supNode = props.makeSupportingVillageHouse(h, glowTargets);
      const hd = roadSampler.nearestDist(bx, bz);
      addPopup(supNode, {
        x: bx, z: bz, yaw: h.yaw, size: 0.56, rest: 0, triggerDist: bz > 14 ? -1 : hd - 26,
      });
    }

    // REAL in-game street lamps (lamp.glb) placed at the REAL layout.js streetLamps coordinates!
    const usedLamps = [];
    for (let i = 0; i < MAP_LAMPS.length; i++) {
      const [lvx, lvz] = MAP_LAMPS[i];
      const lx = toBookX(lvx), lz = toBookZ(lvz);
      if (Math.abs(lx) > HALF_W - 6 || Math.abs(lz) > BOOK_D / 2 - 5) continue;
      if (usedLamps.some(([ux, uz]) => Math.hypot(lx - ux, lz - uz) < 6.5)) continue;
      if (STOPS.some((s) => s.cutout && Math.hypot(lx - s.cutout[0], lz - s.cutout[1]) < 3.4)) continue;
      usedLamps.push([lx, lz]);
      const lampNode = glbs.lamp
        ? props.makeGameStreetLamp(glbs.lamp, 3.6, glowTargets)
        : propFactory.makeStreetLamp(300 + i);
      const ld = roadSampler.nearestDist(lx, lz);
      addPopup(lampNode, {
        x: lx, z: lz, yaw: (i % 2 ? 0.3 : -0.3), size: 0.30, rest: 0, triggerDist: lz > 12 ? -1 : ld - 24,
      });
    }

    // Keep-clear check for background snow hills & real snowy fir forest (fir.glb)
    const r = P2.rng(90210);
    const keepClear = (x, z, minRoad = 4.6) => {
      if (Math.abs(x) > HALF_W - 6 || Math.abs(z) > BOOK_D / 2 - 5) return false;
      if (roadCurve.dist(x, z) < minRoad) return false;
      if (riverCurve.dist(x, z) < 4.5) return false;
      if (Math.hypot(x - STOPS[8].house[0], z - STOPS[8].house[1]) < 10.5) return false;
      if (Math.hypot(x - toBookX(0), z - toBookZ(-41)) < 7.5) return false; // North Gate
      if (Math.hypot(x - toBookX(MAP_CASTLE.x), z - toBookZ(MAP_CASTLE.z + 3.5)) < 13) return false; // Castle
      for (const s of STOPS) {
        if (s.house && Math.hypot(x - s.house[0], z - s.house[1]) < 6.6) return false;
        if (s.cutout && Math.hypot(x - s.cutout[0], z - s.cutout[1]) < 4.8) return false;
      }
      for (const h of MAP_HOUSES) {
        if (Math.hypot(x - toBookX(h.x), z - toBookZ(h.z)) < 5.2) return false;
      }
      return true;
    };

    // Layered papercraft snow-drift hills framing the foreground & northern castle skyline!
    const hillConfigs = [
      [-52, 44, 15, 4.2, '#e4e8f2'], [-24, 46, 16, 4.4, '#dce2ef'], [16, 45, 16, 4.2, '#e6e8f0'], [48, 42, 16, 4.5, '#dde2ee'],
      [-54, 10, 14, 4.0, '#dfe5f1'], [52, 6, 14, 4.0, '#dce2ef'],
      [-52, -40, 18, 6.2, '#d3dbea'], [-24, -44, 18, 6.0, '#cfd8e8'], [44, -42, 18, 6.0, '#d2dae9'],
    ];
    hillConfigs.forEach(([hx, hz, hw, hh, tint], i) => {
      const hd = roadSampler.nearestDist(hx, hz);
      addPopup(propFactory.makeSnowHill(500 + i, hw, hh, tint), {
        x: hx, z: hz, yaw: (r() - 0.5) * 0.35, size: 0.55, rest: 0, triggerDist: hz > 16 ? -1 : hd - 28,
      });
    });

    // Real snowy fir trees (fir.glb!) ringing the village, riverbanks & Castle hillside!
    const placedTrees = [];
    for (let i = 0; i < 40; i++) {
      let tx = 0, tz = 0, ok = false;
      for (let tries = 0; tries < 24; tries++) {
        tx = (r() - 0.5) * (BOOK_W - 14);
        tz = (r() - 0.5) * (BOOK_D - 12);
        if (keepClear(tx, tz, 4.8) && placedTrees.every(([px, pz]) => Math.hypot(tx - px, tz - pz) > 5.0)) {
          ok = true; break;
        }
      }
      if (!ok) continue;
      placedTrees.push([tx, tz]);
      const h = 4.4 + r() * 2.8;
      const firNode = glbs.fir
        ? props.makeGameSnowFir(glbs.fir, h, 600 + i)
        : propFactory.makeFir(600 + i, h / 5.2);
      const td = roadSampler.nearestDist(tx, tz);
      addPopup(firNode, {
        x: tx, z: tz, yaw: r() * Math.PI, size: 0.42, rest: (r() - 0.5) * 0.04, triggerDist: tz > 12 ? -1 : td - 26,
      });
    }

    // Charming snowmen & holly bushes in open snowy clearings
    const extraKinds = ['bush', 'snowman', 'fence', 'bush'];
    for (let i = 0; i < 20; i++) {
      let px = 0, pz = 0, ok = false;
      for (let tries = 0; tries < 20; tries++) {
        px = (r() - 0.5) * (BOOK_W - 18);
        pz = (r() - 0.5) * (BOOK_D - 16);
        if (keepClear(px, pz, 4.2)) { ok = true; break; }
      }
      if (!ok) continue;
      const kind = extraKinds[i % extraKinds.length];
      let node;
      if (kind === 'bush') node = propFactory.makeBush(700 + i, 0.8 + r() * 0.4);
      else if (kind === 'fence') node = propFactory.makeFence(740 + i, 3.6 + r() * 1.2);
      else node = propFactory.makeSnowman(780 + i);
      const pd = roadSampler.nearestDist(px, pz);
      addPopup(node, {
        x: px, z: pz, yaw: (r() - 0.5) * 0.6, size: 0.25, rest: (r() - 0.5) * 0.04, triggerDist: pz > 12 ? -1 : pd - 22,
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

    // 3. Soft drifting paper snowflakes (never cast shadows so no speckled dirt on ground!)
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

  // Blend smoothly between Morning (0) -> Golden Dusk (1) -> Starry Night (2)
  const tmpC1 = new T.Color(), tmpC2 = new T.Color();
  function applyMood(moodVal) {
    if (!lights || !post || !deps) return;
    const { P3 } = deps;
    const m = Math.max(0, Math.min(2, moodVal));
    const idx = m < 1 ? 0 : 1;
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

    const glowVal = lerp(A.glow, B.glow, k);
    for (const g of glowTargets) g.userData?.setGlow?.(glowVal);
    const nightBoost = smoothstep(0.65, 1.85, m);
    if (specialRig.plazaLight) specialRig.plazaLight.intensity = 6.2 * nightBoost;
    if (specialRig.sparrowLight) specialRig.sparrowLight.intensity = 2.6 * nightBoost;

    mixHex(A.bgTop, B.bgTop, scene.background);
    post.o.exposure = lerp(A.exposure, B.exposure, k);
    post.o.hazeAmount = lerp(A.hazeAmt, B.hazeAmt, k);
    post.o.shadowLift = lerp(A.shadowLift, B.shadowLift, k);
    post.o.haze = '#' + mixHex(A.haze, B.haze, new T.Color()).getHexString();
    post.o.aoTint = '#' + mixHex(A.aoTint, B.aoTint, new T.Color()).getHexString();
    post.o.shadowTint = '#' + mixHex(A.shadowTint, B.shadowTint, new T.Color()).getHexString();
    post.apply();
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
    // Portrait phones pull back further on narrow horizontal FOV so house + Piyo + Santa + rabbit cutout ALL fit cleanly!
    const portraitScale = portrait ? 1.78 : 1.0;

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
      // Stage -1: Closed cover -> opens wide -> town starts popping up -> Piyo & Santa stand up and begin walking!
      openAmt = smootherstep(0.20, 0.56, localT);
      const startWalkU = smootherstep(0.68, 1.0, localT);
      roadDist = lerp(2.0, Math.max(4.0, stopArcDists[0] * 0.42), startWalkU);
      walkingSpeed = localT > 0.68 ? 1.0 : 0;
      charPopOpen = localT >= 0.58;
      moodVal = 0;

      // Overview camera framing the whole opening hardcover book & rising real Usapon Village!
      const overviewDist = (portrait ? 186 : 144);
      const closedDist = (portrait ? 132 : 96);
      camDist = lerp(closedDist, overviewDist, smootherstep(0.18, 0.58, localT));
      camPitch = lerp(0.72, 0.62, openAmt);
      camYaw = lerp(-0.08, -0.04, openAmt);
      lookX = lerp(0, -4, startWalkU * 0.5);
      lookY = portrait ? -2.8 : 0.4;
      lookZ = lerp(2, 12, startWalkU * 0.5);
      maxBlur = lerp(3, 7, startWalkU);
    } else if (stage >= 0 && stage < STOPS.length) {
      openAmt = 1;
      charPopOpen = true;
      const stop = STOPS[stage];
      const prevD = stage === 0 ? Math.max(4.0, stopArcDists[0] * 0.42) : stopArcDists[stage - 1];
      const currD = stopArcDists[stage];
      // Walk along the road during first 46% of the stop, then pause happily at the house!
      const walkU = smootherstep(0.0, 0.46, localT);
      roadDist = lerp(prevD, currD, walkU);
      walkingSpeed = localT < 0.46 ? Math.sin(clamp01(localT / 0.46) * Math.PI) : 0;

      // Mood blends smoothly from previous stop to current stop
      const prevMood = stage === 0 ? 0 : STOPS[stage - 1].mood;
      moodVal = lerp(prevMood, stop.mood, smootherstep(0.0, 0.55, localT));

      const sample = roadSampler.atDist(roadDist);
      // Center of interest keeps BOTH Piyo/Santa AND the house + cutout framed cleanly ABOVE the bottom caption card!
      const arriveU = smootherstep(0.28, 0.65, localT);
      const houseX = stop.house[0], houseZ = stop.house[1];
      const cutX = stop.cutout ? stop.cutout[0] : houseX;
      const cutZ = stop.cutout ? stop.cutout[1] : houseZ;
      const midX = stop.id === 'finale' ? houseX : (sample.x * 0.36 + houseX * 0.40 + cutX * 0.24);
      // Push lookZ slightly closer toward the foreground (+Z) so Piyo & Santa sit in the middle-lower third ABOVE the caption card!
      const midZ = stop.id === 'finale' ? (houseZ + 4.8) : (sample.z * 0.66 + houseZ * 0.22 + cutZ * 0.12 + 2.6);

      if (stage === 0) {
        // Dramatic cinematic ZOOM-IN from overview right onto Piyo & Strawberry Santa as they cross the Stone Bridge into Tree Plaza!
        const zoomU = smootherstep(0.0, 0.44, localT);
        const startDist = portrait ? 186 : 144;
        camDist = lerp(startDist, stop.camDist * portraitScale, zoomU);
        camPitch = lerp(0.62, portrait ? 0.44 : 0.39, zoomU);
        camYaw = lerp(-0.04, stop.camYaw, zoomU);
        lookX = lerp(-4, midX, zoomU);
        lookZ = lerp(12, midZ, zoomU);
        lookY = lerp(portrait ? -2.8 : 0.4, portrait ? -0.4 : 1.1, zoomU);
        // Ramp up lush macro tilt-shift background blur as we zoom in!
        maxBlur = lerp(7, 19, zoomU);
      } else if (stage === STOPS.length - 1) {
        // Grand Finale: camera glides smoothly BACK OUT to frame Tree Plaza's decorated fir.glb Christmas Tree, Piyo & 8 cheering Santas!
        const outU = smootherstep(0.15, 0.65, localT);
        const fromDist = STOPS[stage - 1].camDist * portraitScale;
        const toDist = stop.camDist * (portrait ? 1.38 : 1.05);
        camDist = lerp(fromDist, toDist, outU);
        camPitch = lerp(0.39, portrait ? 0.50 : 0.43, outU);
        camYaw = lerp(STOPS[stage - 1].camYaw, stop.camYaw + Math.sin(worldElapsed * 0.22) * 0.10, outU);
        lookX = lerp(sample.x, houseX, outU);
        lookZ = lerp(sample.z + 1.5, houseZ + 5.2, outU);
        lookY = lerp(1.1, portrait ? 0.6 : 2.8, outU);
        maxBlur = lerp(18, 9, outU);
      } else {
        // Macro follow-cam gliding smoothly through the popping-up village with blurred background!
        const prevDist = STOPS[stage - 1].camDist * portraitScale;
        const prevYaw = STOPS[stage - 1].camYaw;
        camDist = lerp(prevDist, stop.camDist * portraitScale, smootherstep(0.0, 0.5, localT));
        camPitch = portrait ? 0.44 : 0.39;
        camYaw = lerp(prevYaw, stop.camYaw, smootherstep(0.0, 0.55, localT)) + Math.sin(worldElapsed * 0.45) * 0.03;
        lookX = lerp(sample.x, midX, arriveU);
        lookZ = lerp(sample.z + 2.2, midZ, arriveU);
        lookY = portrait ? -0.4 : 1.1;
        maxBlur = 19;
      }
    } else {
      // Stage 9: Reverse fold all pop-ups, glide back to book overview, close cover gently!
      const foldU = smootherstep(0.0, 0.35, localT);
      openAmt = 1 - smootherstep(0.32, 0.82, localT);
      foldAllDown = true;
      charPopOpen = localT < 0.18;
      roadDist = stopArcDists[STOPS.length - 1];
      moodVal = lerp(2.0, 1.3, foldU);
      camDist = lerp(52 * portraitScale, (portrait ? 116 : 86), smootherstep(0.0, 0.7, localT));
      camPitch = lerp(0.56, 0.76, smootherstep(0.0, 0.7, localT));
      camYaw = lerp(0, -0.08, smootherstep(0.0, 0.7, localT));
      lookX = lerp(STOPS[8].house[0], 0, smootherstep(0.0, 0.65, localT));
      lookY = portrait ? -1.8 : 1.0;
      lookZ = lerp(STOPS[8].house[1] + 5.2, 2, smootherstep(0.0, 0.65, localT));
      maxBlur = lerp(11, 3, smootherstep(0.0, 0.6, localT));
      closeSparkleT = clamp01((localT - 0.52) / 0.44);
    }

    // Apply book open/close & lighting mood
    bookRig.setOpenAmount(openAmt);
    bookRig.setCloseSparkles(closeSparkleT);
    applyMood(moodVal);

    // Position & animate traveling Piyo + Strawberry Santa along the road!
    const pSample = roadSampler.atDist(roadDist);
    const sSample = roadSampler.atDist(Math.max(0, roadDist - 3.0));
    // Place them side-by-side slightly offset across the path; when paused at a stop, arrange cleanly side-by-side
    // in screen X so sharp road bends never cause Piyo & Santa to overlap!
    const sideOff = 1.15;
    let px = pSample.x - Math.cos(pSample.yaw) * sideOff * 0.55;
    let pz = pSample.z + Math.sin(pSample.yaw) * sideOff * 0.55;
    let sx = sSample.x + Math.cos(sSample.yaw) * sideOff * 0.95;
    let sz = sSample.z - Math.sin(sSample.yaw) * sideOff * 0.95;
    if (stage >= 0 && stage < STOPS.length && localT >= 0.36) {
      const sideU = smootherstep(0.36, 0.54, localT);
      const cx = (pSample.x + sSample.x) * 0.5;
      const cz = (pSample.z + sSample.z) * 0.5;
      // Stand cleanly side-by-side facing the viewer/house (Piyo slightly right or left, ~2.8 units apart)
      px = lerp(px, cx - 1.35, sideU);
      pz = lerp(pz, cz + 0.35, sideU);
      sx = lerp(sx, cx + 1.55, sideU);
      sz = lerp(sz, cz + 0.65, sideU);
    }

    piyoHinge.group.position.set(px, 0, pz);
    santaHinge.group.position.set(sx, 0, sz);

    // Keep Fumio's die-cut Piyo & Strawberry Santa standees facing charmingly toward the viewer/camera
    // (gentle storybook 3/4 tilt so their adorable faces NEVER turn edge-on while walking or greeting!)
    const walkLean = Math.sin(worldElapsed * 2.2) * 0.08;
    const baseCamYaw = camYaw;
    const pYaw = baseCamYaw + (stage >= 0 && localT >= 0.40 ? 0.18 : walkLean + 0.10);
    const sYaw = baseCamYaw + (stage >= 0 && localT >= 0.40 ? -0.18 : -walkLean - 0.10);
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
    const cheerGait = stage >= 0 && stage < STOPS.length && localT >= 0.46 ? 0.35 : 0;
    const walkedPiyo = roadDist * 0.55 + (cheerGait > 0 ? worldElapsed * 1.4 : 0);
    const walkedSanta = roadDist * 0.55 + (cheerGait > 0 ? worldElapsed * 1.65 + 0.8 : 0.6);
    piyoDoll.stride(walkedPiyo, Math.max(walkingSpeed, cheerGait));
    santaDoll.stride(walkedSanta, Math.max(walkingSpeed, cheerGait));

    // Pop up town pieces progressively ahead of Piyo & Santa!
    // During cover open (stage -1, localT > 0.48), pieces with triggerDist < 0 pop up immediately;
    // as Piyo walks forward along roadDist, every piece with triggerDist <= roadDist pops up with FlapSpring!
    const activeWave = stage === -1 ? (localT > 0.48 ? 2.5 : -999) : (foldAllDown ? -999 : roadDist + 3.5);
    for (const item of popItems) {
      const wantOpen = !foldAllDown && openAmt > 0.55 && item.triggerDist <= activeWave;
      if (snapHinges) {
        item.h.reset(wantOpen ? 1 : 0);
        item.wasOpen = wantOpen;
      } else {
        if (wantOpen && !item.wasOpen) {
          const stagger = Math.abs(Math.sin(item.seed)) * 0.22;
          item.h.set(1, stagger);
          item.wasOpen = true;
          sfx.flap(0.75);
        } else if (!wantOpen && item.wasOpen) {
          item.h.set(0, Math.abs(Math.cos(item.seed)) * 0.16);
          item.wasOpen = false;
        }
        // Subtle calm paper sway in winter breeze
        item.h.sway = wantOpen ? PM.windSway(worldElapsed, item.x, item.z, { amp: 0.7, hz: 0.55, heroHeight: 3.4 }) : 0;
        item.h.update(dt);
      }
    }

    // Special House 7: Sparrow Plush "ぴょコっ！" greeting when Piyo & Santa arrive!
    if (specialRig.sparrowPivot) {
      let spScale = 0.001, spY = -0.6, spTilt = 0, bubScale = 0.001;
      if (stage === 7 && localT >= 0.36) {
        const popU = clamp01((localT - 0.36) / 0.16);
        const bounce = easeOutBack(popU, 2.2);
        spScale = Math.max(0.001, bounce);
        spY = lerp(-0.65, 0.0, clamp01(popU));
        if (localT >= 0.50) {
          const greetT = (localT - 0.50) / 0.45;
          // Two joyful greeting hops + adorable head tilt!
          const hop = Math.abs(Math.sin(greetT * Math.PI * 3.0)) * (greetT < 0.75 ? 0.36 : 0.14);
          spY += hop;
          spTilt = Math.sin(greetT * Math.PI * 2.5) * 0.22;
          bubScale = Math.max(0.001, easeOutBack(clamp01((localT - 0.46) / 0.14), 1.8));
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
        specialRig.chirpBubble.position.y = 2.15 + Math.sin(worldElapsed * 4.5) * 0.08;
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
    // House 5: Curling paper chimney smoke puffs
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
        fs.doll.stride(worldElapsed * 1.9 + fs.phase, 0.75);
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

    const finalPitch = Math.max(0.30, Math.min(1.05, camPitch + tiltPitch));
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

    // Point macro tilt-shift lens sharp focus directly at Piyo & Santa (or open spread center)!
    if (stage >= 0 && stage < STOPS.length - 1) {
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
    const inSpread = stage >= 0 && stage < STOPS.length;
    captionCard.classList.toggle('is-hidden', !inSpread);
    if (inSpread) {
      const s = STOPS[stage];
      titleEl.textContent = s.title;
      captionEl.textContent = s.caption;
      counterEl.textContent = TEXT.counterFormat(stage + 1, STOPS.length);
    } else if (stage < 0) {
      counterEl.textContent = TEXT.counterFormat(1, STOPS.length);
    } else {
      counterEl.textContent = TEXT.counterFormat(STOPS.length, STOPS.length);
    }
    dotEls.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === stage);
      dot.classList.toggle('is-done', stage > i);
    });
    prevBtn.disabled = stage <= 0;
    nextBtn.disabled = stage >= STOPS.length - 1;
    playBtn.textContent = paused ? TEXT.play : TEXT.pause;
  }

  function stepStop(dir) {
    if (!bookOpen || closing) return;
    inspectFrozen = false;
    const next = Math.max(0, Math.min(STOPS.length - 1, (stage < 0 ? 0 : stage) + dir));
    stage = next;
    localT = 0.02;
    chirpPlayedForVisit = false;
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
        localT = 0;
        stage += 1;
        chirpPlayedForVisit = false;
        if (stage === 0) sfx.chime();
        else if (stage > 0 && stage < STOPS.length) sfx.chime();
        else if (stage === STOPS.length) sfx.bookOpen();
        if (stage > STOPS.length) {
          finishBook(false);
          return;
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
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (overlay) {
      overlay.classList.remove('is-visible', 'is-closing');
      overlay.hidden = true;
    }
    notify();
  }

  function showThanks({ onReturn, onReplay } = {}) {
    ensureDOM();
    onThanksReturn = onReturn || null;
    onThanksReplay = onReplay || null;
    thanksOpen = true;
    thanksOverlay.hidden = false;
    requestAnimationFrame(() => thanksOverlay.classList.add('is-visible'));
    thanksReturnBtn?.focus();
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
