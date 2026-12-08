import * as THREE from 'three';
import * as P2 from './papercraft/paperkit-2d.js';
import { makeCard, crossCard, boxFold, prismFold, platform, clipHalf } from './papercraft/paperkit-3d.js';

const snow = '#f8f4ec';
const cream = '#fbf4e4';
const brass = '#e8b051';
const berry = '#c93848';
const gold = '#f5cb4c';
const taupe = '#81706c';
const TAU = Math.PI * 2;

const rect = (w, h, x = 0, y = 0) => shift(P2.shape.rect(w, h), x, y);
const shift = (pts, x, y) => pts.map(([u, v]) => [u + x, v + y]);

function oval(cx, cy, rx, ry, count = 28) {
  // No vertex lies right on the cross-card slot; the split has one vertex at each cut.
  return Array.from({ length: count }, (_, i) => {
    const a = TAU * (i + 0.27) / count;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

function arch(w, h, x = 0, y = 0, rise = Math.min(w * 0.44, h * 0.45)) {
  const pts = [[x - w / 2, y], [x + w / 2, y]];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * i / 12;
    pts.push([x + w / 2 * Math.cos(a), y + h - rise + rise * Math.sin(a)]);
  }
  return pts;
}

function star(r, cx = 0, cy = r) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + i * Math.PI / 5;
    const d = i % 2 === 0 ? r : r * 0.46;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
  });
}

function ellipse(g, x, y, rx, ry, color, tilt = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, tilt, 0, TAU);
  g.fill();
}

function fill(g, pts, color) {
  g.fillStyle = color;
  P2.tracePath(g, pts);
  g.fill();
}

function stroke(g, color, width, path) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  path(g);
  g.stroke();
}

function softPrint(base, decorate, { grain = 0.18, rim = false } = {}) {
  return (P) => {
    P.fill(base);
    P.marks('dab', { color: P2.shade(base, -0.27), alpha: grain, size: 0.11, density: 0.72 });
    decorate?.(P);
    if (rim) P.rim({ width: Math.min(P.U * 0.06, 0.04), alpha: 0.68 });
  };
}

function compactScreen() {
  return globalThis.matchMedia?.('(max-width: 600px)').matches ?? false;
}

function printDensity(ppu) {
  return compactScreen() ? Math.round(ppu * 0.76) : ppu;
}

function foldPrint(ppu, distant = false) {
  return { pxPerUnit: printDensity(ppu), effects: distant && compactScreen() ? 0 : 1 };
}

function checked(pts) {
  const result = P2.validateOutline(pts);
  if (!result.ok) throw new Error(`Invalid paper outline: ${result.issues.join(', ')}`);
  return pts;
}

function finishFaces(mesh, back) {
  const [front, , rear] = mesh.material;
  if (back === 'mirror' && rear) {
    // Both ExtrudeGeometry lids have the same shape-space UVs. Keeping the
    // same map on them aligns asymmetric cutouts and mirrors the art physically.
    rear.map = front.map;
    if (front.emissiveMap) {
      rear.emissiveMap = front.emissiveMap;
      rear.emissive.copy(front.emissive);
      rear.emissiveIntensity = front.emissiveIntensity;
    }
  }
  if (front.emissiveMap) {
    mesh.userData.setGlow = (v) => {
      front.emissiveIntensity = v;
      if (rear?.emissiveMap) rear.emissiveIntensity = v;
    };
  }
}

function cut(paper, pts, paint, opts = {}) {
  const mesh = makeCard(checked(pts), {
    paper, paint, edgeWidth: 0.035, folds: [], back: 'mirror', glow: 0.25, ...opts,
    pxPerUnit: printDensity(opts.pxPerUnit ?? 32),
  });
  finishFaces(mesh, opts.back ?? 'mirror');
  return mesh;
}

function slotted(paper, pts, paint, opts = {}) {
  checked(pts);
  checked(clipHalf(pts, 1));
  checked(clipHalf(pts, -1));
  if (opts.second?.pts) {
    checked(clipHalf(opts.second.pts, 1));
    checked(clipHalf(opts.second.pts, -1));
  }
  const group = crossCard(pts, {
    paper, paint, edgeWidth: 0.043, folds: ['bottom'], thickness: 0.09, glow: 0.25, ...opts,
    pxPerUnit: printDensity(opts.pxPerUnit ?? 29),
  });
  finishFaces(group.children[0], opts.back ?? 'mirror');
  for (const half of group.children.slice(1)) {
    finishFaces(half.children[0], opts.second?.back ?? opts.back ?? 'mirror');
  }
  return group;
}

function put(parent, piece, x = 0, y = 0, z = 0) {
  piece.position.set(x, y, z);
  parent.add(piece);
  return piece;
}

function frame(parent, x, y, z, name = '') {
  const group = new THREE.Group();
  group.name = name;
  return put(parent, group, x, y, z);
}

// A wrapper can get the same hinge treatment as a native fold. Positions and
// rotations belong to the caller, so only the children's internal creases move.
function followFolds(group, ...folds) {
  group.userData.follow = (p) => {
    for (const fold of folds) fold.userData.follow?.(p);
  };
}

function setGlowTargets(group, glowTargets) {
  group.traverse((mesh) => {
    if (mesh.isMesh && typeof mesh.userData.setGlow === 'function') {
      mesh.userData.setGlow(0.25);
      glowTargets.push(mesh);
    }
  });
}

function eye(g, x, y, r, color = '#38241e') {
  ellipse(g, x, y, r, r * 1.13, color);
  ellipse(g, x - r * 0.28, y + r * 0.4, r * 0.29, r * 0.29, '#fff5df');
}

function scallop(g, x0, x1, y, drop, count) {
  g.moveTo(x0, y);
  for (let i = 0; i < count; i++) {
    const x = x0 + (x1 - x0) * i / count, step = (x1 - x0) / count;
    g.quadraticCurveTo(x + step * 0.43, y - drop * (0.85 + 0.24 * Math.sin(i * 2)), x + step, y);
  }
}

function band(g, x0, x1, y, h, drop, count, color) {
  g.fillStyle = color;
  g.beginPath();
  scallop(g, x0, x1, y, drop, count);
  g.lineTo(x1, y + h);
  g.quadraticCurveTo((x0 + x1) * 0.52, y + h * 1.18, x0, y + h);
  g.closePath();
  g.fill();
}

const characterCard = (paper, pts, paint, opts = {}) => cut(paper, pts, paint, {
  pxPerUnit: 45, thickness: 0.09, edgeWidth: 0.031, contact: null, ...opts,
});

function chickPrint(face) {
  return softPrint(gold, (P) => {
    P.layer((g) => ellipse(g, 0.16, 1.12, 1.13, 1.14, '#e2ab32', 0.13), gold, { depth: 0.53 });
    P.layer((g) => ellipse(g, -0.14, 1.30, 0.99, 0.97, gold, -0.11), gold, { depth: 0.48 });
    P.draw((g) => {
      if (!face) {
        stroke(g, '#d49b32', 0.045, (p) => {
          p.moveTo(-0.34, 1.78); p.quadraticCurveTo(-0.56, 1.67, -0.62, 1.51);
          p.moveTo(-0.40, 1.88); p.quadraticCurveTo(-0.64, 1.78, -0.72, 1.63);
        });
        return;
      }
      ellipse(g, -0.62, 1.24, 0.224, 0.115, '#f29b9b', -0.16);
      ellipse(g, 0.62, 1.24, 0.224, 0.115, '#f29b9b', 0.16);
      eye(g, -0.406, 1.49, 0.111);
      eye(g, 0.406, 1.49, 0.111);
    });
    if (face) P.parts((g, layerInk) => {
      ellipse(g, 0.012, 1.283, 0.182, 0.110, layerInk('#b65a31'), -0.07);
      ellipse(g, -0.009, 1.306, 0.166, 0.072, layerInk('#e67a2e'), 0.07);
    }, { depth: 0.38, shade: 0.5 });
  });
}

const capeShape = [
  [-0.34, 1.25], [-0.63, 1.17], [-0.78, 0.99], [-1.02, 0.42], [-0.93, 0.31],
  [-0.75, 0.25], [-0.54, 0.22], [-0.29, 0.20], [0.00, 0.19], [0.30, 0.21],
  [0.56, 0.23], [0.78, 0.29], [0.94, 0.37], [0.99, 0.49], [0.79, 0.99],
  [0.61, 1.18], [0.33, 1.25], [0.17, 1.17], [0.00, 1.15], [-0.18, 1.17],
];

function capePrint(front) {
  return softPrint(berry, (P) => {
    P.layer([[-0.08, 1.16], [0.69, 1.26], [1.04, 0.36], [0.38, 0.22]], '#ae2d43', { depth: 0.50 });
    P.layer((g) => {
      band(g, -1.07, 1.07, 0.24, 0.19, 0.12, 13, cream);
      band(g, -0.54, 0.54, 1.065, 0.19, 0.09, 7, cream);
    }, cream, { depth: 0.56, rim: 0.45 });
    P.draw((g) => {
      stroke(g, '#e07571', 0.037, (p) => {
        p.moveTo(-0.63, 0.98); p.quadraticCurveTo(-0.62, 0.78, -0.76, 0.56);
        p.moveTo(0.62, 0.97); p.quadraticCurveTo(0.62, 0.72, 0.74, 0.51);
      });
      if (front) stroke(g, '#94293a', 0.045, (p) => {
        p.moveTo(0.014, 1.035); p.quadraticCurveTo(-0.07, 0.735, 0.035, 0.481);
      });
    });
    if (front) P.layer((g) => {
      ellipse(g, -0.018, 0.884, 0.089, 0.087, cream);
      ellipse(g, 0.003, 0.632, 0.081, 0.083, cream);
    }, cream, { depth: 0.40 });
  });
}

const hatShape = [
  [-0.98, 0.27], [-0.98, 0.42], [-0.88, 0.56], [-0.75, 0.61], [-0.67, 0.83],
  [-0.50, 1.06], [-0.28, 1.21], [-0.06, 1.29], [0.21, 1.30], [0.43, 1.21],
  [0.63, 1.03], [0.81, 0.80], [0.88, 0.68], [0.99, 0.71], [1.12, 0.67],
  [1.23, 0.56], [1.25, 0.44], [1.17, 0.32], [1.04, 0.28], [0.91, 0.31],
  [0.85, 0.40], [0.82, 0.23], [0.68, 0.17], [0.48, 0.16], [0.26, 0.13],
  [0.02, 0.13], [-0.21, 0.14], [-0.45, 0.16], [-0.66, 0.17], [-0.85, 0.21],
];

const hatPrint = softPrint(berry, (P) => {
  P.layer([[-0.87, 0.50], [0.10, 1.26], [0.41, 1.20], [0.90, 0.64], [0.58, 0.42]], '#ad2d42', { depth: 0.57 });
  P.layer((g) => {
    band(g, -1.04, 0.88, 0.23, 0.31, 0.13, 11, cream);
    ellipse(g, 1.04, 0.485, 0.225, 0.227, cream);
  }, cream, { depth: 0.56, rim: 0.50 });
  P.marks('dot', { color: '#a64a44', alpha: 0.26, size: 0.08, density: 0.64 });
});

const wingShape = [
  [-0.48, 0.56], [-0.35, 0.86], [-0.11, 0.94], [0.10, 0.83], [0.36, 0.54],
  [0.49, 0.26], [0.42, 0.17], [0.25, 0.19], [0.24, 0.08], [0.09, 0.04],
  [-0.04, 0.12], [-0.13, 0.03], [-0.29, 0.08], [-0.40, 0.24],
];
const wingPrint = softPrint('#e9ad34', (P) => {
  P.layer((g) => ellipse(g, -0.08, 0.55, 0.37, 0.38, '#f8ce56', 0.44), gold, { depth: 0.44 });
  P.draw((g) => stroke(g, '#b87935', 0.033, (p) => {
    p.moveTo(-0.10, 0.47); p.quadraticCurveTo(0.02, 0.37, 0.06, 0.20);
    p.moveTo(0.08, 0.54); p.quadraticCurveTo(0.23, 0.43, 0.32, 0.26);
  }));
});

const footShape = [
  [-0.30, 0.035], [-0.33, 0.095], [-0.27, 0.19], [-0.12, 0.21], [-0.115, 0.455],
  [0.10, 0.455], [0.135, 0.23], [0.26, 0.19], [0.32, 0.11], [0.305, 0.04],
  [0.24, 0], [0.115, 0], [0.075, 0.045], [0.015, 0], [-0.092, 0], [-0.135, 0.045], [-0.21, 0],
];

