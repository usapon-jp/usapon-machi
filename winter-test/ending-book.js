import * as T from 'three';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';

// ============================================================================
//  TEXT & SPREAD CONFIGURATION (All Japanese UI & story strings centralized)
// ============================================================================

const TEXT = {
  coverTitle: 'うさぽん村の\nクリスマス',
  coverSubtitle: 'PICTURE BOOK',
  skip: 'スキップ',
  prev: '◀ まえへ',
  next: 'つぎへ ▶',
  pause: '❚❚ いちじていし',
  play: '▶ つづきから',
  hint: 'ドラッグで 傾けられるよ · 矢印キーで めくれるよ',
  sparrowBubble: 'ちゅん♪',
  counterFormat: (n, total) => `${n} / ${total}`,
  thanksTitle: 'メリークリスマス！',
  thanksBody:
    'うさぽん村の みんなに\nお手紙を とどけてくれて ありがとう！\nピヨちゃんと いちごサンタの ものがたりは\nこれからも つづくよ。',
  thanksReturn: '町にもどる',
  thanksReplay: 'もういちど みる',
};

const SPREADS = [
  {
    id: 'letter',
    img: './assets/ending/letter.png',
    title: '緑のドアのお家',
    caption: 'いちばん さいしょに お手紙を とどけたよ',
    duration: 6.5,
    mood: 'day',
    characterPos: [-0.35, 0.88],
  },
  {
    id: 'gift',
    img: './assets/ending/gift.png',
    title: 'くまさんのいるお家',
    caption: 'くまさんも 「おかえり」って よろこんでいたね',
    duration: 6.5,
    mood: 'day',
    characterPos: [0.15, 0.86],
  },
  {
    id: 'books',
    img: './assets/ending/books.png',
    title: '本屋さん',
    caption: 'すてきな 絵本の においが いっぱいだったよ',
    duration: 6.5,
    mood: 'day',
    characterPos: [-0.15, 0.88],
  },
  {
    id: 'lanterns',
    img: './assets/ending/lanterns.png',
    title: 'ランタン屋さん',
    caption: 'ランタンの あかりみたいに こころが ぽかぽか',
    duration: 6.5,
    mood: 'twilight',
    characterPos: [0.12, 0.86],
  },
  {
    id: 'rabbit-pair',
    img: './assets/ending/rabbit-pair.png',
    title: 'ふたりのお家',
    caption: '青緑と 紫の 玄関。ふたり なかよしだね！',
    duration: 6.5,
    mood: 'twilight',
    characterPos: [0.05, 0.94],
  },
  {
    id: 'firewood',
    img: './assets/ending/firewood.png',
    title: '軒下に薪のお家',
    caption: '軒下の 薪と ぽかぽか あったかい お家',
    duration: 6.5,
    mood: 'twilight',
    characterPos: [-0.18, 0.88],
  },
  {
    id: 'bell',
    img: './assets/ending/bell.png',
    title: '真鍮の鐘のお家',
    caption: '坂の 上まで いっしょに のぼったね！',
    duration: 6.5,
    mood: 'night',
    characterPos: [0.22, 0.88],
  },
  {
    id: 'sparrow',
    img: './assets/ending/sparrow.png',
    title: 'すずめのいるお家',
    caption: 'まどべの すずめさんも 「ちゅん♪ ありがとう」',
    duration: 8.2,
    mood: 'night',
    characterPos: [-0.62, 0.72],
  },
  {
    id: 'finale',
    img: null,
    title: 'ツリー広場',
    caption: 'みんなの お手紙が そろって、大きな ツリーが かがやいたよ！',
    duration: 7.5,
    mood: 'night',
    characterPos: [0, 0.85],
  },
];

const COVER_DURATION = 3.0;
const CLOSING_DURATION = 2.8;
const SPARROW_GLB = './assets/sparrow-plush.glb';

// ============================================================================
//  MATH & EASING HELPERS
// ============================================================================

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const easeOutCubic = (t) => {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
};
const easeInOutCubic = (t) => {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
// Crisp papercraft spring-up overshoot bounce
function popBounce(t) {
  const u = clamp01(t);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const inv = 1 - u;
  return 1 - inv * inv * inv * Math.cos(u * Math.PI * 2.2) * (1 - u * 0.25);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

// ============================================================================
//  PROCEDURAL PAPER, CLOTH, WOOD & CHARACTER TEXTURES
// ============================================================================

function makeCanvas(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSharedTextures() {
  const rand = rng(202612);

  // Cream handmade cardstock with gentle paper fibers
  const creamPaper = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#fbf3e5';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 18 + rand() * 44;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, i % 2 ? 'rgba(222,198,166,0.16)' : 'rgba(255,250,242,0.22)');
      grad.addColorStop(1, 'rgba(255,250,242,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = i % 3 ? 'rgba(155,120,88,0.06)' : 'rgba(255,255,255,0.14)';
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 3.5, 1 + rand() * 1.5);
    }
  });
  creamPaper.wrapS = creamPaper.wrapT = T.RepeatWrapping;

  // Subtle felt/construction paper grain
  const paperGrain = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#f8f4ee';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = i % 2 ? 'rgba(90,65,50,0.06)' : 'rgba(255,255,255,0.11)';
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 2.6, 1 + rand() * 2.6);
    }
  });
  paperGrain.wrapS = paperGrain.wrapT = T.RepeatWrapping;

  // Crimson bookcloth weave
  const crimsonCloth = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#922634';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255, 215, 190, 0.06)';
    g.lineWidth = 1;
    for (let i = 0; i < w; i += 4) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, h);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(w, i);
      g.stroke();
    }
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = i % 2 ? 'rgba(40,10,16,0.10)' : 'rgba(255,200,190,0.05)';
      g.fillRect(rand() * w, rand() * h, 2, 2);
    }
  });
  crimsonCloth.wrapS = crimsonCloth.wrapT = T.RepeatWrapping;

  // Embossed front book cover with gold foil border, stars, holly & title
  const coverFront = makeCanvas(768, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#9f2a39');
    grad.addColorStop(0.55, '#8a2130');
    grad.addColorStop(1, '#6f1825');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Cloth weave
    g.strokeStyle = 'rgba(255,230,210,0.045)';
    g.lineWidth = 1.5;
    for (let i = 0; i < w; i += 6) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, h);
      g.stroke();
    }
    for (let j = 0; j < h; j += 6) {
      g.beginPath();
      g.moveTo(0, j);
      g.lineTo(w, j);
      g.stroke();
    }

    // Gold foil frame
    const drawStar = (cx, cy, outer, inner, pts = 5, fill = '#f5d27a') => {
      g.fillStyle = fill;
      g.beginPath();
      for (let i = 0; i < pts * 2; i++) {
        const a = (i * Math.PI) / pts - Math.PI / 2;
        const r = i % 2 ? inner : outer;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
    };

    g.strokeStyle = '#e7be62';
    g.lineWidth = 8;
    g.strokeRect(46, 46, w - 92, h - 92);
    g.strokeStyle = 'rgba(247, 217, 136, 0.72)';
    g.lineWidth = 2.5;
    g.strokeRect(64, 64, w - 128, h - 128);

    // Corner holly/star motifs
    for (const [cx, cy] of [
      [88, 88],
      [w - 88, 88],
      [88, h - 88],
      [w - 88, h - 88],
    ]) {
      drawStar(cx, cy, 18, 7, 4, '#f7d882');
    }

    // Gold plaque cartouche
    g.fillStyle = 'rgba(56, 12, 20, 0.36)';
    g.beginPath();
    g.roundRect(112, 218, w - 224, 300, 28);
    g.fill();
    g.strokeStyle = '#ecc86e';
    g.lineWidth = 4;
    g.stroke();

    // Embossed gold title
    const lines = TEXT.coverTitle.split('\n');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 58px "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';
    lines.forEach((line, idx) => {
      const ly = 330 + idx * 82;
      g.fillStyle = 'rgba(42, 8, 14, 0.55)';
      g.fillText(line, w / 2 + 2, ly + 3);
      g.fillStyle = '#fae193';
      g.fillText(line, w / 2, ly);
    });

    // Cute gold-foil silhouette emblem below title (tree + Piyo + stars)
    const ex = w / 2;
    const ey = 678;
    g.strokeStyle = '#e8be60';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(ex, ey, 108, 0, TAU);
    g.stroke();

    // Mini fir tree silhouette in gold
    g.fillStyle = '#f1cc6e';
    for (let tier = 0; tier < 3; tier++) {
      const topY = ey - 68 + tier * 28;
      const halfW = 30 + tier * 17;
      g.beginPath();
      g.moveTo(ex, topY);
      g.lineTo(ex + halfW, topY + 46);
      g.lineTo(ex - halfW, topY + 46);
      g.closePath();
      g.fill();
    }
    g.fillRect(ex - 9, ey + 44, 18, 20);
    drawStar(ex, ey - 74, 15, 6.5, 5, '#fff0b2');

    // Scattered tiny foil stars
    for (const [sx, sy, sr] of [
      [ex - 72, ey - 40, 8],
      [ex + 74, ey - 32, 9],
      [ex - 58, ey + 48, 6],
      [ex + 64, ey + 44, 7],
      [w / 2, 142, 12],
      [w / 2 - 48, 152, 6],
      [w / 2 + 48, 152, 6],
    ]) {
      drawStar(sx, sy, sr, sr * 0.42, 4, '#f8dc8b');
    }

    // Holly sprigs at bottom center
    const hy = 860;
    for (const side of [-1, 1]) {
      g.save();
      g.translate(w / 2 + side * 26, hy);
      g.rotate(side * 0.45);
      g.fillStyle = '#3f7653';
      g.beginPath();
      g.ellipse(0, 0, 30, 14, 0, 0, TAU);
      g.fill();
      g.strokeStyle = '#e7be62';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    }
    for (const [bx, by] of [
      [w / 2 - 8, hy - 4],
      [w / 2 + 8, hy - 2],
      [w / 2, hy + 7],
    ]) {
      g.fillStyle = '#e84d5e';
      g.beginPath();
      g.arc(bx, by, 7, 0, TAU);
      g.fill();
    }
  });

  // Warm marbled cream-gold endpaper for inside covers
  const endpaper = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#f4e6cf';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(196, 152, 92, 0.25)';
    g.lineWidth = 2;
    for (let y = 24; y < h; y += 48) {
      for (let x = 24; x < w; x += 48) {
        const ox = ((y / 48) | 0) % 2 ? 24 : 0;
        const px = (x + ox) % w;
        g.beginPath();
        g.moveTo(px - 6, y);
        g.lineTo(px + 6, y);
        g.moveTo(px, y - 6);
        g.lineTo(px, y + 6);
        g.stroke();
      }
    }
  });
  endpaper.wrapS = endpaper.wrapT = T.RepeatWrapping;
  endpaper.repeat.set(2, 2.5);

  // Cozy warm wooden tabletop
  const tableWood = makeCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#53382e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const y = rand() * h;
      const bend = (rand() - 0.5) * 14;
      g.strokeStyle = i % 3 ? 'rgba(34,20,16,0.22)' : 'rgba(130,90,68,0.16)';
      g.lineWidth = 1 + rand() * 2.5;
      g.beginPath();
      g.moveTo(-10, y);
      g.bezierCurveTo(w * 0.35, y + bend, w * 0.65, y - bend, w + 10, y + bend * 0.4);
      g.stroke();
    }
  });
  tableWood.wrapS = tableWood.wrapT = T.RepeatWrapping;
  tableWood.repeat.set(3, 3);

  // Page block striped edges
  const pageEdge = makeCanvas(64, 128, (g, w, h) => {
    g.fillStyle = '#f2e3cc';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      g.fillStyle = y % 8 === 0 ? 'rgba(170,138,104,0.25)' : 'rgba(255,250,240,0.35)';
      g.fillRect(0, y, w, 1.5);
    }
  });
  pageEdge.wrapS = pageEdge.wrapT = T.RepeatWrapping;

  // Die-cut papercraft Piyo texture (round yellow chick in cute red Santa hat)
  const piyoCutout = makeCanvas(256, 280, (g, w, h) => {
    const cx = w / 2;
    const cy = 160;
    const drawPiyoShape = (expand) => {
      g.beginPath();
      // Main plump body + head
      g.arc(cx, cy, 66 + expand, 0, TAU);
      // Santa hat
      g.moveTo(cx - 52 - expand, cy - 30);
      g.quadraticCurveTo(cx - 10, cy - 118 - expand * 1.4, cx + 48 + expand, cy - 72 - expand);
      g.arc(cx + 52, cy - 64, 16 + expand, 0, TAU);
      // Feet
      g.ellipse(cx - 26, cy + 72, 16 + expand, 11 + expand, 0, 0, TAU);
      g.ellipse(cx + 26, cy + 72, 16 + expand, 11 + expand, 0, 0, TAU);
    };

    // Thick warm-cream die-cut sticker border
    g.fillStyle = '#fbf3e5';
    drawPiyoShape(16);
    g.fill();
    g.strokeStyle = '#dfcfb8';
    g.lineWidth = 3;
    g.stroke();

    // Cute orange feet
    g.fillStyle = '#eb8d36';
    g.beginPath();
    g.ellipse(cx - 24, cy + 68, 15, 10, -0.1, 0, TAU);
    g.ellipse(cx + 24, cy + 68, 15, 10, 0.1, 0, TAU);
    g.fill();

    // Plump yellow chick body
    const bodyGrad = g.createRadialGradient(cx - 16, cy - 18, 12, cx, cy, 70);
    bodyGrad.addColorStop(0, '#ffe875');
    bodyGrad.addColorStop(1, '#f4c434');
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.arc(cx, cy, 64, 0, TAU);
    g.fill();
    g.strokeStyle = '#53372c';
    g.lineWidth = 4;
    g.stroke();

    // Tiny Santa red cape / scarf collar
    g.fillStyle = '#d43f4f';
    g.beginPath();
    g.roundRect(cx - 48, cy + 20, 96, 26, 13);
    g.fill();
    g.strokeStyle = '#53372c';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#fff9f0';
    g.beginPath();
    g.roundRect(cx - 42, cy + 16, 84, 11, 5);
    g.fill();

    // Rosy cheeks
    g.fillStyle = 'rgba(255, 130, 140, 0.65)';
    g.beginPath();
    g.ellipse(cx - 32, cy + 2, 10, 6.5, 0, 0, TAU);
    g.ellipse(cx + 32, cy + 2, 10, 6.5, 0, 0, TAU);
    g.fill();

    // Eyes & tiny beak
    g.fillStyle = '#33221d';
    g.beginPath();
    g.arc(cx - 21, cy - 10, 5.5, 0, TAU);
    g.arc(cx + 21, cy - 10, 5.5, 0, TAU);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx - 23, cy - 12, 2, 0, TAU);
    g.arc(cx + 19, cy - 12, 2, 0, TAU);
    g.fill();
    g.fillStyle = '#f28b30';
    g.beginPath();
    g.moveTo(cx - 8, cy - 4);
    g.lineTo(cx + 8, cy - 4);
    g.lineTo(cx, cy + 8);
    g.closePath();
    g.fill();
    g.strokeStyle = '#53372c';
    g.lineWidth = 2.5;
    g.stroke();

    // Red Santa hat
    g.fillStyle = '#d43f4f';
    g.beginPath();
    g.moveTo(cx - 50, cy - 32);
    g.quadraticCurveTo(cx - 10, cy - 115, cx + 48, cy - 72);
    g.quadraticCurveTo(cx + 38, cy - 36, cx + 48, cy - 30);
    g.closePath();
    g.fill();
    g.strokeStyle = '#53372c';
    g.lineWidth = 3.5;
    g.stroke();

    // Fluffy white brim & pom-pom
    g.fillStyle = '#fffaf2';
    g.beginPath();
    g.roundRect(cx - 54, cy - 42, 106, 20, 10);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(cx + 50, cy - 68, 12, 0, TAU);
    g.fill();
    g.stroke();
  });

  // Die-cut papercraft Strawberry Santa texture
  const santaCutout = makeCanvas(256, 280, (g, w, h) => {
    const cx = w / 2;
    const cy = 158;
    const drawSantaShape = (expand) => {
      g.beginPath();
      g.arc(cx, cy + 12, 64 + expand, 0, TAU);
      g.moveTo(cx - 58 - expand, cy - 10);
      g.quadraticCurveTo(cx, cy - 120 - expand * 1.4, cx + 58 + expand, cy - 10);
      g.closePath();
    };

    // Cream die-cut border
    g.fillStyle = '#fbf3e5';
    drawSantaShape(16);
    g.fill();
    g.strokeStyle = '#dfcfb8';
    g.lineWidth = 3;
    g.stroke();

    // Strawberry-red cloak & pointed hood
    g.fillStyle = '#d93f50';
    g.beginPath();
    g.arc(cx, cy + 20, 62, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(cx - 58, cy + 6);
    g.quadraticCurveTo(cx - 4, cy - 114, cx + 58, cy + 6);
    g.closePath();
    g.fill();
    g.strokeStyle = '#4e2f2b';
    g.lineWidth = 4;
    g.stroke();

    // Tiny strawberry seed speckles on the red hood
    g.fillStyle = '#fff5dc';
    for (const [sx, sy] of [
      [cx - 20, cy - 52],
      [cx + 12, cy - 64],
      [cx + 26, cy - 40],
      [cx - 32, cy - 28],
      [cx - 12, cy - 82],
      [cx + 4, cy - 44],
    ]) {
      g.beginPath();
      g.ellipse(sx, sy, 2.6, 3.8, 0.2, 0, TAU);
      g.fill();
    }

    // White fluffy hood trim & cream face
    g.fillStyle = '#fffaf1';
    g.beginPath();
    g.ellipse(cx, cy + 6, 46, 38, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#4e2f2b';
    g.lineWidth = 3.5;
    g.stroke();

    // Cute tiny eyes & blush
    g.fillStyle = '#33221d';
    g.beginPath();
    g.arc(cx - 16, cy + 2, 4.5, 0, TAU);
    g.arc(cx + 16, cy + 2, 4.5, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255, 130, 145, 0.65)';
    g.beginPath();
    g.ellipse(cx - 26, cy + 12, 8, 5, 0, 0, TAU);
    g.ellipse(cx + 26, cy + 12, 8, 5, 0, 0, TAU);
    g.fill();

    // Tiny green strawberry calyx/leaf at top tip
    g.fillStyle = '#5c8f58';
    g.beginPath();
    g.ellipse(cx - 6, cy - 84, 9, 5, -0.4, 0, TAU);
    g.ellipse(cx + 6, cy - 84, 9, 5, 0.4, 0, TAU);
    g.fill();
  });

  // Die-cut speech bubble "ちゅん♪"
  const chirpBubble = makeCanvas(256, 160, (g, w, h) => {
    const drawBubble = (expand) => {
      g.beginPath();
      g.roundRect(22 - expand, 18 - expand, w - 44 + expand * 2, h - 56 + expand * 2, 34 + expand);
      g.moveTo(46 - expand * 0.5, h - 38);
      g.lineTo(22 - expand, h - 10 + expand);
      g.lineTo(78 + expand * 0.4, h - 38);
      g.closePath();
    };
    g.fillStyle = '#fbf3e5';
    drawBubble(10);
    g.fill();
    g.strokeStyle = '#dfc8ab';
    g.lineWidth = 3;
    g.stroke();

    g.fillStyle = '#fffbf4';
    drawBubble(0);
    g.fill();
    g.strokeStyle = '#6e493b';
    g.lineWidth = 4;
    g.stroke();

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 48px "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';
    g.fillStyle = '#b94452';
    g.fillText(TEXT.sparrowBubble, w / 2 + 2, 68);
  });

  // Soft snow/sparkle bokeh sprite
  const glowSprite = makeCanvas(64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255,252,240,1)');
    grad.addColorStop(0.4, 'rgba(255,235,190,0.65)');
    grad.addColorStop(1, 'rgba(255,235,190,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });

  const snowFlakeSprite = makeCanvas(64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.46);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.65, 'rgba(255,248,242,0.55)');
    grad.addColorStop(1, 'rgba(255,248,242,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });

  return {
    creamPaper,
    paperGrain,
    crimsonCloth,
    coverFront,
    endpaper,
    tableWood,
    pageEdge,
    piyoCutout,
    santaCutout,
    chirpBubble,
    glowSprite,
    snowFlakeSprite,
  };
}

// ============================================================================
//  SYNTHESIZED WEB AUDIO SFX (Zero external audio files)
// ============================================================================

function createSoundEffects() {
  let ctx = null;
  let noiseBuf = null;

  function ensureCtx() {
    if (window.WinterAudio?.on?.() === false) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function playPageTurn() {
    const ac = ensureCtx();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.14);
    filter.frequency.exponentialRampToValueAtTime(850, t + 0.34);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.36);

    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t);
    src.stop(t + 0.38);

    // Soft paper settle thump
    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t + 0.24);
    osc.frequency.exponentialRampToValueAtTime(65, t + 0.34);
    og.gain.setValueAtTime(0.0001, t + 0.24);
    og.gain.linearRampToValueAtTime(0.035, t + 0.25);
    og.gain.exponentialRampToValueAtTime(0.0004, t + 0.36);
    osc.connect(og);
    og.connect(ac.destination);
    osc.start(t + 0.24);
    osc.stop(t + 0.38);
  }

  function playPopSparkle() {
    const ac = ensureCtx();
    if (!ac) return;
    const t = ac.currentTime + 0.02;
    [1046.5, 1318.5, 1568.0].forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = t + idx * 0.055;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.032, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0004, st + 0.42);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(st);
      osc.stop(st + 0.45);
    });
  }

  function playSparrowChirp() {
    const ac = ensureCtx();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    [0, 0.14].forEach((offset, idx) => {
      const st = t + offset;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      const base = idx === 0 ? 2550 : 2800;
      osc.frequency.setValueAtTime(base, st);
      osc.frequency.exponentialRampToValueAtTime(base * 1.38, st + 0.042);
      osc.frequency.exponentialRampToValueAtTime(base * 1.08, st + 0.095);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.055, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, st + 0.105);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(st);
      osc.stop(st + 0.12);
    });
  }

  function playBookClose() {
    const ac = ensureCtx();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.075, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.22);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.24);

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const o = ac.createOscillator();
      const og = ac.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      const st = t + 0.12 + i * 0.07;
      og.gain.setValueAtTime(0.0001, st);
      og.gain.linearRampToValueAtTime(0.028, st + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0004, st + 0.7);
      o.connect(og);
      og.connect(ac.destination);
      o.start(st);
      o.stop(st + 0.72);
    });
  }

  return {
    playPageTurn,
    playPopSparkle,
    playSparrowChirp,
    playBookClose,
    dispose() {
      if (ctx && ctx.close) ctx.close().catch(() => {});
      ctx = null;
    },
  };
}

