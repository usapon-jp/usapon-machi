// In-game-faithful 3D landmarks & house signature accents for the Usapon Village Pop-up Book.
// Reuses the actual GLB models (gate.glb, castle.glb, fir.glb, lamp.glb, chalk-sign.glb, christmas-broom.glb)
// and recreates Usapon Village's iconic stone arch bridge, spinning waterwheel, hill gate,
// decorated plaza Christmas tree (matching tree-celebration.js), supporting town houses, and
// each postcard house's signature 3D details (matching town.js & house-markers.js).

import * as T from 'three';

const TAU = Math.PI * 2;

function makeGlowHaloTex(hex = '#ffd27a') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff7dc');
  gr.addColorStop(0.35, hex + 'aa');
  gr.addColorStop(1, hex + '00');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

let cachedHaloTex = null;
function haloTex() {
  return (cachedHaloTex ??= makeGlowHaloTex('#ffc468'));
}

// Normalize a loaded GLB so its lowest point sits at y = 0, centered on X/Z, and scaled to targetHeight.
export function normalizeGlb(scene, targetHeight, { tintSnow = false, snowTint = 0xebefe8, snowBias = 0.22, emissiveBoost = 0.24 } = {}) {
  const wrap = new T.Group();
  const clone = scene.clone(true);
  clone.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(clone);
  const size = new T.Vector3();
  const center = new T.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const sc = targetHeight / Math.max(0.01, size.y);
  clone.scale.setScalar(sc);
  clone.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);

  clone.traverse((o) => {
    if (!o.isMesh) return;
    // CRITICAL: Usapon Village GLBs (fir.glb, castle.glb, gate.glb, lamp.glb) rely on computeVertexNormals() just like town.js!
    o.geometry = o.geometry.clone();
    o.geometry.computeVertexNormals();
    o.castShadow = true;
    o.receiveShadow = true;
    const srcMat = Array.isArray(o.material) ? o.material[0] : o.material;
    const map = srcMat?.map || null;
    const baseColor = srcMat?.color ? srcMat.color.clone() : new T.Color(0xffffff);
    if (tintSnow) {
      baseColor.lerp(new T.Color(snowTint), snowBias);
    }
    const mat = new T.MeshLambertMaterial({
      color: baseColor,
      map,
      side: T.DoubleSide,
      emissive: new T.Color(0x695452),
      emissiveMap: map,
      emissiveIntensity: emissiveBoost,
    });
    o.material = mat;
  });
  wrap.add(clone);
  return wrap;
}