export function createPaperPiyo(paper) {
  const group = new THREE.Group();
  group.name = 'ピヨちゃん';
  const torso = frame(group, 0, 0.31, 0, 'Piyo rocking body');
  const body = oval(0, 1.08, 1.095, 1.064);
  put(torso, characterCard(paper, body, chickPrint(true), { back: chickPrint(false) }), 0, 0, 0.35).name = 'Piyo front';
  put(torso, characterCard(paper, body, chickPrint(false)), 0, 0, -0.35).name = 'Piyo back';
  for (const side of [-1, 1]) {
    const cheekRib = put(torso, characterCard(paper, oval(0, 1.06, 0.291, 1.02), softPrint('#efbe40', (P) => {
      P.layer((g) => ellipse(g, -0.07, 1.46, 0.18, 0.58, '#f8d365'), gold, { depth: 0.4 });
    })), side * 0.50);
    cheekRib.rotation.y = Math.PI / 2;
    cheekRib.name = 'Piyo side fold';
    put(torso, characterCard(paper, capeShape, capePrint(side > 0)), 0, -0.07, side * 0.445).name = 'Piyo cape';
    put(torso, characterCard(paper, hatShape, hatPrint), 0, 1.79, side * 0.445).name = 'Piyo Santa hat';
  }
  const gusset = put(torso, characterCard(paper, [
    [-0.33, 0.04], [0.33, 0.04], [0.33, 0.31], [0.24, 0.52], [0.10, 0.66],
    [-0.10, 0.66], [-0.24, 0.52], [-0.33, 0.31],
  ], softPrint(berry, (P) => {
    P.layer(rect(0.7, 0.20, 0, 0.02), cream, { depth: 0.4 });
  })), 0.22, 2.29);
  gusset.rotation.y = Math.PI / 2;
  gusset.name = 'Piyo hat fold';
  const wings = [-1, 1].map((side) => {
    const hinge = frame(torso, side * 0.91, 0.92, 0, 'Piyo wing hinge');
    const shape = side > 0 ? wingShape : wingShape.map(([x, y]) => [-x, y]);
    put(hinge, characterCard(paper, shape, wingPrint), side * 0.26, -0.64).name = 'Piyo wing';
    return hinge;
  });
  const footPrint = softPrint('#e67a2e', (P) => {
    P.layer((g) => ellipse(g, -0.06, 0.16, 0.26, 0.08, '#f5a449'), '#f5a449', { depth: 0.4 });
    P.draw((g) => stroke(g, '#b65c36', 0.035, (p) => {
      p.moveTo(-0.14, 0.062); p.lineTo(-0.105, 0.116); p.moveTo(0.08, 0.065); p.lineTo(0.101, 0.112);
    }));
  });
  const firstFoot = characterCard(paper, footShape, footPrint);
  const feet = [firstFoot, characterCard(paper, footShape, footPrint, { materials: firstFoot.material })];
  for (let i = 0; i < feet.length; i++) put(group, feet[i], (i * 2 - 1) * 0.42, 0, 0.535).name = 'Piyo webbed foot';

  function stride(walked = 0, gait = 1) {
    const amplitude = THREE.MathUtils.clamp(gait, 0, 1);
    const phase = walked * 5.2;
    const step = Math.sin(phase);
    torso.position.y = 0.31 + Math.abs(step) * 0.065 * amplitude;
    torso.rotation.z = step * 0.055 * amplitude;
    torso.rotation.x = Math.cos(phase * 2) * 0.038 * amplitude;
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1, swing = Math.sin(phase + i * Math.PI) * amplitude;
      wings[i].rotation.set(0, side * (0.49 + swing * 0.20), side * (0.13 + swing * 0.15));
      feet[i].position.y = Math.max(0, swing) * 0.092;
      feet[i].position.z = 0.57 + swing * 0.059;
    }
  }
  stride(0, 0);
  return { group, stride };
}

function berrySeeds(g, P, { rows, half, color = '#ffe6a1' }) {
  for (let row = 0; row < rows.length; row++) {
    const y = rows[row];
    const n = Math.max(1, Math.round(half[row] * 6));
    for (let i = 0; i < n; i++) {
      const x = (2 * (i + 0.5) / n - 1) * half[row] + (P.r() - 0.5) * 0.075;
      ellipse(g, x, y + (P.r() - 0.5) * 0.06, 0.033, 0.059, color, x * -0.75);
    }
  }
}

const berryHatShape = [
  [-0.88, 0.12], [-0.94, 0.23], [-0.86, 0.37], [-0.75, 0.58], [-0.56, 0.87],
  [-0.37, 1.09], [-0.19, 1.25], [0.02, 1.31], [0.19, 1.20], [0.38, 0.99],
  [0.62, 0.71], [0.77, 0.47], [0.89, 0.27], [0.84, 0.14], [0.62, 0.071],
  [0.32, 0.036], [-0.04, 0.026], [-0.38, 0.039], [-0.65, 0.065],
];
const berryHatPrint = softPrint('#d63b47', (P) => {
  P.layer((g) => ellipse(g, -0.35, 0.53, 0.35, 0.70, '#e25458', -0.40), berry, { depth: 0.55 });
  P.draw((g) => berrySeeds(g, P, { rows: [0.29, 0.51, 0.74, 0.97, 1.16], half: [0.75, 0.63, 0.49, 0.31, 0.15] }));
  P.layer((g) => band(g, -0.98, 0.94, 0.068, 0.13, 0.081, 11, cream), cream, { depth: 0.46 });
});

const santaPrints = new WeakMap();

const creasedCalyx = softPrint('#526e45', (P) => {
  P.layer([[-0.23, 0.21], [-0.03, 0.23], [-0.045, 0.40], [0.12, 0.29], [0.30, 0.29], [0.10, 0.16], [-0.07, 0.12]], '#89a261', { depth: 0.36 });
}, { rim: true });