// ============================================================================
//  PAPERCRAFT GEOMETRY & BUILDING HELPERS
// ============================================================================

function makePapercraftFactory(textures) {
  const unitBox = new T.BoxGeometry(1, 1, 1);
  const unitCyl = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const unitCone = new T.ConeGeometry(0.5, 1, 8);
  const unitSphere = new T.SphereGeometry(0.5, 14, 10);

  // Arch shape (door/window)
  const archShape = new T.Shape();
  archShape.moveTo(-0.5, -0.5);
  archShape.lineTo(0.5, -0.5);
  archShape.lineTo(0.5, 0.12);
  archShape.bezierCurveTo(0.5, 0.36, 0.28, 0.5, 0, 0.5);
  archShape.bezierCurveTo(-0.28, 0.5, -0.5, 0.36, -0.5, 0.12);
  archShape.closePath();
  const archGeo = new T.ExtrudeGeometry(archShape, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 12,
  });
  archGeo.translate(0, 0, -0.5);

  // 5-pointed star geometry
  function createStarGeo(outer = 0.5, inner = 0.22, depth = 0.06) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? inner : outer;
      const px = Math.cos(a) * r;
      const py = -Math.sin(a) * r;
      if (i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  const starGeo = createStarGeo(0.5, 0.22, 0.14);

  // Materials cache keyed by hex + kind
  const matCache = new Map();
  function paperMat(color, kind = 'paper') {
    const key = `${kind}:${color}`;
    if (matCache.has(key)) return matCache.get(key);
    let mat;
    if (kind === 'glow') {
      mat = new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.95,
        roughness: 0.45,
        metalness: 0.0,
      });
    } else if (kind === 'gold') {
      mat = new T.MeshStandardMaterial({
        color,
        emissive: 0x6b470c,
        emissiveIntensity: 0.28,
        roughness: 0.3,
        metalness: 0.65,
      });
    } else if (kind === 'snow') {
      mat = new T.MeshStandardMaterial({
        color: 0xfbf7f0,
        map: textures.creamPaper,
        roughness: 0.92,
        metalness: 0.0,
        emissive: 0xfff5e8,
        emissiveIntensity: 0.08,
      });
    } else {
      mat = new T.MeshStandardMaterial({
        color,
        map: textures.paperGrain,
        roughness: 0.88,
        metalness: 0.0,
        side: kind === 'double' ? T.DoubleSide : T.FrontSide,
      });
    }
    matCache.set(key, mat);
    return mat;
  }

  function addPart(parent, geo, color, x, y, z, sx, sy, sz, kind = 'paper') {
    const m = new T.Mesh(geo, paperMat(color, kind));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = kind !== 'glow';
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  const box = (p, c, x, y, z, w, h, d, k = 'paper') => addPart(p, unitBox, c, x, y, z, w, h, d, k);
  const arch = (p, c, x, y, z, w, h, d, k = 'paper') => addPart(p, archGeo, c, x, y, z, w, h, d, k);
  const cyl = (p, c, x, y, z, r, h, k = 'paper') => addPart(p, unitCyl, c, x, y, z, r * 2, h, r * 2, k);
  const cone = (p, c, x, y, z, r, h, k = 'paper') => addPart(p, unitCone, c, x, y, z, r * 2, h, r * 2, k);
  const ball = (p, c, x, y, z, rx, ry, rz, k = 'paper') => addPart(p, unitSphere, c, x, y, z, rx * 2, ry * 2, rz * 2, k);

  // Folded paper pitched roof with snowy eaves
  function pitchedRoof(parent, { w, d, rise, yBase, roofColor, snow = true }) {
    const roof = new T.Group();
    roof.position.y = yBase;
    parent.add(roof);

    // Gable triangular prisms via extruded triangle
    const tri = new T.Shape();
    tri.moveTo(-w * 0.5, 0);
    tri.lineTo(w * 0.5, 0);
    tri.lineTo(0, rise);
    tri.closePath();
    const gableGeo = new T.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false });
    gableGeo.translate(0, 0, -d * 0.5);
    const gableMesh = new T.Mesh(gableGeo, paperMat(0xf5ead7));
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    roof.add(gableMesh);

    // Two sloped roof flaps extending slightly beyond eaves
    const slopeLen = Math.hypot(w * 0.5 + 0.1, rise);
    const slopeAng = Math.atan2(rise, w * 0.5);
    const flapD = d + 0.14;
    for (const side of [-1, 1]) {
      const flap = box(
        roof,
        roofColor,
        side * (w * 0.25 + 0.03),
        rise * 0.5 + 0.01,
        0,
        slopeLen,
        0.045,
        flapD
      );
      flap.rotation.z = -side * slopeAng;
      if (snow) {
        const snowCap = box(
          roof,
          0xfbf7f0,
          side * (w * 0.25 + 0.035),
          rise * 0.5 + 0.042,
          0,
          slopeLen * 0.96,
          0.036,
          flapD * 0.94,
          'snow'
        );
        snowCap.rotation.z = -side * slopeAng;
      }
    }
    return roof;
  }

  // Tiny glowing paper window
  function paperWindow(parent, x, y, z, w, h, frameColor = 0x6f4d3d, arched = true, glowColor = 0xffd782) {
    const fn = arched ? arch : box;
    fn(parent, frameColor, x, y, z, w + 0.06, h + 0.06, 0.03);
    fn(parent, glowColor, x, y, z + 0.012, w, h, 0.02, 'glow');
    box(parent, frameColor, x, y, z + 0.022, w * 0.92, 0.022, 0.018);
    box(parent, frameColor, x, y, z + 0.022, 0.022, h * 0.92, 0.018);
  }

  // Wreath with berries
  function paperWreath(parent, x, y, z, r = 0.11) {
    const torus = new T.Mesh(new T.TorusGeometry(r, r * 0.32, 6, 14), paperMat(0x497954));
    torus.position.set(x, y, z);
    torus.castShadow = true;
    parent.add(torus);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.4;
      ball(parent, 0xc83e4d, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.02, 0.022, 0.022, 0.022);
    }
  }

  // Layered thick cardstock die-cut standee (for ./assets/ending/*.png and characters)
  function createDieCutStandee({ map = null, width = 1.25, height = 1.25, slices = 3, withVTab = true }) {
    const group = new T.Group();
    const frontMat = new T.MeshStandardMaterial({
      color: 0xffffff,
      map,
      transparent: false,
      alphaTest: 0.28,
      roughness: 0.85,
      metalness: 0.0,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.16,
      side: T.DoubleSide,
    });
    const frontGeo = new T.PlaneGeometry(width, height);
    const frontMesh = new T.Mesh(frontGeo, frontMat);
    frontMesh.position.y = height * 0.5;
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    frontMesh.visible = !!map;
    group.add(frontMesh);

    const backingMeshes = [];
    for (let s = 1; s <= slices; s++) {
      const backMat = new T.MeshStandardMaterial({
        color: s === slices ? 0xe5d3bc : 0xf4e7d4,
        map,
        transparent: false,
        alphaTest: 0.25,
        roughness: 0.92,
        side: T.DoubleSide,
      });
      // Tint backing silhouettes to solid warm cream cardstock regardless of foreground art
      backMat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          if (sampledDiffuseColor.a < alphaTest) discard;
          diffuseColor.rgb = vec3(${s === slices ? '0.88, 0.80, 0.69' : '0.96, 0.91, 0.82'});
          diffuseColor.a = sampledDiffuseColor.a;
          `
        );
      };
      const bm = new T.Mesh(frontGeo, backMat);
      bm.position.set(0, height * 0.5, -s * 0.014);
      bm.castShadow = true;
      bm.receiveShadow = true;
      bm.visible = !!map;
      group.add(bm);
      backingMeshes.push(bm);
    }

    let tabMesh = null;
    if (withVTab) {
      // Folded V-tab stand behind the standee
      tabMesh = box(group, 0xf2e3cc, 0, height * 0.18, -0.14, width * 0.24, height * 0.36, 0.02);
      tabMesh.rotation.x = 0.42;
      tabMesh.visible = !!map;
    }

    return {
      group,
      frontMesh,
      setTexture(tex) {
        frontMat.map = tex;
        frontMat.emissiveMap = tex;
        frontMat.needsUpdate = true;
        frontMesh.visible = true;
        for (const bm of backingMeshes) {
          bm.material.map = tex;
          bm.material.needsUpdate = true;
          bm.visible = true;
        }
        if (tabMesh) tabMesh.visible = true;
      },
    };
  }

  // Backdrop arch panel (sky + snowy hills / pines)
  function createBackdropPanel(skyColor, hillColor, pineColor, withStars = false) {
    const g = new T.Group();
    // Rounded arch silhouette
    const archW = 4.35;
    const archH = 1.95;
    const s = new T.Shape();
    s.moveTo(-archW / 2, 0);
    s.lineTo(archW / 2, 0);
    s.lineTo(archW / 2, archH * 0.56);
    s.bezierCurveTo(archW / 2, archH, archW * 0.28, archH * 1.04, 0, archH * 1.04);
    s.bezierCurveTo(-archW * 0.28, archH * 1.04, -archW / 2, archH, -archW / 2, archH * 0.56);
    s.closePath();

    const geo = new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 18 });
    geo.translate(0, 0, -0.015);
    const panel = new T.Mesh(geo, paperMat(skyColor));
    panel.receiveShadow = true;
    panel.castShadow = true;
    g.add(panel);

    // Layered rolling paper snow hill across bottom of backdrop
    const hillShape = new T.Shape();
    hillShape.moveTo(-archW * 0.49, 0);
    hillShape.lineTo(archW * 0.49, 0);
    hillShape.lineTo(archW * 0.49, 0.36);
    hillShape.quadraticCurveTo(archW * 0.2, 0.68, 0, 0.44);
    hillShape.quadraticCurveTo(-archW * 0.25, 0.24, -archW * 0.49, 0.52);
    hillShape.closePath();
    const hillGeo = new T.ExtrudeGeometry(hillShape, { depth: 0.025, bevelEnabled: false, curveSegments: 14 });
    const hillMesh = new T.Mesh(hillGeo, paperMat(hillColor));
    hillMesh.position.z = 0.024;
    hillMesh.receiveShadow = true;
    g.add(hillMesh);

    // Cut-paper snowy pine silhouettes on left & right shoulders
    for (const [px, ps, ph] of [
      [-1.78, 0.42, 0.72],
      [-1.46, 0.34, 0.56],
      [1.76, 0.44, 0.74],
      [1.42, 0.32, 0.54],
    ]) {
      const pine = cone(g, pineColor, px, 0.25 + ph * 0.45, 0.06, ps * 0.5, ph);
      pine.scale.z = 0.25;
    }

    const hangingStars = [];
    if (withStars) {
      for (const [sx, sy, len] of [
        [-1.32, 1.56, 0.26],
        [-0.58, 1.74, 0.22],
        [0.52, 1.72, 0.24],
        [1.28, 1.54, 0.28],
      ]) {
        // Thin thread
        box(g, 0xe8d5a8, sx, sy + len * 0.5, 0.08, 0.01, len, 0.01);
        const st = addPart(g, starGeo, 0xffd76c, sx, sy, 0.08, 0.19, 0.19, 0.18, 'gold');
        hangingStars.push({ mesh: st, baseX: sx, phase: sx * 2.1 });
      }
    }

    return { group: g, hangingStars };
  }

  return {
    unitBox,
    unitCyl,
    unitCone,
    unitSphere,
    archGeo,
    starGeo,
    paperMat,
    addPart,
    box,
    arch,
    cyl,
    cone,
    ball,
    pitchedRoof,
    paperWindow,
    paperWreath,
    createDieCutStandee,
    createBackdropPanel,
  };
}

// ============================================================================
//  SPREAD BUILDERS (All 9 Spreads: 8 Houses + Grand Finale)
// ============================================================================

function buildAllSpreads({ bookTopY, textures, factory, onSparrowContainer }) {
  const { box, arch, cyl, cone, ball, pitchedRoof, paperWindow, paperWreath, createDieCutStandee, createBackdropPanel, addPart, starGeo, paperMat } =
    factory;

  const spreadModels = [];
  const standeesById = new Map();

  // Mood palettes per spread
  const MOODS = {
    day: {
      sky: 0xc2dfee,
      hill: 0xf7f2e8,
      pine: 0x5c8469,
      ground: 0xf7f1e5,
      path: 0xe6d3ba,
    },
    twilight: {
      sky: 0xe5a48e,
      hill: 0xf2e3da,
      pine: 0x4f6467,
      ground: 0xf3e7dc,
      path: 0xd9bfab,
    },
    night: {
      sky: 0x43355c,
      hill: 0xdad5e8,
      pine: 0x3b4d5a,
      ground: 0xe7e1eb,
      path: 0xcabcc9,
    },
  };

  for (let idx = 0; idx < SPREADS.length; idx++) {
    const def = SPREADS[idx];
    const mood = MOODS[def.mood];
    const root = new T.Group();
    root.visible = false;
    const hinges = [];

    const registerHinge = (pivot, delay, span = 0.24, foldZ = false) => {
      hinges.push({ pivot, delay, span, foldZ });
      return pivot;
    };

    // Base snowy paper ground mat across both pages
    const groundMat = new T.Group();
    root.add(groundMat);
    const leftBase = box(groundMat, mood.ground, -1.25, bookTopY + 0.008, 0.04, 2.38, 0.016, 3.08);
    const rightBase = box(groundMat, mood.ground, 1.25, bookTopY + 0.008, 0.04, 2.38, 0.016, 3.08);
    leftBase.castShadow = false;
    rightBase.castShadow = false;

    // Gentle foreground cobblestone / snowy path across the spread
    const pathSlab = box(groundMat, mood.path, 0, bookTopY + 0.018, 0.86, 4.35, 0.012, 0.62);
    pathSlab.castShadow = false;

    // Backdrop pop-up arch (hinged at z = -1.24)
    const backdropPivot = new T.Group();
    backdropPivot.position.set(0, bookTopY + 0.018, -1.22);
    root.add(backdropPivot);
    const backdrop = createBackdropPanel(mood.sky, mood.hill, mood.pine, def.mood === 'night');
    backdropPivot.add(backdrop.group);
    registerHinge(backdropPivot, 0.0, 0.22, false);

    // Standee on right page (for spreads 0..7)
    let standeeObj = null;
    if (def.img) {
      const standeePivot = new T.Group();
      standeePivot.position.set(1.22, bookTopY + 0.02, -0.14);
      standeePivot.rotation.y = -0.18;
      root.add(standeePivot);
      standeeObj = createDieCutStandee({ width: 1.38, height: 1.38, slices: 3, withVTab: true });
      standeePivot.add(standeeObj.group);
      registerHinge(standeePivot, 0.14, 0.24, false);
      standeesById.set(def.id, standeeObj);
    }

    // Traveling Piyo + Strawberry Santa on foreground path (Spreads 0..7)
    let piyoPivot = null;
    let santaPivot = null;
    if (idx < 8) {
      const [cx, cz] = def.characterPos;
      piyoPivot = new T.Group();
      piyoPivot.position.set(cx - 0.22, bookTopY + 0.024, cz);
      root.add(piyoPivot);
      const piyoCard = createDieCutStandee({
        map: textures.piyoCutout,
        width: 0.44,
        height: 0.48,
        slices: 2,
        withVTab: false,
      });
      piyoPivot.add(piyoCard.group);
      registerHinge(piyoPivot, 0.2, 0.22, false);

      santaPivot = new T.Group();
      santaPivot.position.set(cx + 0.22, bookTopY + 0.024, cz + 0.03);
      root.add(santaPivot);
      const santaCard = createDieCutStandee({
        map: textures.santaCutout,
        width: 0.44,
        height: 0.48,
        slices: 2,
        withVTab: false,
      });
      santaPivot.add(santaCard.group);
      registerHinge(santaPivot, 0.22, 0.22, false);
    }

    // Hero 3D Papercraft House / Scene Pivot
    const heroPivot = new T.Group();
    const heroX = idx === 8 ? 0 : -0.92;
    const heroZ = idx === 8 ? -0.35 : -0.26;
    heroPivot.position.set(heroX, bookTopY + 0.02, heroZ);
    root.add(heroPivot);
    registerHinge(heroPivot, 0.07, 0.24, true);

    const extras = {
      hangingStars: backdrop.hangingStars,
      smokePuffs: [],
      bellPivot: null,
      notes: [],
      lanterns: [],
      sparrowGroup: null,
      sparrowBubble: null,
      finaleSantas: [],
      finalePiyo: null,
      finaleStar: null,
    };

    // Build spread-specific 3D papercraft hero
    if (def.id === 'letter') {
      // Spread 0: 緑のドアのお家
      box(heroPivot, 0xf7e7cf, 0, 0.56, 0, 1.38, 1.12, 0.86);
      box(heroPivot, 0x70503c, 0, 0.62, 0.435, 1.4, 0.055, 0.03);
      pitchedRoof(heroPivot, { w: 1.56, d: 1.0, rise: 0.68, yBase: 1.12, roofColor: 0xb96852 });
      // Signature green arched door + wreath
      arch(heroPivot, 0x4f795d, 0, 0.39, 0.44, 0.36, 0.78, 0.05);
      ball(heroPivot, 0xe2b35e, 0.11, 0.38, 0.475, 0.025, 0.025, 0.025, 'gold');
      paperWreath(heroPivot, 0, 0.54, 0.47, 0.09);
      // Warm glowing lantern beside the door
      box(heroPivot, 0x5c4234, -0.34, 0.62, 0.49, 0.08, 0.03, 0.14);
      const bulb = ball(heroPivot, 0xffd076, -0.34, 0.52, 0.52, 0.065, 0.08, 0.065, 'glow');
      extras.lanterns.push(bulb);
      paperWindow(heroPivot, 0.42, 0.46, 0.44, 0.26, 0.32, 0x6c4c3a);
      paperWindow(heroPivot, -0.34, 0.88, 0.44, 0.22, 0.24, 0x6c4c3a);
      paperWindow(heroPivot, 0.34, 0.88, 0.44, 0.22, 0.24, 0x6c4c3a);
    } else if (def.id === 'gift') {
      // Spread 1: くまさんのいるお家
      box(heroPivot, 0xf6e6ce, 0, 0.56, 0, 1.44, 1.12, 0.88);
      pitchedRoof(heroPivot, { w: 1.62, d: 1.02, rise: 0.66, yBase: 1.12, roofColor: 0xc2494d });
      arch(heroPivot, 0x527759, -0.38, 0.38, 0.45, 0.32, 0.74, 0.05);
      // Large warm glowing display window with cute felt teddy bear silhouette
      box(heroPivot, 0x86593f, 0.26, 0.46, 0.45, 0.64, 0.56, 0.05);
      box(heroPivot, 0xffd888, 0.26, 0.46, 0.465, 0.54, 0.46, 0.03, 'glow');
      // Teddy bear silhouette inside window
      ball(heroPivot, 0xb87f58, 0.26, 0.36, 0.485, 0.12, 0.11, 0.04);
      ball(heroPivot, 0xb87f58, 0.26, 0.5, 0.485, 0.11, 0.095, 0.04);
      ball(heroPivot, 0xb87f58, 0.17, 0.58, 0.485, 0.04, 0.04, 0.03);
      ball(heroPivot, 0xb87f58, 0.35, 0.58, 0.485, 0.04, 0.04, 0.03);
      ball(heroPivot, 0xe8bc92, 0.26, 0.48, 0.495, 0.055, 0.035, 0.02);
      // Tiny wrapped paper gifts on the stoop!
      for (const [gx, gc] of [
        [-0.58, 0xc74755],
        [-0.16, 0x518378],
      ]) {
        box(heroPivot, gc, gx, 0.11, 0.56, 0.14, 0.14, 0.14);
        box(heroPivot, 0xf2c96d, gx, 0.115, 0.56, 0.035, 0.15, 0.15, 'gold');
        box(heroPivot, 0xf2c96d, gx, 0.115, 0.56, 0.15, 0.035, 0.15, 'gold');
      }
      paperWindow(heroPivot, 0, 0.88, 0.45, 0.28, 0.24, 0x6f4d3d);
    } else if (def.id === 'books') {
      // Spread 2: 本屋さん
      box(heroPivot, 0xf4dfb8, 0, 0.58, 0, 1.46, 1.16, 0.86);
      pitchedRoof(heroPivot, { w: 1.62, d: 1.0, rise: 0.62, yBase: 1.16, roofColor: 0x9b644e });
      arch(heroPivot, 0x557c80, -0.36, 0.38, 0.44, 0.32, 0.74, 0.05);
      // Striped teal & cream awning
      for (let s = 0; s < 6; s++) {
        const ax = -0.5 + s * 0.2;
        const stripe = box(heroPivot, s % 2 === 0 ? 0x557c80 : 0xf6e6c6, ax, 0.72, 0.56, 0.2, 0.04, 0.32);
        stripe.rotation.x = 0.36;
      }
      // Shop window filled with colorful tiny paper book spines
      box(heroPivot, 0x71503c, 0.28, 0.42, 0.44, 0.62, 0.48, 0.04);
      box(heroPivot, 0xffe09c, 0.28, 0.42, 0.455, 0.54, 0.4, 0.025, 'glow');
      const bookCols = [0xc24f5a, 0x4f7e78, 0xd89c52, 0x6f6089, 0xb86847];
      for (let b = 0; b < 5; b++) {
        const bh = 0.16 + (b % 3) * 0.04;
        box(heroPivot, bookCols[b], 0.1 + b * 0.09, 0.26 + bh * 0.5, 0.485, 0.068, bh, 0.06);
      }
      // Hanging book sign
      box(heroPivot, 0x5c4134, 0.66, 0.94, 0.52, 0.04, 0.04, 0.26);
      cyl(heroPivot, 0xa86f49, 0.66, 0.8, 0.62, 0.13, 0.035).rotation.x = Math.PI / 2;
      box(heroPivot, 0xfdf3df, 0.66, 0.8, 0.64, 0.14, 0.11, 0.02);
      paperWindow(heroPivot, -0.32, 0.92, 0.44, 0.26, 0.24);
      paperWindow(heroPivot, 0.32, 0.92, 0.44, 0.26, 0.24);
    } else if (def.id === 'lanterns') {
      // Spread 3: ランタン屋さん
      box(heroPivot, 0xf1d9b4, 0, 0.54, 0, 1.42, 1.08, 0.84);
      pitchedRoof(heroPivot, { w: 1.58, d: 0.98, rise: 0.62, yBase: 1.08, roofColor: 0x8b5b67 });
      arch(heroPivot, 0x72638b, -0.34, 0.37, 0.43, 0.32, 0.72, 0.05);
      paperWindow(heroPivot, 0.28, 0.44, 0.43, 0.46, 0.42, 0x694a3c, true, 0xffcc6b);
      // Arched string of glowing amber paper lanterns across the front
      for (let k = 0; k < 5; k++) {
        const u = k / 4;
        const lx = lerp(-0.56, 0.56, u);
        const ly = 0.86 - Math.sin(u * Math.PI) * 0.12;
        box(heroPivot, 0x5a4236, lx, ly + 0.07, 0.52, 0.015, 0.07, 0.015);
        const lantern = ball(heroPivot, 0xffc663, lx, ly, 0.52, 0.058, 0.072, 0.058, 'glow');
        extras.lanterns.push(lantern);
      }
      paperWindow(heroPivot, -0.3, 0.9, 0.43, 0.22, 0.2, 0x694a3c, true, 0xffd584);
      paperWindow(heroPivot, 0.3, 0.9, 0.43, 0.22, 0.2, 0x694a3c, true, 0xffd584);
    } else if (def.id === 'rabbit-pair') {
      // Spread 4: ふたりのお家 (EXACT tribute to Fumio's house!)
      // Wide cream plaster wall with dark timber beams
      box(heroPivot, 0xf6e4c4, 0, 0.58, 0, 1.96, 1.16, 0.86);
      // Horizontal story beam & vertical corner timber beams
      box(heroPivot, 0x583c34, 0, 0.7, 0.438, 1.98, 0.055, 0.03);
      for (const tx of [-0.96, -0.45, 0.45, 0.96]) {
        box(heroPivot, 0x583c34, tx, 0.58, 0.436, 0.045, 1.16, 0.03);
      }
      pitchedRoof(heroPivot, { w: 2.12, d: 1.0, rise: 0.64, yBase: 1.16, roofColor: 0xb16752 });

      // Left teal-green arched door
      arch(heroPivot, 0x587b6d, -0.7, 0.36, 0.44, 0.3, 0.72, 0.05);
      ball(heroPivot, 0xd9ad64, -0.61, 0.36, 0.475, 0.022, 0.022, 0.022, 'gold');
      // Right plum-purple arched door
      arch(heroPivot, 0x79618b, 0.7, 0.36, 0.44, 0.3, 0.72, 0.05);
      ball(heroPivot, 0xd9ad64, 0.61, 0.36, 0.475, 0.022, 0.022, 0.022, 'gold');

      // Two wide glowing arched windows in the middle
      paperWindow(heroPivot, -0.22, 0.4, 0.44, 0.34, 0.42, 0x583c34, true, 0xffd986);
      paperWindow(heroPivot, 0.22, 0.4, 0.44, 0.34, 0.42, 0x583c34, true, 0xffd986);

      // 2nd-floor windows with flower boxes
      for (const wx of [-0.52, 0.52]) {
        paperWindow(heroPivot, wx, 0.93, 0.44, 0.28, 0.24, 0x583c34, true, 0xffd986);
        box(heroPivot, 0x7f533c, wx, 0.78, 0.48, 0.34, 0.06, 0.1);
        for (let f = -1; f <= 1; f++) {
          ball(heroPivot, f === 0 ? 0xd95d6c : 0x588a68, wx + f * 0.08, 0.83, 0.49, 0.036, 0.036, 0.036);
        }
      }

      // Layered blue felt river ribbon in front!
      const river = box(groundMat, 0x4f8da3, 0, bookTopY + 0.023, 0.5, 4.35, 0.014, 0.3);
      river.castShadow = false;
      const foam = box(groundMat, 0xa8d4e0, 0, bookTopY + 0.027, 0.5, 4.3, 0.008, 0.07);
      foam.castShadow = false;
    } else if (def.id === 'firewood') {
      // Spread 5: 軒下に薪のお家
      box(heroPivot, 0xf3dfc0, 0, 0.54, 0, 1.44, 1.08, 0.88);
      pitchedRoof(heroPivot, { w: 1.66, d: 1.06, rise: 0.68, yBase: 1.08, roofColor: 0x8d5256 });
      arch(heroPivot, 0x804e54, -0.36, 0.37, 0.45, 0.32, 0.72, 0.05);
      paperWindow(heroPivot, 0.28, 0.52, 0.45, 0.38, 0.34, 0x6b4a3a, true, 0xffd078);
      // Neatly stacked tiny paper firewood logs tucked under the eaves!
      const logShelf = box(heroPivot, 0x8a6144, 0.32, 0.05, 0.5, 0.54, 0.04, 0.18);
      logShelf.castShadow = true;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 4 - row; i++) {
          const lx = 0.32 + (i - (3 - row) * 0.5) * 0.11;
          const ly = 0.11 + row * 0.092;
          const log = cyl(heroPivot, 0x7b533c, lx, ly, 0.5, 0.048, 0.15);
          log.rotation.x = Math.PI / 2;
          const cutEnd = cyl(heroPivot, 0xd4aa7e, lx, ly, 0.576, 0.038, 0.01);
          cutEnd.rotation.x = Math.PI / 2;
        }
      }
      // Stone chimney + curling paper smoke puffs
      box(heroPivot, 0x997c6f, -0.44, 1.46, -0.16, 0.24, 0.55, 0.24);
      box(heroPivot, 0xfbf7f0, -0.44, 1.75, -0.16, 0.28, 0.05, 0.28, 'snow');
      for (let p = 0; p < 3; p++) {
        const puff = ball(heroPivot, 0xf5efe8, -0.44 + p * 0.06, 1.88 + p * 0.16, -0.16, 0.09 - p * 0.015, 0.075, 0.07, 'snow');
        extras.smokePuffs.push({ mesh: puff, baseY: 1.88 + p * 0.16, baseX: -0.44 + p * 0.06, phase: p * 1.4 });
      }
    } else if (def.id === 'bell') {
      // Spread 6: 真鍮の鐘のお家
      // Curved layered snowy hill base under the cottage
      cyl(heroPivot, 0xeae5f0, 0, 0.11, 0, 0.96, 0.22, 'snow');
      cyl(heroPivot, 0xf6f2f8, 0, 0.24, 0, 0.78, 0.14, 'snow');
      const hillTop = 0.31;
      box(heroPivot, 0xf5e3c6, 0, hillTop + 0.5, 0, 1.28, 1.0, 0.8);
      pitchedRoof(heroPivot, { w: 1.46, d: 0.96, rise: 0.62, yBase: hillTop + 1.0, roofColor: 0x7c5a7e });
      arch(heroPivot, 0x7a597f, 0.22, hillTop + 0.35, 0.41, 0.3, 0.68, 0.05);
      paperWindow(heroPivot, -0.32, hillTop + 0.46, 0.41, 0.28, 0.3, 0x62463a, true, 0xffd98a);
      // Small belfry bracket & gleaming golden brass bell gently swinging
      box(heroPivot, 0x694b3b, -0.36, hillTop + 0.86, 0.48, 0.07, 0.07, 0.24);
      const bellPivot = new T.Group();
      bellPivot.position.set(-0.36, hillTop + 0.84, 0.56);
      heroPivot.add(bellPivot);
      cone(bellPivot, 0xd8a84a, 0, -0.11, 0, 0.1, 0.18, 'gold');
      cyl(bellPivot, 0xe8bc5b, 0, -0.19, 0, 0.115, 0.04, 'gold');
      ball(bellPivot, 0x694b3b, 0, -0.22, 0, 0.03, 0.03, 0.03);
      extras.bellPivot = bellPivot;
      // Floating cut-paper music notes
      for (const [nx, ny] of [
        [-0.58, hillTop + 1.02],
        [-0.22, hillTop + 1.18],
      ]) {
        const noteGrp = new T.Group();
        noteGrp.position.set(nx, ny, 0.56);
        ball(noteGrp, 0xffdb7e, 0, 0, 0, 0.04, 0.03, 0.02, 'gold');
        box(noteGrp, 0xffdb7e, 0.03, 0.07, 0, 0.015, 0.13, 0.015, 'gold');
        box(noteGrp, 0xffdb7e, 0.055, 0.12, 0, 0.05, 0.025, 0.015, 'gold');
        heroPivot.add(noteGrp);
        extras.notes.push({ mesh: noteGrp, baseY: ny, phase: nx * 3 });
      }
    } else if (def.id === 'sparrow') {
      // Spread 7: すずめのいるお家 ★ SPECIAL INTERACTION ★
      // Distant layered castle silhouette on the backdrop
      const castle = new T.Group();
      castle.position.set(0.25, 0.32, 0.14);
      backdrop.group.add(castle);
      box(castle, 0x6b5c80, 0, 0.42, 0, 1.15, 0.84, 0.04);
      box(castle, 0x5c4d70, -0.46, 0.62, 0.02, 0.28, 1.16, 0.04);
      box(castle, 0x5c4d70, 0.46, 0.62, 0.02, 0.28, 1.16, 0.04);
      box(castle, 0x76658c, 0, 0.72, 0.03, 0.46, 1.24, 0.04);
      cone(castle, 0x91576c, -0.46, 1.32, 0.02, 0.2, 0.34).scale.z = 0.25;
      cone(castle, 0x91576c, 0.46, 1.32, 0.02, 0.2, 0.34).scale.z = 0.25;
      cone(castle, 0x9e5e72, 0, 1.48, 0.03, 0.28, 0.42).scale.z = 0.25;
      for (const [wx, wy] of [
        [-0.46, 0.85],
        [0, 1.02],
        [0, 0.72],
        [0.46, 0.85],
      ]) {
        box(castle, 0xffd982, wx, wy, 0.055, 0.07, 0.1, 0.01, 'glow');
      }

      // Cozy sparrow house positioned left-center with prominent open window & shelf
      box(heroPivot, 0xf4e3c5, 0, 0.54, 0, 1.56, 1.08, 0.9);
      pitchedRoof(heroPivot, { w: 1.74, d: 1.06, rise: 0.66, yBase: 1.08, roofColor: 0x965a52 });
      arch(heroPivot, 0x567160, -0.42, 0.36, 0.46, 0.3, 0.7, 0.05);

      // Prominent open window on front-right with cozy dark/warm recess & wooden shutters
      const winX = 0.24;
      const winY = 0.62;
      const winZ = 0.46;
      box(heroPivot, 0x6f4a37, winX, winY, winZ, 0.68, 0.62, 0.05);
      box(heroPivot, 0x452d24, winX, winY, winZ + 0.015, 0.56, 0.52, 0.03);
      box(heroPivot, 0xffcf78, winX, winY + 0.08, winZ + 0.022, 0.46, 0.3, 0.015, 'glow');
      // Open green shutters framing the window
      for (const side of [-1, 1]) {
        const sh = box(heroPivot, 0x567160, winX + side * 0.38, winY, winZ + 0.06, 0.14, 0.56, 0.035);
        sh.rotation.y = side * -0.45;
      }

      // Snowy wooden window shelf (窓辺の棚)
      box(heroPivot, 0x87583e, winX, winY - 0.31, winZ + 0.14, 0.76, 0.06, 0.34);
      box(heroPivot, 0xfbf7f0, winX + 0.22, winY - 0.27, winZ + 0.15, 0.26, 0.035, 0.24, 'snow');

      // Sparrow plush pop-up container sitting on the window shelf
      const sparrowGroup = new T.Group();
      sparrowGroup.position.set(winX, winY - 0.28, winZ + 0.16);
      sparrowGroup.visible = false;
      heroPivot.add(sparrowGroup);

      // Fallback cute handmade felt sparrow (replaced once sparrow-plush.glb finishes loading)
      const fallback = new T.Group();
      fallback.name = 'sparrow-fallback';
      ball(fallback, 0xa87854, 0, 0.16, 0, 0.16, 0.15, 0.15);
      ball(fallback, 0xf7efe4, 0, 0.14, 0.08, 0.12, 0.11, 0.09);
      ball(fallback, 0x8e5d3c, 0, 0.29, 0.02, 0.13, 0.11, 0.12);
      ball(fallback, 0xf0cfa8, 0, 0.27, 0.09, 0.085, 0.065, 0.06);
      ball(fallback, 0x2f211c, -0.055, 0.3, 0.12, 0.02, 0.02, 0.02);
      ball(fallback, 0x2f211c, 0.055, 0.3, 0.12, 0.02, 0.02, 0.02);
      cone(fallback, 0x45352d, 0, 0.26, 0.15, 0.025, 0.05).rotation.x = Math.PI / 2;
      sparrowGroup.add(fallback);

      // Die-cut paper speech bubble "ちゅん♪"
      const bubbleGroup = new T.Group();
      bubbleGroup.position.set(winX + 0.48, winY + 0.44, winZ + 0.22);
      bubbleGroup.visible = false;
      const bubbleMat = new T.MeshStandardMaterial({
        map: textures.chirpBubble,
        alphaTest: 0.28,
        roughness: 0.85,
        emissive: 0xffffff,
        emissiveMap: textures.chirpBubble,
        emissiveIntensity: 0.2,
        side: T.DoubleSide,
      });
      const bubbleMesh = new T.Mesh(new T.PlaneGeometry(0.58, 0.36), bubbleMat);
      bubbleMesh.castShadow = true;
      bubbleGroup.add(bubbleMesh);
      heroPivot.add(bubbleGroup);

      extras.sparrowGroup = sparrowGroup;
      extras.sparrowBubble = bubbleGroup;
      onSparrowContainer(sparrowGroup);
    } else if (def.id === 'finale') {
      // Spread 8: ツリー広場 (Grand multi-tiered folded papercraft Christmas tree + Santas + Piyo!)
      // Stone planter base
      cyl(heroPivot, 0xc8b5a1, 0, 0.11, 0, 0.62, 0.22);
      cyl(heroPivot, 0xfaf5ec, 0, 0.23, 0, 0.64, 0.05, 'snow');
      cyl(heroPivot, 0x765540, 0, 0.42, 0, 0.16, 0.42);

      // 5 tiered folded papercraft fir cones with snowy borders & golden ornaments
      const tiers = [
        { y: 0.72, r: 0.82, h: 0.56, c: 0x3b6c50 },
        { y: 1.06, r: 0.68, h: 0.52, c: 0x437858 },
        { y: 1.38, r: 0.54, h: 0.46, c: 0x4b8361 },
        { y: 1.66, r: 0.4, h: 0.4, c: 0x548f6a },
        { y: 1.9, r: 0.26, h: 0.32, c: 0x5e9a74 },
      ];
      const ornamentColors = [0xe44a5b, 0xffd76b, 0x90c6ff, 0xffa6bd, 0xfff2d2];
      tiers.forEach((tier, ti) => {
        cone(heroPivot, tier.c, 0, tier.y, 0, tier.r, tier.h);
        // Snowy rim ring
        const rim = new T.Mesh(new T.TorusGeometry(tier.r * 0.82, 0.028, 6, 16), paperMat(0xfbf7f0, 'snow'));
        rim.rotation.x = Math.PI / 2;
        rim.position.y = tier.y - tier.h * 0.36;
        heroPivot.add(rim);
        // Ornaments around each tier
        const count = 6 - ti;
        for (let k = 0; k < count; k++) {
          const a = (k * TAU) / count + ti * 0.6;
          const or = tier.r * 0.74;
          const ox = Math.sin(a) * or;
          const oz = Math.cos(a) * or;
          const col = ornamentColors[(ti + k) % ornamentColors.length];
          ball(heroPivot, col, ox, tier.y - tier.h * 0.2, oz, 0.048, 0.048, 0.048, k % 2 ? 'glow' : 'paper');
        }
      });

      // Radiant golden 3D star on top
      const topStar = addPart(heroPivot, starGeo, 0xffe074, 0, 2.18, 0, 0.34, 0.34, 0.3, 'gold');
      extras.finaleStar = topStar;

      // Semicircle of 8 cute papercraft Strawberry Santas around the tree!
      for (let s = 0; s < 8; s++) {
        const ang = Math.PI * (0.28 + (1.44 * s) / 7);
        const rad = 1.25 + (s % 2) * 0.18;
        const sx = Math.sin(ang) * rad;
        const sz = Math.cos(ang) * rad + 0.1;
        const santaCard = createDieCutStandee({
          map: textures.santaCutout,
          width: 0.38,
          height: 0.42,
          slices: 2,
          withVTab: false,
        });
        santaCard.group.position.set(sx, 0.0, sz);
        santaCard.group.rotation.y = -sx * 0.16;
        heroPivot.add(santaCard.group);
        extras.finaleSantas.push({ group: santaCard.group, phase: s * 0.75 });
      }

      // Piyo front-center cheering!
      const piyoCard = createDieCutStandee({
        map: textures.piyoCutout,
        width: 0.48,
        height: 0.52,
        slices: 2,
        withVTab: false,
      });
      piyoCard.group.position.set(0, 0.0, 1.18);
      heroPivot.add(piyoCard.group);
      extras.finalePiyo = piyoCard.group;
    }

    spreadModels.push({
      def,
      root,
      hinges,
      piyoPivot,
      santaPivot,
      extras,
    });
  }

  return { spreadModels, standeesById };
}

// ============================================================================
//  MAIN PUBLIC FACTORY
// ============================================================================

export function createEndingBook({ onStateChange = null } = {}) {
  let isActive = false;
  let isThanksActive = false;
  let onDoneCallback = null;
  let finishedOnce = false;

  // Timeline state: page = -1 (cover), 0..8 (spreads), 9 (closing)
  let page = -1;
  let localT = 0;
  let paused = false;
  let turnDir = 1; // 1 = forward, -1 = backward
  let elapsed = 0;
  let lastFrameMs = 0;
  let rafId = 0;
  let closingTimer = 0;
  let chirpPlayedOnVisit = false;
  let closeSoundPlayed = false;

  // Camera tilt state
  let tiltYaw = 0;
  let tiltPitch = 0;
  let targetTiltYaw = 0;
  let targetTiltPitch = 0;
  let manualInspectTilt = false;

  // Lazy resources
  let initialized = false;
  let preloadStarted = false;
  let sparrowReady = false;
  let sparrowSceneTemplate = null;
  let sparrowMount = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let textures = null;
  let factory = null;
  let bookObj = null;
  let spreadModels = [];
  let standeesById = new Map();
  let ambientParticles = null;
  let lights = null;
  const sfx = createSoundEffects();

  // DOM elements
  let overlayEl = null;
  let canvasEl = null;
  let dotsEls = [];
  let counterEl = null;
  let captionCardEl = null;
  let titleEl = null;
  let captionEl = null;
  let prevBtn = null;
  let playBtn = null;
  let nextBtn = null;
  let thanksEl = null;
  let thanksReturnCb = null;
  let thanksReplayCb = null;

  function notifyState() {
    onStateChange?.();
  }

  // --------------------------------------------------------------------------
  //  DOM CONSTRUCTION (Matches ending-book.css classes verbatim)
  // --------------------------------------------------------------------------

  function buildDOM() {
    if (overlayEl) return;

    overlayEl = document.createElement('div');
    overlayEl.className = 'eb-overlay';
    overlayEl.hidden = true;
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', 'クリスマスの 飛び出す絵本');

    canvasEl = document.createElement('canvas');
    canvasEl.className = 'eb-canvas';

    // Top HUD
    const top = document.createElement('div');
    top.className = 'eb-top';

    const progress = document.createElement('div');
    progress.className = 'eb-progress';
    const dots = document.createElement('div');
    dots.className = 'eb-dots';
    dotsEls = SPREADS.map(() => {
      const d = document.createElement('span');
      d.className = 'eb-dot';
      dots.appendChild(d);
      return d;
    });
    counterEl = document.createElement('span');
    counterEl.className = 'eb-counter';
    counterEl.textContent = TEXT.counterFormat(1, SPREADS.length);
    progress.append(dots, counterEl);

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'eb-skip';
    skipBtn.textContent = TEXT.skip;
    skipBtn.addEventListener('click', () => finishBook(true));

    top.append(progress, skipBtn);

    // Bottom caption card & controls
    const bottom = document.createElement('div');
    bottom.className = 'eb-bottom';

    captionCardEl = document.createElement('div');
    captionCardEl.className = 'eb-caption-card is-hidden';
    titleEl = document.createElement('p');
    titleEl.className = 'eb-title';
    captionEl = document.createElement('p');
    captionEl.className = 'eb-caption';
    captionCardEl.append(titleEl, captionEl);

    const controls = document.createElement('div');
    controls.className = 'eb-controls';

    prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'eb-ctrl';
    prevBtn.textContent = TEXT.prev;
    prevBtn.addEventListener('click', () => stepPage(-1));

    playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'eb-ctrl eb-play';
    playBtn.textContent = TEXT.pause;
    playBtn.addEventListener('click', togglePause);

    nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'eb-ctrl';
    nextBtn.textContent = TEXT.next;
    nextBtn.addEventListener('click', () => stepPage(1));

    controls.append(prevBtn, playBtn, nextBtn);

    const hint = document.createElement('div');
    hint.className = 'eb-hint';
    hint.textContent = TEXT.hint;

    bottom.append(captionCardEl, controls, hint);
    overlayEl.append(canvasEl, top, bottom);
    document.body.appendChild(overlayEl);

    wireInteractions();
  }

  function buildThanksDOM() {
    if (thanksEl) return;

    thanksEl = document.createElement('div');
    thanksEl.className = 'eb-thanks';
    thanksEl.hidden = true;
    thanksEl.setAttribute('role', 'dialog');
    thanksEl.setAttribute('aria-modal', 'true');
    thanksEl.setAttribute('aria-labelledby', 'eb-thanks-title');

    const flakesWrap = document.createElement('div');
    flakesWrap.className = 'eb-thanks-flakes';
    flakesWrap.setAttribute('aria-hidden', 'true');

    const glyphs = ['✦', '★', '❄', '•', '✧'];
    for (let i = 0; i < 24; i++) {
      const f = document.createElement('span');
      const isSnow = i % 2 === 1;
      f.className = isSnow ? 'eb-flake is-snow' : 'eb-flake';
      f.textContent = glyphs[i % glyphs.length];
      f.style.left = `${(i * 4.3 + (i % 3) * 1.9) % 98}%`;
      f.style.fontSize = `${11 + (i % 4) * 4}px`;
      f.style.setProperty('--dur', `${7.5 + (i % 5) * 1.4}s`);
      f.style.setProperty('--delay', `${-(i * 0.65)}s`);
      f.style.setProperty('--drift', `${(i % 2 ? 1 : -1) * (16 + (i % 4) * 10)}px`);
      f.style.setProperty('--sc', `${0.75 + (i % 3) * 0.25}`);
      flakesWrap.appendChild(f);
    }

    const card = document.createElement('div');
    card.className = 'eb-thanks-card';

    // Cute festive SVG emblem
    const emblem = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    emblem.setAttribute('class', 'eb-thanks-emblem');
    emblem.setAttribute('viewBox', '0 0 140 102');
    emblem.setAttribute('aria-hidden', 'true');
    emblem.innerHTML = `
      <path d="M22 68 Q40 46 60 66 Q42 78 22 68Z" fill="#4f7c58"/>
      <path d="M118 68 Q100 46 80 66 Q98 78 118 68Z" fill="#4f7c58"/>
      <circle cx="70" cy="64" r="24" fill="#ffe168" stroke="#53372c" stroke-width="3"/>
      <circle cx="62" cy="61" r="2.6" fill="#33221d"/>
      <circle cx="78" cy="61" r="2.6" fill="#33221d"/>
      <path d="M67 65 L73 65 L70 70Z" fill="#eb8a2f"/>
      <path d="M51 48 Q70 16 89 48 Z" fill="#d63f50" stroke="#53372c" stroke-width="2.5"/>
      <rect x="49" y="45" width="42" height="9" rx="4.5" fill="#fffaf2" stroke="#53372c" stroke-width="2.2"/>
      <circle cx="88" cy="28" r="5" fill="#fffaf2" stroke="#53372c" stroke-width="2"/>
      <polygon points="70,4 73,13 82,13 75,18 78,27 70,22 62,27 65,18 58,13 67,13" fill="#ffd464" stroke="#b98324" stroke-width="1.5"/>
      <circle cx="38" cy="30" r="4" fill="#ffd464"/>
      <circle cx="104" cy="32" r="3.5" fill="#ffd464"/>
    `;

    const title = document.createElement('h2');
    title.className = 'eb-thanks-title';
    title.id = 'eb-thanks-title';
    title.textContent = TEXT.thanksTitle;

    const body = document.createElement('p');
    body.className = 'eb-thanks-body';
    body.textContent = TEXT.thanksBody;

    const actions = document.createElement('div');
    actions.className = 'eb-thanks-actions';

    const btnReturn = document.createElement('button');
    btnReturn.type = 'button';
    btnReturn.className = 'eb-thanks-btn is-primary';
    btnReturn.textContent = TEXT.thanksReturn;
    btnReturn.addEventListener('click', () => {
      const cb = thanksReturnCb;
      closeThanks();
      cb?.();
    });

    const btnReplay = document.createElement('button');
    btnReplay.type = 'button';
    btnReplay.className = 'eb-thanks-btn is-secondary';
    btnReplay.textContent = TEXT.thanksReplay;
    btnReplay.addEventListener('click', () => {
      const cb = thanksReplayCb;
      closeThanks();
      cb?.();
    });

    actions.append(btnReturn, btnReplay);
    card.append(emblem, title, body, actions);
    thanksEl.append(flakesWrap, card);
    document.body.appendChild(thanksEl);
  }

  // --------------------------------------------------------------------------
  //  POINTER, SWIPE & KEYBOARD INTERACTIONS
  // --------------------------------------------------------------------------

  function wireInteractions() {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let swipeConsumed = false;

    canvasEl.addEventListener('pointerdown', (e) => {
      if (!isActive) return;
      dragging = true;
      manualInspectTilt = false;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      swipeConsumed = false;
      canvasEl.setPointerCapture?.(e.pointerId);
    });

    canvasEl.addEventListener('pointermove', (e) => {
      if (!dragging || !isActive) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      targetTiltYaw = Math.max(-0.4, Math.min(0.4, targetTiltYaw + dx * 0.0045));
      targetTiltPitch = Math.max(-0.2, Math.min(0.2, targetTiltPitch + dy * 0.003));

      // Horizontal touch swipe turns page on coarse pointers or quick large swipe
      if (e.pointerType === 'touch' && !swipeConsumed) {
        const totalDx = e.clientX - startX;
        const totalDy = e.clientY - startY;
        if (Math.abs(totalDx) > 58 && Math.abs(totalDx) > Math.abs(totalDy) * 1.4) {
          swipeConsumed = true;
          stepPage(totalDx < 0 ? 1 : -1);
        }
      }
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (!manualInspectTilt) {
        targetTiltYaw = 0;
        targetTiltPitch = 0;
      }
      canvasEl.releasePointerCapture?.(e.pointerId);
    };
    canvasEl.addEventListener('pointerup', endDrag);
    canvasEl.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (e) => {
      if (!isActive) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        finishBook(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepPage(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPage(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePause();
      }
    });

    window.addEventListener('resize', () => {
      if (isActive) resizeRenderer();
    });
  }

  // --------------------------------------------------------------------------
  //  3D SCENE, BOOK & LEAF INITIALIZATION (Lazy on first open())
  // --------------------------------------------------------------------------

  function initThree() {
    if (initialized) return;
    initialized = true;

    renderer = new T.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new T.Scene();
    scene.fog = new T.Fog(0x3a2d47, 14, 34);

    camera = new T.PerspectiveCamera(42, 1, 0.1, 60);

    // Lighting setup
    const hemi = new T.HemisphereLight(0xfff4e8, 0x6c4c48, 1.35);
    scene.add(hemi);

    const key = new T.DirectionalLight(0xfff1d8, 1.85);
    key.position.set(-4.2, 7.0, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1.5;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -4.2;
    key.shadow.camera.right = 4.2;
    key.shadow.camera.top = 3.8;
    key.shadow.camera.bottom = -3.8;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const fill = new T.DirectionalLight(0xb8c9f0, 0.72);
    fill.position.set(4.5, 4.2, -3.6);
    scene.add(fill);

    const accentPt = new T.PointLight(0xffb85c, 0.9, 6.5, 1.5);
    accentPt.position.set(-0.6, 1.35, 0.6);
    scene.add(accentPt);

    lights = { hemi, key, fill, accentPt };

    textures = createSharedTextures();
    factory = makePapercraftFactory(textures);

    // Cozy wooden tabletop underneath the book
    const table = new T.Mesh(
      new T.PlaneGeometry(36, 36),
      new T.MeshStandardMaterial({
        map: textures.tableWood,
        roughness: 0.85,
        metalness: 0.04,
      })
    );
    table.rotation.x = -Math.PI / 2;
    table.position.y = 0;
    table.receiveShadow = true;
    scene.add(table);

    // Physical 3D Hardcover Book
    bookObj = buildBookMesh(textures);
    scene.add(bookObj.root);

    // Build all 9 spreads inside the book
    const built = buildAllSpreads({
      bookTopY: bookObj.pageTopY,
      textures,
      factory,
      onSparrowContainer: (grp) => {
        sparrowMount = grp;
        attachSparrowModelIfReady();
      },
    });
    spreadModels = built.spreadModels;
    standeesById = built.standeesById;
    for (const s of spreadModels) {
      bookObj.openPagesRoot.add(s.root);
    }

    // Apply any already-loaded spread textures
    for (const [id, tex] of loadedSpreadTextures) {
      standeesById.get(id)?.setTexture(tex);
    }

    // Ambient floating paper snowflakes & warm bokeh
    ambientParticles = buildAmbientParticles(textures);
    scene.add(ambientParticles.group);

    resizeRenderer();
  }

  function buildBookMesh(tex) {
    const PAGE_W = 2.5;
    const PAGE_D = 3.3;
    const COVER_W = 2.62;
    const COVER_D = 3.46;
    const COVER_T = 0.09;
    const STACK_H = 0.14;
    const pageTopY = COVER_T + STACK_H;

    const root = new T.Group();

    const clothMat = new T.MeshStandardMaterial({
      map: tex.crimsonCloth,
      roughness: 0.86,
      metalness: 0.05,
    });
    const endpaperMat = new T.MeshStandardMaterial({
      map: tex.endpaper,
      roughness: 0.88,
    });
    const edgeMat = new T.MeshStandardMaterial({
      map: tex.pageEdge,
      roughness: 0.9,
    });
    const creamPageMat = new T.MeshStandardMaterial({
      map: tex.creamPaper,
      roughness: 0.9,
    });
    const frontCoverMat = new T.MeshStandardMaterial({
      map: tex.coverFront,
      roughness: 0.65,
      metalness: 0.12,
    });

    // Rounded spine at x = 0
    const spine = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, COVER_D, 14), clothMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, COVER_T + STACK_H * 0.5, 0);
    spine.scale.set(0.95, 1, 1.35);
    spine.castShadow = true;
    spine.receiveShadow = true;
    root.add(spine);

    // Right half (back cover + right page stack)
    const rightHalf = new T.Group();
    root.add(rightHalf);

    const backCover = new T.Mesh(new T.BoxGeometry(COVER_W, COVER_T, COVER_D), [
      clothMat,
      clothMat,
      endpaperMat,
      clothMat,
      clothMat,
      clothMat,
    ]);
    backCover.position.set(COVER_W / 2, COVER_T / 2, 0);
    backCover.castShadow = true;
    backCover.receiveShadow = true;
    rightHalf.add(backCover);

    const rightStack = new T.Mesh(new T.BoxGeometry(PAGE_W, STACK_H, PAGE_D), [
      edgeMat,
      edgeMat,
      creamPageMat,
      edgeMat,
      edgeMat,
      edgeMat,
    ]);
    rightStack.position.set(PAGE_W / 2 + 0.03, COVER_T + STACK_H / 2, 0);
    rightStack.castShadow = true;
    rightStack.receiveShadow = true;
    rightHalf.add(rightStack);

    // Gold ribbon bookmark peeking out bottom right
    const ribbon = new T.Mesh(
      new T.BoxGeometry(0.08, 0.008, 0.55),
      new T.MeshStandardMaterial({ color: 0xe6b952, roughness: 0.35, metalness: 0.45 })
    );
    ribbon.position.set(0.65, COVER_T + 0.015, COVER_D / 2 + 0.16);
    ribbon.rotation.y = 0.14;
    ribbon.castShadow = true;
    rightHalf.add(ribbon);

    // Left half pivot hinged at spine (0, pageTopY, 0)
    // At rz = 0: open flat to the left. At rz = -PI: folded closed onto right half!
    const leftPivot = new T.Group();
    leftPivot.position.set(0, pageTopY, 0);
    root.add(leftPivot);

    const leftStack = new T.Mesh(new T.BoxGeometry(PAGE_W, STACK_H, PAGE_D), [
      edgeMat,
      edgeMat,
      creamPageMat,
      edgeMat,
      edgeMat,
      edgeMat,
    ]);
    leftStack.position.set(-PAGE_W / 2 - 0.03, -STACK_H / 2, 0);
    leftStack.castShadow = true;
    leftStack.receiveShadow = true;
    leftPivot.add(leftStack);

    // Front cover: local -Y face is the outside front cover (faces UP when closed at rz = -PI!)
    // Local +Y face is the inside endpaper (faces UP when open at rz = 0!).
    const frontCover = new T.Mesh(new T.BoxGeometry(COVER_W, COVER_T, COVER_D), [
      clothMat,
      clothMat,
      endpaperMat,
      clothMat,
      clothMat,
      clothMat,
    ]);
    frontCover.position.set(-COVER_W / 2, -STACK_H - COVER_T / 2, 0);
    frontCover.castShadow = true;
    frontCover.receiveShadow = true;
    leftPivot.add(frontCover);

    // Explicit embossed front-cover artwork plate on the -Y outer surface so UV orientation is exact
    const coverPlateGeo = new T.PlaneGeometry(COVER_W - 0.02, COVER_D - 0.02);
    coverPlateGeo.rotateZ(Math.PI);
    coverPlateGeo.rotateX(Math.PI / 2);
    const coverPlate = new T.Mesh(coverPlateGeo, frontCoverMat);
    coverPlate.position.set(-COVER_W / 2, -STACK_H - COVER_T - 0.002, 0);
    coverPlate.castShadow = true;
    coverPlate.receiveShadow = true;
    leftPivot.add(coverPlate);

    // Container for spreads (always sits horizontally on open book)
    const openPagesRoot = new T.Group();
    root.add(openPagesRoot);

    // Segmented turning page leaf
    const SEG_X = 18;
    const leafGeo = new T.PlaneGeometry(PAGE_W, PAGE_D, SEG_X, 1);
    leafGeo.rotateX(-Math.PI / 2);
    leafGeo.translate(PAGE_W / 2 + 0.02, pageTopY + 0.01, 0);
    const basePos = Float32Array.from(leafGeo.attributes.position.array);

    const leafMat = new T.MeshStandardMaterial({
      map: tex.creamPaper,
      roughness: 0.88,
      side: T.DoubleSide,
    });
    const leafMesh = new T.Mesh(leafGeo, leafMat);
    leafMesh.castShadow = true;
    leafMesh.receiveShadow = true;
    leafMesh.visible = false;
    root.add(leafMesh);

    function setLeafSweep(u) {
      if (u <= 0.002 || u >= 0.998) {
        leafMesh.visible = false;
        return;
      }
      leafMesh.visible = true;
      const pos = leafGeo.attributes.position;
      const theta = clamp01(u) * Math.PI * 0.985;
      const midWave = Math.sin(clamp01(u) * Math.PI);
      for (let i = 0; i < pos.count; i++) {
        const bx = basePos[i * 3];
        const bz = basePos[i * 3 + 2];
        const s = clamp01((bx - 0.02) / PAGE_W);
        const bend = midWave * 0.42 * Math.sin(s * Math.PI * 0.85);
        const phi = theta - bend * (1 - Math.abs(u - 0.5) * 0.6);
        const archY = midWave * Math.sin(s * Math.PI) * 0.18;
        const px = 0.02 + (bx - 0.02) * Math.cos(phi);
        const py = pageTopY + 0.012 + (bx - 0.02) * Math.sin(phi) + archY;
        pos.setXYZ(i, px, py, bz);
      }
      pos.needsUpdate = true;
      leafGeo.computeVertexNormals();
    }

    // Golden sparkle burst particles for book closing
    const closeSparkles = Array.from({ length: 16 }, (_, i) => {
      const sp = new T.Sprite(
        new T.SpriteMaterial({
          map: tex.glowSprite,
          color: i % 2 ? 0xffe28a : 0xffc6d4,
          transparent: true,
          depthWrite: false,
        })
      );
      sp.visible = false;
      root.add(sp);
      return { sp, ang: (i / 16) * TAU, r: 0.45 + (i % 3) * 0.35 };
    });

    return {
      root,
      spine,
      leftPivot,
      openPagesRoot,
      pageTopY,
      COVER_W,
      setLeafSweep,
      setOpenAmount(openAmt) {
        const u = clamp01(openAmt);
        // Shift closed book so closed cover is centered, then slide open book to center
        root.position.x = lerp(-COVER_W * 0.46, 0, u);
        leftPivot.rotation.z = lerp(-Math.PI, 0.02, u);
        // Tuck the red spine neatly beneath the open pages so only the paper valley crease shows on top
        spine.position.y = lerp(COVER_T + STACK_H * 0.5, COVER_T * 0.25, u);
        spine.scale.set(lerp(0.95, 0.72, u), 1, lerp(1.35, 0.55, u));
        spine.visible = true;
      },
      setCloseSparkles(progress) {
        if (progress <= 0 || progress >= 1) {
          for (const c of closeSparkles) c.sp.visible = false;
          return;
        }
        const env = Math.sin(progress * Math.PI);
        for (const c of closeSparkles) {
          c.sp.visible = true;
          const a = c.ang + progress * 1.4;
          const r = c.r * (0.4 + progress * 1.3);
          c.sp.position.set(
            COVER_W * 0.48 + Math.cos(a) * r,
            pageTopY + 0.32 + progress * 0.65,
            Math.sin(a) * r
          );
          c.sp.scale.setScalar(0.28 * env);
          c.sp.material.opacity = env * 0.9;
        }
      },
    };
  }

  function buildAmbientParticles(tex) {
    const count = 64;
    const pos = new Float32Array(count * 3);
    const speeds = [];
    const r = rng(8842);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 9.5;
      pos[i * 3 + 1] = 0.2 + r() * 4.5;
      pos[i * 3 + 2] = (r() - 0.5) * 6.5;
      speeds.push({ vy: 0.22 + r() * 0.25, phase: r() * TAU });
    }
    const geo = new T.BufferGeometry();
    const attr = new T.BufferAttribute(pos, 3);
    geo.setAttribute('position', attr);
    const mat = new T.PointsMaterial({
      size: 0.14,
      map: tex.snowFlakeSprite,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      color: 0xfff6ea,
    });
    const snowPoints = new T.Points(geo, mat);

    const bokehCount = 18;
    const bokehSprites = Array.from({ length: bokehCount }, (_, i) => {
      const sp = new T.Sprite(
        new T.SpriteMaterial({
          map: tex.glowSprite,
          color: i % 3 === 0 ? 0xffd782 : 0xffeef2,
          transparent: true,
          depthWrite: false,
          opacity: 0.35,
        })
      );
      sp.position.set((r() - 0.5) * 8.5, 0.4 + r() * 3.2, -1.8 - r() * 2.5);
      const sc = 0.32 + r() * 0.45;
      sp.scale.setScalar(sc);
      return { sp, baseY: sp.position.y, phase: r() * TAU, sc };
    });

    const group = new T.Group();
    group.add(snowPoints);
    for (const b of bokehSprites) group.add(b.sp);

    return {
      group,
      update(dt, t) {
        for (let i = 0; i < count; i++) {
          let y = pos[i * 3 + 1] - speeds[i].vy * dt;
          if (y < 0.1) y = 4.6;
          pos[i * 3 + 1] = y;
          pos[i * 3] += Math.sin(t * 0.9 + speeds[i].phase) * 0.15 * dt;
        }
        attr.needsUpdate = true;
        for (const b of bokehSprites) {
          b.sp.position.y = b.baseY + Math.sin(t * 0.7 + b.phase) * 0.18;
          b.sp.material.opacity = 0.22 + 0.16 * Math.sin(t * 1.4 + b.phase);
        }
      },
    };
  }

  // --------------------------------------------------------------------------
  //  LAZY ASSET LOADING (PNG Standees + Sparrow Plush GLB)
  // --------------------------------------------------------------------------

  const loadedSpreadTextures = new Map();

  function attachSparrowModelIfReady() {
    if (!sparrowReady || !sparrowSceneTemplate || !sparrowMount) return;
    if (sparrowMount.getObjectByName('sparrow-glb-instance')) return;

    const fallback = sparrowMount.getObjectByName('sparrow-fallback');
    if (fallback) fallback.visible = false;

    const clone = sparrowSceneTemplate.clone();
    clone.name = 'sparrow-glb-instance';
    sparrowMount.add(clone);
  }

  function preload() {
    if (preloadStarted) return;
    preloadStarted = true;

    const texLoader = new T.TextureLoader();
    for (const spread of SPREADS) {
      if (!spread.img) continue;
      const url = new URL(spread.img, import.meta.url).href;
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = 4;
          loadedSpreadTextures.set(spread.id, tex);
          standeesById.get(spread.id)?.setTexture(tex);
        },
        undefined,
        () => {}
      );
    }

    const gltfLoader = new GLTFLoader();
    gltfLoader
      .loadAsync(new URL(SPARROW_GLB, import.meta.url).href)
      .then(({ scene: model }) => {
        const box = new T.Box3().setFromObject(model);
        const h = Math.max(0.01, box.max.y - box.min.y);
        const targetH = 0.56;
        const k = targetH / h;
        const holder = new T.Group();
        model.scale.setScalar(k);
        model.position.set(0, -box.min.y * k, 0);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material && o.material.isMeshStandardMaterial && o.material.map) {
            o.material = o.material.clone();
            o.material.emissive.setHex(0xffffff);
            o.material.emissiveMap = o.material.map;
            o.material.emissiveIntensity = 0.16;
          }
        });
        holder.add(model);
        sparrowSceneTemplate = holder;
        sparrowReady = true;
        attachSparrowModelIfReady();
      })
      .catch((err) => {
        console.warn('sparrow-plush.glb fallback:', err);
      });
  }

  // --------------------------------------------------------------------------
  //  CAMERA FRAMING (Desktop + Portrait Mobile)
  // --------------------------------------------------------------------------

  function resizeRenderer() {
    if (!renderer || !camera) return;
    const w = overlayEl.clientWidth || window.innerWidth;
    const h = overlayEl.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.fov = camera.aspect < 0.85 ? 46 : 38;
    camera.updateProjectionMatrix();
  }

  function updateCamera() {
    if (!camera) return;
    const aspect = camera.aspect || 1;
    const portrait = aspect < 0.85;
    const tanHalf = Math.tan(T.MathUtils.degToRad(camera.fov * 0.5));

    let dist;
    if (portrait) {
      dist = Math.max(9.2, 3.0 / (tanHalf * Math.max(0.38, aspect)));
    } else {
      const distH = 3.25 / (tanHalf * aspect);
      const distV = 3.18 / tanHalf;
      dist = Math.max(8.8, distH, distV);
    }

    const basePitch = portrait ? 0.64 : 0.56;
    const pitch = Math.max(0.28, Math.min(1.02, basePitch + tiltPitch));
    const yaw = tiltYaw;

    const lookY = portrait ? -0.72 : 0.14;
    const lookZ = 0.18;

    const horiz = Math.cos(pitch) * dist;
    camera.position.set(
      Math.sin(yaw) * horiz,
      lookY + Math.sin(pitch) * dist,
      lookZ + Math.cos(yaw) * horiz
    );
    camera.lookAt(0, lookY, lookZ);
  }

  // --------------------------------------------------------------------------
  //  POSE EVALUATION (Deterministic from (page, localT, elapsed))
  // --------------------------------------------------------------------------

  function applyMoodLighting(spreadIdx) {
    if (!lights) return;
    const mood = spreadIdx >= 0 && spreadIdx < SPREADS.length ? SPREADS[spreadIdx].mood : 'night';
    if (mood === 'day') {
      lights.hemi.color.setHex(0xfff7ee);
      lights.hemi.groundColor.setHex(0x8e6b62);
      lights.hemi.intensity = 1.55;
      lights.key.color.setHex(0xfff4df);
      lights.key.intensity = 1.95;
      lights.fill.color.setHex(0xc8dcf6);
      lights.fill.intensity = 0.78;
      lights.accentPt.intensity = 0.55;
      lights.accentPt.position.set(-0.7, 1.3, 0.7);
      scene.fog.color.setHex(0x4c405b);
    } else if (mood === 'twilight') {
      lights.hemi.color.setHex(0xffe4d0);
      lights.hemi.groundColor.setHex(0x6e4948);
      lights.hemi.intensity = 1.35;
      lights.key.color.setHex(0xffcda0);
      lights.key.intensity = 1.75;
      lights.fill.color.setHex(0xa89fd0);
      lights.fill.intensity = 0.72;
      lights.accentPt.intensity = 1.05;
      lights.accentPt.position.set(-0.75, 1.2, 0.75);
      scene.fog.color.setHex(0x41324c);
    } else {
      lights.hemi.color.setHex(0xd6d0f2);
      lights.hemi.groundColor.setHex(0x4f3a45);
      lights.hemi.intensity = 1.18;
      lights.key.color.setHex(0xffdfad);
      lights.key.intensity = 1.55;
      lights.fill.color.setHex(0x8c9ed4);
      lights.fill.intensity = 0.76;
      lights.accentPt.intensity = spreadIdx === 8 ? 1.55 : 1.15;
      lights.accentPt.position.set(spreadIdx === 8 ? 0 : -0.6, spreadIdx === 8 ? 2.1 : 1.25, 0.7);
      scene.fog.color.setHex(0x2e233b);
    }
  }

  function applySpreadFold(spread, foldAmount) {
    const f = clamp01(foldAmount);
    spread.root.visible = f > 0.005;
    if (!spread.root.visible) return;

    for (const h of spread.hinges) {
      const u = clamp01((f - h.delay) / h.span);
      const b = popBounce(u);
      h.pivot.rotation.x = -(1 - b) * (Math.PI * 0.5);
      if (h.foldZ) {
        h.pivot.scale.z = 0.05 + 0.95 * smoothstep(u * 1.15);
      }
    }
  }

  function applySpreadAnimations(spread, idx, t) {
    const { piyoPivot, santaPivot, extras, def } = spread;

    // Gentle hanging stars sway
    for (const st of extras.hangingStars) {
      st.mesh.rotation.z = Math.sin(elapsed * 1.4 + st.phase) * 0.14;
      st.mesh.rotation.y = Math.sin(elapsed * 0.9 + st.phase) * 0.28;
    }

    // Chimney smoke puffs
    for (const p of extras.smokePuffs) {
      p.mesh.position.y = p.baseY + Math.sin(elapsed * 1.8 + p.phase) * 0.04;
      p.mesh.position.x = p.baseX + Math.sin(elapsed * 1.1 + p.phase) * 0.03;
    }

    // Brass bell & music notes on Spread 6
    if (extras.bellPivot) {
      extras.bellPivot.rotation.z = Math.sin(elapsed * 3.1) * 0.22;
    }
    for (const n of extras.notes) {
      n.mesh.position.y = n.baseY + Math.sin(elapsed * 2.4 + n.phase) * 0.05;
      n.mesh.rotation.z = Math.sin(elapsed * 2.0 + n.phase) * 0.15;
    }

    // Lantern soft glow pulse
    for (let i = 0; i < extras.lanterns.length; i++) {
      extras.lanterns[i].material.emissiveIntensity = 0.85 + 0.25 * Math.sin(elapsed * 3.5 + i);
    }

    // Piyo & Strawberry Santa foreground travel/bobbing on Spreads 0..7
    if (piyoPivot && santaPivot) {
      if (def.id === 'sparrow') {
        // Spread 7: Hop eagerly from left toward the window (t = 0.16..0.34)
        const walkU = clamp01((t - 0.16) / 0.18);
        const easeWalk = easeInOutCubic(walkU);
        const hopY = walkU > 0 && walkU < 1 ? Math.abs(Math.sin(walkU * Math.PI * 3)) * 0.15 : 0;
        const greetHop =
          t >= 0.48 && t <= 0.85 ? Math.abs(Math.sin(((t - 0.48) / 0.37) * Math.PI * 2)) * 0.09 : 0;
        const idleBob = Math.sin(elapsed * 3.2) * 0.015;

        const targetX = def.characterPos[0];
        const targetZ = def.characterPos[1];
        const startX = -1.72;
        const startZ = 0.94;

        piyoPivot.position.x = lerp(startX, targetX - 0.22, easeWalk);
        piyoPivot.position.z = lerp(startZ, targetZ, easeWalk);
        piyoPivot.position.y = bookObj.pageTopY + 0.024 + hopY + greetHop + idleBob;

        santaPivot.position.x = lerp(startX + 0.34, targetX + 0.22, easeWalk);
        santaPivot.position.z = lerp(startZ + 0.04, targetZ + 0.02, easeWalk);
        santaPivot.position.y =
          bookObj.pageTopY + 0.024 + (walkU > 0 && walkU < 1 ? Math.abs(Math.sin(walkU * Math.PI * 3 + 0.7)) * 0.14 : 0) + greetHop * 0.85;
      } else {
        const [cx, cz] = def.characterPos;
        piyoPivot.position.x = cx - 0.24;
        piyoPivot.position.z = cz;
        piyoPivot.position.y = bookObj.pageTopY + 0.024 + Math.abs(Math.sin(elapsed * 2.8)) * 0.035;

        santaPivot.position.x = cx + 0.24;
        santaPivot.position.z = cz + 0.03;
        santaPivot.position.y = bookObj.pageTopY + 0.024 + Math.abs(Math.sin(elapsed * 2.8 + 1.1)) * 0.03;
      }
    }

    // Spread 7 Special Sparrow Plush Pop-Up & Greeting!
    if (def.id === 'sparrow' && extras.sparrowGroup) {
      const sp = extras.sparrowGroup;
      const bubble = extras.sparrowBubble;
      if (t < 0.3) {
        sp.visible = false;
        if (bubble) bubble.visible = false;
      } else {
        sp.visible = true;
        const popU = clamp01((t - 0.3) / 0.18);
        const popS = popBounce(popU);
        const baseY = 0.34; // winY(0.58) - 0.24 relative to heroPivot
        let hopOffset = 0;
        let tiltZ = 0.06;

        // Two adorable greeting hops between t = 0.48 and 0.85
        if (t >= 0.48 && t <= 0.64) {
          const h1 = (t - 0.48) / 0.16;
          hopOffset = Math.sin(h1 * Math.PI) * 0.13;
          tiltZ = 0.16;
        } else if (t >= 0.68 && t <= 0.84) {
          const h2 = (t - 0.68) / 0.16;
          hopOffset = Math.sin(h2 * Math.PI) * 0.13;
          tiltZ = -0.14;
        } else if (t > 0.84) {
          tiltZ = Math.sin(elapsed * 2.5) * 0.08;
        }

        sp.position.y = baseY - (1 - popS) * 0.28 + hopOffset;
        sp.scale.setScalar(Math.max(0.05, popS));
        sp.rotation.y = 0.22;
        sp.rotation.z = tiltZ;

        if (bubble) {
          if (t < 0.44) {
            bubble.visible = false;
          } else {
            bubble.visible = true;
            const bu = clamp01((t - 0.44) / 0.14);
            const bs = popBounce(bu);
            bubble.scale.setScalar(Math.max(0.05, bs));
            bubble.position.y = 1.06 + Math.sin(elapsed * 3.0) * 0.03;
          }
        }
      }
    }

    // Spread 8 Grand Finale tree star & cheering crowd
    if (def.id === 'finale') {
      if (extras.finaleStar) {
        extras.finaleStar.rotation.y = elapsed * 1.1;
        const pulse = 1 + 0.08 * Math.sin(elapsed * 4.0);
        extras.finaleStar.scale.set(0.34 * pulse, 0.34 * pulse, 0.3);
      }
      if (extras.finalePiyo) {
        extras.finalePiyo.position.y = Math.abs(Math.sin(elapsed * 4.2)) * 0.08;
      }
      for (const fs of extras.finaleSantas) {
        fs.group.position.y = Math.abs(Math.sin(elapsed * 3.6 + fs.phase)) * 0.06;
      }
    }
  }

  function applyTimelinePose() {
    if (!bookObj) return;

    for (const s of spreadModels) s.root.visible = false;

    if (page === -1) {
      // Opening cover (3.0s): closed for 0..0.36, hinges open 0.36..0.80, Spread 0 blooms 0.72..1.0
      const openU = easeInOutCubic((localT - 0.36) / 0.44);
      bookObj.setOpenAmount(openU);
      bookObj.setLeafSweep(0);
      bookObj.setCloseSparkles(0);
      applyMoodLighting(0);
      const s0Fold = smoothstep((localT - 0.68) / 0.32);
      if (s0Fold > 0) {
        applySpreadFold(spreadModels[0], s0Fold * 0.9);
        applySpreadAnimations(spreadModels[0], 0, 0);
      }
    } else if (page >= 0 && page < SPREADS.length) {
      bookObj.setOpenAmount(1);
      bookObj.setCloseSparkles(0);
      applyMoodLighting(page);

      if (page === 0) {
        bookObj.setLeafSweep(0);
        const fold = lerp(0.9, 1.0, smoothstep(localT / 0.16));
        applySpreadFold(spreadModels[0], fold);
        applySpreadAnimations(spreadModels[0], 0, localT);
      } else {
        // Transition from outgoing spread to current spread during localT = 0..0.22
        const turnSpan = 0.2;
        if (localT < turnSpan) {
          const u = localT / turnSpan;
          const prevIdx = turnDir >= 0 ? page - 1 : Math.min(SPREADS.length - 1, page + 1);
          const sweepU = turnDir >= 0 ? easeInOutCubic(u) : 1 - easeInOutCubic(u);
          bookObj.setLeafSweep(sweepU);

          // Outgoing folds flat quickly on 0..0.55 of turn
          if (u < 0.55) {
            applySpreadFold(spreadModels[prevIdx], 1 - smoothstep(u / 0.55));
            applySpreadAnimations(spreadModels[prevIdx], prevIdx, 0.95);
          }
          // Incoming pops up smoothly on 0.42..1.0 of turn (and finishes by localT = 0.34)
          if (u > 0.4) {
            const inFold = smoothstep((localT - 0.08) / 0.26);
            applySpreadFold(spreadModels[page], inFold);
            applySpreadAnimations(spreadModels[page], page, localT);
          }
        } else {
          bookObj.setLeafSweep(0);
          const inFold = smoothstep((localT - 0.08) / 0.26);
          applySpreadFold(spreadModels[page], inFold);
          applySpreadAnimations(spreadModels[page], page, localT);
        }
      }
    } else {
      // Closing (page = 9, 2.8s): Spread 8 folds 0..0.38, cover closes 0.32..0.78, golden sparkles 0.78..1.0
      bookObj.setLeafSweep(0);
      applyMoodLighting(8);
      if (localT < 0.42) {
        const foldOut = 1 - smoothstep(localT / 0.38);
        applySpreadFold(spreadModels[8], foldOut);
        applySpreadAnimations(spreadModels[8], 8, 1);
      }
      const closeU = 1 - easeInOutCubic((localT - 0.32) / 0.46);
      bookObj.setOpenAmount(closeU);
      const spU = (localT - 0.76) / 0.24;
      bookObj.setCloseSparkles(spU);
    }

    updateCamera();
  }

  // --------------------------------------------------------------------------
  //  HUD SYNC & NAVIGATION
  // --------------------------------------------------------------------------

  function updateHUD() {
    if (!overlayEl) return;
    const isSpread = page >= 0 && page < SPREADS.length;
    if (isSpread) {
      const def = SPREADS[page];
      titleEl.textContent = def.title;
      captionEl.textContent = def.caption;
      captionCardEl.classList.remove('is-hidden');
      counterEl.textContent = TEXT.counterFormat(page + 1, SPREADS.length);
    } else {
      captionCardEl.classList.add('is-hidden');
      counterEl.textContent =
        page < 0
          ? TEXT.counterFormat(1, SPREADS.length)
          : TEXT.counterFormat(SPREADS.length, SPREADS.length);
    }

    dotsEls.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === page);
      dot.classList.toggle('is-done', page > i);
    });

    prevBtn.disabled = page <= 0;
    nextBtn.disabled = page >= SPREADS.length - 1;
    playBtn.textContent = paused ? TEXT.play : TEXT.pause;
  }

  function stepPage(delta) {
    if (!isActive) return;
    const target =
      page < 0
        ? 0
        : Math.max(0, Math.min(SPREADS.length - 1, page + delta));
    if (target === page && page >= 0) return;
    turnDir = delta < 0 ? -1 : 1;
    page = target;
    localT = 0.01;
    chirpPlayedOnVisit = false;
    sfx.playPageTurn();
    if (page !== 7) setTimeout(() => isActive && sfx.playPopSparkle(), 180);
    updateHUD();
    applyTimelinePose();
  }

  function togglePause() {
    if (!isActive) return;
    paused = !paused;
    updateHUD();
  }

  function pageDuration(p) {
    if (p < 0) return COVER_DURATION;
    if (p >= SPREADS.length) return CLOSING_DURATION;
    return SPREADS[p].duration;
  }

  // --------------------------------------------------------------------------
  //  MAIN RAF LOOP (Only active while book is visible)
  // --------------------------------------------------------------------------

  function tick(nowMs) {
    if (!isActive) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);

    const dt = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = nowMs;
    elapsed += dt;

    // Ease pointer tilt
    tiltYaw = lerp(tiltYaw, targetTiltYaw, Math.min(1, dt * 8));
    tiltPitch = lerp(tiltPitch, targetTiltPitch, Math.min(1, dt * 8));

    if (!paused) {
      const dur = pageDuration(page);
      localT += dt / dur;

      // Sparrow chirp trigger on Spread 7 right as sparrow pops up!
      if (page === 7 && !chirpPlayedOnVisit && localT >= 0.34) {
        chirpPlayedOnVisit = true;
        sfx.playSparrowChirp();
      }

      // Book close sound on page 9
      if (page === 9 && !closeSoundPlayed && localT >= 0.7) {
        closeSoundPlayed = true;
        sfx.playBookClose();
      }

      if (localT >= 1) {
        if (page < SPREADS.length) {
          page += 1;
          localT = 0;
          turnDir = 1;
          chirpPlayedOnVisit = false;
          if (page >= 1 && page < SPREADS.length) {
            sfx.playPageTurn();
            if (page !== 7) setTimeout(() => isActive && sfx.playPopSparkle(), 190);
          } else if (page === 0) {
            sfx.playPopSparkle();
          }
          updateHUD();
        } else {
          finishBook(false);
          return;
        }
      }
    }

    ambientParticles?.update(dt, elapsed);
    applyTimelinePose();
    renderer.render(scene, camera);
  }

  function startLoop() {
    if (rafId) return;
    lastFrameMs = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function finishBook(skipped) {
    if (!isActive || finishedOnce) return;
    finishedOnce = true;
    const cb = onDoneCallback;
    onDoneCallback = null;

    if (skipped) {
      close();
      cb?.({ skipped: true });
      return;
    }

    // Smooth fade out at end of closing sequence
    overlayEl.classList.add('is-closing');
    overlayEl.classList.remove('is-visible');
    clearTimeout(closingTimer);
    closingTimer = setTimeout(() => {
      closingTimer = 0;
      stopLoop();
      isActive = false;
      overlayEl.hidden = true;
      overlayEl.classList.remove('is-closing');
      notifyState();
      cb?.({ skipped: false });
    }, 620);
  }

  // --------------------------------------------------------------------------
  //  PUBLIC API
  // --------------------------------------------------------------------------

  function open(onDone) {
    clearTimeout(closingTimer);
    closingTimer = 0;
    buildDOM();
    preload();
    initThree();

    onDoneCallback = typeof onDone === 'function' ? onDone : null;
    finishedOnce = false;
    closeSoundPlayed = false;
    chirpPlayedOnVisit = false;
    page = -1;
    localT = 0;
    paused = false;
    turnDir = 1;
    manualInspectTilt = false;
    tiltYaw = targetTiltYaw = 0;
    tiltPitch = targetTiltPitch = 0;

    isActive = true;
    overlayEl.hidden = false;
    overlayEl.classList.remove('is-closing');
    resizeRenderer();
    updateHUD();
    applyTimelinePose();
    renderer.render(scene, camera);
    requestAnimationFrame(() => {
      if (isActive) overlayEl.classList.add('is-visible');
    });

    startLoop();
    notifyState();
  }

  function close() {
    clearTimeout(closingTimer);
    closingTimer = 0;
    if (!isActive) return;
    stopLoop();
    isActive = false;
    onDoneCallback = null;
    if (overlayEl) {
      overlayEl.classList.remove('is-visible', 'is-closing');
      overlayEl.hidden = true;
    }
    notifyState();
  }

  function showThanks({ onReturn, onReplay } = {}) {
    buildThanksDOM();
    thanksReturnCb = typeof onReturn === 'function' ? onReturn : null;
    thanksReplayCb = typeof onReplay === 'function' ? onReplay : null;
    isThanksActive = true;
    thanksEl.hidden = false;
    requestAnimationFrame(() => {
      if (isThanksActive) thanksEl.classList.add('is-visible');
    });
    notifyState();
  }

  function closeThanks() {
    if (!isThanksActive && (!thanksEl || thanksEl.hidden)) return;
    isThanksActive = false;
    if (thanksEl) {
      thanksEl.classList.remove('is-visible');
      thanksEl.hidden = true;
    }
    thanksReturnCb = null;
    thanksReplayCb = null;
    notifyState();
  }

  const inspect = {
    goTo(pageIndex, t = 0.72) {
      if (!isActive) return;
      const clampedPage = Math.max(-1, Math.min(SPREADS.length + 0, Math.round(pageIndex)));
      page = clampedPage;
      localT = clamp01(t);
      paused = true;
      turnDir = 1;
      updateHUD();
      applyTimelinePose();
      renderer?.render(scene, camera);
    },
    setTilt(yaw = 0, pitch = 0) {
      manualInspectTilt = true;
      tiltYaw = targetTiltYaw = Math.max(-0.45, Math.min(0.45, yaw));
      tiltPitch = targetTiltPitch = Math.max(-0.25, Math.min(0.25, pitch));
      if (isActive) {
        updateCamera();
        renderer?.render(scene, camera);
      }
    },
    state() {
      return {
        active: isActive,
        thanksActive: isThanksActive,
        page,
        localT,
        paused,
        sparrowReady,
      };
    },
  };

  return {
    open,
    close,
    active: () => isActive,
    showThanks,
    closeThanks,
    thanksActive: () => isThanksActive,
    busy: () => isActive || isThanksActive,
    preload,
    inspect,
  };
}