// Create a reusable glowing halo sprite that stays hidden by default day and blooms warmly as dusk/night arrives.
export function makeLampGlowSprite(scale = 2.1, glowTargets = []) {
  const mat = new T.SpriteMaterial({
    map: haloTex(),
    color: 0xffd584,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const sp = new T.Sprite(mat);
  sp.visible = false;
  sp.scale.set(scale * 0.65, scale * 0.65, 1);
  sp.userData.setGlow = (v) => {
    const gv = Math.max(0, v);
    sp.visible = gv > 0.015;
    mat.opacity = Math.min(0.95, gv * 0.54);
    const s = scale * (0.65 + Math.min(1.6, gv) * 0.36);
    sp.scale.set(s, s, 1);
  };
  glowTargets.push(sp);
  return sp;
}

// Build a real in-game street lamp (lamp.glb) with warm glowing halo at the top.
export function makeGameStreetLamp(lampGlb, height = 3.5, glowTargets = []) {
  const g = new T.Group();
  const model = normalizeGlb(lampGlb, height);
  g.add(model);
  const halo = makeLampGlowSprite(height * 0.56, glowTargets);
  halo.position.set(0, height * 0.90, 0);
  g.add(halo);
  return g;
}

// Build a real in-game snowy fir tree (fir.glb) with snowy winter shading matching town.js winterFir.
export function makeGameSnowFir(firGlb, height = 5.4, seed = 1) {
  const g = new T.Group();
  const model = normalizeGlb(firGlb, height, { emissiveBoost: 0.28 });
  // Add winter snow dusting on upper-facing branches (exact town.js winterFir logic!)
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying float vUp;\nvarying vec3 vLp;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvUp = normalize(normal).y;\nvLp = position;'
      );
      shader.fragmentShader = 'varying float vUp;\nvarying vec3 vLp;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 sg = vLp.xz * 7.5 + vec2(vLp.y * 1.6, -vLp.y * 2.1);
        float drift = fract(sin(dot(floor(sg), vec2(29.13, 17.93))) * 4827.539);
        float snowCap = smoothstep(0.24, 0.58, vUp + (drift - 0.5) * 0.24) * smoothstep(0.08, 0.24, vLp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb * 1.18, vec3(0.92, 0.94, 0.92), snowCap * 0.85);`
      );
    };
  });
  model.rotation.y = (seed * 1.618) % TAU;
  g.add(model);
  return g;
}

// Build Usapon Village's iconic GRAND CHRISTMAS TREE using the actual fir.glb +
// exact ornaments, 3-turn golden bead garland, spinning star & halo from tree-celebration.js!
export function makeGameGrandChristmasTree(firGlb, height = 11.2, glowTargets = []) {
  const group = new T.Group();
  const width = height * 0.935;

  // Stone octagonal planter base matching plazaTreeBase
  const planter = new T.Mesh(
    new T.CylinderGeometry(width * 0.25, width * 0.28, height * 0.08, 8),
    new T.MeshLambertMaterial({ color: 0xbfb2a0 })
  );
  planter.position.y = height * 0.04;
  planter.castShadow = true;
  planter.receiveShadow = true;
  group.add(planter);

  const snowRim = new T.Mesh(
    new T.CylinderGeometry(width * 0.265, width * 0.26, height * 0.024, 8),
    new T.MeshLambertMaterial({ color: 0xf4f1ea })
  );
  snowRim.position.y = height * 0.084;
  group.add(snowRim);

  // Actual fir.glb shell with winter snow
  const treeModel = makeGameSnowFir(firGlb, height, 42);
  treeModel.position.y = height * 0.05;
  group.add(treeModel);

  // Outline radius function directly from tree-celebration.js
  const outline = (h) => width * Math.max(0.02, 0.262 - 0.27 * (h - 0.2));
  const ballGeo = new T.SphereGeometry(1, 10, 8);
  const ornColors = [0xe24b5b, 0xffd36b, 0xfff3d6, 0x8fc6ff, 0xff9fb6, 0xffc77c];
  const ornMats = ornColors.map((c) => new T.MeshLambertMaterial({
    color: c,
    emissive: new T.Color(c),
    emissiveIntensity: 0.05,
  }));

  for (let i = 0; i < 64; i++) {
    const h = 0.21 + 0.68 * (i + 0.5) / 64;
    const a = i * 2.4;
    const r = outline(h) + height * (0.018 - 0.01 * h);
    const sz = height * (i % 5 === 0 ? 0.021 : 0.0145);
    const m = new T.Mesh(ballGeo, ornMats[i % ornMats.length]);
    m.position.set(Math.sin(a) * r, height * (h + 0.04), Math.cos(a) * r);
    m.scale.setScalar(sz);
    group.add(m);
  }

  // Golden 3-turn bead garland winding up the fir
  const beadMat = new T.MeshBasicMaterial({ color: 0xffe48e });
  for (let i = 0; i < 120; i++) {
    const u = i / 120;
    const h = 0.21 + 0.68 * u;
    const a = u * TAU * 3;
    const r = outline(h) + height * 0.009;
    const m = new T.Mesh(ballGeo, beadMat);
    m.position.set(Math.sin(a) * r, height * (h + 0.04) - height * 0.022 * Math.sin(u * Math.PI * 6) ** 2, Math.cos(a) * r);
    m.scale.setScalar(height * 0.0055);
    group.add(m);
  }

  // Spinning golden 5-pointed star + warm halo at the crown!
  const starPivot = new T.Group();
  starPivot.position.y = height * 1.045;
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const rad = (i % 2 ? 0.42 : 0.96) * (height * 0.092);
    if (i === 0) shape.moveTo(Math.sin(a) * rad, Math.cos(a) * rad);
    else shape.lineTo(Math.sin(a) * rad, Math.cos(a) * rad);
  }
  shape.closePath();
  const starMesh = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 }).translate(0, 0, -0.08),
    new T.MeshBasicMaterial({ color: 0xffe27a })
  );
  starPivot.add(starMesh);
  const starHalo = makeLampGlowSprite(height * 0.42, glowTargets);
  starHalo.userData.glowKind = 'tree';
  starPivot.add(starHalo);
  group.add(starPivot);

  // Boost ornament emissive intensity as night falls and finale shines
  const ornController = new T.Object3D();
  ornController.userData.glowKind = 'tree';
  ornController.userData.setGlow = (v) => {
    const gv = Math.max(0, v);
    for (const m of ornMats) m.emissiveIntensity = 0.05 + gv * 0.72;
  };
  glowTargets.push(ornController);
  group.add(ornController);

  return { group, starPivot };
}

// Shared helper for stone lantern glass panes transitioning from daytime frost to warm amber glow.
function makeLanternGlassController(glassMat, glowTargets) {
  const ctrl = new T.Object3D();
  const dayCol = new T.Color(0xd8d6cc);
  const nightCol = new T.Color(0xffd97d);
  ctrl.userData.setGlow = (v) => {
    const t = Math.min(1, Math.max(0, v));
    glassMat.color.copy(dayCol).lerp(nightCol, t);
  };
  glowTargets.push(ctrl);
  return ctrl;
}

// Build Usapon Village's iconic STONE ARCH BRIDGE (matching town.js bridgeModel: stone arch,
// rolled stone parapets with snow caps, and 4 corner stone piers topped with glowing hex lanterns).
export function makeGameStoneBridge(length = 11.4, width = 4.6, glowTargets = []) {
  const group = new T.Group();
  const halfL = length / 2;
  const halfW = width / 2;
  const stoneMain = new T.MeshLambertMaterial({ color: 0xbba995 });
  const stoneDark = new T.MeshLambertMaterial({ color: 0x998979 });
  const stoneCap = new T.MeshLambertMaterial({ color: 0xc9b8a3 });
  const snowMat = new T.MeshLambertMaterial({ color: 0xf6f3ec });
  const cobbleMat = new T.MeshLambertMaterial({ color: 0xd5be9f });
  const ironMat = new T.MeshLambertMaterial({ color: 0x5c4337 });
  const glassMat = new T.MeshBasicMaterial({ color: 0xd8d6cc });
  group.add(makeLanternGlassController(glassMat, glowTargets));

  // Arched stone deck segments (gentle bridgeHeight curve)
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs, u1 = (i + 1) / segs, um = (u0 + u1) * 0.5;
    const z0 = -halfL + u0 * length, z1 = -halfL + u1 * length, zm = (z0 + z1) * 0.5;
    const y0 = 0.52 * Math.sin(Math.PI * u0);
    const y1 = 0.52 * Math.sin(Math.PI * u1);
    const ym = 0.52 * Math.sin(Math.PI * um);
    const tilt = Math.atan2(y1 - y0, z1 - z0);
    const segLen = Math.hypot(z1 - z0, y1 - y0) + 0.08;
    const deck = new T.Mesh(new T.BoxGeometry(width, 0.34, segLen), cobbleMat);
    deck.position.set(0, ym + 0.14, zm);
    deck.rotation.x = -tilt;
    deck.receiveShadow = true;
    deck.castShadow = true;
    group.add(deck);

    // Left & right low stone parapet walls + snow strip on coping
    for (const side of [-1, 1]) {
      const wall = new T.Mesh(new T.BoxGeometry(0.42, 0.72, segLen), i % 2 ? stoneMain : stoneDark);
      wall.position.set(side * (halfW - 0.14), ym + 0.52, zm);
      wall.rotation.x = -tilt;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      const cap = new T.Mesh(new T.BoxGeometry(0.52, 0.14, segLen), stoneCap);
      cap.position.set(side * (halfW - 0.14), ym + 0.90, zm);
      cap.rotation.x = -tilt;
      group.add(cap);

      const snow = new T.Mesh(new T.BoxGeometry(0.36, 0.08, segLen * 0.9), snowMat);
      snow.position.set(side * (halfW - 0.14), ym + 0.98, zm);
      snow.rotation.x = -tilt;
      group.add(snow);
    }
  }

  // Stone arch spandrel sides underneath the center span
  for (const side of [-1, 1]) {
    const shape = new T.Shape();
    shape.moveTo(-halfL * 0.72, 0);
    shape.lineTo(-halfL * 0.38, 0);
    shape.absarc(0, -0.45, halfL * 0.38, Math.PI, 0, true);
    shape.lineTo(halfL * 0.72, 0);
    shape.lineTo(halfL * 0.72, 0.55);
    shape.quadraticCurveTo(0, 0.95, -halfL * 0.72, 0.55);
    shape.closePath();
    const archGeo = new T.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false });
    archGeo.rotateY(Math.PI / 2);
    const archMesh = new T.Mesh(archGeo, stoneDark);
    archMesh.position.set(side * (halfW - 0.18) - 0.18, 0, 0);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    group.add(archMesh);
  }

  // 4 corner stone piers topped with warm enclosed hexagonal lanterns!
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const px = side * (halfW - 0.08);
      const pz = end * (halfL - 0.42);
      const pier = new T.Mesh(new T.BoxGeometry(0.68, 1.32, 0.68), stoneMain);
      pier.position.set(px, 0.66, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);

      const cap = new T.Mesh(new T.BoxGeometry(0.78, 0.16, 0.78), stoneCap);
      cap.position.set(px, 1.36, pz);
      group.add(cap);

      // Enclosed hexagonal lantern on pier
      const base = new T.Mesh(new T.CylinderGeometry(0.20, 0.24, 0.10, 6), ironMat);
      base.position.set(px, 1.48, pz);
      group.add(base);
      const panes = new T.Mesh(new T.CylinderGeometry(0.20, 0.16, 0.36, 6), glassMat);
      panes.position.set(px, 1.70, pz);
      group.add(panes);
      const roof = new T.Mesh(new T.ConeGeometry(0.28, 0.24, 6), ironMat);
      roof.position.set(px, 1.98, pz);
      group.add(roof);

      const glow = makeLampGlowSprite(1.5, glowTargets);
      glow.position.set(px, 1.72, pz);
      group.add(glow);
    }
  }

  return group;
}

// Build Usapon Village's iconic WATERMILL + SPINNING 12-SPOKE WOODEN WATERWHEEL (matching town.js wheel())!
export function makeGameWatermill(paper, P3, { seed = 11, glowTargets = [] } = {}) {
  const group = new T.Group();
  const { plaster, shingle } = townTextures();
  const plasterMat = new T.MeshLambertMaterial({ color: 0xfff8ee, map: plaster });
  const timberMat = new T.MeshLambertMaterial({ color: 0x6f4d3a });
  const woodLight = new T.MeshLambertMaterial({ color: 0xb88b5d });
  const woodDark = new T.MeshLambertMaterial({ color: 0x8a6142 });
  const stoneMat = new T.MeshLambertMaterial({ color: 0xa89581 });
  const roofMat = new T.MeshLambertMaterial({ color: 0xa45e50, map: shingle });
  const snowMat = new T.MeshLambertMaterial({ color: 0xf5f2ea });
  const greenDoorMat = new T.MeshLambertMaterial({ color: 0x526f64 });
  const winMat = new T.MeshLambertMaterial({
    color: 0xb8b2a8,
    emissive: new T.Color(0xffb84d),
    emissiveIntensity: 0.0,
  });

  // Stone foundation + timber-framed mill cottage
  const base = new T.Mesh(new T.BoxGeometry(5.1, 0.95, 3.8), stoneMat);
  base.position.y = 0.475;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const body = new T.Mesh(new T.BoxGeometry(4.85, 2.75, 3.55), plasterMat);
  body.position.y = 2.30;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Corner timber posts & horizontal mid beam
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new T.Mesh(new T.BoxGeometry(0.18, 2.8, 0.18), timberMat);
      post.position.set(sx * 2.40, 2.30, sz * 1.75);
      group.add(post);
    }
  }
  const beam = new T.Mesh(new T.BoxGeometry(5.0, 0.16, 3.68), timberMat);
  beam.position.y = 2.35;
  group.add(beam);

  // Gabled pitched shingle roof with cozy overhanging snow eaves & ridge cap
  const eaveY = 3.66;
  const roofH = 1.98;
  const halfZ = 2.15;
  const roofLenX = 5.45;
  const gableShape = new T.Shape();
  gableShape.moveTo(-1.78, 0);
  gableShape.lineTo(1.78, 0);
  gableShape.lineTo(0, roofH - 0.08);
  gableShape.closePath();
  const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 4.86, bevelEnabled: false });
  gableGeo.translate(0, 0, -2.43);
  gableGeo.rotateY(Math.PI / 2);
  const gableMesh = new T.Mesh(gableGeo, plasterMat);
  gableMesh.position.y = eaveY;
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  group.add(gableMesh);

  const slopeW = Math.hypot(halfZ, roofH);
  const slopeAng = Math.atan2(roofH, halfZ);
  for (const side of [-1, 1]) {
    const slope = new T.Mesh(new T.BoxGeometry(roofLenX, 0.14, slopeW), roofMat);
    slope.position.set(0, eaveY + roofH * 0.5, side * halfZ * 0.5);
    slope.rotation.x = side * slopeAng;
    slope.castShadow = true;
    slope.receiveShadow = true;
    const eaveSnow = new T.Mesh(new T.BoxGeometry(roofLenX + 0.08, 0.16, 0.52), snowMat);
    eaveSnow.position.set(0, 0.08, side * (slopeW * 0.5 - 0.24));
    slope.add(eaveSnow);
    group.add(slope);
  }
  const ridgeCap = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, roofLenX + 0.08, 6), snowMat);
  ridgeCap.rotation.z = Math.PI / 2;
  ridgeCap.position.y = eaveY + roofH + 0.04;
  group.add(ridgeCap);

  // Door + warm glowing windows
  const door = new T.Mesh(new T.BoxGeometry(0.95, 1.65, 0.14), greenDoorMat);
  door.position.set(-0.85, 1.48, 1.80);
  group.add(door);
  const win1 = new T.Mesh(new T.BoxGeometry(0.92, 0.85, 0.10), winMat);
  win1.position.set(1.05, 1.85, 1.80);
  group.add(win1);
  const win2 = new T.Mesh(new T.BoxGeometry(0.86, 0.80, 0.10), winMat);
  win2.position.set(0.0, 3.02, 1.80);
  group.add(win2);

  // Iconic SPINNING 12-SPOKE WOODEN WATERWHEEL on the riverbank (-Z side of mill)!
  const wheelBase = new T.Group();
  wheelBase.position.set(1.15, 1.38, -2.55);
  group.add(wheelBase);

  // Fixed axle & stone pier support
  const axle = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 1.75, 10), woodLight);
  axle.rotation.x = Math.PI / 2;
  axle.position.z = 0.40;
  wheelBase.add(axle);

  const pier = new T.Mesh(new T.BoxGeometry(0.65, 1.45, 0.55), stoneMat);
  pier.position.set(0, -0.70, -0.58);
  wheelBase.add(pier);

  const wheelPivot = new T.Group();
  wheelBase.add(wheelPivot);

  const rimGeo = new T.TorusGeometry(1.32, 0.11, 6, 24);
  for (const k of [-1, 1]) {
    const rim = new T.Mesh(rimGeo, woodDark);
    rim.position.z = k * 0.24;
    rim.castShadow = true;
    wheelPivot.add(rim);
  }
  const hub = new T.Mesh(new T.CylinderGeometry(0.30, 0.30, 0.65, 10), woodLight);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);

  const spokeGeo = new T.BoxGeometry(0.11, 2.55, 0.15);
  const paddleGeo = new T.BoxGeometry(0.42, 0.11, 0.62);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 6;
    const spoke = new T.Mesh(spokeGeo, i % 2 ? woodLight : woodDark);
    spoke.rotation.z = a;
    spoke.castShadow = true;
    wheelPivot.add(spoke);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const p = new T.Mesh(paddleGeo, woodLight);
    p.position.set(Math.sin(a) * 1.34, Math.cos(a) * 1.34, 0);
    p.rotation.z = -a;
    p.castShadow = true;
    wheelPivot.add(p);
  }

  const ctrl = new T.Object3D();
  ctrl.userData.setGlow = (v) => {
    const gv = Math.max(0, v);
    winMat.emissiveIntensity = gv * 0.95;
    winMat.color.setHex(gv > 0.08 ? 0xffe09a : 0xb8b2a8);
  };
  glowTargets.push(ctrl);
  group.add(ctrl);

  return { group, wheelPivot };
}

// Build Usapon Village's STONE HILL GATE (城門) on the approach to the Castle!
export function makeGameHillGate(glowTargets = []) {
  const g = new T.Group();
  const stoneA = new T.MeshLambertMaterial({ color: 0xb9aa98 });
  const stoneB = new T.MeshLambertMaterial({ color: 0x9e8f7f });
  const snowMat = new T.MeshLambertMaterial({ color: 0xf6f3ec });
  const ironMat = new T.MeshLambertMaterial({ color: 0x5c4337 });
  const glassMat = new T.MeshBasicMaterial({ color: 0xd8d6cc });
  g.add(makeLanternGlassController(glassMat, glowTargets));

  for (const side of [-1, 1]) {
    const pillar = new T.Mesh(new T.BoxGeometry(1.15, 3.6, 1.15), stoneA);
    pillar.position.set(side * 2.25, 1.8, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);

    const cap = new T.Mesh(new T.BoxGeometry(1.38, 0.28, 1.38), stoneB);
    cap.position.set(side * 2.25, 3.68, 0);
    g.add(cap);

    const snow = new T.Mesh(new T.BoxGeometry(1.24, 0.14, 1.24), snowMat);
    snow.position.set(side * 2.25, 3.86, 0);
    g.add(snow);

    // Side wall wing
    const wall = new T.Mesh(new T.BoxGeometry(1.8, 1.9, 0.72), stoneB);
    wall.position.set(side * 3.65, 0.95, 0);
    wall.castShadow = true;
    g.add(wall);

    // Lantern atop each gate pillar
    const panes = new T.Mesh(new T.CylinderGeometry(0.22, 0.18, 0.38, 6), glassMat);
    panes.position.set(side * 2.25, 4.12, 0);
    g.add(panes);
    const roof = new T.Mesh(new T.ConeGeometry(0.32, 0.26, 6), ironMat);
    roof.position.set(side * 2.25, 4.42, 0);
    g.add(roof);
    const halo = makeLampGlowSprite(1.7, glowTargets);
    halo.position.set(side * 2.25, 4.14, 0);
    g.add(halo);
  }

  // Stone arch lintel spanning the gate opening
  const arch = new T.Mesh(new T.BoxGeometry(5.2, 0.72, 1.05), stoneA);
  arch.position.set(0, 3.45, 0);
  arch.castShadow = true;
  g.add(arch);
  const archSnow = new T.Mesh(new T.BoxGeometry(5.1, 0.16, 0.95), snowMat);
  archSnow.position.set(0, 3.86, 0);
  g.add(archSnow);

  return g;
}

// Attach extra unmistakable 3D in-game signature details (from town.js & house-markers.js)
// directly onto the front of each of the 8 postcard houses!
export function attachHouseSignature3D(id, housePiece, glowTargets = []) {
  const g = housePiece.group;
  const frontZ = (housePiece.depth || 4.0) * 0.5 + 0.06;
  const sigGroup = new T.Group();
  const wood = new T.MeshLambertMaterial({ color: 0x7e553c });
  const woodLt = new T.MeshLambertMaterial({ color: 0xb8895c });
  const brass = new T.MeshLambertMaterial({ color: 0xd9ad5b, emissive: new T.Color(0x553b10), emissiveIntensity: 0.18 });
  const snow = new T.MeshLambertMaterial({ color: 0xf6f2ea });

  if (id === 'gift') {
    // くまさんのいるお家: Green-striped awning above the glowing showcase bay window + 3D Teddy Bear & ribboned gift boxes on the sill!
    const showcase = new T.Group();
    showcase.position.set(1.05, 1.28, frontZ + 0.14);

    // Striped green awning above the bear window (exact town.js giftShop colors: 0x41645d & 0x65877a)
    for (let k = 0; k < 7; k++) {
      const stripe = new T.Mesh(
        new T.BoxGeometry(0.29, 0.12, 0.66),
        new T.MeshLambertMaterial({ color: k % 2 === 0 ? 0x41645d : 0x65877a })
      );
      stripe.position.set((k - 3) * 0.29, 1.38, 0.22);
      stripe.rotation.x = 0.34;
      stripe.castShadow = true;
      showcase.add(stripe);
    }
    const awningSnow = new T.Mesh(new T.BoxGeometry(2.02, 0.08, 0.56), snow);
    awningSnow.position.set(0, 1.46, 0.20);
    awningSnow.rotation.x = 0.34;
    showcase.add(awningSnow);

    // Wooden sill ledge + cute 3D Teddy Bear sitting cheerfully right on the window shelf!
    const ledge = new T.Mesh(new T.BoxGeometry(1.96, 0.14, 0.54), wood);
    ledge.position.set(0, -0.34, 0.14);
    ledge.castShadow = true;
    showcase.add(ledge);

    const furMat = new T.MeshLambertMaterial({ color: 0xc28a62 });
    const muzMat = new T.MeshLambertMaterial({ color: 0xf0c198 });
    const eyeMat = new T.MeshLambertMaterial({ color: 0x3a2b28 });
    const bowMat = new T.MeshLambertMaterial({ color: 0xb9484b });
    const bear = new T.Group();
    bear.position.set(0, 0.06, 0.22);
    const belly = new T.Mesh(new T.SphereGeometry(0.24, 12, 10), furMat);
    belly.scale.set(1.0, 0.92, 0.68);
    belly.position.y = -0.14;
    const head = new T.Mesh(new T.SphereGeometry(0.23, 12, 10), furMat);
    head.scale.set(1.04, 0.92, 0.74);
    head.position.y = 0.16;
    const muzzle = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), muzMat);
    muzzle.scale.set(1.1, 0.75, 0.7);
    muzzle.position.set(0, 0.12, 0.14);
    const nose = new T.Mesh(new T.SphereGeometry(0.036, 8, 6), eyeMat);
    nose.position.set(0, 0.14, 0.21);
    const bow = new T.Mesh(new T.BoxGeometry(0.22, 0.08, 0.08), bowMat);
    bow.position.set(0, -0.01, 0.13);
    bear.add(belly, head, muzzle, nose, bow);
    for (const s of [-1, 1]) {
      const ear = new T.Mesh(new T.SphereGeometry(0.085, 8, 8), furMat);
      ear.position.set(s * 0.17, 0.34, 0);
      const eye = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), eyeMat);
      eye.position.set(s * 0.09, 0.20, 0.14);
      const paw = new T.Mesh(new T.SphereGeometry(0.095, 8, 8), furMat);
      paw.position.set(s * 0.18, -0.26, 0.08);
      bear.add(ear, eye, paw);
    }
    showcase.add(bear);

    // Two ribboned gift boxes beside the bear!
    for (const s of [-1, 1]) {
      const box = new T.Mesh(
        new T.BoxGeometry(0.34, 0.28, 0.28),
        new T.MeshLambertMaterial({ color: s > 0 ? 0xb45955 : 0x5c7f75 })
      );
      box.position.set(s * 0.62, -0.14, 0.22);
      const rib = new T.Mesh(new T.BoxGeometry(0.06, 0.30, 0.30), new T.MeshLambertMaterial({ color: 0xf2c97d }));
      rib.position.copy(box.position);
      showcase.add(box, rib);
    }
    sigGroup.add(showcase);
  } else if (id === 'books') {
    // 本屋さん: Striped teal awning + hanging open-book sign + colorful 3D books on the front window sill!
    const shelf = new T.Group();
    shelf.position.set(-1.15, 1.32, frontZ + 0.16);
    const board = new T.Mesh(new T.BoxGeometry(1.75, 0.14, 0.44), wood);
    board.castShadow = true;
    shelf.add(board);
    const bookColors = [0x984b57, 0x5b8379, 0xc68a55, 0x736586, 0xac784c, 0xc45c4c];
    bookColors.forEach((col, j) => {
      const bh = 0.38 + (j % 3) * 0.08;
      const b = new T.Mesh(new T.BoxGeometry(0.18, bh, 0.24), new T.MeshLambertMaterial({ color: col }));
      b.position.set((j - 2.5) * 0.24, 0.07 + bh / 2, 0.04);
      b.rotation.z = (j - 2.5) * 0.04;
      b.castShadow = true;
      shelf.add(b);
    });
    // Hanging open-book signboard above the awning
    const signBracket = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 0.85), wood);
    signBracket.position.set(2.15, 1.45, 0.38);
    shelf.add(signBracket);
    for (const s of [-1, 1]) {
      const page = new T.Mesh(new T.BoxGeometry(0.32, 0.38, 0.06), new T.MeshLambertMaterial({ color: 0xffe4ad }));
      page.position.set(2.15 + s * 0.14, 1.14, 0.72);
      page.rotation.y = s * -0.22;
      shelf.add(page);
    }
    sigGroup.add(shelf);
  } else if (id === 'lanterns') {
    // ランタン屋さん: Wooden display shelf with 3 glowing 3D lanterns + hanging hex lantern sign!
    const shelf = new T.Group();
    shelf.position.set(-1.05, 1.32, frontZ + 0.18);
    const board = new T.Mesh(new T.BoxGeometry(1.80, 0.14, 0.48), wood);
    board.castShadow = true;
    shelf.add(board);
    const iron = new T.MeshLambertMaterial({ color: 0x5c4237 });
    const lColors = [0xdcce83, 0xffbe64, 0xf2b086];
    const lanternDayCols = [0xd8d2c0, 0xe2d4ba, 0xd9cab8];
    const lanternMats = [];
    [-0.54, 0, 0.54].forEach((lx, i) => {
      const sc = i === 1 ? 1.25 : 0.95;
      const bodyMat = new T.MeshBasicMaterial({ color: lanternDayCols[i] });
      lanternMats.push({ mat: bodyMat, day: new T.Color(lanternDayCols[i]), night: new T.Color(lColors[i]) });
      const body = new T.Mesh(new T.CylinderGeometry(0.16 * sc, 0.13 * sc, 0.34 * sc, i === 2 ? 4 : 6), bodyMat);
      body.position.set(lx, 0.07 + 0.20 * sc, 0.05);
      const cap = new T.Mesh(new T.ConeGeometry(0.22 * sc, 0.18 * sc, i === 2 ? 4 : 6), iron);
      cap.position.set(lx, 0.07 + 0.44 * sc, 0.05);
      shelf.add(body, cap);
      const halo = makeLampGlowSprite(1.15 * sc, glowTargets);
      halo.position.set(lx, 0.07 + 0.22 * sc, 0.08);
      shelf.add(halo);
    });
    const lCtrl = new T.Object3D();
    lCtrl.userData.setGlow = (v) => {
      const t = Math.min(1, Math.max(0, v));
      for (const item of lanternMats) item.mat.color.copy(item.day).lerp(item.night, t);
    };
    glowTargets.push(lCtrl);
    shelf.add(lCtrl);
    sigGroup.add(shelf);
  } else if (id === 'firewood') {
    // 軒下に薪のお家: Stacked 3-row 3D split firewood log pile right under the front eave (matching house-markers.js chimney)!
    const pile = new T.Group();
    pile.position.set(-1.45, 0.08, frontZ + 0.24);
    const barkMat = new T.MeshLambertMaterial({ color: 0x6f4b37 });
    const cutMat = new T.MeshLambertMaterial({ color: 0xd3a578 });
    const logGeo = new T.CylinderGeometry(0.14, 0.14, 0.68, 7);
    logGeo.rotateX(Math.PI / 2);
    const endGeo = new T.CircleGeometry(0.12, 7);
    const rack = new T.Mesh(new T.BoxGeometry(1.55, 0.10, 0.72), wood);
    rack.position.y = 0.05;
    pile.add(rack);
    for (let row = 0; row < 3; row++) {
      const count = 5 - row;
      for (let j = 0; j < count; j++) {
        const lx = (j - (count - 1) * 0.5) * 0.285;
        const ly = 0.22 + row * 0.235;
        const log = new T.Mesh(logGeo, barkMat);
        log.position.set(lx, ly, 0);
        log.castShadow = true;
        const end = new T.Mesh(endGeo, cutMat);
        end.position.set(lx, ly, 0.345);
        pile.add(log, end);
      }
    }
    sigGroup.add(pile);
  } else if (id === 'bell') {
    // 真鍮の鐘のお家: Gleaming 3D lathe-turned brass bell hanging on a timber bracket right beside the entrance!
    const bellRig = new T.Group();
    bellRig.position.set(-1.35, 2.38, frontZ + 0.22);
    const arm = new T.Mesh(new T.BoxGeometry(0.14, 0.14, 0.58), wood);
    arm.position.set(0, 0.42, 0.12);
    bellRig.add(arm);

    const swing = new T.Group();
    swing.position.set(0, 0.34, 0.32);
    const bellPts = [
      [0.34, 0], [0.34, 0.06], [0.25, 0.16], [0.22, 0.50], [0.18, 0.62], [0.08, 0.70], [0, 0.71],
    ].map(([r, y]) => new T.Vector2(r, y - 0.71));
    const bellMesh = new T.Mesh(new T.LatheGeometry(bellPts, 16), brass);
    bellMesh.castShadow = true;
    const clapper = new T.Mesh(new T.SphereGeometry(0.08, 8, 8), woodLt);
    clapper.position.y = -0.72;
    swing.add(bellMesh, clapper);
    bellRig.add(swing);
    sigGroup.add(bellRig);
    // Drive both the roof bell and the entrance brass bell!
    const prevBell = housePiece.bellPivot;
    housePiece.bellPivot = {
      rotation: {
        set z(v) {
          swing.rotation.z = v;
          if (prevBell) prevBell.rotation.z = v;
        },
        get z() { return swing.rotation.z; },
      },
    };
  }

  if (sigGroup.children.length > 0) {
    g.add(sigGroup);
    const prevFollow = g.userData.follow;
    g.userData.follow = (p) => {
      prevFollow?.(p);
      const u = Math.max(0, Math.min(1, (p - 0.28) / (0.86 - 0.28)));
      const su = u * u * (3 - 2 * u);
      sigGroup.visible = p > 0.25;
      sigGroup.scale.setScalar(Math.max(0.001, su));
    };
    g.userData.follow(1);
  }
}

// Shared warm hand-painted plaster + shingle textures for supporting town houses & watermill
let cachedTownTex = null;
function townTextures() {
  if (cachedTownTex) return cachedTownTex;
  const mk = (fn) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    fn(c.getContext('2d'), 256);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return tex;
  };
  const plaster = mk((g, n) => {
    g.fillStyle = '#efe2cd';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? 'rgba(155, 118, 92, 0.10)' : 'rgba(255, 246, 230, 0.14)';
      g.beginPath();
      g.arc((i * 73) % n, (i * 119) % n, 18 + (i % 5) * 10, 0, TAU);
      g.fill();
    }
    // Subtle stone plinth base and soft warm timber borders (no stark dark cross grid)
    g.fillStyle = 'rgba(167, 148, 130, 0.55)';
    g.fillRect(0, n * 0.80, n, n * 0.20);
    g.strokeStyle = '#7b5a46';
    g.lineWidth = 6;
    g.strokeRect(3, 3, n - 6, n - 6);
    g.beginPath(); g.moveTo(0, n * 0.78); g.lineTo(n, n * 0.78); g.stroke();
    g.beginPath(); g.moveTo(0, n * 0.10); g.lineTo(n, n * 0.10); g.stroke();
  });
  const shingle = mk((g, n) => {
    g.fillStyle = '#8b4e43';
    g.fillRect(0, 0, n, n);
    const rows = 8, cols = 8, cw = n / cols, ch = n / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + (r % 2) * (cw * 0.5);
        g.fillStyle = (r + c) % 2 ? '#9c5c4e' : '#7f443a';
        g.beginPath();
        g.roundRect(x - cw * 0.4, r * ch + 1, cw * 0.92, ch * 0.96, [2, 2, 10, 10]);
        g.fill();
      }
    }
    // Snowy roof eaves
    g.fillStyle = '#f3efe8';
    g.fillRect(0, n * 0.72, n, n * 0.28);
  });
  cachedTownTex = { plaster, shingle };
  return cachedTownTex;
}

// Lightweight cozy 3D supporting town house (from layout.js) so the whole Usapon Village
// surrounds the 8 hero houses with its real town layout!
export function makeSupportingVillageHouse(h, glowTargets = []) {
  const g = new T.Group();
  const { plaster, shingle } = townTextures();
  const scale = 0.80;
  const w = h.w * scale;
  const d = h.d * scale;
  const wallH = h.h * scale * 0.76;
  const roofH = (h.style === 'tower' ? 2.2 : h.style === 'bakery' ? 1.7 : 1.45) * scale;

  const plasterMat = new T.MeshLambertMaterial({ color: 0xfff8ee, map: plaster });
  const trimMat = new T.MeshLambertMaterial({ color: h.trim || 0x5c7767 });
  const roofPalette = {
    bakery: 0xb2665a,
    shop: 0x9b6d5e,
    tower: 0x7a6a84,
    bay: 0x87707b,
    hip: 0xa26658,
    balcony: 0x9c6858,
    workshop: 0x936b58,
  };
  const roofMat = new T.MeshLambertMaterial({ color: roofPalette[h.style] || 0xa26557, map: shingle });
  const snowMat = new T.MeshLambertMaterial({ color: 0xf4f0e8 });
  const winMat = new T.MeshLambertMaterial({
    color: 0xb8b2a8,
    emissive: new T.Color(0xffb84d),
    emissiveIntensity: 0.0,
  });

  const body = new T.Mesh(new T.BoxGeometry(w, wallH, d), plasterMat);
  body.position.y = wallH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Roof prism + crisp snow ridge cap (exposing textured shingles below!)
  const roofGeo = new T.ConeGeometry(Math.max(w, d) * 0.74, roofH, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new T.Mesh(roofGeo, roofMat);
  roof.scale.set(w / Math.max(w, d) * 1.06, 1, d / Math.max(w, d) * 1.06);
  roof.position.y = wallH + roofH * 0.48;
  roof.castShadow = true;
  g.add(roof);

  const snow = new T.Mesh(roofGeo, snowMat);
  snow.scale.set(w / Math.max(w, d) * 0.72, 0.56, d / Math.max(w, d) * 0.72);
  snow.position.y = wallH + roofH * 0.76;
  g.add(snow);

  // Front door + warm glowing windows
  const door = new T.Mesh(new T.BoxGeometry(0.72, 1.28, 0.12), trimMat);
  door.position.set(0, 0.64, d / 2 + 0.04);
  g.add(door);
  for (const sx of [-1, 1]) {
    const win = new T.Mesh(new T.BoxGeometry(0.62, 0.62, 0.08), winMat);
    win.position.set(sx * w * 0.30, wallH * 0.42, d / 2 + 0.03);
    g.add(win);
    const upWin = new T.Mesh(new T.BoxGeometry(0.54, 0.54, 0.08), winMat);
    upWin.position.set(sx * w * 0.24, wallH * 0.78, d / 2 + 0.03);
    g.add(upWin);
  }

  const ctrl = new T.Object3D();
  ctrl.userData.setGlow = (v) => {
    const gv = Math.max(0, v);
    winMat.emissiveIntensity = gv * 0.95;
    winMat.color.setHex(gv > 0.08 ? 0xffe09a : 0xb8b2a8);
  };
  glowTargets.push(ctrl);
  g.add(ctrl);

  return g;
}