export function createPaperStrawberrySanta(paper, { seed = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'いちごサンタ';
  const doll = frame(group, 0, 0, 0, 'Strawberry Santa hop');
  if (!santaPrints.has(paper)) santaPrints.set(paper, cachedCutter(paper, new Map()));
  const print = santaPrints.get(paper);
  const dollCut = (name, pts, paint) => print(name, pts, paint, {
    contact: null, pxPerUnit: 45, thickness: 0.09, edgeWidth: 0.031, seed: 76,
  });
  const ring = [
    [-0.62, 0], [-0.86, 0.07], [-0.99, 0.21], [-1.01, 0.37], [-0.86, 0.55],
    [-0.61, 0.69], [-0.31, 0.75], [0.03, 0.77], [0.40, 0.73], [0.72, 0.66],
    [0.94, 0.51], [1.01, 0.35], [0.96, 0.19], [0.81, 0.065], [0.62, 0],
  ];
  const ringPrint = softPrint('#c93341', (P) => {
    P.layer((g) => ellipse(g, -0.12, 0.36, 0.82, 0.25, '#de5055'), berry, { depth: 0.49 });
    P.draw((g) => berrySeeds(g, P, { rows: [0.15, 0.34, 0.52], half: [0.77, 0.94, 0.75] }));
  });
  const torso = oval(0, 1.055, 0.80, 0.362);
  const mochi = (face) => softPrint('#faf4ea', (P) => {
    P.layer((g) => ellipse(g, 0.02, 0.67, 0.86, 0.49, '#e9d8c4'), cream, { depth: 0.45 });
    P.layer((g) => ellipse(g, -0.08, 0.87, 0.72, 0.54, '#faf4ea'), cream, { depth: 0.46 });
    if (face) P.draw((g) => {
      eye(g, -0.235, 1.08, 0.071);
      eye(g, 0.235, 1.08, 0.071);
      ellipse(g, -0.39, 0.968, 0.103, 0.062, '#efaaa5');
      ellipse(g, 0.39, 0.968, 0.103, 0.062, '#efaaa5');
    });
  });
  const ringFoldWidth = 0.166;
  const slot = put(doll, print('berry base', ring, ringPrint, { seed: 77 }, true));
  for (const half of slot.children.slice(1)) half.children[0].scale.set(ringFoldWidth, 0.92, 1);
  for (const side of [-1, 1]) {
    const front = side > 0;
    put(doll, dollCut(front ? 'mochi face' : 'mochi back', torso, mochi(front)), 0, 0, side * 0.31).name = 'Santa mochi';
    put(doll, dollCut('berry hat', berryHatShape, berryHatPrint), 0, 1.13, side * 0.42).name = 'Santa berry hat';
  }
  // Narrow half-depth fins show the three colours in profile while keeping
  // the eyes on the broad plate in front of the slot.
  const creamFin = put(doll, dollCut('mochi fin', oval(0, 1.045, 0.255, 0.266), mochi(false)), 0, 0, 0);
  creamFin.rotation.y = Math.PI / 2;
  creamFin.name = 'Santa cream fold';
  const capFin = put(doll, dollCut('hat fin', [
    [-0.27, 0], [0.27, 0], [0.235, 0.38], [0.16, 0.69], [0.09, 0.73],
    [0.012, 0.77], [-0.078, 0.70], [-0.17, 0.67], [-0.22, 0.41],
  ], softPrint('#c93341', (P) => {
    P.draw((g) => berrySeeds(g, P, { rows: [0.18, 0.41, 0.64, 0.81], half: [0.20, 0.17, 0.13, 0.08] }));
    P.layer(rect(0.56, 0.11), cream, { depth: 0.43 });
  })), 0, 1.32);
  capFin.name = 'Santa hat fold';
  capFin.rotation.y = Math.PI / 2;
  capFin.scale.x = 0.89;
  // The calyx folds independently above the two berry faces.
  const calyx = put(doll, dollCut('calyx', star(0.26, 0.009, 0.205), creasedCalyx), 0, 2.11, 0);
  calyx.rotation.y = 0.26 + P2.rng(seed)() * 0.22;
  followFolds(group, slot);
  const groundCorners = [];
  for (const side of [-1, 1]) for (const face of [-1, 1]) {
    groundCorners.push(new THREE.Vector3(side * 0.62, 0, face * 0.045),
      new THREE.Vector3(face * 0.045, 0, side * (0.62 * ringFoldWidth + 0.09 * 1.02)));
  }
  const contact = new THREE.Vector3();

  function stride(walked = 0, gait = 1) {
    const amplitude = THREE.MathUtils.clamp(gait, 0, 1);
    const phase = walked * 5.4, hop = Math.max(0, Math.sin(phase));
    doll.rotation.z = Math.sin(phase) * 0.085 * amplitude;
    doll.rotation.x = Math.sin(phase * 2) * 0.071 * amplitude;
    let ground = 0;
    for (const corner of groundCorners) {
      ground = Math.min(ground, contact.copy(corner).applyQuaternion(doll.quaternion).y);
    }
    doll.position.y = hop ** 1.65 * 0.24 * amplitude - ground;
    calyx.rotation.z = Math.sin(phase - 0.4) * 0.16 * amplitude;
  }
  return { group, stride };
}

const sparrowShape = [
  [-0.61, 0.045], [-0.77, 0.18], [-0.83, 0.44], [-0.77, 0.68], [-0.58, 0.92],
  [-0.65, 1.13], [-0.64, 1.40], [-0.52, 1.65], [-0.27, 1.81], [0.0, 1.88],
  [0.31, 1.83], [0.57, 1.64], [0.67, 1.39], [0.65, 1.16], [0.60, 0.96],
  [0.75, 0.70], [0.83, 0.40], [0.74, 0.165], [0.58, 0.045], [0.42, 0],
  [0.24, 0], [0.15, 0.063], [-0.15, 0.063], [-0.24, 0], [-0.42, 0],
];

function sparrowPrint(front) {
  return softPrint('#8b5a3c', (P) => {
    P.layer((g) => {
      ellipse(g, -0.03, 1.54, 0.57, 0.37, '#a57150');
      ellipse(g, -0.51, 0.65, 0.29, 0.40, '#704a38', -0.42);
      ellipse(g, 0.51, 0.65, 0.29, 0.40, '#704a38', 0.42);
    }, '#a57150', { depth: 0.55 });
    if (!front) {
      P.marks('tick', { color: '#4d372e', alpha: 0.34, size: 0.145, density: 0.92 });
      return;
    }
    P.layer((g) => {
      ellipse(g, 0.012, 0.57, 0.60, 0.49, '#f6ebd8');
      ellipse(g, -0.35, 1.18, 0.25, 0.24, '#f6ebd8');
      ellipse(g, 0.35, 1.18, 0.25, 0.24, '#f6ebd8');
    }, cream, { rim: 0.4, depth: 0.51 });
    P.parts((g, layerInk) => {
      eye(g, -0.28, 1.38, 0.095);
      eye(g, 0.28, 1.38, 0.095);
      ellipse(g, -0.415, 1.145, 0.12, 0.075, layerInk('#d78481', 'print'));
      ellipse(g, 0.415, 1.145, 0.12, 0.075, layerInk('#d78481', 'print'));
      fill(g, [[-0.13, 1.24], [0.137, 1.24], [0.016, 1.075]], layerInk('#bd8550'));
      ellipse(g, 0, 1.194, 0.075, 0.039, layerInk('#e8ae65'));
    }, { depth: 0.38 });
  });
}

export function createPaperSparrowFallback(paper) {
  const group = new THREE.Group();
  group.name = 'すずめのぬいぐるみ';
  put(group, characterCard(paper, sparrowShape, sparrowPrint(true), { back: sparrowPrint(false) }), 0, 0, 0.26);
  put(group, characterCard(paper, sparrowShape, sparrowPrint(false)), 0, 0, -0.26);
  const side = put(group, characterCard(paper, oval(0, 0.94, 0.21, 0.87), sparrowPrint(false)));
  side.rotation.y = Math.PI / 2;
  const bow = [
    [-0.34, 0.02], [-0.37, 0.22], [-0.34, 0.35], [-0.17, 0.29], [0, 0.22],
    [0.18, 0.31], [0.35, 0.36], [0.38, 0.20], [0.34, 0.02], [0.11, 0.09],
    [0.09, -0.06], [0, -0.11], [-0.10, -0.06], [-0.12, 0.09],
  ];
  put(group, characterCard(paper, bow, softPrint('#b93842', (P) => {
    P.layer((g) => {
      ellipse(g, 0, 0.169, 0.102, 0.09, '#dd5c56');
      ellipse(g, 0, -0.005, 0.107, 0.096, brass);
    }, brass, { depth: 0.48 });
    P.draw((g) => ellipse(g, 0.019, -0.055, 0.051, 0.018, '#875039'));
  })), 0, 0.72, 0.36);
  return { group };
}

export function createChirpBubbleCard(paper, text = 'ちゅん♪') {
  const group = new THREE.Group();
  group.name = 'すずめの吹き出し';
  const outline = [
    [-1.06, 0.67], [-1.06, 0.92], [-0.94, 1.12], [-0.74, 1.25], [-0.42, 1.31],
    [0.33, 1.33], [0.68, 1.29], [0.94, 1.17], [1.09, 0.97], [1.11, 0.74],
    [1.02, 0.54], [0.83, 0.40], [0.51, 0.34], [-0.27, 0.32], [-0.73, 0],
    [-0.69, 0.36], [-0.93, 0.47],
  ];
  group.add(cut(paper, outline, softPrint(cream, (P) => {
    P.layer((g) => ellipse(g, 0, 0.84, 0.97, 0.42, '#fff9ed'), cream, { depth: 0.5 });
    P.draw((g) => {
      g.translate(0.02, 0.82);
      g.scale(1, -1);
      g.rotate(-0.055);
      g.font = '700 0.43px "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#774939';
      g.fillText(text, 0, 0, 1.78);
    });
  }, { rim: true }), { pxPerUnit: 68, thickness: 0.085, edgeWidth: 0.038 }));
  return { group };
}

const houseStyles = {
  letter: { w: 6.35, d: 4.7, wall: 3.55, roof: 2.25, plaster: '#ead7b5', timber: '#76523e', tile: '#8c554e', door: '#365d48' },
  gift: { w: 7.2, d: 4.75, wall: 3.63, roof: 2.42, plaster: '#e4c79f', timber: '#78523e', tile: '#a54b55', door: '#793d45' },
  books: { w: 7.05, d: 4.8, wall: 3.75, roof: 2.28, plaster: '#e7d3b9', timber: '#685447', tile: '#576d7a', door: '#476574' },
  lanterns: { w: 6.72, d: 4.7, wall: 3.74, roof: 2.34, plaster: '#e2c6ac', timber: '#614552', tile: '#754d60', door: '#6d4658' },
  'rabbit-pair': { w: 9.2, d: 5.1, wall: 4.95, roof: 2.63, plaster: '#ecd9b9', timber: '#634638', tile: '#83554e', door: '#3d746e' },
  firewood: { w: 7.62, d: 4.85, wall: 3.45, roof: 2.46, plaster: '#c89f78', timber: '#72533f', tile: '#705250', door: '#5b4a42', siding: true },
  bell: { w: 6.22, d: 4.5, wall: 3.37, roof: 1.91, plaster: '#ead3ae', timber: '#805843', tile: '#9b5a4b', door: '#7d5145' },
  sparrow: { w: 7.15, d: 4.88, wall: 4.51, roof: 2.32, plaster: '#e8d7bb', timber: '#614b41', tile: '#785f69', door: '#59716b' },
};

function stonework(P, { region = P.box, size = 0.62, base = '#b4a298', mortar = '#80736e' } = {}) {
  const { x0, x1, y0, y1 } = region;
  const tones = [base, P2.shade(base, 0.17), P2.shade(base, -0.15), P2.mix(base, '#d0a489', 0.42)];
  P.layer((g) => {
    g.fillStyle = mortar;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.save();
    g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    const wide = size * 1.77, gap = size * 0.075;
    for (let row = 0, y = y0; y < y1; row++, y += size) {
      for (let x = x0 - wide + row % 2 * wide * 0.46; x < x1; x += wide) {
        const a = x + gap * (1 + P.r()), b = x + wide - gap;
        const low = y + gap, top = y + size - gap;
        fill(g, [[a, low], [b - gap, low], [b, top - gap], [b - gap, top], [a + gap, top], [a - gap / 3, low + gap * 2]],
          tones[Math.floor(P.r() * tones.length)]);
      }
    }
    g.restore();
  }, base, { depth: 0.43, lip: 0.64, shade: 0.73 });
  P.marks('tick', { region, color: '#655448', alpha: 0.25, size: 0.13, units: true, density: 0.40 });
}

function timberLines(g, beams, timber) {
  for (const [x0, y0, x1, y1, width] of beams) {
    stroke(g, timber, width, (p) => { p.moveTo(x0, y0); p.lineTo(x1, y1); });
    const len = Math.hypot(x1 - x0, y1 - y0);
    const a = (y1 - y0) / len * width * 0.23, b = (x0 - x1) / len * width * 0.23;
    stroke(g, P2.shade(timber, 0.30), Math.max(0.019, width * 0.12), (p) => {
      p.moveTo(x0 - a, y0 - b); p.lineTo(x1 - a, y1 - b);
    });
  }
}

function roomDecor(g, kind, x, y, w, h) {
  if (kind === 'books') {
    const covers = ['#b05251', '#3f6a71', '#996943', '#627851', '#763f59', '#c5904f'];
    for (let row = 0; row < 2; row++) {
      const bottom = y + h * (0.10 + row * 0.31);
      g.fillStyle = '#795048'; g.fillRect(x - w * 0.45, bottom - h * 0.043, w * 0.90, h * 0.062);
      for (let i = 0; i < 7; i++) {
        const left = x + w * (-0.40 + i * 0.114);
        const high = h * (0.15 + ((i * 5 + row * 2) % 7) * 0.017);
        g.fillStyle = covers[(i + row * 2) % covers.length];
        g.fillRect(left, bottom + h * 0.013, w * 0.088, high);
        g.fillStyle = '#efdabc';
        g.fillRect(left + w * 0.013, bottom + high * 0.73, w * 0.061, h * 0.019);
      }
    }
  } else if (kind === 'teddy') {
    const cy = y + h * 0.48, r = Math.min(w * 0.21, h * 0.22);
    ellipse(g, x, cy - r * 0.93, r * 0.85, r * 0.80, '#8a573d');
    ellipse(g, x - r * 0.70, cy + r * 0.64, r * 0.41, r * 0.44, '#85513a');
    ellipse(g, x + r * 0.70, cy + r * 0.64, r * 0.41, r * 0.44, '#85513a');
    ellipse(g, x, cy + r * 0.22, r, r * 0.79, '#aa7148');
    ellipse(g, x, cy + r * 0.057, r * 0.51, r * 0.32, '#e1b486');
    ellipse(g, x, cy + r * 0.15, r * 0.19, r * 0.127, '#614035');
    for (const side of [-1, 1]) ellipse(g, x + side * r * 0.35, cy + r * 0.40, r * 0.08, r * 0.105, '#614035');
    fill(g, [[x - r * 0.5, cy - r * 0.62], [x + r * 0.5, cy - r * 1.01], [x + r * 0.51, cy - r * 0.56], [x - r * 0.51, cy - r * 1.01]], '#9c3e49');
  }
}

function windows(P, specs, timber) {
  if (!specs.length) return;
  P.layer((g) => {
    for (const { x, y, w, h, kind } of specs) {
      fill(g, arch(w + 0.20, h + 0.18, x, y - 0.09), timber);
      fill(g, arch(w + 0.06, h + 0.08, x, y - 0.04), P2.shade(timber, 0.32));
      fill(g, arch(w, h, x, y), kind === 'recess' ? '#57413d' : '#eeb065');
    }
  }, timber, { depth: 0.7, rim: 0.48 });
  P.draw((g) => {
    for (const { x, y, w, h, kind } of specs) {
      const lit = kind !== 'recess';
      g.save();
      P2.tracePath(g, arch(w, h, x, y)); g.clip();
      if (lit) {
        const grad = g.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, '#d99757'); grad.addColorStop(0.54, '#ffda8d'); grad.addColorStop(1, '#eaaa69');
        g.fillStyle = grad; g.fillRect(x - w / 2, y, w, h);
        if (kind === 'plain') fill(g, [[x - w * 0.46, y + h * 0.86], [x - w * 0.12, y + h * 0.85],
          [x + w * 0.24, y], [x + w * 0.08, y]], '#f9e4af');
      }
      roomDecor(g, kind, x, y, w, h);
      if (kind !== 'teddy' && kind !== 'books' && lit) {
        timberLines(g, [[x, y, x, y + h, 0.073], [x - w / 2, y + h * 0.47, x + w / 2, y + h * 0.47, 0.073]], timber);
      } else if (kind === 'books') {
        timberLines(g, [[x, y, x, y + h, 0.055]], timber);
      }
      g.restore();
      g.fillStyle = P2.shade(timber, 0.13);
      g.fillRect(x - w / 2 - 0.12, y - 0.105, w + 0.24, 0.11);
      band(g, x - w / 2 - 0.12, x + w / 2 + 0.13, y - 0.012, 0.065, 0.065, 7, snow);
    }
  });
  const litWindows = specs.filter((spec) => spec.kind !== 'recess');
  if (litWindows.length) P.glow((g) => {
    for (const { x, y, w, h, kind } of litWindows) {
      fill(g, arch(w * 0.95, h * 0.96, x, y + 0.016), kind === 'teddy' || kind === 'books' ? '#916742' : '#dbc19a');
      if (kind === 'teddy' || kind === 'books') {
        g.save();
        P2.tracePath(g, arch(w * 0.95, h * 0.96, x, y + 0.016)); g.clip();
        roomDecor(g, kind, x, y, w, h);
        g.restore();
      }
      g.globalCompositeOperation = 'destination-out';
      if (kind !== 'teddy') g.fillRect(x - 0.034, y, 0.068, h);
      if (kind === 'plain') g.fillRect(x - w / 2, y + h * 0.47 - 0.035, w, 0.07);
      g.globalCompositeOperation = 'source-over';
    }
  });
}

function wreath(g, x, y, r) {
  stroke(g, '#3c5037', r * 0.36, (p) => p.ellipse(x, y, r, r * 0.94, 0, 0, TAU));
  for (let i = 0; i < 11; i++) {
    const a = i * TAU / 11;
    ellipse(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.94, r * 0.24, r * 0.39,
      i % 3 ? '#526e43' : '#78945b', a + 0.9);
  }
  for (let i = 0; i < 4; i++) ellipse(g, x + (i / 3 - 0.5) * r, y - r * (0.78 + (i % 2) * 0.17), r * 0.15, r * 0.13, i % 2 ? '#d56661' : '#a73945');
}

function doors(P, specs, timber) {
  if (!specs.length) return;
  P.layer((g) => {
    for (const { x, y, w, h, color, holly } of specs) {
      fill(g, arch(w + 0.27, h + 0.17, x, y), timber);
      fill(g, arch(w + 0.11, h + 0.072, x, y + 0.035), P2.shade(timber, 0.27));
      fill(g, arch(w, h, x, y + 0.039), color);
      g.save();
      P2.tracePath(g, arch(w, h, x, y + 0.039)); g.clip();
      for (let i = 1; i < 6; i++) {
        const u = x + w * (i / 6 - 0.5);
        g.fillStyle = P2.shade(color, -0.20);
        g.fillRect(u, y, 0.04, h);
        g.fillStyle = P2.shade(color, 0.19);
        g.fillRect(u + 0.04, y, 0.023, h);
      }
      g.fillStyle = P2.shade(color, 0.11);
      g.fillRect(x - w / 2, y + h * 0.15, w, 0.115);
      g.restore();
      if (holly) wreath(g, x, y + h * 0.67, w * 0.205);
      ellipse(g, x + w * 0.33, y + h * 0.39, 0.077, 0.078, brass);
    }
  }, timber, { depth: 0.62, rim: 0.47 });
}

const pane = (x, y, w, h, kind = 'plain') => ({ x, y, w, h, kind });
const door = (x, w, h, color, holly = false) => ({ x, y: 0.24, w, h, color, holly });

function facadeDetails(id, s) {
  const little = (x, y) => pane(x, y, 0.75, 0.62);
  switch (id) {
    case 'letter': return { doors: [door(-0.58, 1.53, 2.43, s.door, true)], panes: [pane(1.62, 1.10, 1.60, 1.36), little(-1.65, 2.70), little(1.65, 2.70)] };
    case 'gift': return { doors: [door(-2.01, 1.34, 2.44, s.door, true)], panes: [little(-1.29, 2.68), little(1.29, 2.68)] };
    case 'books': return { doors: [door(-2.17, 1.19, 2.47, s.door)], panes: [pane(0.60, 0.82, 3.10, 1.69, 'books'), little(-1.25, 2.98), little(1.27, 2.98)] };
    case 'lanterns': return { doors: [door(-1.81, 1.15, 2.32, s.door)], panes: [pane(0.84, 0.91, 2.32, 1.57), little(-1.27, 2.98), little(1.27, 2.98)] };
    case 'rabbit-pair': return {
      doors: [door(-3.06, 1.39, 2.34, s.door, true), door(3.06, 1.39, 2.34, '#71465f', true)],
      panes: [pane(-1.02, 1.02, 1.70, 1.76), pane(1.02, 1.02, 1.70, 1.76), pane(-2.28, 3.55, 1.04, 0.98), pane(2.28, 3.55, 1.04, 0.98)],
    };
    case 'firewood': return { doors: [door(-0.49, 1.26, 2.20, s.door)], panes: [pane(1.66, 1.13, 1.34, 1.17), little(-1.92, 2.60)] };
    case 'bell': return { doors: [door(0.72, 1.39, 2.29, s.door)], panes: [pane(-1.53, 1.05, 1.28, 1.35), little(1.58, 2.61)] };
    default: return { doors: [door(-2.20, 1.19, 2.08, s.door)], panes: [pane(0.77, 1.93, 2.59, 2.25, 'recess'), little(-1.73, 3.16)] };
  }
}

