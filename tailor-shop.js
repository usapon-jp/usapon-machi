import * as T from 'three';
import { canWalk, entranceFor, houses } from './layout.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';

// お正月の村のときだけ お正月の装いと 飾りを よむ
const newYear = window.VillageNewYear ? await import('./shogatsu/tailor-room.js') : null;

export const tailorHouse = houses.find(house => house.id === 'tailor');
const entry = entranceFor(tailorHouse);
const halfW = tailorHouse.w / 2;
const halfD = tailorHouse.d / 2;
const height = 2.158 - entry.threshold;
const playerRadius = .19;
const booth = { left: 1.17, front: -.92, opening: 1.73 };
const doorHeight = Math.min(tailorHouse.h * .50, (height - .087 / 2 - .17) / 1.07);
const frontClear = Math.max(.81, entry.doorWidth * .629 + .15);
const windowSpace = halfW - .23 - frontClear;
const windowX = frontClear + windowSpace / 2;
const windowWidth = Math.min(tailorHouse.w * .29, windowSpace - .37);

function streetPoint(distance) {
  return [
    tailorHouse.x + entry.x * entry.c + distance * entry.s,
    tailorHouse.z - entry.x * entry.s + distance * entry.c
  ];
}
const doorFront = streetPoint(entry.start);
export const tailorExit = Array.from({length: 10}, (_, index) => streetPoint(entry.start + .30 + index * .12))
  .find(([x, z]) => canWalk(x, z)) ?? streetPoint(entry.end + .22);

export function nearTailorDoor(x, z) {
  const dx = x - doorFront[0], dz = z - doorFront[1];
  const along = dx * entry.s + dz * entry.c;
  return along >= .09 && along < Math.max(1.45, entry.end - entry.start + .45)
    && Math.abs(dx * entry.c - dz * entry.s) < .83;
}

function arch(Path, x, y, w, h) {
  const path = new Path();
  path.moveTo(x - w / 2, y - h / 2);
  path.lineTo(x + w / 2, y - h / 2);
  path.lineTo(x + w / 2, y + h * .18);
  path.bezierCurveTo(x + w / 2, y + h * .38, x + w * .30, y + h / 2, x, y + h / 2);
  path.bezierCurveTo(x - w * .30, y + h / 2, x - w / 2, y + h * .38, x - w / 2, y + h * .18);
  path.closePath();
  return path;
}

function dyeApron(source, [r, g, b] = [46, 98, 71]) {
  const canvas = document.createElement('canvas');
  canvas.width = source.image.width;
  canvas.height = source.image.height;
  const context = canvas.getContext('2d');
  context.drawImage(source.image, 0, 0);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;
  // Shift the purple cloth to evergreen (or the New Year red) while retaining the cream pockets and brass buttons.
  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2];
    const strength = T.MathUtils.clamp((Math.min(red, blue) - green - 8) / 24, 0, 1);
    const lightness = (red + green + blue) / 3 - 108;
    pixels[i] = T.MathUtils.lerp(red, r + lightness * .72, strength);
    pixels[i + 1] = T.MathUtils.lerp(green, g + lightness * .82, strength);
    pixels[i + 2] = T.MathUtils.lerp(blue, b + lightness * .73, strength);
  }
  context.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.flipY = source.flipY;
  map.colorSpace = source.colorSpace;
  return map;
}

