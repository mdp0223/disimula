import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BLEND_SPOTS,
  EXIT_DOOR,
  GALLERY_BOUNDS,
  OBSTACLES,
  TASK_DEFS
} from './sim/gallery-sim.js';
import {
  createArtworkTexture,
  createGalleryWallTexture,
  createParquetTexture,
  createSkyDomeTexture
} from './textures.js';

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

export function buildGalleryScene(THREE, { gradientMap } = {}) {
  const root = new THREE.Group();
  root.name = 'DisimulaGalleryDefault';

  const parquetTex = createParquetTexture(THREE);
  const wallTex = createGalleryWallTexture(THREE);
  const skyTex = createSkyDomeTexture(THREE);

  const matFloor = new THREE.MeshToonMaterial({ map: parquetTex, gradientMap });
  const matWall = new THREE.MeshToonMaterial({ map: wallTex, gradientMap });
  const matTrim = new THREE.MeshToonMaterial({ color: 0x3b2517, gradientMap });
  const matGold = new THREE.MeshToonMaterial({ color: 0xf4c430, gradientMap });
  const matVelvet = new THREE.MeshToonMaterial({ color: 0x991b1b, gradientMap });
  const matStone = new THREE.MeshToonMaterial({ color: 0xd6d3d1, gradientMap });
  const matCeiling = new THREE.MeshToonMaterial({ color: 0x2a2438, gradientMap });
  const matInk = new THREE.MeshBasicMaterial({ color: 0x16121a });

  const W = GALLERY_BOUNDS.maxX - GALLERY_BOUNDS.minX; // 21
  const D = GALLERY_BOUNDS.maxZ - GALLERY_BOUNDS.minZ; // 17
  const H = 4.5;

  // Sky dome visible through central skylight
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(65, 24, 14),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  skyDome.name = 'GallerySkyDome';
  root.add(skyDome);

  // 1. Floor
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.6, D + 0.6), matFloor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 2. Walls + Partitions (merged)
  const wallGeos = [];
  wallGeos.push(prepareGeo(new THREE.BoxGeometry(W + 0.8, H, 0.4), 0, H / 2, GALLERY_BOUNDS.minZ - 0.2));
  wallGeos.push(prepareGeo(new THREE.BoxGeometry(W + 0.8, H, 0.4), 0, H / 2, GALLERY_BOUNDS.maxZ + 0.2));
  wallGeos.push(prepareGeo(new THREE.BoxGeometry(0.4, H, D + 0.4), GALLERY_BOUNDS.minX - 0.2, H / 2, 0));
  wallGeos.push(prepareGeo(new THREE.BoxGeometry(0.4, H, D + 0.4), GALLERY_BOUNDS.maxX + 0.2, H / 2, 0));

  for (const box of OBSTACLES) {
    if (box.id.startsWith('partition_')) {
      const bw = box.maxX - box.minX;
      const bd = box.maxZ - box.minZ;
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      wallGeos.push(prepareGeo(new THREE.BoxGeometry(bw, 3.1, bd), cx, 1.55, cz));
    }
  }
  const wallsMesh = new THREE.Mesh(mergeList(THREE, wallGeos), matWall);
  wallsMesh.castShadow = true;
  wallsMesh.receiveShadow = true;
  root.add(wallsMesh);

  // 3. Ceiling perimeter with big central skylight
  const ceilGeos = [];
  ceilGeos.push(prepareGeo(new THREE.BoxGeometry(W + 0.8, 0.3, 5.2), 0, H + 0.15, -6.1));
  ceilGeos.push(prepareGeo(new THREE.BoxGeometry(W + 0.8, 0.3, 5.2), 0, H + 0.15, 6.1));
  ceilGeos.push(prepareGeo(new THREE.BoxGeometry(6.5, 0.3, 7.0), -7.4, H + 0.15, 0));
  ceilGeos.push(prepareGeo(new THREE.BoxGeometry(6.5, 0.3, 7.0), 7.4, H + 0.15, 0));
  // Skylight crossbeams
  ceilGeos.push(prepareGeo(new THREE.BoxGeometry(8.5, 0.18, 0.22), 0, H + 0.05, 0));
  ceilGeos.push(prepareGeo(new THREE.BoxGeometry(0.22, 0.18, 7.0), 0, H + 0.05, 0));
  const ceilMesh = new THREE.Mesh(mergeList(THREE, ceilGeos), matCeiling);
  root.add(ceilMesh);

  // 4. Furniture: Pedestal, VIP Bar, Catering Table, Cocktail Tables (merged stone + wood)
  const stoneGeos = [];
  const trimGeos = [];
  const goldGeos = [];

  for (const box of OBSTACLES) {
    const bw = box.maxX - box.minX;
    const bd = box.maxZ - box.minZ;
    const cx = (box.minX + box.maxX) * 0.5;
    const cz = (box.minZ + box.maxZ) * 0.5;
    if (box.id === 'pedestal') {
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.72, 1.05, bd * 0.72), cx, 0.525, cz));
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.86, 0.16, bd * 0.86), cx, 0.08, cz));
      // Velvet rope posts around pedestal
      const corners = [
        [-1.02, -1.02], [1.02, -1.02], [1.02, 1.02], [-1.02, 1.02]
      ];
      for (const [ox, oz] of corners) {
        goldGeos.push(prepareGeo(new THREE.CylinderGeometry(0.035, 0.05, 0.85, 10), cx + ox, 0.425, cz + oz));
      }
    } else if (box.id === 'vip_bar' || box.id === 'catering_table') {
      trimGeos.push(prepareGeo(new THREE.BoxGeometry(bw * 0.9, 0.96, bd * 0.94), cx, 0.48, cz));
      stoneGeos.push(prepareGeo(new THREE.BoxGeometry(bw, 0.08, bd), cx, 0.99, cz));
    } else if (box.id.startsWith('cocktail_')) {
      trimGeos.push(prepareGeo(new THREE.CylinderGeometry(0.06, 0.24, 1.02, 10), cx, 0.51, cz));
      stoneGeos.push(prepareGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), cx, 1.04, cz));
    }
  }

  // Velvet ropes & red carpet runner
  const velvetGeos = [];
  velvetGeos.push(prepareGeo(new THREE.BoxGeometry(2.8, 0.02, 5.2), 0, 0.012, 5.6));
  const ropePos = [
    [0, 0.72, -1.02, 2.04, 0.035, 0.035],
    [0, 0.72, 1.02, 2.04, 0.035, 0.035],
    [-1.02, 0.72, 0, 0.035, 0.035, 2.04],
    [1.02, 0.72, 0, 0.035, 0.035, 2.04]
  ];
  for (const [rx, ry, rz, rw, rh, rd] of ropePos) {
    velvetGeos.push(prepareGeo(new THREE.BoxGeometry(rw, rh, rd), rx, ry, rz));
  }

  const stoneMesh = new THREE.Mesh(mergeList(THREE, stoneGeos), matStone);
  stoneMesh.castShadow = true;
  stoneMesh.receiveShadow = true;
  root.add(stoneMesh);

  const trimMesh = new THREE.Mesh(mergeList(THREE, trimGeos), matTrim);
  trimMesh.castShadow = true;
  trimMesh.receiveShadow = true;
  root.add(trimMesh);

  // Paintings (6 framed artworks: slot 0 is the main north wall painting!)
  const paintingSpecs = [
    { x: 0, y: 2.2, z: GALLERY_BOUNDS.minZ + 0.06, ry: 0, w: 2.3, h: 1.75 }, // 0: main task
    { x: -6.8, y: 2.15, z: GALLERY_BOUNDS.minZ + 0.06, ry: 0, w: 1.8, h: 1.45 },
    { x: 6.8, y: 2.15, z: GALLERY_BOUNDS.minZ + 0.06, ry: 0, w: 1.8, h: 1.45 },
    { x: -4.55, y: 1.9, z: -2.8, ry: Math.PI / 2, w: 1.5, h: 1.25 },
    { x: 4.55, y: 1.9, z: -2.8, ry: -Math.PI / 2, w: 1.5, h: 1.25 },
    { x: GALLERY_BOUNDS.minX + 0.06, y: 2.15, z: -3.2, ry: Math.PI / 2, w: 1.8, h: 1.45 }
  ];

  const mainArtNormalTex = createArtworkTexture(THREE, 0, false);
  const mainArtSabotagedTex = createArtworkTexture(THREE, 0, true);
  let mainPaintingMat = null;

  paintingSpecs.forEach((p, idx) => {
    // Frame into goldGeos
    const frameW = p.w + 0.16;
    const frameH = p.h + 0.16;
    goldGeos.push(prepareGeo(new THREE.BoxGeometry(frameW, frameH, 0.07), p.x, p.y, p.z, p.ry));

    const tex = idx === 0 ? mainArtNormalTex : createArtworkTexture(THREE, idx, false);
    const mat = new THREE.MeshToonMaterial({ map: tex, gradientMap });
    if (idx === 0) mainPaintingMat = mat;

    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), mat);
    const offset = 0.045;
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

  const velvetMesh = new THREE.Mesh(mergeList(THREE, velvetGeos), matVelvet);
  velvetMesh.receiveShadow = true;
  root.add(velvetMesh);

  // Interactive Props for the 4 tasks
  // Task 1: Golden VIP key on VIP bar (x: 8.85, y: 1.12, z: -1.7)
  const keyGroup = new THREE.Group();
  keyGroup.position.set(8.85, 1.12, -1.7);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 14), matGold);
  keyRing.rotation.x = Math.PI / 2;
  const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), matGold);
  keyShaft.position.x = 0.2;
  keyGroup.add(keyRing, keyShaft);
  root.add(keyGroup);

  // Task 2: Champagne fountain on catering table (x: -8.9, y: 1.04, z: 1.5)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-8.9, 1.04, 1.5);
  const fountainMat = new THREE.MeshToonMaterial({ color: 0xfde68a, gradientMap });
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.14, 14), matStone);
  tier1.position.y = 0.07;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.45, 12), matGold);
  tier2.position.y = 0.34;
  const fountainLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 14), fountainMat);
  fountainLiquid.position.y = 0.15;
  fountainGroup.add(tier1, tier2, fountainLiquid);
  root.add(fountainGroup);

  // Task 3: Central sculpture -> Rubber ducky when sabotaged!
  const sculptureOriginal = new THREE.Group();
  sculptureOriginal.position.set(0, 1.05, 0);
  const scBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12), matInk);
  scBase.position.y = 0.07;
  const scBody = new THREE.Mesh(new THREE.TorusKnotGeometry(0.26, 0.08, 42, 8), matGold);
  scBody.position.y = 0.48;
  sculptureOriginal.add(scBase, scBody);
  root.add(sculptureOriginal);

  const duckGroup = new THREE.Group();
  duckGroup.position.set(0, 1.05, 0);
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

  // Exit door on south wall (x: 0, z: 8.48)
  const exitDoorMat = new THREE.MeshToonMaterial({ color: 0x5c2424, gradientMap });
  const exitSignMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.7, 0.12), exitDoorMat);
  exitDoor.position.set(EXIT_DOOR.x, 1.35, GALLERY_BOUNDS.maxZ - 0.02);
  const exitSign = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.14), exitSignMat);
  exitSign.position.set(EXIT_DOOR.x, 3.05, GALLERY_BOUNDS.maxZ - 0.04);
  root.add(exitDoor, exitSign);

  // Diegetic floor markers (2 InstancedMeshes = 2 draw calls!)
  const ringGeo = new THREE.RingGeometry(0.55, 0.68, 24);
  ringGeo.rotateX(-Math.PI / 2);

  const blendRingMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide
  });
  const blendRings = new THREE.InstancedMesh(ringGeo, blendRingMat, BLEND_SPOTS.length);
  const dummy = new THREE.Object3D();
  BLEND_SPOTS.forEach((spot, i) => {
    dummy.position.set(spot.x, 0.025, spot.z);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    blendRings.setMatrixAt(i, dummy.matrix);
  });
  blendRings.instanceMatrix.needsUpdate = true;
  root.add(blendRings);

  const taskRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  const taskRings = new THREE.InstancedMesh(ringGeo, taskRingMat, TASK_DEFS.length);
  const taskColorDone = new THREE.Color(0x22c55e);
  const taskColorTodo = new THREE.Color(0x38bdf8);
  TASK_DEFS.forEach((task, i) => {
    dummy.position.set(task.x, 0.028, task.z);
    dummy.scale.setScalar(task.id === 'sculpture' ? 2.1 : 1.2);
    dummy.updateMatrix();
    taskRings.setMatrixAt(i, dummy.matrix);
    taskRings.setColorAt(i, taskColorTodo);
  });
  taskRings.instanceMatrix.needsUpdate = true;
  if (taskRings.instanceColor) taskRings.instanceColor.needsUpdate = true;
  root.add(taskRings);

  // Floating 3D progress ring above active task
  const progBg = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.38, 28),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  const progFillMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
  let progFillGeo = new THREE.RingGeometry(0.29, 0.37, 28, 1, Math.PI / 2, 0.01);
  const progFill = new THREE.Mesh(progFillGeo, progFillMat);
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

    // Gentle rotation on un-stolen key & sculpture
    keyGroup.rotation.y = timeSec * 1.4;
    sculptureOriginal.rotation.y = timeSec * 0.45;
    duckGroup.rotation.y = Math.sin(timeSec * 1.5) * 0.25;

    let activeTask = null;
    for (let i = 0; i < snapshot.tasks.length; i++) {
      const t = snapshot.tasks[i];
      if (t.progress > 0 && !t.done && viewer?.activeTaskId === t.id) {
        activeTask = t;
      }

      if (doneFlags.get(t.id) !== t.done) {
        doneFlags.set(t.id, t.done);
        taskRings.setColorAt(i, t.done ? taskColorDone : taskColorTodo);
        if (taskRings.instanceColor) taskRings.instanceColor.needsUpdate = true;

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
      exitSignMat.color.setHex(snapshot.exitUnlocked ? 0x22c55e : 0xef4444);
      exitDoorMat.color.setHex(snapshot.exitUnlocked ? 0x166534 : 0x5c2424);
    }

    // Hide task rings for inspectors so they watch guests instead of task hotspots
    taskRings.visible = viewerIsInfiltrator;
    blendRings.visible = viewerIsInfiltrator;

    if (activeTask && camera) {
      progressIndicator.visible = true;
      progressIndicator.position.set(activeTask.x, 1.55, activeTask.z);
      camera.getWorldPosition(tmpCamPos);
      progressIndicator.lookAt(tmpCamPos.x, 1.55, tmpCamPos.z);
      const ratio = Math.max(0.02, Math.min(1, activeTask.progress));
      if (Math.abs(ratio - lastProgressRatio) > 0.015) {
        lastProgressRatio = ratio;
        progFill.geometry.dispose();
        progFill.geometry = new THREE.RingGeometry(0.29, 0.37, 28, 1, Math.PI / 2, -ratio * Math.PI * 2);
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
      wallTex.dispose();
      skyTex.dispose();
      mainArtNormalTex.dispose();
      mainArtSabotagedTex.dispose();
    }
  };
}