function cottageWall(s, { id, flank = false, details = {} } = {}) {
  const { timber, plaster, wall } = s;
  const { panes = [], doors: doorList = [] } = details;
  return softPrint(plaster, (P) => {
    const { x0, x1, y0, y1, w } = P.box;
    const mid = (x0 + x1) / 2;
    P.marks('dab', { color: '#f8ecce', alpha: 0.51, size: 0.26, units: true, density: 0.37 });
    if (s.siding) {
      P.marks('hatch', { color: '#714e40', alpha: 0.47, size: 0.25, units: true, width: 1.9 });
      P.marks('hatch', { color: '#fce0b4', alpha: 0.43, size: 0.36, units: true, width: 1.0 });
    }
    const stoneY = id === 'sparrow' ? 1.74 : 0.52;
    stonework(P, { region: { x0, x1, y0, y1: stoneY }, size: id === 'sparrow' ? 0.48 : 0.34, base: '#a79482', mortar: '#786758' });
    const rail = id === 'rabbit-pair' ? 3.08 : id === 'sparrow' ? 2.82 : wall - 1.05;
    const beams = [
      [x0 + 0.15, stoneY, x0 + 0.15, y1 + 0.1, 0.33],
      [x1 - 0.15, stoneY, x1 - 0.15, y1 + 0.1, 0.33],
      [x0, wall - 0.10, x1, wall - 0.10, 0.29],
      [x0, rail, x1, rail, 0.24],
      [x0 + w * 0.28, rail, x0 + w * 0.28, y1, 0.19],
      [x1 - w * 0.28, rail, x1 - w * 0.28, y1, 0.19],
      [x0 + 0.20, rail + 0.07, x0 + w * 0.27, wall - 0.08, 0.17],
      [x1 - 0.20, rail + 0.07, x1 - w * 0.27, wall - 0.08, 0.17],
    ];
    if (id === 'rabbit-pair') beams.push([mid, 0.46, mid, wall, 0.19]);
    const gableSide = flank && y1 > wall + 0.35;
    if (gableSide) {
      beams.push(
        [x0, wall - 0.03, mid, y1 - 0.08, 0.22],
        [x1, wall - 0.03, mid, y1 - 0.08, 0.22],
        [mid, wall, mid, y1, 0.16],
      );
    }
    P.layer((g) => timberLines(g, beams, timber), timber, { depth: 0.66, rim: 0.31 });
    if (flank) {
      const sidePanes = [pane(mid - w * 0.19, 1.08, w * 0.22, 1.39), pane(mid + w * 0.19, 1.08, w * 0.22, 1.39)];
      if (gableSide) sidePanes.push(pane(mid, wall + 0.28, 0.83, 0.88));
      windows(P, sidePanes, timber);
    } else {
      doors(P, doorList, timber);
      windows(P, panes, timber);
    }
  });
}

function shingleRoof(tile, { ridgeSnow = true } = {}) {
  return softPrint(P2.shade(tile, -0.23), (P) => {
    const { x0, x1, y0, y1, w, h } = P.box;
    const rows = Math.max(3, Math.min(8, Math.round(h / 0.49)));
    const rowH = h / rows;
    const tileW = w / Math.max(3, Math.round(w / (rowH * 1.28)));
    const tones = [P2.shade(tile, -0.14), tile, P2.shade(tile, 0.14)];
    P.layer((g) => {
      for (let row = 0; row < rows; row++) {
        const y = y0 + row * rowH;
        for (let x = x0 - tileW * (row % 2 ? 1.5 : 1); x < x1; x += tileW) {
          g.fillStyle = tones[Math.floor(P.r() * tones.length)];
          g.beginPath();
          g.moveTo(x, y + rowH * 1.09);
          g.lineTo(x, y + rowH * 0.35);
          g.quadraticCurveTo(x + tileW * 0.49, y - rowH * 0.41, x + tileW, y + rowH * 0.35);
          g.lineTo(x + tileW, y + rowH * 1.09);
          g.closePath();
          g.fill();
          stroke(g, P2.shade(tile, -0.31), 0.044, (p) => {
            p.moveTo(x, y + rowH * 0.35);
            p.quadraticCurveTo(x + tileW * 0.49, y - rowH * 0.41, x + tileW, y + rowH * 0.35);
          });
          stroke(g, P2.shade(tile, 0.45), 0.028, (p) => {
            p.moveTo(x + tileW * 0.13, y + rowH * 0.22);
            p.quadraticCurveTo(x + tileW * 0.46, y - rowH * 0.13, x + tileW * 0.81, y + rowH * 0.14);
          });
        }
      }
    }, tile, { depth: 0.68, rim: 0.40 });
    P.marks('tick', { color: P2.shade(tile, -0.38), alpha: 0.36, size: 0.11, units: true, density: 0.48 });
    P.layer((g) => {
      band(g, x0 - 0.12, x1 + 0.12, y0 + h * 0.12, h * 0.17, h * 0.11, Math.max(5, Math.round(w / 0.56)), '#e4e8e6');
      band(g, x0 - 0.14, x1 + 0.14, y0 + h * 0.16, h * 0.17, h * 0.09, Math.max(6, Math.round(w / 0.49)), snow);
      if (ridgeSnow) band(g, x0 - 0.08, x1 + 0.08, y1 - h * 0.13, h * 0.19, h * 0.08,
        Math.max(5, Math.round(w / 0.53)), '#f4eee6');
    }, snow, { depth: 0.74, rim: 0.37 });
  });
}

function snowDeck(P) {
  P.fill('#e7e6e4');
  P.marks('dab', { color: '#b6c1c6', alpha: 0.29, size: 0.23, units: true, density: 0.43 });
  P.layer((g) => ellipse(g, P.box.x0 + P.box.w * 0.44, P.box.y0 + P.box.h * 0.47,
    P.box.w * 0.58, P.box.h * 0.48, snow, 0.09), snow, { depth: 0.52 });
}

const stonePrint = (base, size = 0.60) => softPrint(base, (P) => stonework(P, { base, size }));

function ledge(paper, parent, { w, d, h, x = 0, y = 0, z = 0, seed = 1, face = stonePrint('#ab9782', 0.32) }) {
  return put(parent, platform({ paper, w, d, h, seed, support: false, thickness: 0.105, print: foldPrint(30),
    paints: { face, deck: snowDeck } }), x, y, z);
}

function backFlap(house, paper, s, paint, seed) {
  const side = house.userData.parts.right;
  const rear = frame(side, s.d, 0, 0, 'Back wall fold');
  put(rear, cut(paper, rect(s.w, s.wall, s.w / 2), paint, {
    pxPerUnit: 34, back: 'kraft', seed, thickness: 0.09, folds: ['left', 'right', 'bottom'],
  }));
  const follow = house.userData.follow;
  house.userData.follow = (p) => {
    follow(p);
    const straight = THREE.MathUtils.smoothstep(p, 0.17, 0.65);
    rear.rotation.y = Math.PI - Math.PI / 2 * straight;
    rear.position.z = -0.09 * (1 - straight);
  };
  house.userData.follow(1);
}

const lanternShape = [
  [-0.15, 0.02], [0.15, 0.02], [0.21, 0.11], [0.28, 0.55], [0.33, 0.62],
  [0.26, 0.68], [0.10, 0.75], [0.058, 0.86], [-0.058, 0.86],
  [-0.10, 0.75], [-0.26, 0.68], [-0.33, 0.62], [-0.28, 0.55], [-0.21, 0.11],
];
const lanternPane = [[-0.149, 0.15], [0.149, 0.15], [0.221, 0.57], [-0.221, 0.57]];
const lanternPrint = softPrint('#644442', (P) => {
  P.layer(lanternPane, '#edb35d', { depth: 0.48, rim: 0.49 });
  P.layer((g) => ellipse(g, 0.007, 0.34, 0.122, 0.22, '#ffe0a0'), '#f9cd72', { depth: 0.35 });
  P.draw((g) => {
    stroke(g, '#8c5a44', 0.049, (p) => { p.moveTo(-0.058, 0.153); p.lineTo(-0.082, 0.573); p.moveTo(0.075, 0.153); p.lineTo(0.099, 0.573); });
    band(g, -0.325, 0.337, 0.644, 0.050, 0.061, 6, snow);
  });
  P.glow((g) => {
    fill(g, lanternPane, '#b68442');
    ellipse(g, 0, 0.36, 0.112, 0.19, '#ffe3ae');
  });
});

function tabletopBox(parent, paper, x, y, z, w, d, h, paint, seed = 1) {
  const box = frame(parent, x, y, z, 'Folded paper parcel');
  const pts = rect(1, 1);
  const thickness = 0.065;
  const front = cut(paper, pts, paint, { seed, thickness, pxPerUnit: 36, back: false, folds: ['bottom', 'left', 'right', 'top'] });
  const repeat = () => cut(paper, pts, paint, { thickness, materials: front.material });
  const walls = [front, repeat(), repeat(), repeat()];
  const placement = [[0, d / 2, w], [w / 2, 0, d], [0, -d / 2, w], [-w / 2, 0, d]];
  for (let i = 0; i < walls.length; i++) {
    const [px, pz, span] = placement[i], panel = walls[i];
    put(box, panel, px, 0, pz);
    panel.scale.set(span, h, 1);
    panel.rotation.y = i * Math.PI / 2;
  }
  const lid = put(box, repeat(), 0, h - thickness / 2, d / 2);
  lid.rotation.x = -Math.PI / 2;
  lid.scale.set(w, d, 1);
  return box;
}

function wrappedGift(parent, paper, x, y, z, w, d, h, color, ribbon, seed) {
  const printedRibbon = softPrint(color, (P) => {
    const { x0, y0, w: width, h: height } = P.box;
    P.layer((g) => {
      g.fillStyle = ribbon;
      g.fillRect(x0 + width * 0.43, y0, width * 0.16, height);
      g.fillRect(x0, y0 + height * 0.43, width, height * 0.16);
    }, ribbon, { depth: 0.50, rim: 0.48 });
  });
  const box = tabletopBox(parent, paper, x, y, z, w, d, h, printedRibbon, seed);
  box.rotation.y = seed % 2 ? -0.14 : 0.10;
  return box;
}

function decorateLetter(group, paper, z, s, seed) {
  ledge(paper, group, { w: 1.87, d: 0.69, h: 0.22, x: -0.58, z: z + 0.64, seed });
  const bracket = cut(paper, [[-0.28, 0], [-0.18, 0], [-0.16, 0.38], [0.33, 0.38], [0.38, 0.49], [-0.28, 0.49]],
    softPrint(s.timber));
  put(group, bracket, -2.02, 2.42, z + 0.27).rotation.y = Math.PI / 3;
  put(group, cut(paper, lanternShape, lanternPrint, { seed }), -1.88, 1.68, z + 0.38).rotation.y = 0.28;
}

function decorateGift(group, paper, z, s, seed) {
  const paint = (kind, frontW) => softPrint(s.timber, (P) => {
    const { x0, w } = P.box;
    windows(P, [pane(x0 + w / 2, 0.28, frontW ?? w * 0.63, 1.46, kind)], s.timber);
  });
  const casing = prismFold([[-1.22, 0], [1.22, 0], [1.54, -0.67], [1.54, -0.95], [-1.54, -0.95], [-1.54, -0.67]], {
    paper, h: 2.05, seed, print: foldPrint(31),
    paints: { wall: [paint('teddy', 1.88), paint('plain'), softPrint(s.timber), softPrint(s.timber), softPrint(s.timber), paint('plain')], roof: snowDeck },
  });
  put(group, casing, 0.85, 0.58, z + 0.76);
  ledge(paper, group, { w: 1.68, d: 0.6, h: 0.23, x: -2.01, z: z + 0.55, seed });
  wrappedGift(group, paper, 2.53, 0, z + 0.82, 0.77, 0.64, 0.55, '#a54b55', '#ebc477', seed);
  wrappedGift(group, paper, 2.37, 0.55, z + 0.81, 0.51, 0.46, 0.31, '#66836a', '#eed4ab', seed + 1);
  wrappedGift(group, paper, 1.83, 0, z + 1.10, 0.53, 0.47, 0.39, '#607787', '#e6bc82', seed + 2);
  return casing;
}

function awningPrint(P) {
  const { x0, w, y0, h } = P.box;
  P.fill('#e8dfcc');
  P.layer((g) => {
    g.fillStyle = '#628092';
    for (let i = 0; i < 13; i += 2) g.fillRect(x0 + w * i / 13, y0, w / 13, h);
  }, '#628092', { depth: 0.48, lip: 0.65, rim: 0.29 });
}