// The apron and scarf use the Halloween variety shop's nine-bone rig.
async function loadShopkeeper(holder) {
  const loader = new GLTFLoader();
  const directory = new URL('./2026/assets/piyo/', import.meta.url);
  const load = async url => (await loader.loadAsync(url.href)).scene;
  const [model, hat, ...clothes] = await Promise.all([
    load(new URL('piyo_base_rig.glb', directory)),
    newYear ? newYear.hairFlower() : load(new URL('./assets/piyo-outfit/santa-hat-fitted.glb', import.meta.url)),
    ...['apron_store', 'scarf_felt', 'star_scarf'].map(name => load(new URL(`${name}.glb`, directory)))
  ]);
  const body = model.getObjectByProperty('isSkinnedMesh', true);
  if (!body) throw new Error('Shopkeeper rig is missing');
  const bones = new Map(body.skeleton.bones.map(bone => [bone.name, bone]));
  for (const garment of clothes) {
    const mesh = garment.getObjectByProperty('isSkinnedMesh', true);
    if (!mesh) throw new Error('Shopkeeper clothing mesh is missing');
    const joints = mesh.skeleton.bones.map(bone => bones.get(bone.name));
    if (joints.some(bone => !bone)) throw new Error('Shopkeeper clothing does not match the rig');
    body.parent.add(mesh);
    mesh.bind(new T.Skeleton(joints, mesh.skeleton.boneInverses), mesh.bindMatrix.clone());
    if (mesh.name === 'scarf_felt') mesh.material.color.setRGB(...(newYear?.SCARF ?? [.70, .030, .035]));
    if (mesh.name === 'apron_store') mesh.material.map = dyeApron(mesh.material.map, newYear?.APRON);
  }
  // Seat the miniature cap on the same side as the shopkeeper's original top hat.
  const cap = new T.Group();
  if (newYear) {
    cap.position.set(.36, .86, .24);
    cap.rotation.set(-.35, .72, -.1);
  } else {
    cap.name = 'Mini Santa cap';
    cap.position.set(.34, .875, .030);
    cap.rotation.z = -.37;
    cap.scale.set(.59, .70, .59);
    hat.position.y = -.83;
  }
  cap.add(hat);
  model.add(cap);
  body.geometry.computeBoundingBox();
  const bounds = body.geometry.boundingBox;
  const center = bounds.getCenter(new T.Vector3());
  const scale = .79 / (bounds.max.y - bounds.min.y);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  model.name = 'Tailor shopkeeper';
  holder.add(model);
  // The cap rides on the head bone so it follows her when she turns to look at Piyo.
  holder.updateMatrixWorld(true);
  body.skeleton.bones.find(bone => bone.name.replace(/^mixamorig:?/, '') === 'Head')?.attach(cap);
  // As in the Halloween village shops (2026/index.html npcTick): keep each bone's rest pose and
  // its parent's world turn, so a turn can be given about the world's axes.
  const rig = {};
  model.traverse(bone => {
    if (!bone.isBone) return;
    const parentTurn = bone.parent.getWorldQuaternion(new T.Quaternion());
    rig[bone.name.replace(/^mixamorig:?/, '')] = {bone, rest: bone.quaternion.clone(), parentTurn, parentTurnInverse: parentTurn.clone().invert()};
  });
  holder.userData.shopkeeper = {rig, look: 0, phase: Math.random() * 6};
}

const lookTurn = new T.Quaternion(), lookPart = new T.Quaternion();
const axisX = new T.Vector3(1, 0, 0), axisY = new T.Vector3(0, 1, 0), axisZ = new T.Vector3(0, 0, 1);
function turnBone(entry, yaw, pitch, roll) {
  if (!entry) return;
  lookTurn.setFromAxisAngle(axisY, yaw);
  lookTurn.multiply(lookPart.setFromAxisAngle(axisX, pitch));
  lookTurn.multiply(lookPart.setFromAxisAngle(axisZ, roll));
  entry.bone.quaternion.copy(entry.parentTurnInverse).multiply(lookTurn).multiply(entry.parentTurn).multiply(entry.rest);
}
// Gentle sway and breathing, and she looks at Piyo (the customer) while Piyo is in the shop.
function shopkeeperTick(holder, piyo, dt, time) {
  const keeper = holder.userData.shopkeeper;
  if (!keeper) return;
  const {rig} = keeper, phase = time * 1.6 + keeper.phase;
  const dx = piyo.x - holder.position.x, dz = piyo.z - holder.position.z;
  const want = T.MathUtils.clamp(Math.atan2(dx, dz) - holder.rotation.y, -.7, .7);
  keeper.look += (T.MathUtils.euclideanModulo(want - keeper.look + Math.PI, Math.PI * 2) - Math.PI) * Math.min(1, dt * 3);
  turnBone(rig.Head, keeper.look, Math.sin(phase * .5) * .04, Math.sin(phase * .7) * .08);
  turnBone(rig.Spine, keeper.look * .25, 0, Math.sin(phase * .5) * .03);
  turnBone(rig.LeftArm, 0, 0, Math.sin(phase) * .06);
  turnBone(rig.RightArm, 0, 0, -Math.sin(phase) * .06);
}

