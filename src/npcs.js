import { createAlertSpriteTexture } from './textures.js';

const SUIT_COLORS = [
  0x7f1d1d, // bordó
  0x1e3a8a, // azul noche
  0x065f46, // esmeralda
  0xb45309, // mostaza
  0x581c87, // ciruela
  0x374151  // gris carbón
];

const SKIN_TONES = [0xf5d0b5, 0xe8b490, 0xc6865c, 0x8d5524, 0xf2c6a0, 0xd89c78];
const HAIR_COLORS = [0x1f1916, 0x4b2e1b, 0x9a6b32, 0x7c2d12, 0xd1d5db, 0x27272a];

const GUARD_SUIT = 0x172554;
const GUARD_CAP = 0x0f172a;
const CAUGHT_TINT = 0x64748b;

const MAX_CHARS = 32;

export function createNpcRenderer(THREE, { scene, gradientMap } = {}) {
  const group = new THREE.Group();
  group.name = 'DisimulaNpcGroup';
  if (scene) scene.add(group);

  const matBody = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const matHead = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const matLimb = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const matHair = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const matEye = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const matCup = new THREE.MeshToonMaterial({ color: 0xfef08a, gradientMap });
  const matAccent = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });

  const torsoGeo = new THREE.CapsuleGeometry(0.21, 0.52, 4, 10);
  const headGeo = new THREE.SphereGeometry(0.165, 12, 10);
  const limbGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8);
  const hairGeo = new THREE.CylinderGeometry(0.175, 0.17, 0.11, 10);
  const eyeGeo = new THREE.SphereGeometry(0.022, 6, 6);
  const cupGeo = new THREE.CylinderGeometry(0.045, 0.018, 0.13, 8);
  const accentGeo = new THREE.BoxGeometry(0.16, 0.045, 0.12); // Guard visor / guest bow-tie

  const torsoMesh = new THREE.InstancedMesh(torsoGeo, matBody, MAX_CHARS);
  const headMesh = new THREE.InstancedMesh(headGeo, matHead, MAX_CHARS);
  const limbMesh = new THREE.InstancedMesh(limbGeo, matLimb, MAX_CHARS * 4);
  const hairMesh = new THREE.InstancedMesh(hairGeo, matHair, MAX_CHARS);
  const eyeMesh = new THREE.InstancedMesh(eyeGeo, matEye, MAX_CHARS * 2);
  const cupMesh = new THREE.InstancedMesh(cupGeo, matCup, MAX_CHARS);
  const accentMesh = new THREE.InstancedMesh(accentGeo, matAccent, MAX_CHARS);

  torsoMesh.castShadow = true;
  headMesh.castShadow = true;
  torsoMesh.frustumCulled = false;
  headMesh.frustumCulled = false;
  limbMesh.frustumCulled = false;
  hairMesh.frustumCulled = false;
  eyeMesh.frustumCulled = false;
  cupMesh.frustumCulled = false;
  accentMesh.frustumCulled = false;

  torsoMesh.userData.isNpcPickMesh = true;
  headMesh.userData.isNpcPickMesh = true;

  group.add(torsoMesh, headMesh, limbMesh, hairMesh, eyeMesh, cupMesh, accentMesh);

  // Guard vision cones (distinct Y heights + polygonOffset + depthWrite: false -> ZERO z-fighting!)
  const coneGeo = new THREE.CircleGeometry(8.5, 28, -0.56, 1.12);
  coneGeo.rotateX(-Math.PI / 2);
  coneGeo.rotateY(-Math.PI / 2);
  const guardCones = [0, 1].map((idx) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -(3 + idx),
      polygonOffsetUnits: -(3 + idx)
    });
    const mesh = new THREE.Mesh(coneGeo, mat);
    mesh.position.y = 0.052 + idx * 0.012;
    mesh.renderOrder = 4 + idx;
    mesh.visible = false;
    group.add(mesh);
    return { mesh, mat, baseY: 0.052 + idx * 0.012 };
  });

  // Guard alert & caught sprites
  const texQuestion = createAlertSpriteTexture(THREE, '?', '#eab308');
  const texAlert = createAlertSpriteTexture(THREE, '!', '#ef4444');
  const texCaught = createAlertSpriteTexture(THREE, '✕', '#ef4444');

  const guardSprites = [0, 1].map(() => {
    const mat = new THREE.SpriteMaterial({ map: texQuestion, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.45, 0.45, 1);
    sprite.visible = false;
    group.add(sprite);
    return { sprite, mat };
  });

  const caughtBadgeMat = new THREE.SpriteMaterial({ map: texCaught, transparent: true, depthWrite: false });
  const caughtSprites = [];

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const instanceIds = [];
  const interpState = new Map();
  let colorsInitialized = false;

  function smoothChar(id, targetX, targetZ, targetYaw, dt) {
    const prev = interpState.get(id);
    if (!prev || Math.hypot(targetX - prev.x, targetZ - prev.z) > 3.5) {
      const next = { x: targetX, z: targetZ, yaw: targetYaw };
      interpState.set(id, next);
      return next;
    }
    const alpha = Math.min(1, (dt || 0.016) * 16);
    prev.x += (targetX - prev.x) * alpha;
    prev.z += (targetZ - prev.z) * alpha;
    let diff = targetYaw - prev.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    prev.yaw += diff * alpha;
    return prev;
  }

  function placeLimb(idx, px, py, pz, yaw, rx, rz, colorHex) {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, yaw, 0);
    dummy.rotateX(rx);
    dummy.rotateZ(rz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    limbMesh.setMatrixAt(idx, dummy.matrix);
    colorTmp.setHex(colorHex);
    limbMesh.setColorAt(idx, colorTmp);
  }

  function update(snapshot, timeSec = 0, { localPlayerId = null, dt = 0.016 } = {}) {
    if (!snapshot) return;
    const npcs = snapshot.npcs || [];
    const guards = snapshot.guards || [];
    const remotePlayers = (snapshot.players || []).filter((p) => p && p.id !== localPlayerId);
    const total = Math.min(MAX_CHARS, npcs.length + guards.length + remotePlayers.length);

    instanceIds.length = total;
    torsoMesh.count = total;
    headMesh.count = total;
    limbMesh.count = total * 4;
    hairMesh.count = total;
    eyeMesh.count = total * 2;
    cupMesh.count = total;
    accentMesh.count = total;

    if (!colorsInitialized) {
      colorsInitialized = true;
      for (let i = 0; i < MAX_CHARS; i++) {
        torsoMesh.setColorAt(i, colorTmp.setHex(0xffffff));
        headMesh.setColorAt(i, colorTmp.setHex(0xf5d0b5));
        hairMesh.setColorAt(i, colorTmp.setHex(0x1f1916));
        accentMesh.setColorAt(i, colorTmp.setHex(0xf4c430));
      }
      for (let i = 0; i < MAX_CHARS * 4; i++) {
        limbMesh.setColorAt(i, colorTmp.setHex(0x1e293b));
      }
    }

    let caughtIdx = 0;
    const combined = [];
    for (let i = 0; i < npcs.length; i++) combined.push({ kind: 'npc', data: npcs[i] });
    for (let i = 0; i < guards.length; i++) combined.push({ kind: 'guard', data: guards[i] });
    for (let i = 0; i < remotePlayers.length; i++) {
      const rp = remotePlayers[i];
      combined.push({ kind: rp.role === 'inspector' ? 'guard' : 'remote_infiltrator', data: rp });
    }

    const useInterp = Boolean(snapshot.isMultiplayer && localPlayerId);

    for (let i = 0; i < total; i++) {
      const entry = combined[i];
      const d = entry.data;
      instanceIds[i] = d.id;

      const isGuard = entry.kind === 'guard';
      const isCaught = Boolean(d.caught);
      const suitHex = isCaught
        ? CAUGHT_TINT
        : isGuard
        ? GUARD_SUIT
        : SUIT_COLORS[(d.variant || 0) % SUIT_COLORS.length];
      const skinHex = SKIN_TONES[(d.index || i) % SKIN_TONES.length];
      const hairHex = isGuard ? GUARD_CAP : HAIR_COLORS[(d.index || i) % HAIR_COLORS.length];

      const pos = useInterp ? smoothChar(d.id, d.x, d.z, d.yaw || 0, dt) : { x: d.x, z: d.z, yaw: d.yaw || 0 };
      const px = pos.x;
      const pz = pos.z;
      const yaw = pos.yaw;

      const walkAmp = d.speed > 0.1 ? Math.min(0.55, d.speed * 0.35) : 0;
      const swing = Math.sin(d.stepPhase || 0) * walkAmp;
      const bob = d.speed > 0.1 ? Math.abs(Math.cos(d.stepPhase || 0)) * 0.035 : 0;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);

      // Torso
      const scaleY = isCaught ? 0.85 : 1.0;
      dummy.position.set(px, (isCaught ? 0.72 : 0.92) + bob, pz);
      dummy.rotation.set(0, yaw, d.offendedTimer > 0 ? Math.sin(timeSec * 14) * 0.12 : 0);
      dummy.scale.set(1, scaleY, 1);
      dummy.updateMatrix();
      torsoMesh.setMatrixAt(i, dummy.matrix);
      torsoMesh.setColorAt(i, colorTmp.setHex(suitHex));

      // Head
      const headYawJitter = d.fidgeting ? Math.sin(timeSec * 8 + i) * 0.45 : 0;
      const headY = (isCaught ? 1.24 : 1.54) + bob;
      const headYaw = yaw + headYawJitter;
      dummy.position.set(px, headY, pz);
      dummy.rotation.set(d.state === 'art' ? -0.1 : 0, headYaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      headMesh.setMatrixAt(i, dummy.matrix);
      headMesh.setColorAt(i, colorTmp.setHex(skinHex));

      // Expressive cartoon eyes (makes character gaze immediately readable!)
      const hSin = Math.sin(headYaw);
      const hCos = Math.cos(headYaw);
      const eyeFwd = 0.15;
      const eyeSide = 0.056;
      for (let e = 0; e < 2; e++) {
        const sgn = e === 0 ? -1 : 1;
        dummy.position.set(
          px + hSin * eyeFwd + hCos * eyeSide * sgn,
          headY + 0.015,
          pz + hCos * eyeFwd - hSin * eyeSide * sgn
        );
        dummy.rotation.set(0, headYaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        eyeMesh.setMatrixAt(i * 2 + e, dummy.matrix);
      }

      // Hair / Guard cap
      dummy.position.set(px, (isCaught ? 1.38 : 1.66) + bob, pz);
      dummy.rotation.set(0, headYaw, 0);
      dummy.scale.set(isGuard ? 1.08 : 1.0, isGuard ? 1.25 : 1.0, isGuard ? 1.15 : 1.0);
      dummy.updateMatrix();
      hairMesh.setMatrixAt(i, dummy.matrix);
      hairMesh.setColorAt(i, colorTmp.setHex(hairHex));

      // Accent: Guard cap visor (front) OR Guest bow-tie at collar
      if (isGuard) {
        dummy.position.set(px + hSin * 0.15, (isCaught ? 1.34 : 1.62) + bob, pz + hCos * 0.15);
        dummy.rotation.set(0, headYaw, 0);
        dummy.scale.set(1.1, 0.7, 1.1);
        dummy.updateMatrix();
        accentMesh.setMatrixAt(i, dummy.matrix);
        accentMesh.setColorAt(i, colorTmp.setHex(0xf4c430));
      } else {
        dummy.position.set(px + sinY * 0.19, (isCaught ? 1.02 : 1.27) + bob, pz + cosY * 0.19);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(0.75, 0.9, 0.35);
        dummy.updateMatrix();
        accentMesh.setMatrixAt(i, dummy.matrix);
        accentMesh.setColorAt(i, colorTmp.setHex(0xf8fafc));
      }

      // Legs & Arms
      const sideX = cosY * 0.11;
      const sideZ = -sinY * 0.11;
      const armSideX = cosY * 0.27;
      const armSideZ = -sinY * 0.27;

      placeLimb(i * 4 + 0, px - sideX, 0.34, pz - sideZ, yaw, swing, 0, 0x1e293b);
      placeLimb(i * 4 + 1, px + sideX, 0.34, pz + sideZ, yaw, -swing, 0, 0x1e293b);

      const raisingGlass = !isGuard && !isCaught && (d.state === 'drink' || d.blending || d.camouflaged);
      const workingHands = !isGuard && !isCaught && (Boolean(d.actingTaskId) || Boolean(d.acting));
      const rightArmRx = raisingGlass
        ? -0.95
        : workingHands
        ? -0.7 + Math.sin(timeSec * 10 + i) * 0.25
        : swing * 0.8;
      const leftArmRx = workingHands
        ? -0.7 - Math.sin(timeSec * 10 + i) * 0.25
        : -swing * 0.8;

      placeLimb(i * 4 + 2, px - armSideX, 0.94 + bob, pz - armSideZ, yaw, leftArmRx, 0.08, suitHex);
      placeLimb(i * 4 + 3, px + armSideX, 0.94 + bob, pz + armSideZ, yaw, rightArmRx, -0.08, suitHex);

      // Champagne flute in right hand when in drink/blending state
      if (raisingGlass) {
        dummy.position.set(
          px + armSideX + sinY * 0.26,
          1.16 + bob,
          pz + armSideZ + cosY * 0.26
        );
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
      }
      dummy.updateMatrix();
      cupMesh.setMatrixAt(i, dummy.matrix);

      if (isCaught) {
        let sp = caughtSprites[caughtIdx];
        if (!sp) {
          sp = new THREE.Sprite(caughtBadgeMat);
          sp.scale.set(0.38, 0.38, 1);
          group.add(sp);
          caughtSprites.push(sp);
        }
        sp.visible = true;
        sp.position.set(px, 1.88, pz);
        caughtIdx++;
      }
    }

    for (let i = caughtIdx; i < caughtSprites.length; i++) {
      caughtSprites[i].visible = false;
    }

    torsoMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    limbMesh.instanceMatrix.needsUpdate = true;
    hairMesh.instanceMatrix.needsUpdate = true;
    eyeMesh.instanceMatrix.needsUpdate = true;
    cupMesh.instanceMatrix.needsUpdate = true;
    accentMesh.instanceMatrix.needsUpdate = true;
    if (torsoMesh.instanceColor) torsoMesh.instanceColor.needsUpdate = true;
    if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
    if (limbMesh.instanceColor) limbMesh.instanceColor.needsUpdate = true;
    if (hairMesh.instanceColor) hairMesh.instanceColor.needsUpdate = true;
    if (accentMesh.instanceColor) accentMesh.instanceColor.needsUpdate = true;

    // Update guard cones & alert sprites
    for (let i = 0; i < guardCones.length; i++) {
      const g = guards[i];
      const cone = guardCones[i];
      const sp = guardSprites[i];
      if (!g) {
        cone.mesh.visible = false;
        sp.sprite.visible = false;
        continue;
      }
      cone.mesh.visible = true;
      cone.mesh.position.set(g.x, cone.baseY, g.z);
      cone.mesh.rotation.y = g.yaw;

      if (g.alertLevel > 0.65) {
        cone.mat.color.setHex(0xef4444);
        cone.mat.opacity = 0.28;
      } else if (g.alertLevel > 0.15) {
        cone.mat.color.setHex(0xfacc15);
        cone.mat.opacity = 0.22;
      } else {
        cone.mat.color.setHex(0x38bdf8);
        cone.mat.opacity = 0.14;
      }

      if (g.alertLevel > 0.12) {
        sp.sprite.visible = true;
        sp.sprite.position.set(g.x, 2.15, g.z);
        sp.mat.map = g.alertLevel > 0.6 ? texAlert : texQuestion;
      } else {
        sp.sprite.visible = false;
      }
    }
  }

  function resolveNpcHit(raycaster, maxDistance = 12) {
    const hits = raycaster.intersectObjects([torsoMesh, headMesh], false);
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.distance > maxDistance) continue;
      const id = instanceIds[h.instanceId];
      if (id && (id.startsWith('npc_') || id.startsWith('p_'))) {
        return { npcId: id, point: h.point, distance: h.distance };
      }
    }
    return null;
  }

  return {
    group,
    update,
    resolveNpcHit,
    dispose() {
      torsoGeo.dispose();
      headGeo.dispose();
      limbGeo.dispose();
      hairGeo.dispose();
      eyeGeo.dispose();
      cupGeo.dispose();
      accentGeo.dispose();
      coneGeo.dispose();
      texQuestion.dispose();
      texAlert.dispose();
      texCaught.dispose();
    }
  };
}