function decorateBooks(group, paper, z, s, seed) {
  const w = 3.61, reach = 1.06, drop = 0.42;
  const rooflet = put(group, cut(paper, rect(w, Math.hypot(reach, drop)), awningPrint, { folds: ['bottom'], seed }),
    0.61, 2.98, z + 0.05);
  rooflet.rotation.x = 1.95;
  const valance = [[-w / 2, 0.12]];
  for (let i = 0; i < 13; i++) {
    const a = -w / 2 + w * i / 13, step = w / 13;
    valance.push([a + step * 0.24, 0.035], [a + step * 0.52, 0], [a + step * 0.79, 0.035], [a + step, 0.12]);
  }
  valance.push([w / 2, 0.29], [-w / 2, 0.29]);
  put(group, cut(paper, valance, awningPrint, { seed }), 0.61, 2.34, z + 1.04);
  const sign = [
    [-0.76, 0.16], [-0.76, 0.69], [-0.47, 0.77], [-0.25, 0.75], [0, 0.64],
    [0.27, 0.76], [0.49, 0.78], [0.76, 0.71], [0.76, 0.16], [0.49, 0.21], [0.30, 0.18],
    [0, 0.075], [-0.29, 0.17], [-0.48, 0.21],
  ];
  const book = softPrint('#5e463f', (P) => {
    P.layer((g) => {
      fill(g, [[-0.66, 0.23], [-0.65, 0.66], [-0.39, 0.70], [-0.16, 0.65], [-0.035, 0.56], [-0.04, 0.18], [-0.31, 0.28]], cream);
      fill(g, [[0.66, 0.23], [0.65, 0.66], [0.39, 0.70], [0.16, 0.65], [0.035, 0.56], [0.04, 0.18], [0.31, 0.28]], '#e6d7b6');
    }, cream, { depth: 0.58 });
    P.draw((g) => {
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) stroke(g, '#a9886b', 0.028, (p) => {
        p.moveTo(side * 0.16, 0.32 + i * 0.09); p.quadraticCurveTo(side * 0.34, 0.43 + i * 0.09, side * 0.53, 0.37 + i * 0.09);
      });
      fill(g, [[0.28, 0.678], [0.37, 0.70], [0.38, 0.44], [0.33, 0.50], [0.27, 0.45]], '#ac5860');
    });
  });
  put(group, cut(paper, sign, book, { pxPerUnit: 38, seed }), 2.68, 2.32, z + 0.63).rotation.y = -0.43;
  const bracket = cut(paper, [[-0.55, 0.01], [-0.49, 0.01], [-0.47, 0.22], [0.50, 0.22], [0.50, 0.32], [-0.55, 0.32]],
    softPrint(s.timber, (P) => P.marks('dot', { color: brass, size: 0.24 })));
  put(group, bracket, 2.67, 2.99, z + 0.38).rotation.y = -0.92;
  ledge(paper, group, { w: 1.48, d: 0.48, h: 0.22, x: -2.17, z: z + 0.44, seed });
}

function garlandLine(w, sag) {
  return Array.from({ length: 25 }, (_, i) => {
    const x = w * (i / 24 - 0.5);
    return [x, sag * (2 * x / w) ** 2];
  });
}

function decorateLanterns(group, paper, z, s, seed) {
  const w = 5.75, sag = 0.41;
  const line = garlandLine(w, sag);
  const wire = [...line, ...line.map(([x, y]) => [x, y + 0.08]).reverse()];
  put(group, cut(paper, wire, softPrint(s.timber), { seed, thickness: 0.055, edgeWidth: 0 }), 0, 2.87, z + 0.38);
  const lamp = cut(paper, lanternShape, lanternPrint, { seed });
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.87, scale = i % 2 ? 0.75 : 0.89;
    const card = i === 0 ? lamp : cut(paper, lanternShape, lanternPrint, { materials: lamp.material });
    if (!card.userData.setGlow) card.userData.setGlow = lamp.userData.setGlow;
    card.scale.setScalar(scale);
    put(group, card, x, 2.93 + sag * (2 * x / w) ** 2 - 0.85 * scale, z + 0.45);
    card.rotation.y = (i % 3 - 1) * 0.16;
  }
  ledge(paper, group, { w: 1.46, d: 0.50, h: 0.22, x: -1.81, z: z + 0.46, seed });
}

function decorateRabbitPair(group, paper, z, s, seed) {
  for (const side of [-1, 1]) {
    ledge(paper, group, { w: 1.73, d: 0.68, h: 0.22, x: side * 3.06, z: z + 0.64, seed: seed + side });
  }
  const flowerBox = softPrint(s.timber, (P) => {
    P.draw((g) => {
      g.fillStyle = '#9e7656';
      g.fillRect(-0.70, 0, 1.4, 0.23);
      g.fillStyle = '#b58a64';
      g.fillRect(-0.70, 0.17, 1.4, 0.085);
      for (let i = 0; i < 6; i++) {
        const x = -0.51 + i * 0.205, y = 0.31 + (i % 3) * 0.043;
        ellipse(g, x - 0.071, y - 0.031, 0.134, 0.072, '#4e7056', -0.59);
        ellipse(g, x + 0.076, y + 0.005, 0.12, 0.069, '#70825b', 0.44);
        ellipse(g, x + 0.02, y + 0.035, 0.065, 0.061, i % 2 ? '#b74e54' : '#d68171');
      }
      band(g, -0.73, 0.74, 0.16, 0.083, 0.085, 8, snow);
    });
  });
  const pts = [[-0.61, 0], [0.61, 0], [0.73, 0.22], [0.60, 0.428], [0.36, 0.475],
    [0.07, 0.428], [-0.16, 0.48], [-0.43, 0.41], [-0.68, 0.435], [-0.73, 0.22]];
  const left = put(group, cut(paper, pts, flowerBox, { seed }), -2.28, 3.24, z + 0.10);
  put(group, cut(paper, pts, flowerBox, { materials: left.material }), 2.28, 3.24, z + 0.10);
}

const timberGrain = (color = '#977052') => softPrint(color, (P) => {
  P.marks('hatch', { color: '#553c31', alpha: 0.48, size: 0.18, units: true, angle: 0.03 });
  P.marks('hatch', { color: '#f4d19f', alpha: 0.38, size: 0.34, units: true, angle: -0.04 });
});

const logPileShape = [
  [-1.39, 0], [1.35, 0], [1.49, 0.16], [1.44, 0.45], [1.22, 0.63], [1.04, 0.65],
  [1.10, 0.86], [0.94, 1.07], [0.72, 1.12], [0.61, 1.33], [0.35, 1.43],
  [0.07, 1.43], [-0.12, 1.47], [-0.42, 1.46], [-0.67, 1.35], [-0.77, 1.11],
  [-0.99, 1.07], [-1.14, 0.93], [-1.17, 0.64], [-1.38, 0.54], [-1.51, 0.29], [-1.48, 0.14],
];

const logPilePrint = softPrint('#704c3b', (P) => {
  const rows = [
    [-1.16, 0.25, 0.31, 5, 0.55],
    [-0.88, 0.70, 0.29, 4, 0.55],
    [-0.55, 1.07, 0.27, 3, 0.54],
  ];
  P.layer((g) => {
    for (const [x, y, r, n, gap] of rows) for (let i = 0; i < n; i++) {
      const cx = x + i * gap + (P.r() - 0.5) * 0.09, cy = y + (P.r() - 0.5) * 0.08;
      const core = i % 3 === 0 ? '#c78d55' : '#ddaf75';
      ellipse(g, cx, cy, r, r * 0.89, '#80533c', -0.15);
      ellipse(g, cx - 0.018, cy + 0.018, r * 0.82, r * 0.71, core, 0.12);
      for (let ring = 0; ring < 3; ring++) {
        const rad = r * (0.25 + ring * 0.205);
        stroke(g, '#a06b45', 0.023, (p) => p.ellipse(cx - rad * 0.19, cy + 0.02, rad, rad * 0.81, 0.13, 0.12, TAU - 0.34));
      }
    }
  }, '#a06b45', { depth: 0.66, rim: 0.33 });
  P.layer((g) => band(g, -1.10, 1.06, 1.22, 0.32, 0.18, 9, snow), snow, { depth: 0.58 });
});

function buildLogPile(paper, make = cut) {
  const group = new THREE.Group();
  const face = make(paper, logPileShape, logPilePrint, { pxPerUnit: 30 });
  put(group, face, 0, 0, 0.33);
  const rear = make(paper, logPileShape, logPilePrint, { materials: face.material });
  put(group, rear, 0, 0, -0.33);
  const cover = put(group, make(paper, rect(1.5, 0.66), snowDeck, { pxPerUnit: 26 }), 0, 1.36, 0.31);
  cover.rotation.x = -Math.PI / 2;
  return group;
}

function decorateFirewood(group, paper, house, z, s, seed) {
  const pile = put(group, buildLogPile(paper), -2.25, 0, z + 0.47);
  pile.scale.set(0.76, 0.80, 0.94);
  const awning = put(group, cut(paper, rect(2.58, 1.03), shingleRoof(s.tile), { seed }), -2.25, 2.22, z + 0.02);
  awning.rotation.x = 1.88;
  const outerBeam = cut(paper, rect(0.15, 1.88), timberGrain(s.timber), { seed });
  put(group, outerBeam, -3.43, 0, z + 0.92);
  put(group, cut(paper, rect(0.15, 1.88), timberGrain(s.timber), { materials: outerBeam.material }), -1.08, 0, z + 0.92);
  ledge(paper, group, { w: 1.54, d: 0.45, h: 0.22, x: -0.48, z: z + 0.42, seed });
  const ridge = house.userData.ridge;
  const chimney = tabletopBox(ridge, paper, 1.85, -0.48, 0.02, 0.78, 0.76, 1.44, stonePrint('#a36e60', 0.28), seed + 25);
  tabletopBox(chimney, paper, 0, 1.44, 0, 1.02, 0.91, 0.16, softPrint('#897364', snowDeck), seed + 31);
  const smokeStem = frame(chimney, 0, 1.62, 0.04, 'Chimney smoke origin');
  const smoke = softPrint('#d9d1c9', (P) => {
    P.layer((g) => ellipse(g, -0.075, 0.3, 0.44, 0.24, '#eee7de', -0.16), '#eee7de', { depth: 0.48 });
    P.draw((g) => stroke(g, '#afa1a0', 0.035, (p) => {
      p.moveTo(-0.38, 0.20); p.bezierCurveTo(-0.34, 0.48, 0.34, 0.55, 0.27, 0.24);
      p.bezierCurveTo(0.20, 0.06, -0.12, 0.18, -0.039, 0.29);
      p.quadraticCurveTo(0.03, 0.37, 0.115, 0.28);
    }));
  });
  return Array.from({ length: 4 }, (_, i) => {
    const pts = P2.shape.radial(P2.rng(seed + i * 13), { cy: 0.29, rx: 0.61, ry: 0.30, lobes: 6, n: 30, depth: 0.15 });
    const puff = put(smokeStem, cut(paper, pts, smoke, { seed: seed + i, pxPerUnit: 29, thickness: 0.056 }), i * 0.09, 0.49 + i * 0.73, -i * 0.09);
    puff.rotation.y = (i % 3 - 1) * 0.50;
    return puff;
  });
}

const bellShape = [
  [-0.12, -0.80], [-0.16, -0.67], [-0.50, -0.67], [-0.55, -0.58], [-0.43, -0.51],
  [-0.34, -0.40], [-0.30, -0.19], [-0.26, -0.02], [-0.16, 0.11], [0.16, 0.11],
  [0.26, -0.02], [0.30, -0.19], [0.34, -0.40], [0.43, -0.51], [0.55, -0.58],
  [0.50, -0.67], [0.16, -0.67], [0.12, -0.80], [0.0, -0.87],
];

const bellPrint = softPrint('#c18b4c', (P) => {
  P.layer((g) => {
    ellipse(g, -0.10, -0.25, 0.206, 0.405, '#efbd63', -0.13);
    ellipse(g, 0, -0.619, 0.49, 0.076, '#e9ae58');
    ellipse(g, 0, -0.751, 0.103, 0.073, '#d19a54');
  }, brass, { depth: 0.48, rim: 0.47 });
  P.draw((g) => stroke(g, '#fff0ae', 0.049, (p) => {
    p.moveTo(-0.11, -0.029); p.quadraticCurveTo(-0.24, -0.17, -0.24, -0.41);
  }));
});

function decorateBell(group, paper, house, z, s, seed) {
  const w = 2.17, d = 1.79, h = 1.60;
  const opening = arch(1.19, 1.16, 0, 0.17);
  const tower = boxFold({
    paper, w, d, wallH: h, roofH: 0.93, overhang: 0.16, seed: seed + 17,
    holes: { front: [opening], left: [arch(0.98, 1.18, -d / 2, 0.16)], right: [arch(0.98, 1.18, d / 2, 0.16)] },
    print: foldPrint(36),
    paints: { front: timberGrain(s.timber), gable: timberGrain(s.timber), roof: shingleRoof(s.tile) },
  });
  const rise = frame(house.userData.ridge, 0.08, -0.46, d / 2 - 0.17, 'Belfry above cottage');
  rise.add(tower);
  const clip = frame(tower, 0, 1.26, -0.19, 'Brass bell axle');
  put(clip, cut(paper, bellShape, bellPrint, { seed, pxPerUnit: 46 }));
  const noteShape = [
    [-0.23, 0.07], [-0.19, 0.20], [-0.06, 0.24], [0.01, 0.22], [0.01, 0.69],
    [0.11, 0.71], [0.29, 0.56], [0.32, 0.39], [0.26, 0.33], [0.20, 0.46],
    [0.11, 0.53], [0.11, 0.16], [0.052, 0.04], [-0.10, 0], [-0.20, 0.023],
  ];
  const note = put(rise, cut(paper, noteShape, softPrint('#ad7854', (P) => {
    P.layer((g) => ellipse(g, -0.059, 0.117, 0.16, 0.096, brass), brass, { depth: 0.36 });
  }), { seed, pxPerUnit: 36 }), 1.44, 0.88, 0.04);
  note.rotation.z = 0.20;
  const echoNote = put(rise, cut(paper, noteShape, null, { materials: note.material }), 1.90, 1.40, -0.13);
  echoNote.scale.setScalar(0.69);
  echoNote.rotation.z = -0.27;
  ledge(paper, group, { w: 1.70, d: 0.59, h: 0.22, x: 0.72, z: z + 0.55, seed });
  return { tower, bellPivot: clip };
}