function texture(draw, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function shopTextures() {
  const grain = texture((g, n) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 140; i++) {
      g.fillStyle = i % 3 ? '#69402416' : '#9f6e4835';
      const x = (i * 53) % n, y = (i * 41) % n;
      g.fillRect(x, y, 4 + i % 33, i % 4 ? 1 : 2);
    }
  });
  const plaid = newYear ? texture(newYear.hempLeaf) : texture((g, n) => {
    g.fillStyle = '#963e49';
    g.fillRect(0, 0, n, n);
    for (const [offset, width, color] of [[0, 37, '#56283780'], [44, 9, '#43253482'], [80, 3, '#edb17d90'], [87, 2, '#edb17d90'], [119, 3, '#dd877b']]) {
      g.fillStyle = color;
      g.fillRect(offset, 0, width, n);
      g.fillRect(0, offset, n, width);
    }
  });
  plaid.wrapS = plaid.wrapT = T.RepeatWrapping;
  plaid.repeat.set(4, 7);
  const glass = texture((g, n) => {
    const sky = g.createLinearGradient(0, 0, 0, n);
    sky.addColorStop(0, '#c1d9e8');
    sky.addColorStop(.6, '#f5e7df');
    sky.addColorStop(1, '#ffe5b9');
    g.fillStyle = sky;
    g.fillRect(0, 0, n, n);
    g.fillStyle = '#acbccb80';
    for (const [x, y, w, h] of [[7, 47, 24, 55], [41, 63, 30, 48], [77, 40, 48, 75]]) {
      g.beginPath();
      g.moveTo(x, y + h);
      g.lineTo(x, y + 16);
      g.lineTo(x + w / 2, y);
      g.lineTo(x + w, y + 16);
      g.lineTo(x + w, y + h);
      g.fill();
    }
    g.fillStyle = '#f3f6f9';
    g.beginPath();
    g.ellipse(50, n, 92, 34, 0, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 24; i++) {
      g.beginPath();
      g.arc(i * 43 % n, i * 19 % n, i % 3 ? 1 : 1.5, 0, Math.PI * 2);
      g.fill();
    }
  });
  return {grain, plaid, glass};
}

