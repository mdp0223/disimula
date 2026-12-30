import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BLEND_SPOTS,
  EXIT_DOOR,
  GALLERY_BOUNDS,
  OBSTACLES,
  TASK_DEFS
} from './sim/gallery-sim.js';
import {
  createAlertSpriteTexture,
  createArtworkTexture,
  createExitSignTexture,
  createGalleryWallTexture,
  createParquetTexture,
  createPartitionTexture,
  createSkyDomeTexture
} from './textures.js';
import { loadDisimulaModels } from './models.js';

function prepareGeo(geo, x = 0, y = 0, z = 0, rotY = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new g.getAttribute('position').constructor(new Float32Array(count * 2), 2));
  }
  if (rotY) g.rotateY(rotY);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

function mergeList(THREE, list, fallbackGeo) {
  if (!list.length) return fallbackGeo || new THREE.BoxGeometry(0.01, 0.01, 0.01);
  const merged = mergeGeometries(list, false);
  for (let i = 0; i < list.length; i++) list[i].dispose();
  return merged;
}

const TASK_ICON_GLYPHS = {
  painting: '🖼️',
  key: '🔑',
  champagne: '🥂',
  sculpture: '🦆'
};

export function buildGalleryScene(THREE, { gradientMap } = {}) {
  const root = new THREE.Group();
  root.name = 'DisimulaGalleryDefault';

  const parquetTex = createParquetTexture(THREE);
  const wallTexNS = createGalleryWallTexture(THREE, { repeatX: 5 });
  const wallTexEW = createGalleryWallTexture(THREE, { repeatX: 4 });
  const partitionTex = createPartitionTexture(THREE);
  const skyTex = createSkyDomeTexture(THREE);
  const exitClosedTex = createExitSignTexture(THREE, false);
  const exitOpenTex = createExitSignTexture(THREE, true);

  const matFloor = new THREE.MeshToonMaterial({ map: parquetTex, gradientMap });
  const matWallNS = new THREE.MeshToonMaterial({ map: wallTexNS, gradientMap });
  const matWallEW = new THREE.MeshToonMaterial({ map: wallTexEW, gradientMap });
  const matPartition = new THREE.MeshToonMaterial({ map: partitionTex, gradientMap });
  const matTrim = new THREE.MeshToonMaterial({ color: 0x3b2517, gradientMap });
  const matGold = new THREE.MeshToonMaterial({ color: 0xf4c430, gradientMap });
  const matVelvet = new THREE.MeshToonMaterial({ color: 0x991b1b, gradientMap });
  const matStone = new THREE.MeshToonMaterial({ color: 0xe2ddd4, gradientMap });
  const matCeiling = new THREE.MeshToonMaterial({ color: 0x2a2438, gradientMap });
  const matInk = new THREE.MeshBasicMaterial({ color: 0x16121a });
  const matLampGlow = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

  const W = GALLERY_BOUNDS.maxX - GALLERY_BOUNDS.minX; // 21
  const D = GALLERY_BOUNDS.maxZ - GALLERY_BOUNDS.minZ; // 17
  const H = 4.5;

  // Sky dome visible through central skylight (radius 48 -> tight far plane 95)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(48, 24, 14),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
  );
  skyDome.name = 'GallerySkyDome';
  skyDome.renderOrder = -10;
  root.add(skyDome);

  // 1. Floor (sits cleanly at y = 0, no overlapping boxes on y = 0)
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.2, D + 0.2), matFloor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 2. Perimeter Walls (ZERO overlapping corners, NO self-shadow acne)
  // North & South span full width + wall thickness (W + 0.8)
  const wallNSGeos = [
    prepareGeo(new THREE.BoxGeometry(W + 0.8, H, 0.4), 0, H / 2, GALLERY_BOUNDS.minZ - 0.2),
    prepareGeo(new THREE.BoxGeometry(W + 0.8, H, 0.4), 0, H / 2, GALLERY_BOUNDS.maxZ + 0.2)
  ];
  const wallsNS = new THREE.Mesh(mergeList(THREE, wallNSGeos), matWallNS);
  wallsNS.receiveShadow = true;
  root.add(wallsNS);

  // West & East span exact inner depth (D - 0.02) so corners NEVER overlap North/South
  const wallEWGeos = [
    prepareGeo(new THREE.BoxGeometry(0.4, H, D - 0.02), GALLERY_BOUNDS.minX - 0.2, H / 2, 0),
    prepareGeo(new THREE.BoxGeometry(0.4, H, D - 0.02), GALLERY_BOUNDS.maxX + 0.2, H / 2, 0)
  ];
  const wallsEW = new THREE.Mesh(mergeList(THREE, wallEWGeos), matWallEW);
  wallsEW.receiveShadow = true;
  root.add(wallsEW);

  // Interior Display Partitions (distinct museum plum material, raised 0.005 above floor)
  const partGeos = [];
  for (const box of OBSTACLES) {
    if (box.id.startsWith('partition_')) {
      const bw = box.maxX - box.minX;
      const bd = box.maxZ - box.minZ;
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      partGeos.push(prepareGeo(new THREE.BoxGeometry(bw, 3.1, bd), cx, 1.555, cz));
    }
  }
  const partitionsMesh = new THREE.Mesh(mergeList(THREE, partGeos), matPartition);
  partitionsMesh.castShadow = true;
  partitionsMesh.receiveShadow = true;
  root.add(partitionsMesh);

  // 3. Ceiling perimeter with central skylight (ZERO coplanar overlaps!)
  // Ceiling bottom starts at H + 0.01 so it doesn't fight wall top edges at y = H
  const ceilY = H + 0.16;
  const ceilGeos = [
    // North & South full strips: z in [-8.7, -3.52] and [+3.52, +8.7]
    prepareGeo(new THREE.BoxGeometry(W + 0.8, 0.3, 5.18), 0, ceilY, -6.11),
    prepareGeo(new THREE.BoxGeometry(W + 0.8, 0.3, 5.18), 0, ceilY, 6.11),
    // West & East middle strips: exact z in [-3.50, +3.50], x in [-10.9, -4.22] and [+4.22, +10.9]
    prepareGeo(new THREE.BoxGeometry(6.68, 0.3, 7.0), -7.56, ceilY, 0),
    prepareGeo(new THREE.BoxGeometry(6.68, 0.3, 7.0), 7.56, ceilY, 0),
    // Skylight crossbeams: split cleanly around center hub so ZERO coplanar overlap!
    prepareGeo(new THREE.BoxGeometry(8.4, 0.16, 0.2), 0, H + 0.12, 0),
    prepareGeo(new THREE.BoxGeometry(0.2, 0.16, 3.38), 0, H + 0.12, -1.81),
    prepareGeo(new THREE.BoxGeometry(0.2, 0.16, 3.38), 0, H + 0.12, 1.81)
  ];
  const ceilMesh = new THREE.Mesh(mergeList(THREE, ceilGeos), matCeiling);
  root.add(ceilMesh);

  // 4. Furniture, Pilasters, Brass Posts, Lamps & Props (strictly stacked, zero coplanar faces)
  const stoneGeos = [];
  const trimGeos = [];
  const goldGeos = [];
  const lampGeos = [];

  // Decorative architectural pilasters along outer walls (gives depth & illustrated rhythm)
  const pilasterPositions = [
    [-10.38, -8.38], [10.38, -8.38], [-10.38, 8.38], [10.38, 8.38],
    [-3.6, -8.38], [3.6, -8.38], [-3.6, 8.38], [3.6, 8.38],
    [-10.38, -0.5], [-10.38, 4.5], [10.38, -4.5], [10.38, 3.8]
  ];
  for (const [px, pz] of pilasterPositions) {
    trimGeos.push(prepareGeo(new THREE.BoxGeometry(0.24, H - 0.02, 0.24), px, (H - 0.02) / 2 + 0.01, pz));
  }

  for (const box of OBSTACLES) {
    const bw = box.maxX - box.minX;
    const bd = box.maxZ - box.minZ;
    const cx = (box.minX + box.maxX) * 0.5;
    const cz = (box.minZ + box.maxZ) * 0.5;
    if (box.id === 'pedestal') {
      // Stacked cleanly: plinth [0.005..0.165], shaft [0.165..1.00], top cap [1.00..1.06]
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.86, 0.16, bd * 0.86), cx, 0.085, cz));
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.70, 0.835, bd * 0.70), cx, 0.5825, cz));
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.78, 0.06, bd * 0.78), cx, 1.03, cz));
      // Brass velvet rope posts around pedestal
      const corners = [
        [-1.02, -1.02], [1.02, -1.02], [1.02, 1.02], [-1.02, 1.02]
      ];
      for (const [ox, oz] of corners) {
        goldGeos.push(prepareGeo(new THREE.CylinderGeometry(0.035, 0.05, 0.82, 10), cx + ox, 0.415, cz + oz));
        goldGeos.push(prepareGeo(new THREE.SphereGeometry(0.055, 10, 8), cx + ox, 0.86, cz + oz));
      }
    } else if (box.id === 'vip_bar' || box.id === 'catering_table') {
      trimGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.9, 0.94, bd * 0.94), cx, 0.475, cz));
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw, 0.08, bd), cx, 0.985, cz));
    } else if (box.id.startsWith('cocktail_')) {
      trimGeos.push(prepareGeo(new THREE.CylinderGeometry(0.055, 0.24, 0.99, 10), cx, 0.50, cz));
      stoneGeos.push(prepareGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 14), cx, 1.025, cz));
      // Decorative champagne glass resting on each cocktail table
      goldGeos.push(prepareGeo(new THREE.CylinderGeometry(0.038, 0.015, 0.13, 8), cx + 0.14, 1.13, cz - 0.08));
    }
  }

  // Velvet ropes (shortened to 1.94 so they terminate inside brass posts — zero corner overlap!)
  // Red carpet runner raised cleanly at y = 0.008..0.020
  const velvetGeos = [
    prepareGeo(new THREE.BoxGeometry(2.8, 0.012, 5.2), 0, 0.014, 5.6),
    prepareGeo(new THREE.BoxGeometry(1.94, 0.035, 0.035), 0, 0.72, -1.02),
    prepareGeo(new THREE.BoxGeometry(1.94, 0.035, 0.035), 0, 0.72, 1.02),
    prepareGeo(new THREE.BoxGeometry(0.035, 0.035, 1.94), -1.02, 0.72, 0),
    prepareGeo(new THREE.BoxGeometry(0.035, 0.035, 1.94), 1.02, 0.72, 0)
  ];

  const stoneMesh = new THREE.Mesh(mergeList(THREE, stoneGeos), matStone);
  stoneMesh.castShadow = true;
  stoneMesh.receiveShadow = true;
  root.add(stoneMesh);

  const trimMesh = new THREE.Mesh(mergeList(THREE, trimGeos), matTrim);
  trimMesh.castShadow = true;
  trimMesh.receiveShadow = true;
  root.add(trimMesh);

  // Paintings (6 framed artworks — clear 2.5 cm separation between wall, frame, and canvas + polygonOffset!)
  const paintingSpecs = [
    { x: 0, y: 2.25, z: GALLERY_BOUNDS.minZ + 0.06, ry: 0, w: 2.35, h: 1.75 }, // 0: main task
    { x: -6.8, y: 2.2, z: GALLERY_BOUNDS.minZ + 0.06, ry: 0, w: 1.8, h: 1.45 },
    { x: 6.8, y: 2.2, z: GALLERY_BOUNDS.minZ + 0.06, ry: 0, w: 1.8, h: 1.45 },
    { x: -4.54, y: 1.9, z: -2.8, ry: Math.PI / 2, w: 1.5, h: 1.25 },
    { x: 4.54, y: 1.9, z: -2.8, ry: -Math.PI / 2, w: 1.5, h: 1.25 },
    { x: GALLERY_BOUNDS.minX + 0.06, y: 2.2, z: -3.2, ry: Math.PI / 2, w: 1.8, h: 1.45 }
  ];

  const mainArtNormalTex = createArtworkTexture(THREE, 0, false);
  const mainArtSabotagedTex = createArtworkTexture(THREE, 0, true);
  let mainPaintingMat = null;

  paintingSpecs.forEach((p, idx) => {
    const frameW = p.w + 0.18;
    const frameH = p.h + 0.18;
    goldGeos.push(prepareGeo(new THREE.BoxGeometry(frameW, frameH, 0.06), p.x, p.y, p.z, p.ry));

    // Brass picture light bar above each artwork
    const lightOff = 0.16;
    const lx = p.x + Math.sin(p.ry) * lightOff;
    const lz = p.z + Math.cos(p.ry) * lightOff;
    const ly = p.y + frameH * 0.5 + 0.18;
    goldGeos.push(prepareGeo(new THREE.BoxGeometry(0.56, 0.05, 0.08), lx, ly, lz, p.ry));
    lampGeos.push(prepareGeo(new THREE.BoxGeometry(0.46, 0.025, 0.05), lx, ly - 0.038, lz, p.ry));

    const tex = idx === 0 ? mainArtNormalTex : createArtworkTexture(THREE, idx, false);
    const mat = new THREE.MeshToonMaterial({
      map: tex,
      gradientMap,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    if (idx === 0) mainPaintingMat = mat;

    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), mat);
    const offset = 0.055; // 2.5 cm proud of frame front face (frame half-depth = 0.03)
    artPlane.position.set(
      p.x + Math.sin(p.ry) * offset,
      p.y,
      p.z + Math.cos(p.ry) * offset
    );
    artPlane.rotation.y = p.ry;
    root.add(artPlane);
  });

  const goldMesh = new THREE.Mesh(mergeList(THREE, goldGeos), matGold);
  goldMesh.castShadow = true;
  root.add(goldMesh);

  const lampsMesh = new THREE.Mesh(mergeList(THREE, lampGeos), matLampGlow);
  root.add(lampsMesh);

  const velvetMesh = new THREE.Mesh(mergeList(THREE, velvetGeos), matVelvet);
  velvetMesh.receiveShadow = true;
  root.add(velvetMesh);

  // Interactive Props for the 4 tasks
  // Task 1: Golden VIP key on VIP bar (x: 8.85, y: 1.18, z: -1.7)
  const keyGroup = new THREE.Group();
  keyGroup.position.set(8.85, 1.18, -1.7);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 14), matGold);
  keyRing.rotation.x = Math.PI / 2;
  const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), matGold);
  keyShaft.position.x = 0.2;
  keyGroup.add(keyRing, keyShaft);
  root.add(keyGroup);

  // Task 2: Champagne fountain on catering table (x: -8.9, y: 1.03, z: 1.5)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-8.9, 1.03, 1.5);
  const fountainMat = new THREE.MeshToonMaterial({ color: 0xfde68a, gradientMap });
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 14), matStone);
  tier1.position.y = 0.075;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 0.42, 12), matGold);
  tier2.position.y = 0.355;
  const tierTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.08, 12), matStone);
  tierTop.position.y = 0.60;
  const fountainLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 14), fountainMat);
  fountainLiquid.position.y = 0.165;
  fountainGroup.add(tier1, tier2, tierTop, fountainLiquid);
  root.add(fountainGroup);

  // Task 3: Central sculpture -> Rubber ducky when sabotaged!
  const sculptureOriginal = new THREE.Group();
  sculptureOriginal.position.set(0, 1.065, 0);
  const scBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), matInk);
  scBase.position.y = 0.06;
  const scBody = new THREE.Mesh(new THREE.TorusKnotGeometry(0.26, 0.08, 42, 8), matGold);
  scBody.position.y = 0.48;
  sculptureOriginal.add(scBase, scBody);
  root.add(sculptureOriginal);

  const duckGroup = new THREE.Group();
  duckGroup.position.set(0, 1.065, 0);
  duckGroup.visible = false;
  const duckYellow = new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap });
  const duckOrange = new THREE.MeshToonMaterial({ color: 0xf97316, gradientMap });
  const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), duckYellow);
  duckBody.scale.set(1.25, 0.9, 1.0);
  duckBody.position.y = 0.26;
  const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), duckYellow);
  duckHead.position.set(0.2, 0.56, 0);
  const duckBeak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), duckOrange);
  duckBeak.rotation.z = -Math.PI / 2;
  duckBeak.position.set(0.39, 0.54, 0);
  duckGroup.add(duckBody, duckHead, duckBeak);
  root.add(duckGroup);

  // Curated museum GLB exhibits (async upgrade preserving all task logic & obstacle routes)
  const exhibitsGroup = new THREE.Group();
  exhibitsGroup.name = 'MuseumGlbExhibits';
  root.add(exhibitsGroup);

  function addDisplayPedestal(x, z, w = 0.72, h = 0.76, d = 0.72) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.10, 0.08, d + 0.10), matTrim);
    base.position.set(x, 0.04, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.12, d), matStone);
    body.position.set(x, 0.08 + (h - 0.12) * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.04, d + 0.06), matGold);
    cap.position.set(x, h - 0.02, z);
    exhibitsGroup.add(base, body, cap);
    return h;
  }

  loadDisimulaModels(THREE).then((models) => {
    // Central hero sculpture -> real CC0 marble bust!
    const bust = models.spawn('marbleBust', 0.94, 0);
    if (bust) {
      while (sculptureOriginal.children.length) sculptureOriginal.remove(sculptureOriginal.children[0]);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.10, 14), matInk);
      plinth.position.y = 0.05;
      bust.position.y = 0.10;
      sculptureOriginal.add(plinth, bust);
    }

    // Sabotaged central statue -> real CC0 rubber ducky!
    const duck = models.spawn('rubberDuck', 0.62, 0.3);
    if (duck) {
      while (duckGroup.children.length) duckGroup.remove(duckGroup.children[0]);
      duckGroup.add(duck);
    }

    // VIP bar ends (keeps center (8.85, 1.18, -1.7) completely clear for golden key task)
    const horse = models.spawn('horseStatue', 0.44, -Math.PI * 0.5);
    if (horse) { horse.position.set(9.15, 1.025, -3.05); exhibitsGroup.add(horse); }
    const vipBrass = models.spawn('brassVase', 0.52, 0);
    if (vipBrass) { vipBrass.position.set(9.15, 1.025, -0.15); exhibitsGroup.add(vipBrass); }

    // Catering table ends (keeps center (-8.9, 1.03, 1.5) completely clear for champagne fountain)
    const catAntique = models.spawn('antiqueVase', 0.48, 0.6);
    if (catAntique) { catAntique.position.set(-8.95, 1.025, 2.85); exhibitsGroup.add(catAntique); }
    const catBrass = models.spawn('brassVase', 0.52, 1.2);
    if (catBrass) { catBrass.position.set(-8.95, 1.025, 0.05); exhibitsGroup.add(catBrass); }

    // North gallery corners on dedicated museum pedestals (outside guard patrol routes)
    const whale = models.spawn('bronzeWhale', 0.88, 0.65);
    if (whale) {
      const py = addDisplayPedestal(-9.1, -7.2, 0.92, 0.78, 0.92);
      whale.position.set(-9.1, py, -7.2);
      exhibitsGroup.add(whale);
    }
    const shark = models.spawn('bronzeShark', 0.76, -0.65);
    if (shark) {
      const py = addDisplayPedestal(9.1, -7.2, 0.92, 0.78, 0.92);
      shark.position.set(9.1, py, -7.2);
      exhibitsGroup.add(shark);
    }

    // Entry flanking urn pedestals
    for (const [ex, ez, ry] of [[-3.15, 7.85, 0.4], [3.15, 7.85, -0.4]]) {
      const urn = models.spawn('antiqueVase', 0.66, ry);
      if (urn) {
        const py = addDisplayPedestal(ex, ez, 0.58, 0.68, 0.58);
        urn.position.set(ex, py, ez);
        exhibitsGroup.add(urn);
      }
    }

    // Corner potted gallery plants
    for (const [px, pz, ry] of [[-9.7, -7.8, 0.2], [9.7, -7.8, 1.5], [-9.7, 7.65, 2.4], [9.7, 7.65, 0.9]]) {
      const plant = models.spawn('pottedPlant', 1.48, ry);
      if (plant) {
        plant.position.set(px, 0, pz);
        exhibitsGroup.add(plant);
      }
    }
  }).catch((err) => console.warn('[disimula] 3D models fallback active:', err));

  // Exit door on south wall (sits cleanly 0.05 inside wall, raised 0.01 above floor)
  const exitDoorMat = new THREE.MeshToonMaterial({ color: 0x5c2424, gradientMap });
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.68, 0.1), exitDoorMat);
  exitDoor.position.set(EXIT_DOOR.x, 1.35, GALLERY_BOUNDS.maxZ - 0.06);
  const exitSignMat = new THREE.MeshBasicMaterial({ map: exitClosedTex });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.42), exitSignMat);
  exitSign.position.set(EXIT_DOOR.x, 3.05, GALLERY_BOUNDS.maxZ - 0.09);
  exitSign.rotation.y = Math.PI;
  const exitSignBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 0.08), matInk);
  exitSignBox.position.set(EXIT_DOOR.x, 3.05, GALLERY_BOUNDS.maxZ - 0.045);
  root.add(exitDoor, exitSignBox, exitSign);

  // Diegetic floor markers (strictly separated Y heights + depthWrite: false + polygonOffset -> ZERO flickering!)
  const ringGeo = new THREE.RingGeometry(0.55, 0.68, 24);
  ringGeo.rotateX(-Math.PI / 2);

  const blendRingMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const blendRings = new THREE.InstancedMesh(ringGeo, blendRingMat, BLEND_SPOTS.length);
  blendRings.renderOrder = 2;
  const dummy = new THREE.Object3D();
  BLEND_SPOTS.forEach((spot, i) => {
    dummy.position.set(spot.x, 0.032, spot.z);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    blendRings.setMatrixAt(i, dummy.matrix);
  });
  blendRings.instanceMatrix.needsUpdate = true;
  root.add(blendRings);

  const taskRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const taskRings = new THREE.InstancedMesh(ringGeo, taskRingMat, TASK_DEFS.length);
  taskRings.renderOrder = 3;
  const taskColorDone = new THREE.Color(0x22c55e);
  const taskColorTodo = new THREE.Color(0x38bdf8);
  TASK_DEFS.forEach((task, i) => {
    dummy.position.set(task.x, 0.042, task.z);
    dummy.scale.setScalar(task.id === 'sculpture' ? 2.15 : 1.22);
    dummy.updateMatrix();
    taskRings.setMatrixAt(i, dummy.matrix);
    taskRings.setColorAt(i, taskColorTodo);
  });
  taskRings.instanceMatrix.needsUpdate = true;
  if (taskRings.instanceColor) taskRings.instanceColor.needsUpdate = true;
  root.add(taskRings);

  // Floating diegetic task beacon sprites so players immediately spot unfinished objectives
  const taskBeaconSprites = [];
  const taskBeaconTextures = [];
  const taskDoneTex = createAlertSpriteTexture(THREE, '✓', '#16a34a');
  taskBeaconTextures.push(taskDoneTex);

  TASK_DEFS.forEach((task) => {
    const tex = createAlertSpriteTexture(THREE, TASK_ICON_GLYPHS[task.id] || '★', '#0284c7');
    taskBeaconTextures.push(tex);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    const baseY = task.id === 'painting' ? 3.45 : task.id === 'sculpture' ? 2.25 : 1.95;
    sp.position.set(task.x, baseY, task.z);
    sp.scale.set(0.46, 0.46, 1);
    root.add(sp);
    taskBeaconSprites.push({ id: task.id, sprite: sp, mat, todoTex: tex, baseY });
  });

  // Floating 3D progress ring above active task (offset progFill +0.012 in Z -> ZERO z-fighting!)
  const progBg = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.39, 28),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide, transparent: true, opacity: 0.82, depthWrite: false })
  );
  progBg.renderOrder = 20;
  const progFillMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, depthWrite: false });
  const progFillGeo = new THREE.RingGeometry(0.295, 0.375, 28, 1, Math.PI / 2, 0.01);
  const progFill = new THREE.Mesh(progFillGeo, progFillMat);
  progFill.position.z = 0.012;
  progFill.renderOrder = 21;
  const progressIndicator = new THREE.Group();
  progressIndicator.add(progBg, progFill);
  progressIndicator.visible = false;
  root.add(progressIndicator);

  let lastProgressRatio = -1;
  let lastExitUnlocked = false;
  const doneFlags = new Map();
  const tmpCamPos = new THREE.Vector3();

  function syncFromSnapshot(snapshot, camera, timeSec = 0, { localPlayer = null } = {}) {
    if (!snapshot) return;
    const viewer = localPlayer || snapshot.player;
    const viewerIsInfiltrator = viewer ? viewer.role !== 'inspector' : snapshot.mode === 'infiltrator';

    keyGroup.rotation.y = timeSec * 1.4;
    sculptureOriginal.rotation.y = timeSec * 0.45;
    duckGroup.rotation.y = Math.sin(timeSec * 1.5) * 0.25;

    let activeTask = null;
    for (let i = 0; i < snapshot.tasks.length; i++) {
      const t = snapshot.tasks[i];
      if (t.progress > 0 && !t.done && viewer?.activeTaskId === t.id) {
        activeTask = t;
      }

      const beacon = taskBeaconSprites[i];
      if (beacon) {
        beacon.sprite.visible = viewerIsInfiltrator && !t.done;
        beacon.sprite.position.y = beacon.baseY + Math.sin(timeSec * 2.6 + i) * 0.07;
      }

      if (doneFlags.get(t.id) !== t.done) {
        doneFlags.set(t.id, t.done);
        taskRings.setColorAt(i, t.done ? taskColorDone : taskColorTodo);
        if (taskRings.instanceColor) taskRings.instanceColor.needsUpdate = true;

        if (beacon) {
          beacon.mat.map = t.done ? taskDoneTex : beacon.todoTex;
        }

        if (t.id === 'painting' && mainPaintingMat) {
          mainPaintingMat.map = t.done ? mainArtSabotagedTex : mainArtNormalTex;
          mainPaintingMat.needsUpdate = true;
        } else if (t.id === 'key') {
          keyGroup.visible = !t.done;
        } else if (t.id === 'champagne') {
          fountainMat.color.setHex(t.done ? 0x4ade80 : 0xfde68a);
        } else if (t.id === 'sculpture') {
          sculptureOriginal.visible = !t.done;
          duckGroup.visible = t.done;
        }
      }
    }

    if (snapshot.exitUnlocked !== lastExitUnlocked) {
      lastExitUnlocked = snapshot.exitUnlocked;
      exitSignMat.map = snapshot.exitUnlocked ? exitOpenTex : exitClosedTex;
      exitSignMat.needsUpdate = true;
      exitDoorMat.color.setHex(snapshot.exitUnlocked ? 0x166534 : 0x5c2424);
    }

    taskRings.visible = viewerIsInfiltrator;
    blendRings.visible = viewerIsInfiltrator;

    if (activeTask && camera) {
      progressIndicator.visible = true;
      const indY = activeTask.id === 'sculpture' ? 2.18 : activeTask.id === 'painting' ? 2.15 : 1.82;
      const indZ = activeTask.id === 'painting' ? activeTask.z + 0.18 : activeTask.z;
      progressIndicator.position.set(activeTask.x, indY, indZ);
      camera.getWorldPosition(tmpCamPos);
      progressIndicator.lookAt(tmpCamPos.x, indY, tmpCamPos.z);
      const ratio = Math.max(0.02, Math.min(1, activeTask.progress));
      if (Math.abs(ratio - lastProgressRatio) > 0.015) {
        lastProgressRatio = ratio;
        progFill.geometry.dispose();
        progFill.geometry = new THREE.RingGeometry(0.295, 0.375, 28, 1, Math.PI / 2, -ratio * Math.PI * 2);
      }
    } else {
      progressIndicator.visible = false;
    }
  }

  return {
    root,
    syncFromSnapshot,
    dispose() {
      parquetTex.dispose();
      wallTexNS.dispose();
      wallTexEW.dispose();
      partitionTex.dispose();
      skyTex.dispose();
      exitClosedTex.dispose();
      exitOpenTex.dispose();
      mainArtNormalTex.dispose();
      mainArtSabotagedTex.dispose();
      for (const tex of taskBeaconTextures) tex.dispose();
    }
  };
}