function decorateSparrow(group, paper, z, s, seed) {
  const x = 0.77, y = 1.93, w = 2.59, h = 2.25;
  const opening = arch(w, h);
  const backing = softPrint('#544640', (P) => {
    P.layer((g) => {
      ellipse(g, -0.04, 0.84, 1.16, 0.75, '#75606a');
      fill(g, [[-1.39, 2.26], [-0.52, 2.37], [-0.73, 1.27], [-1.35, 0.90]], '#b27c70');
      fill(g, [[1.39, 2.26], [0.52, 2.37], [0.73, 1.27], [1.35, 0.90]], '#b27c70');
    }, s.timber, { depth: 0.58, rim: 0.44 });
    P.draw((g) => {
      for (const side of [-1, 1]) stroke(g, '#e9bf9d', 0.039, (p) => {
        p.moveTo(side * 0.69, 2.19); p.quadraticCurveTo(side * 0.86, 1.66, side * 0.82, 1.25);
      });
    });
    P.glow((g) => ellipse(g, 0, 1.42, 0.84, 0.58, '#5e4336'));
  });
  put(group, cut(paper, opening, backing, { seed, pxPerUnit: 38 }), x, y, z - 0.33);
  const shutter = P2.shape.roundedRect(0.49, 1.78, 0.055);
  const shutterPrint = softPrint('#647771', (P) => {
    P.layer((g) => timberLines(g, [[-0.16, 0.14, -0.16, 1.60, 0.046], [0.14, 0.14, 0.14, 1.60, 0.046],
      [-0.23, 0.38, 0.23, 0.38, 0.10], [-0.23, 1.34, 0.23, 1.34, 0.10]], '#445b57'), '#445b57', { depth: 0.53 });
    P.draw((g) => band(g, -0.25, 0.25, 1.67, 0.11, 0.10, 4, snow));
  });
  const left = cut(paper, shutter, shutterPrint, { seed });
  const positions = [left, cut(paper, shutter, shutterPrint, { materials: left.material })];
  for (let i = 0; i < 2; i++) {
    const side = i * 2 - 1;
    put(group, positions[i], x + side * (w / 2 + 0.27), y - 0.05, z + 0.11).rotation.y = -side * 0.36;
  }
  const shelf = ledge(paper, group, { w: 3.09, d: 1.6, h: 0.21, x, y: y - 0.22, z: z + 1.19, face: timberGrain('#805942'), seed });
  const sparrowAnchor = new THREE.Object3D();
  sparrowAnchor.name = 'Sparrow on snowy window shelf';
  // The lens faces +Z. The plush may extend into the empty opening behind it.
  put(shelf.userData.deck, sparrowAnchor, 0, 0, -0.62);
  ledge(paper, group, { w: 1.47, d: 0.5, h: 0.22, x: -2.20, z: z + 0.46, seed });
  return sparrowAnchor;
}

const rectanglePlan = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];

function castleWall(P) {
  P.fill('#baaa9a');
  stonework(P, { base: '#b3a394', size: 0.61, mortar: '#827774' });
}

function castleTowerWall(P) {
  castleWall(P);
  const { x0, w, h } = P.box, x = x0 + w / 2;
  windows(P, [pane(x, h * 0.51, w * 0.36, h * 0.244)], '#68524d');
  P.layer((g) => band(g, x0, x0 + w, h - 0.23, 0.25, 0.14, 4, snow), snow, { depth: 0.76 });
}

function castleGate(P) {
  castleWall(P);
  const { x0, w, h } = P.box, x = x0 + w / 2;
  doors(P, [door(x, 2.44, 3.18, '#594948')], '#80716f');
  windows(P, [pane(x - 2.69, h * 0.47, 0.87, 1.30), pane(x + 2.69, h * 0.47, 0.87, 1.30)], '#68524d');
  P.layer((g) => fill(g, [[x - 0.42, h - 0.78], [x + 0.42, h - 0.78], [x + 0.38, h - 1.54],
    [x, h - 1.91], [x - 0.38, h - 1.54]], '#984d58'), '#984d58', { depth: 0.72 });
  P.draw((g) => fill(g, star(0.236, x, h - 1.23), '#f1cd88'));
}

function crenels(w, h, count) {
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h]];
  const cell = w / count;
  for (let i = 0; i < count; i++) {
    const x = w / 2 - i * cell;
    pts.push([x - cell * 0.29, h], [x - cell * 0.29, h * 0.55],
      [x - cell * 0.71, h * 0.55], [x - cell * 0.71, h]);
  }
  pts.push([-w / 2, h]);
  return pts;
}

function battlementPrint(P) {
  castleWall(P);
  const { x0, x1, y1, h } = P.box;
  P.layer((g) => band(g, x0 - 0.06, x1 + 0.06, y1 - 0.10, h * 0.19, 0.12, 22, snow), snow, { depth: 0.64 });
}

function addPennant(parent, paper, x, y, z, seed) {
  const pts = [
    [-0.055, 0], [0.053, 0], [0.053, 0.56], [0.59, 0.56], [0.99, 0.73],
    [0.74, 0.85], [1.00, 1.04], [0.53, 1.01], [0.053, 1.11], [0.053, 1.20], [-0.055, 1.20],
  ];
  const print = softPrint('#67483f', (P) => {
    P.layer((g) => fill(g, pts.slice(2, 9), '#b34753'), berry, { depth: 0.48, rim: 0.45 });
    P.draw((g) => fill(g, star(0.141, 0.27, 0.825), '#edbd72'));
  });
  const flag = put(parent, cut(paper, pts, print, { seed, pxPerUnit: 31, thickness: 0.06 }), x, y, z);
  flag.rotation.y = 0.18;
  return flag;
}

function buildCastle(paper, seed) {
  const group = new THREE.Group();
  group.name = 'お城';
  const w = 12.8, d = 7.75, h = 5.5;
  const core = prismFold(rectanglePlan(w, d), {
    paper, h, center: true, seed, thickness: 0.11, print: foldPrint(31, true),
    paints: { wall: [castleGate, castleWall, castleWall, castleWall], roof: snowDeck },
  });
  group.add(core);
  const arms = [w, d];
  for (let i = 0; i < 4; i++) {
    const span = arms[i % 2], depth = arms[(i + 1) % 2];
    const rail = cut(paper, crenels(span, 1.02, i % 2 === 0 ? 9 : 6), battlementPrint, { seed: seed + i, pxPerUnit: 30 });
    rail.rotation.y = i * Math.PI / 2;
    const v = new THREE.Vector3(0, h - 0.04, depth / 2).applyAxisAngle(new THREE.Vector3(0, 1, 0), rail.rotation.y);
    put(group, rail, v.x, v.y, v.z);
  }
  const folds = [core];
  const towers = [
    { x: -5.25, y: 0, z: 2.32, w: 3.24, d: 3.24, h: 7.15, roof: 3.17, tile: '#81566d' },
    { x: 0, y: 5.20, z: -1.58, w: 3.91, d: 3.91, h: 4.45, roof: 3.19, tile: '#8d586e' },
    { x: 5.25, y: 0, z: 1.72, w: 3.44, d: 3.44, h: 7.78, roof: 3.25, tile: '#765570' },
  ];
  for (const [i, t] of towers.entries()) {
    const tower = prismFold(rectanglePlan(t.w, t.d), {
      paper, h: t.h, roof: 'pyramid', roofH: t.roof, center: true, seed: seed + i * 67,
      thickness: 0.095, print: foldPrint(30, true),
      paints: { wall: castleTowerWall, roof: shingleRoof(t.tile, { ridgeSnow: false }) },
    });
    put(group, tower, t.x, t.y, t.z);
    addPennant(tower, paper, 0, t.h + t.roof - 0.035, 0, seed + i);
    folds.push(tower);
  }
  ledge(paper, group, { w: 2.94, d: 0.91, h: 0.29, z: d / 2 + 0.85, seed });
  followFolds(group, ...folds);
  return { group, width: 13.94, depth: 9.0, height: 14.01 };
}

function firOutline(w, h, variant, stump = true) {
  const half = w / 2;
  const steps = variant === 0 ? [0.98, 0.79, 0.59, 0.40] : variant === 1 ? [1, 0.80, 0.55, 0.33] : [1, 0.84, 0.62, 0.44];
  const levels = [0.14, 0.36, 0.57, 0.75];
  const nudge = [0.018, -0.025, 0.037][variant] * w;
  const upSide = (side) => steps.flatMap((width, i) => {
    const y = h * levels[i], span = half * width, irregular = side * (i % 2 ? 0.96 : 1.026);
    return [
      [side * span * 0.79, y - h * 0.031], [irregular * span, y + h * 0.012],
      [side * span * 0.80, y + h * 0.046], [side * span * 0.60 + nudge * i * 0.43, y + h * 0.10],
    ];
  });
  const rootY = stump ? 0 : h * 0.104;
  return [
    [-half * 0.135, rootY], [half * 0.135, rootY], [half * 0.124, h * 0.112],
    ...upSide(1), [nudge + h * 0.007, h], [-h * 0.012 + nudge, h * 0.974],
    ...upSide(-1).reverse(), [-half * 0.123, h * 0.112],
  ];
}

const firColors = [
  ['#406b56', '#527961', '#315847'],
  ['#507460', '#688771', '#3f6251'],
  ['#37685c', '#59827a', '#335d57'],
];

function snowBoughs(w, h, { tone, tierCount = 4, decorated = false }) {
  const [base, light, dark] = tone;
  return softPrint(base, (P) => {
    const { x0, y0, x1, y1 } = P.box;
    P.layer((g) => {
      g.fillStyle = '#755747'; g.fillRect(-w * 0.15, y0 - 0.12, w * 0.3, h * 0.23);
      for (let i = 0; i < tierCount; i++) {
        const t = i / tierCount, y = h * (0.17 + t * 0.75), span = w * (0.53 - t * 0.43);
        fill(g, [[-span, y - h * 0.044], [-span * 0.57, y + h * 0.105], [0.01, y + h * 0.21],
          [span * 0.91, y + h * 0.006], [span * 0.49, y - h * 0.047], [0, y - h * 0.023], [-span * 0.49, y - h * 0.052]], light);
        fill(g, [[-span, y - h * 0.05], [-span * 0.46, y - h * 0.02], [span * 0.30, y + h * 0.064],
          [span, y], [span * 0.61, y - h * 0.068], [-span * 0.04, y - h * 0.052]], dark);
      }
    }, base, { depth: 0.70, rim: 0.36 });
    P.marks('leaf', { color: dark, alpha: 0.4, size: 0.20, units: true, angle: 0.74, density: 0.72 });
    P.layer((g) => {
      for (let i = 0; i < tierCount; i++) {
        const t = i / tierCount, y = h * (0.24 + t * 0.746), v = w * (0.50 - t * 0.40);
        // On the green cut-out, an irregular diagonal snow cap follows each bough.
        band(g, -v + t * w * 0.02, v * 0.85, y, h * (0.048 - t * 0.015),
          h * (0.072 - t * 0.026), Math.max(3, 7 - i), '#e1e9e8');
        band(g, -v * 0.85 + t * w * 0.02, v * 0.74, y + h * 0.017,
          h * (0.038 - t * 0.013), h * (0.063 - t * 0.025), Math.max(3, 7 - i), snow);
      }
      fill(g, [[-w * 0.07, y1 * 0.86], [w * 0.12, y1 * 0.88], [w * 0.12, y1], [-w * 0.01, y1]], snow);
    }, snow, { depth: 0.67, rim: 0.41 });
    if (decorated) {
      const balls = ['#ba4c53', '#e8b658', '#64859c', '#b97691', '#d57d53'];
      P.layer((g) => {
        for (let i = 0; i < tierCount; i++) {
          const u = i / tierCount, y = h * (0.20 + u * 0.76), span = w * (0.388 - u * 0.32);
          stroke(g, '#b27c51', 0.145, (p) => {
            p.moveTo(-span, y + h * 0.047); p.quadraticCurveTo(0, y - h * 0.045, span, y + h * 0.04);
          });
          stroke(g, '#f1c873', 0.081, (p) => {
            p.moveTo(-span, y + h * 0.048); p.quadraticCurveTo(0, y - h * 0.039, span, y + h * 0.042);
          });
          for (let j = 0; j < 6 - i; j++) {
            const x = span * (2 * (j + 0.5) / (6 - i) - 1), cy = y - 0.26 + P.r() * 0.27;
            const radius = 0.19 + P.r() * 0.14;
            ellipse(g, x, cy + radius * 0.82, radius * 0.38, radius * 0.32, '#a37752');
            ellipse(g, x, cy, radius, radius * 1.03, balls[(i * 2 + j) % balls.length]);
            ellipse(g, x - radius * 0.28, cy + radius * 0.31, radius * 0.25, radius * 0.21, '#fae5b9', 0.63);
          }
        }
      }, brass, { depth: 0.61, rim: 0.41 });
      P.marks('dot', { region: { x0, y0: h * 0.14, x1, y1 }, color: '#edcb91', alpha: 0.52, size: 0.31, units: true, density: 0.52 });
    }
  });
}