export function buildTailorShop() {
  const scene = new T.Scene();
  scene.background = new T.Color(0xe9cfae);
  scene.add(new T.HemisphereLight(0xfff1e0, 0xc49787, 1.88));
  const light = new T.DirectionalLight(0xffe5cd, 1.95);
  light.position.set(-2.8, 5.5, 3.6);
  scene.add(light);

  const {grain, plaid, glass} = shopTextures();
  const wood = new T.MeshLambertMaterial({color: 0xa8714b, map: grain});
  const darkWood = new T.MeshLambertMaterial({color: 0x704730, map: grain});
  const trim = new T.MeshLambertMaterial({color: 0xb98558, map: grain});
  const plasterMap = texture((g, n) => {
    g.fillStyle = '#f4e6d4';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 2 ? '#a7764407' : '#fffcf119';
      g.beginPath();
      g.ellipse((i * 53) % n, (i * i * 37) % n, 1 + i % 8, 1 + i % 4, i, 0, Math.PI * 2);
      g.fill();
    }
  });
  const plaster = new T.MeshLambertMaterial({color: 0xf4d8b9, map: plasterMap, side: T.DoubleSide});
  plasterMap.wrapS = plasterMap.wrapT = T.RepeatWrapping;
  const palette = new Map();
  function material(color) {
    if (!palette.has(color)) palette.set(color, new T.MeshLambertMaterial({color}));
    return palette.get(color);
  }
  const cube = new T.BoxGeometry();
  const sphere = new T.SphereGeometry(.5, 16, 10);
  const cylinder = new T.CylinderGeometry(.5, .5, 1, 20);
  function shape(parent, geometry, surface, x, y, z, w = 1, h = 1, d = 1) {
    const mesh = new T.Mesh(geometry, surface.isMaterial ? surface : material(surface));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const box = (parent, ...args) => shape(parent, cube, ...args);
  const ball = (parent, ...args) => shape(parent, sphere, ...args);
  const disc = (parent, ...args) => shape(parent, cylinder, ...args);
  const shade = new T.MeshBasicMaterial({
    map:texture((g,n)=>{
      const gradient=g.createRadialGradient(n/2,n/2,n*.035,n/2,n/2,n*.49);
      gradient.addColorStop(0,'#55333268');
      gradient.addColorStop(.50,'#55333226');
      gradient.addColorStop(1,'#55333200');
      g.fillStyle=gradient;
      g.fillRect(0,0,n,n);
    }),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  });
  const plane = new T.PlaneGeometry();
  const softShadow=(x,z,w,d)=>{
    const shadow=shape(scene,plane,shade,x,.006,z,w,d);
    shadow.rotation.x=-Math.PI/2;
  };
  const walls = [];
  const obstacles = [];
  function stopAt(x, z, w, d) {
    obstacles.push({x, z, w, d});
  }

  // The winter façade's local dimensions, including the offset of each side window.
  function wall(x, z, length, yaw, windows, withDoor = false) {
    const parent = new T.Group();
    parent.position.set(x, 0, z);
    parent.rotation.y = yaw;
    scene.add(parent);
    walls.push(parent);
    const outline = new T.Shape().moveTo(-length / 2, -.10);
    outline.lineTo(length / 2, -.10).lineTo(length / 2, height).lineTo(-length / 2, height).closePath();
    const door = {x: entry.x, y: doorHeight / 2, w: entry.doorWidth, h: doorHeight};
    const openings = withDoor ? [...windows, door] : windows;
    for (const {x, y, w, h} of openings) outline.holes.push(arch(T.Path, x, y, w, h));
    shape(parent, new T.ExtrudeGeometry(outline, {depth: .10, bevelEnabled: false}), plaster, 0, 0, -.07);
    box(parent, darkWood, 0, height - .035, 0, length + .04, .105, .132);
    for (const side of [-1, 1]) {
      box(parent, darkWood, side * (length / 2 - .035), height / 2, 0, .105, height, .14);
      const run = withDoor ? (length - door.w - .10) / 2 : length / 2;
      box(parent, darkWood, side * (length / 2 - run / 2), .067, -.061, run, .12, .075);
    }

    const innerGlass = new T.MeshBasicMaterial({map: glass, color: 0xffefd9, side: T.DoubleSide});
    const doorMat = new T.MeshLambertMaterial({map: plaid, side: T.DoubleSide});
    for (const aperture of openings) {
      const {x, y, w, h} = aperture;
      const isDoor = aperture === door;
      const molding = arch(T.Shape, 0, 0, w + .14, h + .12);
      molding.holes.push(arch(T.Path, 0, 0, w - .015, h - .013));
      shape(parent, new T.ExtrudeGeometry(molding, {depth: .085, bevelEnabled: false}), trim, x, y, -.078);
      // Shape UVs are local units. Normalize to the whole pane before applying the glass.
      const plane = new T.ShapeGeometry(arch(T.Shape, 0, 0, w, h));
      const uv = plane.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + .5, uv.getY(i) / h + .5);
      shape(parent, plane, isDoor ? doorMat : innerGlass, x, y, -.045);
      if (isDoor) {
        ball(parent, 0xd4a769, x - w * .32, y - .07, -.115, .07, .07, .06);
      } else {
        box(parent, darkWood, x, y, -.068, .036, h, .047);
        box(parent, trim, x, y, -.068, w, .035, .047);
        box(parent, trim, x, y - h / 2 - .065, -.073, w + .20, .074, .24);
      }
    }
  }
  wall(0, halfD, tailorHouse.w, 0, [
    {x: -windowX, y: 1.47 - entry.threshold, w: windowWidth, h: 1.24},
    {x: windowX, y: 1.46 - entry.threshold, w: windowWidth * .87, h: 1.20}
  ], true);
  wall(-halfW, 0, tailorHouse.d, -Math.PI / 2, [
    {x: tailorHouse.d * .15, y: 1.39 - entry.threshold, w: .92, h: 1}
  ]);
  wall(halfW, 0, tailorHouse.d, Math.PI / 2, [
    {x: tailorHouse.d * .12, y: 1.37 - entry.threshold, w: .87, h: .99}
  ]);
  wall(0, -halfD, tailorHouse.w, Math.PI, []);

  box(scene, darkWood, 0, -.15, 0, tailorHouse.w + .10, .21, tailorHouse.d + .10);
  const floorColors = [0xc28c60, 0xba8258, 0xbb895e, 0xce9a6d, 0xc29063].map(color =>
    new T.MeshLambertMaterial({color, map: grain}));
  const rows = 16, rowWidth = tailorHouse.w / rows;
  for (let row = 0; row < rows; row++) {
    const x = -halfW + (row + .5) * rowWidth;
    const seams = [-halfD, -1.05 + (row % 3) * .28, .12 + (row % 4) * .18, halfD];
    for (let p = 0; p < seams.length - 1; p++) {
      const a = seams[p], b = seams[p + 1];
      box(scene, floorColors[(row * 3 + p) % floorColors.length], x, -.026, (a + b) / 2, rowWidth - .008, .052, b - a - .009);
    }
  }
  softShadow(-1.86,.48,1.21,1.40);
  softShadow(-1.35,.78,.67,.61);
  softShadow(-.66,-1.57,2.18,.72);
  softShadow(.62,-1.51,.67,.63);
  softShadow(1.17,.69,.72,1.37);
  softShadow(1.53,.15,1.08,.62);
  softShadow(1.86,.66,.62,.55);
  const rug = texture((g, n) => {
    const tones = ['#d5b28c', '#b87778', '#e2c29d', '#a9686c', '#d3a982'];
    for (let i = 0; i < 37; i++) {
      g.strokeStyle = tones[Math.min(4, Math.floor(i / 4))];
      g.lineWidth = 3.4;
      g.beginPath();
      g.arc(n / 2, n / 2, n / 2 - 1.8 - i * 3.40, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 940; i++) {
      const r = (i * 23 % 124), a = i * 2.4;
      g.fillStyle = i % 2 ? '#fff6df45' : '#85594145';
      g.fillRect(128 + Math.sin(a) * r, 128 + Math.cos(a) * r, 2, 1);
    }
  }, 256);
  const rugMat = new T.MeshLambertMaterial({map: rug});
  disc(scene, rugMat, -.13, .014, .21, 1.63, .027, 1.06);
  box(scene, 0xa86b63, entry.x, .014, 1.63, .83, .028, .34);

  const colors = [0xb67073, 0xe6c7a0, 0x658981, 0xcf9b52, 0x87627d, 0xa25260];
  // Window workbench, rounded stool and hand-operated sewing machine.
  disc(scene, wood, -1.86, .65, .49, .73, .095, 1.09);
  for (const x of [-2.06, -1.66]) for (const z of [.23, .75]) {
    disc(scene, darkWood, x, .32, z, .098, .64, .098);
  }
  stopAt(-1.88, .49, .73, 1.06);
  disc(scene, darkWood, -1.34, .17, .78, .10, .33, .10);
  disc(scene, 0xa65d66, -1.34, .33, .78, .39, .093, .39);
  stopAt(-1.34, .78, .37, .37);
  const iron = 0x362d30, brass = 0xb58b55;
  box(scene, darkWood, -1.91, .719, .44, .38, .040, .55);
  box(scene, iron, -1.91, .75, .44, .30, .032, .46);
  ball(scene, iron, -1.92, .862, .59, .14, .23, .19);
  ball(scene, iron, -1.92, .940, .43, .15, .13, .38);
  ball(scene, iron, -1.92, .879, .29, .11, .14, .10);
  disc(scene, brass, -1.92, .789, .28, .012, .11, .012);
  const handwheel = shape(scene, new T.TorusGeometry(.090, .015, 8, 22), brass, -1.92, .886, .688);
  handwheel.rotation.y = Math.PI;
  box(scene, brass, -1.92, .886, .69, .16, .019, .013);
  box(scene, brass, -1.92, .886, .69, .014, .16, .013);
  disc(scene, colors[0], -1.92, 1.016, .53, .059, .07, .059);
  box(scene, colors[0], -1.71, .711, .28, .16, .014, .26);
  ball(scene, colors[4], -2.05, .746, .14, .082, .048, .082);

  // Back-wall cloth shelves, display dress form and folded fabrics.
  const shelfX = -.66, shelfZ = -1.62;
  box(scene, darkWood, shelfX, .81, -1.795, 1.59, 1.55, .07);
  for (const dx of [-.82, .82]) box(scene, wood, shelfX + dx, .81, shelfZ, .093, 1.64, .39);
  for (const y of [.105, .48, .86, 1.57]) box(scene, wood, shelfX, y, shelfZ, 1.68, .075, .40);
  box(scene, trim, shelfX, 1.61, shelfZ + .02, 1.79, .067, .44);
  stopAt(shelfX, shelfZ, 1.76, .44);
  for (let i = 0; i < 7; i++) {
    const x = shelfX + (i - 3) * .207;
    const fabric = disc(scene, colors[i % colors.length], x, 1.145, shelfZ + .027, .188, .49 + (i % 3) * .04, .27);
    fabric.rotation.z = (i - 3) * .019;
    disc(scene, 0xdcc098, x, 1.398 + (i % 3) * .02, shelfZ + .027, .102, .018, .13);
  }
  for (let i = 0; i < 6; i++) for (let row = 0; row < 2; row++) {
    box(scene, colors[(i + 2 * row) % colors.length], shelfX + (Math.floor(i / 2) - 1) * .435,
      .17 + row * .372 + (i % 2) * .080, shelfZ + .026, .358, .069, .30);
  }
  const hatbox = disc(scene, 0xa76768, -.29, 1.70, -1.59, .33, .13, .28);
  hatbox.rotation.y = .22;
  disc(scene, 0xc98885, -.29, 1.785, -1.59, .36, .048, .31);
  const formX = .62, formZ = -1.52;
  disc(scene, darkWood, formX, .08, formZ, .33, .14, .33);
  disc(scene, wood, formX, .43, formZ, .067, .77, .067);
  ball(scene, 0xdbc097, formX, .82, formZ, .40, .52, .29);
  ball(scene, darkWood, formX, 1.12, formZ, .098, .10, .098);
  const capeShape = new T.CylinderGeometry(.12, .33, .41, 30, 1, true, .57, Math.PI * 2 - 1.14);
  const rose = new T.MeshLambertMaterial({color: 0xab5966, side: T.DoubleSide});
  const cape = shape(scene, capeShape, rose, formX, .867, formZ, 1, 1, .68);
  cape.rotation.y = Math.PI;
  ball(scene, 0xe1b099, formX, .991, formZ + .156, .108, .055, .038);
  stopAt(formX, formZ, .51, .40);

  walls[0].userData = {doorX: entry.x, doorTop: doorHeight + .13};
  newYear?.decorateRoom({scene, walls, halfW, halfD, height, stopAt});

  // The counter's return stops short of the wall. The fitting room opens off the customer aisle beyond it.
  function counter(x, z, w, d) {
    box(scene, wood, x, .318, z, w, .636, d);
    box(scene, trim, x, .654, z, w + .065, .088, d + .065);
    box(scene, darkWood, x, .045, z, w + .029, .082, d + .032);
    stopAt(x, z, w + .065, d + .065);
  }
  counter(1.16, .669, .44, 1.12);
  counter(1.51, .15, .84, .36);
  for (const z of [.39, .70, 1]) {
    box(scene, darkWood, .934, .298, z, .023, .39, .258);
    box(scene, wood, .916, .298, z, .023, .32, .206);
  }
  const cloth = new T.MeshLambertMaterial({map: plaid});
  if (newYear) {
    // a parcel in hemp-leaf paper: the pattern on top only, plain red sides, a white band with a gold cord
    const paper = plaid.clone();
    paper.repeat.set(2, 1.6);
    cloth.map = paper;
    box(scene, 0xa8323a, 1.16, .735, 1.04, .30, .096, .24);
    box(scene, cloth, 1.16, .784, 1.04, .302, .006, .242);
    box(scene, 0xfaf4e8, 1.16, .737, 1.04, .306, .104, .085);
    box(scene, 0xe0ad45, 1.16, .737, 1.04, .310, .110, .016);
  } else box(scene, cloth, 1.16, .736, 1.04, .30, .098, .24);
  for (let i = 0; i < 3; i++) {
    const z = .45 + i * .105;
    disc(scene, colors[i], 1.18, .76, z, .067, .1, .067);
    for (const y of [.712, .811]) disc(scene, trim, 1.18, y, z, .10, .022, .10);
  }
  const tape = shape(scene, new T.TorusGeometry(.081, .012, 8, 32), 0xeac18a, 1.64, .713, .15);
  tape.rotation.x = -Math.PI / 2;

  const staffX = 1.86, staffZ = .66, stepHeight = .49;
  box(scene, trim, staffX, stepHeight - .04, staffZ, .49, .08, .50);
  const legHeight = stepHeight - .08;
  for (const dx of [-.182, .182]) for (const dz of [-.19, .19]) {
    box(scene, darkWood, staffX + dx, legHeight / 2, staffZ + dz, .064, legHeight, .068);
  }
  box(scene, wood, staffX, .17, staffZ, .40, .06, .38);
  const staff = new T.Group();
  staff.position.set(staffX, stepHeight, staffZ);
  staff.rotation.y = -.82; // toward the door and the room, so her face shows from the usual camera
  scene.add(staff);
  const staffFallback = new T.Group();
  staff.add(staffFallback);
  const yellow = 0xf9c759;
  ball(staffFallback, yellow, 0, .34, 0, .55, .56, .47);
  ball(staffFallback, 0xffd76e, 0, .51, .057, .49, .42, .44);
  ball(staffFallback, 0xa8664b, 0, .490, .276, .104, .064, .089);
  for (const side of [-1, 1]) {
    ball(staffFallback, 0x493335, side * .122, .542, .244, .045, .052, .022);
    ball(staffFallback, 0xf59172, side * .156, .47, .226, .072, .040, .026);
    ball(staffFallback, 0xeeae4e, side * .10, .056, .08, .145, .084, .173);
    ball(staffFallback, yellow, side * .25, .307, -.008, .13, .23, .26);
  }
  ball(staffFallback, 0xc28076, 0, .252, .216, .29, .29, .075);
  loadShopkeeper(staff).then(() => staffFallback.removeFromParent()).catch(error => {
    console.warn('Could not load the tailor shopkeeper', error);
  });
  stopAt(staffX, staffZ, .49, .50);

  const partitionZ = (-halfD + booth.front) / 2;
  const partitionD = halfD + booth.front;
  box(scene, plaster, booth.left, .72, partitionZ, .092, 1.44, partitionD);
  box(scene, darkWood, booth.left, 1.46, partitionZ, .112, .092, partitionD + .07);
  box(scene, trim, booth.left, .73, booth.front, .118, 1.53, .112);
  stopAt(booth.left, partitionZ, .118, partitionD);
  const curtain = new T.Group();
  curtain.position.set(booth.opening, 0, booth.front);
  scene.add(curtain);
  const rod = disc(curtain, brass, 0, 1.40, 0, .047, 1.12, .047);
  rod.rotation.z = Math.PI / 2;
  const curtainGroups = [-1, 1].map(side => {
    const folds = new T.Group();
    curtain.add(folds);
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const fold = disc(folds, i % 2 ? 0xa75463 : 0x984450, side * (.031 + .046 * i),
        .732, .017 + Math.sin(i * 1.3) * .019, .074, 1.268 + u * .025, .086);
      fold.rotation.z = side * (.04 - .034 * u);
    }
    return folds;
  });
  disc(scene, darkWood, 1.87, .14, -1.52, .10, .27, .10);
  disc(scene, 0xa65c65, 1.87, .29, -1.52, .34, .084, .34);
  box(scene, darkWood, 1.79, .91, -1.785, .51, .73, .048);
  box(scene, 0xa6bec4, 1.79, .91, -1.753, .432, .64, .032);
  stopAt(1.87, -1.52, .35, .33);
  let curtainOpen = false, privacy = false;

  const lantern = new T.MeshBasicMaterial({color: 0xffc977});
  box(scene, darkWood, .91, 1.61, -1.80, .134, .32, .076);
  box(scene, darkWood, .91, 1.68, -1.69, .045, .044, .19);
  shape(scene, new T.CylinderGeometry(.083,.119,.13,6), darkWood, .91, 1.633, -1.58);
  shape(scene, new T.CylinderGeometry(.102,.076,.166,6), lantern, .91, 1.505, -1.58);
  disc(scene, darkWood, .91, 1.411, -1.58, .173, .044, .173);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    box(scene,darkWood,.91+.083*Math.cos(a),1.50,-1.58+.083*Math.sin(a),.015,.178,.015);
  }
  const glow = new T.PointLight(0xffa95a, 1.1, 2.1);
  glow.position.set(.91,1.51,-1.49);
  scene.add(glow);

  function canMove(x, z) {
    return Math.abs(x) <= halfW - .075 - playerRadius && Math.abs(z) <= halfD - .075 - playerRadius
      && !obstacles.some(o => Math.abs(x - o.x) < o.w / 2 + playerRadius && Math.abs(z - o.z) < o.d / 2 + playerRadius);
  }
  function actionAt(x, z) {
    if (Math.abs(x - entry.x) < .60 && z > 1.11) return 'exit';
    if (x > 1.37 && z < booth.front - .05) return 'fitting';
    if (x > .23 && x < .72 && z > .19 && z < 1.25) return 'staff';
    return null;
  }
  let clock = 0;
  function syncCamera(camera, position, dt) {
    clock += dt;
    shopkeeperTick(staff, position, dt, clock);
    const overview = camera.position.y > 2.55;
    for (const wall of walls) {
      const towardsCamera = (camera.position.x - wall.position.x) * Math.sin(wall.rotation.y)
        + (camera.position.z - wall.position.z) * Math.cos(wall.rotation.y);
      wall.visible = !overview || towardsCamera < .03;
    }
    const inside = position.x > 1.37 && position.z < booth.front - .05;
    if(!inside)privacy=false;
    const distance = Math.hypot(position.x - booth.opening, position.z - booth.front);
    const open = inside || distance < .66;
    curtainOpen = !privacy && (open || (curtainOpen && distance < .83));
    for (const [i, folds] of curtainGroups.entries()) {
      const amount = Math.min(1, dt * 9);
      folds.position.x += ((curtainOpen ? (i === 0 ? -.31 : .31) : 0) - folds.position.x) * amount;
      folds.scale.x += ((curtainOpen ? .48 : 1) - folds.scale.x) * amount;
    }
  }
  return {
    scene, canMove, actionAt, syncCamera,
    cameraClear:(x,y,z)=>Math.abs(x)<halfW-.14&&Math.abs(z)<halfD-.14&&
      (y>1.53||Math.abs(x-booth.left)>.13||z>booth.front)&&
      // not inside the furniture either (tables, shelves, the counter)
      (y>1.3||!obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.08&&Math.abs(z-o.z)<o.d/2+.08)),
    toggleCurtain:()=>{privacy=!privacy;},
    setPrivacy:on=>{privacy=on;},
    curtainLabel:()=>privacy?'カーテンを あける':'カーテンを しめる'
  };
}