const treeStarPrint = softPrint('#db9b46', (P) => {
  const { pts, box } = P, center = [0, box.y1 - 0.83];
  P.layer((g) => {
    fill(g, star(0.70, ...center), '#f5c866');
    for (let i = 0; i < 10; i += 2) fill(g, [center, pts[i], pts[i + 1]], '#ffe2a0');
  }, brass, { depth: 0.69, rim: 0.62 });
  P.glow((g) => {
    fill(g, star(0.77, ...center), '#e4bc74');
    ellipse(g, ...center, 0.23, 0.26, '#fff0be');
  });
}, { rim: true });

function buildFinaleTree(paper, seed) {
  const group = new THREE.Group();
  group.name = 'ツリー広場の大きなクリスマスツリー';
  const base = prismFold(P2.shape.ngon(8, 2.40), {
    paper, h: 0.62, center: true, seed, thickness: 0.10, print: foldPrint(28),
    paints: { wall: stonePrint('#aa9a91', 0.36), roof: snowDeck },
  });
  group.add(base);
  const w = 8.93, h = 10.72;
  const tree = put(group, slotted(paper, firOutline(w, h, 0), snowBoughs(w, h, { tone: firColors[0], decorated: true }), {
    seed, pxPerUnit: 37, second: { scale: 0.96 },
  }), 0, 0.63);
  const starPivot = frame(group, 0.15, 11.1, 0, 'Finale star spin');
  // The first point is slightly off the slot so clipHalf cannot double a vertex.
  const starOutline = star(0.83, 0.0007, 0.59);
  const starCard = slotted(paper, starOutline, treeStarPrint, { seed, pxPerUnit: 45, second: { scale: 0.92 } });
  starPivot.add(starCard);
  followFolds(group, base, tree, starCard);
  return { group, width: 9.15, depth: 9.0, height: 12.52, starPivot };
}

export function createHousePiece(id, paper, { seed = 1, glowTargets = [] } = {}) {
  if (id === 'castle' || id === 'finale-tree') {
    const landmark = id === 'castle' ? buildCastle(paper, seed) : buildFinaleTree(paper, seed);
    setGlowTargets(landmark.group, glowTargets);
    return landmark;
  }

  const s = Object.hasOwn(houseStyles, id) ? houseStyles[id] : null;
  if (!s) throw new RangeError(`Unknown papercraft house: ${id}`);
  const { w, d, wall, roof, tile } = s;
  const group = new THREE.Group();
  group.name = `Cottage: ${id}`;
  const hole = id === 'sparrow' ? { front: [arch(2.59, 2.25, 0.77, 1.93)] } : {};
  const house = boxFold({
    paper, w, d, wallH: wall, roofH: roof, seed, thickness: 0.09, holes: hole,
    overhang: id === 'firewood' ? 0.35 : 0.24, print: foldPrint(35),
    paints: {
      front: cottageWall(s, { id, details: facadeDetails(id, s) }),
      gable: cottageWall(s, { id, flank: true }),
      roof: shingleRoof(tile),
    },
  });
  const z = d / 2;
  put(group, house, 0, 0, z);
  backFlap(house, paper, s, cottageWall(s, { id, flank: true }), seed + 79);
  const folds = [house];
  const result = { group, width: w, depth: d, height: wall + roof };
  switch (id) {
    case 'letter': decorateLetter(group, paper, z, s, seed); break;
    case 'gift': folds.push(decorateGift(group, paper, z, s, seed)); break;
    case 'books': decorateBooks(group, paper, z, s, seed); break;
    case 'lanterns': decorateLanterns(group, paper, z, s, seed); break;
    case 'rabbit-pair': decorateRabbitPair(group, paper, z, s, seed); break;
    case 'firewood': result.smokePuffs = decorateFirewood(group, paper, house, z, s, seed); break;
    case 'bell': {
      const { tower, bellPivot } = decorateBell(group, paper, house, z, s, seed);
      result.bellPivot = bellPivot;
      result.height += 2.07;
      folds.push(tower);
      break;
    }
    case 'sparrow': result.sparrowAnchor = decorateSparrow(group, paper, z, s, seed); break;
  }
  followFolds(group, ...folds);
  setGlowTargets(group, glowTargets);
  return result;
}

const SUPPORT_PALETTES = {
  bakery: { plaster: '#efe0c2', timber: '#754e3c', tile: '#9e534a', door: '#8b3e3d' },
  shop: { plaster: '#ead8bc', timber: '#6a4e40', tile: '#7f544c' },
  bay: { plaster: '#e8d9c0', timber: '#634d52', tile: '#665b74' },
  hip: { plaster: '#ebd8b8', timber: '#73513e', tile: '#925447' },
  balcony: { plaster: '#ede0c8', timber: '#6a4f3d', tile: '#7e594c' },
  workshop: { plaster: '#cfb08c', timber: '#6c4d3b', tile: '#6a5b58', siding: true },
  tower: { plaster: '#e5d5bd', timber: '#604b53', tile: '#6b5a78' },
};

/** Build a foldable papercraft supporting village cottage matching the hero cottages. */
export function createSupportingCottagePiece(h, paper, { seed = 1, glowTargets = [] } = {}) {
  const doorHex = '#' + (h.trim || 0x5c7767).toString(16).padStart(6, '0');
  const pal = SUPPORT_PALETTES[h.style] || { plaster: '#ead8bc', timber: '#6e5040', tile: '#87544a' };
  const w = Math.max(3.6, h.w * 0.82);
  const d = Math.max(3.1, h.d * 0.82);
  const wall = Math.max(2.75, h.h * 0.70);
  const roof = h.style === 'tower' ? 2.15 : h.style === 'bakery' ? 1.85 : 1.75;
  const s = { w, d, wall, roof, door: doorHex, ...pal };

  const doorW = Math.min(1.18, w * 0.25);
  const doorH = Math.min(1.92, wall * 0.66);
  const doorX = -w * 0.23;
  const holly = h.style === 'bakery' || h.style === 'balcony' || h.style === 'hip';
  const panes = [pane(w * 0.21, Math.min(0.95, wall * 0.31), Math.min(1.24, w * 0.29), Math.min(1.06, wall * 0.36))];
  if (wall >= 2.85) {
    panes.push(pane(-w * 0.22, wall - 0.84, 0.56, 0.48), pane(w * 0.22, wall - 0.84, 0.56, 0.48));
  }
  const details = { doors: [door(doorX, doorW, doorH, s.door, holly)], panes };

  const group = new THREE.Group();
  group.name = `SupportCottage: ${h.id}`;
  const house = boxFold({
    paper,
    w,
    d,
    wallH: wall,
    roofH: roof,
    seed,
    thickness: 0.085,
    overhang: 0.22,
    print: foldPrint(24, true),
    paints: {
      front: cottageWall(s, { id: 'support', details }),
      gable: cottageWall(s, { id: 'support', flank: true }),
      roof: shingleRoof(s.tile),
    },
  });
  put(group, house, 0, 0, d / 2);
  backFlap(house, paper, s, cottageWall(s, { id: 'support', flank: true }), seed + 79);
  ledge(paper, group, { w: doorW + 0.34, d: 0.48, h: 0.18, x: doorX, z: d / 2 + 0.44, seed: seed + 19 });
  followFolds(group, house);
  setGlowTargets(group, glowTargets);
  return { group, width: w, depth: d, height: wall + roof };
}

const streetPost = [
  [-0.34, 0], [0.34, 0], [0.34, 0.11], [0.27, 0.20], [0.20, 0.25], [0.15, 0.63],
  [0.125, 0.72], [0.089, 1.01], [0.089, 2.48], [0.18, 2.65], [0.15, 2.76],
  [-0.15, 2.76], [-0.18, 2.65], [-0.089, 2.48], [-0.089, 1.01], [-0.125, 0.72],
  [-0.15, 0.63], [-0.20, 0.25], [-0.27, 0.20], [-0.34, 0.11],
];
const postPrint = softPrint('#5c4b49', (P) => {
  P.layer((g) => {
    g.fillStyle = '#8b7361';
    g.fillRect(-0.12, 0.19, 0.08, 2.31);
    band(g, -0.29, 0.29, 0.28, 0.12, 0.065, 5, snow);
    band(g, -0.18, 0.18, 2.54, 0.072, 0.048, 4, '#b99363');
  }, '#8b7361', { depth: 0.46 });
});

function cachedCutter(paper, cache) {
  return (key, pts, paint, opts = {}, cross = false) => {
    const build = cross ? slotted : cut;
    const materials = cache.get(key);
    const piece = build(paper, pts, paint, materials ? { ...opts, materials } : opts);
    if (!materials) cache.set(key, cross ? piece.children[0].material : piece.material);
    return piece;
  };
}

function layerHill(seed, width, height, tint, build) {
  const group = new THREE.Group();
  const tones = [P2.mix(tint, '#92a9c3', 0.24), tint, P2.mix(tint, snow, 0.45)];
  for (let i = 0; i < 3; i++) {
    const key = (seed * 23 + i * 53) % 97;
    const pts = P2.shape.hill(P2.rng(key), { w: 6.4, h: 1.7, bumps: 2 + i, n: 40 });
    const paint = softPrint(tones[i], (P) => {
      P.layer((g) => ellipse(g, -0.37, 0.94, 3.60, 0.66, P2.mix(tones[i], snow, 0.70), -0.065),
        snow, { depth: 0.66, rim: 0.31 });
      P.marks('wave', { color: '#a4b7c4', alpha: 0.25, units: true, size: 0.15, density: 0.40 });
    });
    const card = put(group, build(`hill/${tint}/${key}/${i}`, pts, paint, { pxPerUnit: 27, seed: key, thickness: 0.083 }),
      i * width * -0.034, 0, i * height * 0.16);
    card.scale.set(width / 6.4 * (1 - i * 0.13), height / 1.7 * (1 - i * 0.20), 1);
    card.rotation.y = (i - 1) * 0.075;
  }
  return group;
}

function fenceShape() {
  // Integral uprights and a snow rail leave open gaps down to the score line.
  return [
    [-2.35, 0], [-2.04, 0], [-2.04, 0.44], [-0.15, 0.49], [-0.15, 0],
    [0.17, 0], [0.17, 0.50], [2.04, 0.55], [2.04, 0], [2.36, 0],
    [2.36, 0.85], [2.48, 0.86], [2.48, 1.07], [2.36, 1.14], [2.36, 1.38],
    [2.20, 1.48], [2.04, 1.38], [2.04, 1.15], [0.17, 1.12], [0.17, 1.42],
    [0.012, 1.54], [-0.15, 1.42], [-0.15, 1.10], [-2.04, 1.06],
    [-2.04, 1.40], [-2.20, 1.50], [-2.35, 1.39], [-2.35, 1.05],
    [-2.49, 1.04], [-2.49, 0.80], [-2.35, 0.79],
  ];
}

const fencePrint = softPrint('#967356', (P) => {
  P.layer((g) => {
    timberLines(g, [[-2.49, 0.68, 2.48, 0.72, 0.34], [-2.49, 1.00, 2.48, 1.05, 0.16],
      [-2.20, 0, -2.20, 1.49, 0.31], [0, 0, 0, 1.53, 0.31], [2.20, 0, 2.20, 1.49, 0.31]], '#997456');
    band(g, -2.49, 2.48, 0.99, 0.18, 0.21, 16, snow);
    for (const x of [-2.2, 0, 2.2]) band(g, x - 0.16, x + 0.16, 1.32, 0.18, 0.10, 3, '#f5eee5');
  }, '#967356', { depth: 0.64, rim: 0.49 });
  P.draw((g) => {
    for (const x of [-2.2, 0, 2.2]) for (const y of [0.58, 0.83]) ellipse(g, x, y, 0.035, 0.04, '#6b4d3e');
  });
});

const snowmanOutline = [
  [-0.64, 0], [0.65, 0], [0.88, 0.17], [0.99, 0.43], [0.98, 0.72], [0.83, 0.98],
  [0.58, 1.19], [0.62, 1.36], [0.60, 1.65], [0.47, 1.90], [0.37, 1.98],
  [0.48, 2.02], [0.49, 2.13], [0.30, 2.19], [0.26, 2.48], [-0.27, 2.51],
  [-0.37, 2.23], [-0.56, 2.19], [-0.56, 2.10], [-0.45, 2.04], [-0.58, 1.89],
  [-0.66, 1.63], [-0.65, 1.36], [-0.58, 1.18], [-0.83, 0.99], [-0.99, 0.72],
  [-1.01, 0.41], [-0.89, 0.16],
];

function snowmanPrint(face, scarf) {
  return softPrint('#eeeae2', (P) => {
    P.layer((g) => {
      ellipse(g, 0.12, 0.63, 0.84, 0.71, '#cbd6da');
      ellipse(g, -0.16, 0.71, 0.80, 0.65, snow);
      ellipse(g, 0.01, 1.63, 0.63, 0.54, '#d5dfe0');
      ellipse(g, -0.11, 1.67, 0.54, 0.48, snow);
    }, snow, { depth: 0.67, rim: 0.43 });
    P.layer((g) => {
      g.fillStyle = scarf;
      g.fillRect(-0.66, 1.10, 1.31, 0.22);
      fill(g, [[0.30, 1.30], [0.52, 1.26], [0.63, 0.79], [0.47, 0.73], [0.37, 0.78]], scarf);
      fill(g, [[-0.59, 2.11], [0.51, 2.11], [0.49, 2.23], [0.31, 2.22],
        [0.28, 2.51], [-0.31, 2.54], [-0.40, 2.22], [-0.59, 2.22]], '#57515c');
      band(g, -0.30, 0.30, 2.36, 0.064, 0.062, 6, P2.shade(scarf, 0.11));
    }, scarf, { depth: 0.57, rim: 0.47 });
    if (!face) return;
    P.parts((g, layerInk) => {
      eye(g, -0.214, 1.724, 0.077);
      eye(g, 0.219, 1.724, 0.077);
      ellipse(g, -0.36, 1.50, 0.093, 0.065, layerInk('#e8a8a3', 'print'));
      ellipse(g, 0.33, 1.51, 0.093, 0.064, layerInk('#e8a8a3', 'print'));
      for (const y of [0.47, 0.68, 0.88]) ellipse(g, -0.05, y, 0.069, 0.062, layerInk('#6d5650', 'print'));
    });
  });
}

const carrotShape = [
  [-0.05, 0.04], [0.005, 0.15], [0.091, 0.18], [0.33, 0.095], [0.49, 0.03], [0.43, 0], [0.07, 0.011],
];
const carrotPrint = softPrint('#e69a58', (P) => {
  P.draw((g) => stroke(g, '#b97a4b', 0.032, (p) => {
    p.moveTo(0.13, 0.055); p.lineTo(0.15, 0.13); p.moveTo(0.26, 0.040); p.lineTo(0.27, 0.097);
  }));
});

const signOutline = [
  [-0.20, 0], [0.20, 0], [0.20, 0.93], [0.65, 0.93], [0.70, 1.31], [0.20, 1.31],
  [0.20, 1.45], [0.69, 1.48], [1.06, 1.70], [0.69, 1.91], [0.20, 1.88],
  [0.20, 2.18], [0.0, 2.33], [-0.20, 2.18], [-0.20, 1.87], [-0.85, 1.86],
  [-0.85, 1.45], [-0.20, 1.45], [-0.20, 1.28], [-0.67, 1.29], [-1.05, 1.06],
  [-0.69, 0.86], [-0.20, 0.93],
];
const signPrint = softPrint('#805b46', (P) => {
  P.layer((g) => {
    fill(g, [[-0.86, 1.45], [0.69, 1.48], [1.08, 1.70], [0.69, 1.91], [-0.86, 1.87]], '#9a6d4f');
    fill(g, [[0.70, 0.93], [-0.69, 0.86], [-1.08, 1.06], [-0.67, 1.31], [0.70, 1.31]], '#846356');
    band(g, -0.86, 0.80, 1.77, 0.15, 0.13, 8, snow);
    band(g, -0.76, 0.71, 1.23, 0.13, 0.13, 7, snow);
    band(g, -0.21, 0.21, 2.14, 0.19, 0.068, 4, snow);
  }, '#94704f', { depth: 0.59 });
  P.draw((g) => {
    fill(g, star(0.13, 0.34, 1.60), '#ebca87');
    fill(g, [[-0.43, 1.00], [-0.33, 1.16], [-0.23, 1], [-0.29, 1], [-0.29, 0.95], [-0.37, 0.95], [-0.37, 1]], '#dfd6ba');
    for (const y of [1.04, 1.60]) ellipse(g, -0.035, y, 0.042, 0.037, '#583d34');
  });
});

function decking(P) {
  P.fill('#ad8261');
  P.layer((g) => {
    const { x0, x1, y0, y1, h, w } = P.box;
    for (let x = x0, i = 0; x < x1; x += 0.38, i++) {
      g.fillStyle = ['#b99069', '#c39d74', '#a97c5c'][i % 3];
      g.fillRect(x + 0.026, y0, 0.343, h);
    }
    band(g, x0, x0 + w, y1 - 0.22, 0.25, 0.18, 17, '#eae6df');
    band(g, x0, x0 + w, y0 + 0.18, 0.14, 0.18, 17, '#e8e3dc');
  }, '#b99069', { depth: 0.58, rim: 0.36 });
}

function buildBridge(paper, length, width) {
  const group = new THREE.Group();
  group.name = 'Stone and timber footbridge';
  const run = length * 0.30, span = length - run * 2;
  const rise = Math.min(0.87, length * 0.106), eave = 0.54;
  const toe = Math.min(0.04, rise / 4), rampRise = rise - toe;
  const landing = platform({
    paper, w: span, d: width, h: rise, support: false, thickness: 0.08, seed: 531,
    // A narrow apron rides under the middle of the deck so the channel stays open.
    facePts: rect(span, 0.14, 0, rise - 0.14),
    paints: { face: timberGrain('#89614b'), deck: decking }, print: foldPrint(29),
  });
  put(group, landing, 0, 0, width / 2);
  const ramps = [];
  for (const side of [-1, 1]) {
    const ramp = put(group, cut(paper, rect(Math.hypot(run, rampRise), width, side * Math.hypot(run, rampRise) / 2), decking, {
      pxPerUnit: 28, seed: 636 + side, folds: ['left', 'right'],
    }), side * span / 2, rise, width / 2);
    ramps.push(ramp);
  }
  const left = -length / 2, right = length / 2, edge = span / 2;
  const railShape = [
    [left, 0], [left + 0.38, 0], [-edge + 0.22, rise - 0.16], [edge - 0.22, rise - 0.16],
    [right - 0.38, 0], [right, 0], [right, eave], [edge, rise + eave],
    [-edge, rise + eave], [left, eave],
  ];
  const railPaint = softPrint(taupe, (P) => {
    stonework(P, { base: '#a18b78', size: 0.36 });
    P.layer((g) => {
      timberLines(g, [[left, eave - 0.08, -edge, rise + eave - 0.08, 0.19],
        [-edge, rise + eave - 0.08, edge, rise + eave - 0.08, 0.19],
        [edge, rise + eave - 0.08, right, eave - 0.08, 0.19]], '#7a5b4c');
      for (let i = 0; i < 15; i++) {
        const x = left + length * i / 14, y = rise + eave - Math.max(0, Math.abs(x) - edge) * rise / run;
        ellipse(g, x, y + 0.003, 0.19, 0.07 + (i % 3) * 0.021, snow);
      }
    }, '#7a5b4c', { depth: 0.58 });
  });
  const rail = cut(paper, railShape, railPaint, { pxPerUnit: 29, seed: 545, thickness: 0.10 });
  put(group, rail, 0, 0, width / 2 + 0.045);
  put(group, cut(paper, railShape, railPaint, { materials: rail.material, thickness: 0.10 }), 0, 0, -width / 2 - 0.045);
  const deckTop = 0.04;
  group.userData.walk = {
    frame: group, w: length, d: width, h: rise,
    heightAt: (x, z) => {
      if (Math.abs(x) > length / 2 || Math.abs(z) > width / 2) return null;
      return Math.min(rise, toe + rampRise * (length / 2 - Math.abs(x)) / run) + deckTop;
    },
  };
  group.userData.follow = (p) => {
    const e = THREE.MathUtils.smoothstep(p, 0.12, 0.9);
    landing.userData.follow(p);
    for (const [i, ramp] of ramps.entries()) {
      const side = i * 2 - 1;
      ramp.rotation.set(-Math.PI / 2, 0, -side * Math.atan2(rampRise, run) * e, 'ZYX');
    }
  };
  group.userData.follow(1);
  return group;
}

export function createVillagePropFactories(paper, { glowTargets = [] } = {}) {
  const build = cachedCutter(paper, new Map());

  function makeFir(seed = 1, scale = 1) {
    const r = P2.rng(seed), variant = Math.floor(r() * firColors.length);
    const [w, h] = [[3.45, 5.40], [3.30, 5.80], [3.86, 5.19]][variant];
    const tree = build(`fir/${variant}`, firOutline(w, h, variant), snowBoughs(w, h, { tone: firColors[variant] }), {
      seed: 111 + variant * 50, second: { scale: 0.94 }, pxPerUnit: 30,
    }, true);
    const group = new THREE.Group();
    put(group, tree).scale.setScalar(scale);
    tree.rotation.y = (r() - 0.5) * 0.40;
    followFolds(group, tree);
    return group;
  }

  function makeSnowHill(seed = 1, width = 12, height = 3, tint = '#e3e7ef') {
    return layerHill(seed, width, height, tint, build);
  }

  function makeStreetLamp(seed = 1) {
    const group = new THREE.Group();
    const post = build('street post', streetPost, postPrint, { seed: 818, pxPerUnit: 28 }, true);
    group.add(post);
    const luminaire = build('street lantern', lanternShape, lanternPrint, { seed: 944, pxPerUnit: 36 }, true);
    put(group, luminaire, 0, 2.72);
    luminaire.rotation.y = P2.rng(seed)() * 0.36;
    followFolds(group, post, luminaire);
    setGlowTargets(group, glowTargets);
    return group;
  }

  function makeBridge(length = 8.5, width = 4.6) {
    return buildBridge(paper, length, width);
  }

  function makeFence(seed = 1, length = 4.6) {
    const group = new THREE.Group();
    const rail = build('fence', fenceShape(), fencePrint, { seed: 645, pxPerUnit: 30 });
    put(group, rail).scale.x = length / 4.98;
    rail.rotation.y = (P2.rng(seed)() - 0.5) * 0.14;
    return group;
  }

  function makeSnowman(seed = 1) {
    const group = new THREE.Group(), r = P2.rng(seed);
    const version = Math.floor(r() * 2), scarf = ['#b9474e', '#984758'][version];
    const body = build(`snowman/${version}`, snowmanOutline, snowmanPrint(true, scarf), {
      back: snowmanPrint(false, scarf), thickness: 0.09, pxPerUnit: 36, seed: 717 + version,
      second: { ymax: 1.1, scale: 0.72 },
    }, true);
    // The full carrot fin starts behind the head plate and projects forward.
    const nose = build('snowman carrot', carrotShape, carrotPrint, { seed: 745, pxPerUnit: 38 });
    put(group, body);
    put(group, nose, 0.04, 1.52, 0.068);
    nose.rotation.y = -0.98;
    followFolds(group, body);
    return group;
  }

  function makeBush(seed = 1, scale = 1) {
    const group = new THREE.Group(), version = Math.floor(P2.rng(seed)() * 3);
    const w = 2.7, h = 1.18 + 0.10 * version;
    for (let layer = 0; layer < 2; layer++) {
      const shape = P2.shape.mound(P2.rng(448 + version * 11 + layer * 2), { w: w * (1 - layer * 0.19),
        h: h * (1 - layer * 0.21), lobes: 5, n: 36, depth: 0.16 });
      const color = layer ? '#55765f' : '#496755';
      const paint = softPrint(color, (P) => {
        P.layer((g) => band(g, -w * 0.55, w * 0.55, h * (0.54 - layer * 0.12), h, h * 0.36, 8, snow), snow, { depth: 0.68 });
        P.draw((g) => {
          for (let i = 0; i < 9; i++) {
            const x = (P.r() - 0.5) * w * 0.65, y = (P.r() * 0.31 + 0.16) * h;
            const a = P.r() * 1.4;
            ellipse(g, x - 0.10, y + 0.021, 0.17, 0.08, '#6d8a60', -a);
            ellipse(g, x + 0.10, y + 0.013, 0.17, 0.076, '#426851', a);
            ellipse(g, x, y, 0.063, 0.059, '#b84c55');
            ellipse(g, x - 0.019, y + 0.019, 0.022, 0.019, '#e28e77');
          }
        });
      });
      const card = build(`bush/${version}/${layer}`, shape, paint, { seed: 861 + version * 2 + layer, pxPerUnit: 30 });
      put(group, card, (version - 1) * 0.12 * layer, 0, layer * 0.27);
      card.rotation.y = layer * 0.27;
    }
    group.scale.setScalar(scale);
    return group;
  }

  function makeLogPile(seed = 1) {
    const group = buildLogPile(paper, (_paper, pts, paint, opts) => build(
      pts === logPileShape ? 'prop logs' : 'prop logs snow', pts, paint, { seed: 985, ...opts },
    ));
    group.rotation.y = (P2.rng(seed)() - 0.5) * 0.31;
    return group;
  }

  function makeSignpost(seed = 1) {
    const group = new THREE.Group();
    const board = build('signboard', signOutline, signPrint, { seed: 546, pxPerUnit: 33 });
    put(group, board).rotation.y = (P2.rng(seed)() - 0.5) * 0.28;
    const kickstand = build('signboard brace', [[-0.2, 0], [0.14, 0], [0.012, 0.72], [-0.11, 0.73]], timberGrain('#78543f'),
      { seed: 549, pxPerUnit: 27 });
    put(group, kickstand, 0, 0, -0.115).rotation.y = Math.PI / 2;
    return group;
  }

  return { makeFir, makeSnowHill, makeStreetLamp, makeBridge, makeFence, makeSnowman, makeBush, makeLogPile, makeSignpost };
}
