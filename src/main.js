import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './style.css';
import { createToonGradientMap } from './textures.js';
import { buildGalleryScene } from './gallery.js';
import { createNpcRenderer } from './npcs.js';
import { createGameAudio } from './audio.js';
import { createFlatControls } from './controls-flat.js';
import { LocalSimTransport, MultiplayerSession } from './net/transport.js';
import { BLEND_SPOTS, PLAYER_SPAWN, resolveCollision } from './sim/gallery-sim.js';

const canvas = document.getElementById('app-canvas');
const menuOverlay = document.getElementById('menu-overlay');
const endOverlay = document.getElementById('end-overlay');
const flatHud = document.getElementById('flat-hud');

const btnEnterVr = document.getElementById('btn-enter-vr');
const btnPlayFlat = document.getElementById('btn-play-flat');
const resumeBar = document.getElementById('resume-bar');
const btnResume = document.getElementById('btn-resume');
const vrSupportNote = document.getElementById('vr-support-note');
const modeCards = Array.from(document.querySelectorAll('.mode-card'));

// Multiplayer DOM
const mpNameInput = document.getElementById('mp-name');
const mpCodeInput = document.getElementById('mp-code');
const btnMpCreate = document.getElementById('btn-mp-create');
const btnMpJoin = document.getElementById('btn-mp-join');
const mpJoinPanel = document.getElementById('mp-join-panel');
const mpRoomPanel = document.getElementById('mp-room-panel');
const mpRoomCode = document.getElementById('mp-room-code');
const mpChannelBadge = document.getElementById('mp-channel-badge');
const mpPlayerList = document.getElementById('mp-player-list');
const mpRoleTip = document.getElementById('mp-role-tip');
const mpHostActions = document.getElementById('mp-host-actions');
const mpClientActions = document.getElementById('mp-client-actions');
const btnMpStartVr = document.getElementById('btn-mp-start-vr');
const btnMpStartFlat = document.getElementById('btn-mp-start-flat');
const btnMpReadyVr = document.getElementById('btn-mp-ready-vr');
const btnMpCopy = document.getElementById('btn-mp-copy');
const btnMpLeave = document.getElementById('btn-mp-leave');
const mpStatus = document.getElementById('mp-status');

// Flat HUD DOM
const hudModeLabel = document.getElementById('hud-mode-label');
const hudObjective = document.getElementById('hud-objective');
const hudSuspicionWrap = document.getElementById('hud-suspicion-wrap');
const hudSuspicionFill = document.getElementById('hud-suspicion-fill');
const hudSuspicionPct = document.getElementById('hud-suspicion-pct');
const hudBadgesWrap = document.getElementById('hud-badges-wrap');
const hudBadgesVal = document.getElementById('hud-badges-val');
const hudTimer = document.getElementById('hud-timer');
const hudTaskPills = document.getElementById('hud-task-pills');
const hudStatusBadge = document.getElementById('hud-status-badge');
const flatToastEl = document.getElementById('flat-toast');
const crosshairEl = document.getElementById('crosshair');
const contextHint = document.getElementById('context-hint');
const btnFlatMenu = document.getElementById('btn-flat-menu');

const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');
const btnAct = document.getElementById('btn-act');
const btnBlend = document.getElementById('btn-blend');

const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const endStats = document.getElementById('end-stats');
const btnRetry = document.getElementById('btn-retry');
const btnSwitchMode = document.getElementById('btn-switch-mode');
const btnEndMenu = document.getElementById('btn-end-menu');
const endWaitNote = document.getElementById('end-wait-note');

// Renderer setup (Quest 3 + Desktop/Mobile)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x131122);

// IBL reflections exclusively for PBR museum GLBs (MeshToonMaterial walls/NPCs ignore scene.environment)
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.78;
  pmrem.dispose();
} catch {}

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.12, 95);
camera.position.set(0, 1.62, 0);

const playerRig = new THREE.Group();
playerRig.position.set(PLAYER_SPAWN.x, 0, PLAYER_SPAWN.z);
scene.add(playerRig);
playerRig.add(camera);

// Lighting (1 HemisphereLight + 1 DirectionalLight with 1024x1024 shadow map & anti-acne normalBias)
const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x342a4f, 1.25);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
dirLight.position.set(6, 14, 8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.left = -14;
dirLight.shadow.camera.right = 14;
dirLight.shadow.camera.top = 14;
dirLight.shadow.camera.bottom = -14;
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 36;
dirLight.shadow.bias = -0.0003;
dirLight.shadow.normalBias = 0.04;
scene.add(dirLight);

const gradientMap = createToonGradientMap(THREE);
const gallery = buildGalleryScene(THREE, { gradientMap });
scene.add(gallery.root);

const npcRenderer = createNpcRenderer(THREE, { scene, gradientMap });

// VR Champagne glass prop held in right hand while blending
const glassGroup = new THREE.Group();
const glassCup = new THREE.Mesh(
  new THREE.CylinderGeometry(0.042, 0.015, 0.14, 10),
  new THREE.MeshToonMaterial({ color: 0xfef08a, gradientMap })
);
glassCup.position.y = 0.08;
const glassStem = new THREE.Mesh(
  new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6),
  new THREE.MeshToonMaterial({ color: 0xe2e8f0, gradientMap })
);
glassStem.position.y = -0.02;
glassGroup.add(glassCup, glassStem);
glassGroup.visible = false;
scene.add(glassGroup);

// VR Inspector aim laser & reticle (+Z so Object3D.lookAt points forward along ray)
const aimLineGeo = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 6)
]);
const aimLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 });
const aimLine = new THREE.Line(aimLineGeo, aimLineMat);
aimLine.visible = false;
scene.add(aimLine);

const aimReticle = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xfacc15 })
);
aimReticle.visible = false;
scene.add(aimReticle);

// Shared /shared/map-loader.js & /shared/xr-kit.js dynamic runtime imports
let sharedMapApi = null;
let activeSharedMap = null;
let mapOffset = { x: 0, y: 0, z: 0 };

let xrKit = null;
let wristHud = null;
let xrControllers = [];
let leftCtrl = null;
let rightCtrl = null;

const localTransport = new LocalSimTransport();
const mpSession = new MultiplayerSession();

let inMultiplayer = false;
let selectedMode = 'infiltrator';
let vrSupported = false;
let isPlaying = false;
let isPaused = false;
let isFlatMode = false;
let gameAudio = createGameAudio();
let flatToastTimer = 0;
let lastTaskPillsSig = '';
let inspectorHoverHit = null;

let vrPrevTrigger = false;
let vrPrevPinch = false;
let vrPrevCamQuat = new THREE.Quaternion();
let vrHasPrevQuat = false;
let vrPrevRightHandPos = new THREE.Vector3();
let vrHasPrevHandPos = false;
let flatPrevPos = new THREE.Vector3();
let footstepAccum = 0;
let taskTickAccum = 0;
let wasBlendingSound = false;
let endScreenShown = false;

const raycaster = new THREE.Raycaster();
const tmpVecA = new THREE.Vector3();
const tmpVecB = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const tmpDir = new THREE.Vector3();
const downRay = new THREE.Raycaster();
const downDir = new THREE.Vector3(0, -1, 0);

function getActiveTransport() {
  return inMultiplayer ? mpSession : localTransport;
}

function getLocalPlayerId() {
  return inMultiplayer ? mpSession.playerId : 'p_1';
}

function getLocalPlayer(snap) {
  if (!snap) return null;
  const pid = getLocalPlayerId();
  return (snap.players || []).find((p) => p.id === pid) || snap.player || null;
}

function detectDeviceType() {
  if (renderer.xr.isPresenting || /OculusBrowser|Quest|Mobile VR/i.test(navigator.userAgent || '')) {
    return 'quest';
  }
  if (window.matchMedia?.('(pointer: coarse)')?.matches || 'ontouchstart' in window) {
    return 'mobile';
  }
  return 'pc';
}

function getPlayerName() {
  const raw = String(mpNameInput?.value || '').trim().slice(0, 14);
  const name = raw || `Jugador${Math.floor(10 + Math.random() * 89)}`;
  if (mpNameInput && !raw) mpNameInput.value = name;
  try { localStorage.setItem('disimula_name', name); } catch {}
  return name;
}

try {
  const savedName = localStorage.getItem('disimula_name');
  if (savedName && mpNameInput) mpNameInput.value = savedName;
  else if (mpNameInput) mpNameInput.value = `Jugador${Math.floor(10 + Math.random() * 89)}`;
} catch {}

try {
  const qsRoom = new URLSearchParams(location.search).get('room');
  if (qsRoom && mpCodeInput) {
    mpCodeInput.value = qsRoom.trim().toUpperCase().slice(0, 4);
  }
} catch {}

const flatControls = createFlatControls({
  canvas,
  joyZone,
  joyKnob,
  btnAct,
  btnBlend,
  onPrimaryTap: (clientX, clientY, isTap) => {
    if (!isPlaying || !isFlatMode) return;
    const tr = getActiveTransport();
    const snap = tr.getSnapshot();
    const me = getLocalPlayer(snap);
    if (!snap || snap.phase !== 'playing' || me?.caught) return;
    if (me?.role !== 'inspector') return;

    let ndcX = 0;
    let ndcY = 0;
    if (isTap && Number.isFinite(clientX) && Number.isFinite(clientY)) {
      ndcX = (clientX / window.innerWidth) * 2 - 1;
      ndcY = -(clientY / window.innerHeight) * 2 + 1;
    }
    raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
    const hit = npcRenderer.resolveNpcHit(raycaster, 12);
    if (hit) {
      tr.sendAction({ name: 'accuse', npcId: hit.npcId });
    }
  },
  onMenuKey: () => {
    if (isPlaying && isFlatMode) {
      pauseToMenu();
    }
  }
});

function showFlatToast(text, borderColor = '#38bdf8', duration = 2.8) {
  if (!flatToastEl || renderer.xr.isPresenting) return;
  flatToastEl.textContent = text;
  flatToastEl.style.borderColor = borderColor;
  flatToastEl.classList.remove('hidden');
  flatToastTimer = duration;
}

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function getWorldOffsetPos(simX, simZ) {
  return {
    x: mapOffset.x + simX,
    y: mapOffset.y,
    z: mapOffset.z + simZ
  };
}

function beginRoundFromSnapshot(snap, { flat = false } = {}) {
  gameAudio.unlock();
  endScreenShown = false;
  isPlaying = true;
  isPaused = false;
  isFlatMode = flat;
  lastTaskPillsSig = '';
  resumeBar?.classList.add('hidden');
  menuOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');

  const me = getLocalPlayer(snap);
  const sx = me?.x ?? PLAYER_SPAWN.x;
  const sz = me?.z ?? PLAYER_SPAWN.z;
  const syaw = me?.yaw ?? PLAYER_SPAWN.yaw;

  playerRig.position.set(mapOffset.x + sx, mapOffset.y, mapOffset.z + sz);
  playerRig.rotation.set(0, flat ? 0 : syaw - Math.PI, 0);
  flatPrevPos.copy(playerRig.position);

  const myRole = me?.role || snap?.mode || selectedMode;

  if (flat) {
    const flatYaw = syaw - Math.PI;
    camera.position.set(0, 1.62, 0);
    camera.rotation.set(-0.05, flatYaw, 0, 'YXZ');
    flatControls.setYawPitch(flatYaw, -0.05);
    flatControls.setEnabled(true);
    flatHud.classList.remove('hidden');
    if (btnAct) {
      btnAct.innerHTML = myRole === 'inspector' ? '🔍<small>Acusar</small>' : '✋<small>Tarea</small>';
    }
    if (btnBlend) {
      btnBlend.classList.toggle('hidden', myRole === 'inspector');
    }
  } else {
    flatControls.setEnabled(false);
    flatHud.classList.add('hidden');
  }

  gameAudio.startAmbience();
  syncHud(snap);
}

function startSinglePlayerRound({ flat = false } = {}) {
  inMultiplayer = false;
  const snap = localTransport.start({ mode: selectedMode, seed: Date.now() });
  beginRoundFromSnapshot(snap, { flat });
}

function pauseToMenu() {
  if (!isPlaying) {
    stopRoundToMenu();
    return;
  }
  isPaused = true;
  flatControls.setEnabled(false);
  flatHud.classList.add('hidden');
  endOverlay.classList.add('hidden');
  resumeBar?.classList.remove('hidden');
  menuOverlay.classList.remove('hidden');
}

function resumeRound() {
  if (!isPlaying || !isPaused) return;
  isPaused = false;
  resumeBar?.classList.add('hidden');
  menuOverlay.classList.add('hidden');
  if (isFlatMode) {
    flatHud.classList.remove('hidden');
    flatControls.setEnabled(true);
  }
}

function stopRoundToMenu() {
  isPlaying = false;
  isPaused = false;
  flatControls.setEnabled(false);
  flatHud.classList.add('hidden');
  endOverlay.classList.add('hidden');
  resumeBar?.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  gameAudio.stopAmbience();
}

function showEndScreen(snap) {
  if (!snap || endScreenShown) return;
  endScreenShown = true;
  isPlaying = false;
  isPaused = false;
  resumeBar?.classList.add('hidden');
  flatControls.setEnabled(false);
  gameAudio.stopAmbience();

  const me = getLocalPlayer(snap);
  const myRole = me?.role || snap.mode;
  const won = snap.isMultiplayer
    ? (snap.winnerRole ? snap.winnerRole === myRole : snap.phase === 'won')
    : snap.phase === 'won';

  gameAudio.playGameOver(won);

  if (xrKit?.toast && renderer.xr.isPresenting) {
    xrKit.toast.show(
      won ? '🏆 ¡Victoria! Tocá Reiniciar o Menú (palma izq.)' : '🚨 ¡Fin de la ronda! Tocá Menú',
      4.5,
      won ? '#4ade80' : '#f87171'
    );
  }

  if (renderer.xr.isPresenting) {
    setTimeout(() => {
      if (renderer.xr.isPresenting && xrKit?.menu && !xrKit.menu.isOpen) {
        xrKit.menu.open();
      }
    }, 1500);
    return;
  }

  flatHud.classList.add('hidden');
  endOverlay.classList.remove('hidden');

  if (snap.isMultiplayer) {
    if (snap.winnerRole === 'infiltrator') {
      endTitle.textContent = won ? '🏆 ¡Ganaron los Infiltrados!' : '🚨 ¡Escaparon los Infiltrados!';
      endSubtitle.textContent = snap.endReason === 'no_badges'
        ? 'Los inspectores se quedaron sin placas acusando inocentes.'
        : 'Los infiltrados completaron los 4 sabotajes y salieron de la galería.';
    } else if (snap.winnerRole === 'inspector') {
      endTitle.textContent = won ? '🏆 ¡Ganaron los Inspectores!' : '🚨 ¡Atrapados!';
      endSubtitle.textContent = snap.endReason === 'timeout'
        ? 'Se acabó el tiempo antes de que los infiltrados pudieran escapar.'
        : 'Todos los infiltrados fueron descubiertos antes de escapar.';
    } else {
      endTitle.textContent = '⏱️ ¡Se acabó el tiempo!';
      endSubtitle.textContent = 'La vernissage cerró sus puertas.';
    }

    const showHostRetry = mpSession.isHost;
    btnRetry.classList.toggle('hidden', !showHostRetry);
    btnRetry.textContent = '🔄 Revancha (todos)';
    btnSwitchMode.classList.add('hidden');
    btnEndMenu.classList.remove('hidden');
    endWaitNote.classList.toggle('hidden', showHostRetry);
  } else {
    btnRetry.classList.remove('hidden');
    btnRetry.textContent = '🔄 Jugar de nuevo';
    btnSwitchMode.classList.remove('hidden');
    btnEndMenu.classList.add('hidden');
    endWaitNote.classList.add('hidden');

    if (won) {
      endTitle.textContent = snap.mode === 'inspector' ? '🏆 ¡Impostores capturados!' : '🏆 ¡Escape perfecto!';
      endSubtitle.textContent = snap.mode === 'inspector'
        ? 'Atrapaste a los dos saboteadores antes de que arruinaran la muestra.'
        : 'Completaste los 4 sabotajes y saliste de la galería como un invitado VIP.';
    } else if (snap.endReason === 'caught') {
      endTitle.textContent = '🚨 ¡Te descubrieron!';
      endSubtitle.textContent = 'Los guardias llegaron al 100% de sospecha. Caminá más lento y usá los aros dorados.';
    } else if (snap.endReason === 'no_badges') {
      endTitle.textContent = '🛡️ Sin placas de inspector';
      endSubtitle.textContent = 'Acusaste a demasiados invitados inocentes. Observá quién camina apurado y mira nervioso antes de actuar.';
    } else if (snap.endReason === 'impostors_finished') {
      endTitle.textContent = '💥 Sabotaje completado';
      endSubtitle.textContent = 'Los impostores lograron completar las 4 tareas antes de ser atrapados.';
    } else {
      endTitle.textContent = '⏱️ ¡Se acabó el tiempo!';
      endSubtitle.textContent = 'La vernissage cerró sus puertas antes de terminar la misión.';
    }
  }

  const statItems = [
    ['Tiempo', `${Math.round(snap.elapsed)} s`],
    myRole === 'infiltrator'
      ? ['Tareas', `${snap.doneTasks}/${snap.totalTasks}`]
      : ['Impostores', `${snap.impostorsCaught}/${snap.totalImpostors}`],
    myRole === 'infiltrator'
      ? ['Sospecha pico', `${Math.round(me?.peakSuspicion || 0)}%`]
      : ['Placas restantes', `${snap.badgesLeft}`]
  ];

  endStats.innerHTML = statItems
    .map(([k, v]) => `<div class="stat-box"><span>${k}</span><strong>${v}</strong></div>`)
    .join('');
}

function syncHud(snap) {
  if (!snap || !isFlatMode) return;
  const me = getLocalPlayer(snap);
  const myRole = me?.role || snap.mode;

  hudModeLabel.textContent = myRole === 'inspector' ? '🔍 Inspector' : '🎭 Infiltrado';
  hudTimer.textContent = formatTime(snap.timeLeft);

  if (me?.caught) {
    hudStatusBadge.classList.remove('hidden');
    hudStatusBadge.textContent = '🚨 Te atraparon · Modo espectador';
    hudStatusBadge.style.borderColor = '#ef4444';
  }

  if (myRole === 'infiltrator') {
    hudObjective.innerHTML = `Tareas: <strong>${snap.doneTasks}/${snap.totalTasks}</strong>`;
    const showGuardsBar = (snap.guards || []).length > 0;
    hudSuspicionWrap.classList.toggle('hidden', !showGuardsBar);
    hudBadgesWrap.classList.add('hidden');

    if (hudTaskPills) {
      hudTaskPills.classList.remove('hidden');
      const sig = snap.tasks.map((t) => `${t.id}:${t.done ? 1 : 0}`).join('|');
      if (sig !== lastTaskPillsSig) {
        lastTaskPillsSig = sig;
        const icons = { painting: '🖼️', key: '🔑', champagne: '🥂', sculpture: '🦆' };
        hudTaskPills.innerHTML = snap.tasks
          .map((t) => `<span class="task-pill${t.done ? ' done' : ''}">${icons[t.id] || '★'} ${t.shortLabel}</span>`)
          .join('');
      }
    }

    if (showGuardsBar) {
      const pct = Math.round(me?.suspicion || 0);
      hudSuspicionFill.style.width = `${pct}%`;
      hudSuspicionFill.style.backgroundColor =
        pct >= 70 ? '#ef4444' : pct >= 30 ? '#facc15' : '#22c55e';
      hudSuspicionPct.textContent = `${pct}%`;
    }

    if (!me?.caught) {
      if (me?.camouflaged) {
        hudStatusBadge.classList.remove('hidden');
        hudStatusBadge.textContent = '🟢 Disimulado (indetectable)';
        hudStatusBadge.style.borderColor = '#22c55e';
      } else if (me?.seenByGuard && (me?.suspicion || 0) > 5) {
        hudStatusBadge.classList.remove('hidden');
        hudStatusBadge.textContent = '⚠️ Te está mirando un guardia';
        hudStatusBadge.style.borderColor = '#facc15';
      } else if (snap.isVersus) {
        hudStatusBadge.classList.remove('hidden');
        hudStatusBadge.textContent = `👁️ ${snap.players.filter((p) => p.role === 'inspector').length} inspector(es) en la sala`;
        hudStatusBadge.style.borderColor = '#38bdf8';
      } else {
        hudStatusBadge.classList.add('hidden');
      }
    }

    crosshairEl?.classList.remove('locked');

    if (me?.caught) {
      contextHint.classList.add('hidden');
    } else if (snap.exitUnlocked) {
      contextHint.classList.remove('hidden');
      contextHint.textContent = '🚪 ¡4/4 listas! Andá a la puerta verde (SALIDA) en la pared sur.';
    } else if (me?.nearTaskId) {
      const t = snap.tasks.find((item) => item.id === me.nearTaskId);
      contextHint.classList.remove('hidden');
      contextHint.textContent = `✋ Mantené E / Clic / Tarea: ${t?.label || 'Sabotear'} (${Math.round((t?.progress || 0) * 100)}%)`;
    } else if (me?.nearBlendSpotId) {
      const spot = BLEND_SPOTS.find((b) => b.id === me.nearBlendSpotId);
      contextHint.classList.remove('hidden');
      contextHint.textContent = `🥂 Espacio / Disimular para "${spot?.label || 'actuar normal'}"`;
    } else if (!flatControls.isTouch() && !flatControls.isPointerLocked()) {
      contextHint.classList.remove('hidden');
      contextHint.textContent = '🖱️ Hacé clic en la escena para mirar con el mouse · M para pausa';
    } else {
      contextHint.classList.add('hidden');
    }
  } else {
    hudObjective.innerHTML = `Impostores: <strong>${snap.impostorsCaught}/${snap.totalImpostors}</strong>`;
    hudSuspicionWrap.classList.add('hidden');
    hudBadgesWrap.classList.remove('hidden');
    hudBadgesVal.textContent = String(snap.badgesLeft);
    hudTaskPills?.classList.add('hidden');
    if (!me?.caught) hudStatusBadge.classList.add('hidden');

    crosshairEl?.classList.toggle('locked', Boolean(inspectorHoverHit));
    contextHint.classList.remove('hidden');
    if (inspectorHoverHit) {
      contextHint.textContent = '🎯 Invitado en mira — Clic o E para acusar';
    } else if (!flatControls.isTouch() && !flatControls.isPointerLocked()) {
      contextHint.textContent = '🖱️ Clic para mirar · E o Clic sobre un sospechoso para acusar';
    } else {
      contextHint.textContent = `🔍 Observá quién camina apurado o mira nervioso (Sabotajes: ${snap.doneTasks}/${snap.totalTasks})`;
    }
  }
}

function handleEvents(ev) {
  if (!isPlaying) return;
  const snap = getActiveTransport().getSnapshot();
  const me = getLocalPlayer(snap);
  const pPos = me ? getWorldOffsetPos(me.x, me.z) : null;

  if (ev.type === 'task_done') {
    gameAudio.playTaskDone(pPos);
    const msg = ev.by === 'impostor' ? `⚠️ Saboteado: ${ev.label}` : `✓ Listo: ${ev.label}`;
    const col = ev.by === 'impostor' ? '#facc15' : '#4ade80';
    showFlatToast(msg, col, 2.8);
    if (xrKit?.toast && renderer.xr.isPresenting) xrKit.toast.show(msg, 2.6, col);
  } else if (ev.type === 'all_tasks_done') {
    const msg = '🚪 ¡4/4 listas! Se abrió la puerta verde (SALIDA).';
    showFlatToast(msg, '#4ade80', 4.0);
    if (xrKit?.toast && renderer.xr.isPresenting) xrKit.toast.show(msg, 3.6, '#4ade80');
  } else if (ev.type === 'guard_alert') {
    gameAudio.playAlert(ev.band, pPos);
    if (ev.band >= 2) showFlatToast('🚨 ¡Un guardia está por descubrirte!', '#ef4444', 2.2);
  } else if (ev.type === 'player_caught') {
    gameAudio.playAccuseResult(false, pPos);
    const msg = `🚨 ¡${ev.name || 'Infiltrado'} fue atrapado!`;
    showFlatToast(msg, '#f87171', 3.0);
    if (xrKit?.toast && renderer.xr.isPresenting) xrKit.toast.show(msg, 2.8, '#f87171');
  } else if (ev.type === 'accuse_hit') {
    gameAudio.playAccuseResult(true, pPos);
    const msg = `🔍 ¡${ev.targetName || 'Impostor'} atrapado! (${ev.impostorsCaught}/${ev.totalImpostors})`;
    showFlatToast(msg, '#4ade80', 3.0);
    if (xrKit?.toast && renderer.xr.isPresenting) xrKit.toast.show(msg, 2.8, '#4ade80');
  } else if (ev.type === 'accuse_miss') {
    gameAudio.playAccuseResult(false, pPos);
    const msg = `❌ Era inocente · Quedan ${ev.badgesLeft} placa(s)`;
    showFlatToast(msg, '#f87171', 2.8);
    if (xrKit?.toast && renderer.xr.isPresenting) xrKit.toast.show(msg, 2.6, '#f87171');
  } else if (ev.type === 'game_over') {
    showEndScreen(getActiveTransport().getSnapshot());
  }
}

localTransport.onEvent(handleEvents);
mpSession.onEvent(handleEvents);

// Multiplayer Lobby UI wiring
function renderMpLobby(state) {
  const inRoom = Boolean(state?.code);
  mpJoinPanel.classList.toggle('hidden', inRoom);
  mpRoomPanel.classList.toggle('hidden', !inRoom);

  if (!inRoom) {
    mpChannelBadge.classList.add('hidden');
    return;
  }

  mpRoomCode.textContent = state.code;
  mpChannelBadge.classList.remove('hidden');
  mpChannelBadge.textContent = state.transportKind === 'ws' ? '📡 Red Local / Túnel' : '🌐 Online P2P';

  const devIcon = { quest: '🥽', mobile: '📱', pc: '💻' };
  mpPlayerList.innerHTML = '';
  for (const p of state.lobby || []) {
    const li = document.createElement('li');
    const left = document.createElement('span');
    const youTag = p.id === state.playerId ? ' (vos)' : '';
    const hostCrown = p.isHost ? ' 👑' : '';
    left.textContent = `${devIcon[p.device] || '🎮'} ${p.name}${youTag}${hostCrown}`;

    const roleBtn = document.createElement('button');
    roleBtn.type = 'button';
    roleBtn.className = `mp-role-btn ${p.role}`;
    roleBtn.textContent = p.role === 'inspector' ? '🔍 Inspector' : '🥂 Infiltrado';
    roleBtn.disabled = !state.isHost;
    if (state.isHost) {
      roleBtn.addEventListener('click', () => mpSession.togglePlayerRole(p.id));
    }

    li.append(left, roleBtn);
    mpPlayerList.appendChild(li);
  }

  mpHostActions.classList.toggle('hidden', !state.isHost);
  mpClientActions.classList.toggle('hidden', state.isHost);
  mpRoleTip.classList.toggle('hidden', !state.isHost);
  if (!state.isHost) {
    btnMpReadyVr.classList.toggle('hidden', !vrSupported || renderer.xr.isPresenting);
  }
}

mpSession.onLobby(renderMpLobby);

mpSession.onStatus((text, isError) => {
  if (!mpStatus) return;
  mpStatus.textContent = text || '';
  mpStatus.classList.toggle('error', Boolean(isError));
});

mpSession.onMatchStart((snap) => {
  inMultiplayer = true;
  if (snap) {
    beginRoundFromSnapshot(snap, { flat: !renderer.xr.isPresenting });
  }
});

mpSession.onDisconnect((reason) => {
  inMultiplayer = false;
  renderMpLobby({ code: '' });
  if (mpStatus) {
    mpStatus.textContent = reason || 'Sala desconectada.';
    mpStatus.classList.add('error');
  }
  if (isPlaying) {
    stopRoundToMenu();
  }
});

btnMpCreate?.addEventListener('click', async () => {
  try {
    btnMpCreate.disabled = true;
    await mpSession.createRoom({ name: getPlayerName(), device: detectDeviceType() });
    inMultiplayer = true;
  } catch (err) {
    mpStatus.textContent = err?.message || 'No se pudo crear la sala';
    mpStatus.classList.add('error');
  } finally {
    btnMpCreate.disabled = false;
  }
});

btnMpJoin?.addEventListener('click', async () => {
  try {
    btnMpJoin.disabled = true;
    const code = (mpCodeInput?.value || '').trim().toUpperCase();
    await mpSession.joinRoom({ code, name: getPlayerName(), device: detectDeviceType() });
    inMultiplayer = true;
  } catch (err) {
    mpStatus.textContent = err?.message || 'No se pudo unir a la sala';
    mpStatus.classList.add('error');
  } finally {
    btnMpJoin.disabled = false;
  }
});

mpCodeInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') btnMpJoin?.click();
});

btnMpLeave?.addEventListener('click', () => {
  inMultiplayer = false;
  mpSession.leaveRoom();
  mpStatus.textContent = '';
});

btnMpCopy?.addEventListener('click', async () => {
  if (!mpSession.code) return;
  const u = new URL(location.href);
  u.searchParams.set('room', mpSession.code);
  try {
    await navigator.clipboard.writeText(u.href);
    mpStatus.textContent = `📋 Link copiado: sala ${mpSession.code}`;
    mpStatus.classList.remove('error');
  } catch {
    mpStatus.textContent = `Pasales el código ${mpSession.code} y este link: ${u.href}`;
    mpStatus.classList.remove('error');
  }
});

btnMpStartFlat?.addEventListener('click', () => {
  inMultiplayer = true;
  mpSession.startMatch({ seed: Date.now() });
});

async function enterVrSession({ onStarted } = {}) {
  if (!navigator.xr) return;
  const init = xrKit
    ? xrKit.buildXRSessionInit('immersive-vr')
    : { optionalFeatures: ['local-floor', 'hand-tracking', 'layers'] };
  const session = await navigator.xr.requestSession('immersive-vr', init);
  await renderer.xr.setSession(session);
  onStarted?.();
  if (xrKit) {
    await xrKit.onSessionStart(session, false);
  }
  session.addEventListener('end', () => {
    xrKit?.onSessionEnd();
    vrHasPrevQuat = false;
    vrHasPrevHandPos = false;
    glassGroup.visible = false;
    aimLine.visible = false;
    aimReticle.visible = false;
    stopRoundToMenu();
  });
}

btnMpStartVr?.addEventListener('click', async () => {
  try {
    await enterVrSession({
      onStarted: () => {
        inMultiplayer = true;
        mpSession.startMatch({ seed: Date.now() });
      }
    });
  } catch (err) {
    mpStatus.textContent = `No se pudo iniciar VR: ${err?.message || err}`;
    mpStatus.classList.add('error');
  }
});

btnMpReadyVr?.addEventListener('click', async () => {
  try {
    await enterVrSession({
      onStarted: () => {
        menuOverlay.classList.add('hidden');
        if (mpSession.started && mpSession.getSnapshot()) {
          beginRoundFromSnapshot(mpSession.getSnapshot(), { flat: false });
        } else {
          xrKit?.toast?.show('⏳ Esperando que el anfitrión inicie la partida…', 4.0, '#38bdf8');
        }
      }
    });
  } catch (err) {
    mpStatus.textContent = `No se pudo iniciar VR: ${err?.message || err}`;
    mpStatus.classList.add('error');
  }
});

async function initSharedSystems() {
  try {
    sharedMapApi = await import(/* @vite-ignore */ '/shared/map-loader.js');
    sharedMapApi.mountSharedMapHud();

    const mapId = sharedMapApi.getSelectedMapFromUrlOrStorage();
    if (mapId) {
      activeSharedMap = await sharedMapApi.loadSharedMap(scene, mapId, {
        renderer,
        camera,
        THREE,
        defaultObjects: [gallery.root]
      });
      if (activeSharedMap?.spawnPoint) {
        mapOffset = {
          x: activeSharedMap.spawnPoint[0] || 0,
          y: activeSharedMap.spawnPoint[1] || 0,
          z: activeSharedMap.spawnPoint[2] || 0
        };
        playerRig.position.set(mapOffset.x + PLAYER_SPAWN.x, mapOffset.y, mapOffset.z + PLAYER_SPAWN.z);
      }
    }
  } catch (err) {
    console.warn('Map loader fallback:', err?.message || err);
  }

  try {
    const mod = await import(/* @vite-ignore */ '/shared/xr-kit.js');
    xrKit = mod.createSharedXRExperience(THREE, {
      renderer,
      scene,
      camera,
      playerRig,
      gameId: 'disimula',
      gameTitle: 'Disimulá — Galería',
      environment: 'room',
      handTheme: 'amber',
      showHandRays: true,
      directionalLight: dirLight,
      hemisphereLight: hemiLight,
      floorY: mapOffset.y,
      enableLocomotion: true,
      moveSpeed: 1.55,
      mapLoader: sharedMapApi,
      onboardingVersion: 1,
      onboardingSteps: [
        {
          id: 'move_around',
          title: '1. Movete como un invitado',
          instruction: 'Caminá suave con el stick izquierdo (o pellizco medio izq.). Correr frente a guardias delata.',
          check: (c) => c.elapsed > 3.0 || c.anyTriggerPressed || c.anyPinch
        },
        {
          id: 'blend_and_act',
          title: '2. Disimulá o Saboteá',
          instruction: 'En aros dorados apretá Grip/Puño para levantar la copa. En tareas mantené Gatillo/Pellizco.',
          check: (c) => c.anyGripPressed || c.anyTriggerPressed || c.anyPinch
        },
        {
          id: 'universal_menu',
          title: '3. Menú y Cambio de Modo',
          instruction: 'Mirá la palma izquierda o apretá Y para abrir el Menú Universal cuando quieras.',
          autoAdvanceSec: 5.5,
          check: (c) => c.anyButtonAPressed
        }
      ],
      extraMenuActions: [
        {
          id: 'switch_mode',
          label: '🔄 Cambiar Infiltrado / Inspector',
          onClick: () => {
            if (inMultiplayer) {
              xrKit?.toast?.show('En sala multijugador el rol se cambia desde el lobby.', 2.5, '#facc15');
              return;
            }
            selectedMode = selectedMode === 'infiltrator' ? 'inspector' : 'infiltrator';
            startSinglePlayerRound({ flat: false });
          }
        }
      ],
      onMenuOpen: () => { if (!inMultiplayer && isPlaying) isPaused = true; },
      onMenuClose: () => { if (!inMultiplayer && isPlaying) isPaused = false; },
      onAutoPause: () => { if (!inMultiplayer && isPlaying) isPaused = true; },
      onAutoResume: () => { if (!renderer.xr.isPresenting && !inMultiplayer && isPlaying) isPaused = false; },
      onRestart: () => {
        if (inMultiplayer) {
          if (mpSession.isHost) mpSession.startMatch({ seed: Date.now() });
          else xrKit?.toast?.show('Solo el anfitrión puede reiniciar la sala.', 2.5, '#facc15');
          return;
        }
        startSinglePlayerRound({ flat: !renderer.xr.isPresenting });
      },
      onMapChange: async (newMapId) => {
        if (!sharedMapApi) return;
        if (newMapId) {
          activeSharedMap = await sharedMapApi.loadSharedMap(scene, newMapId, {
            renderer,
            camera,
            THREE,
            defaultObjects: [gallery.root]
          });
          if (activeSharedMap?.spawnPoint) {
            mapOffset = {
              x: activeSharedMap.spawnPoint[0] || 0,
              y: activeSharedMap.spawnPoint[1] || 0,
              z: activeSharedMap.spawnPoint[2] || 0
            };
          }
        } else {
          sharedMapApi.unloadSharedMap?.(scene);
          gallery.root.visible = true;
          activeSharedMap = null;
          mapOffset = { x: 0, y: 0, z: 0 };
        }
        if (!inMultiplayer) {
          startSinglePlayerRound({ flat: !renderer.xr.isPresenting });
        }
      }
    });

    wristHud = mod.createWristHud(THREE, {
      hand: 'left',
      scene,
      renderer
    });

    xrControllers = [renderer.xr.getController(0), renderer.xr.getController(1)];
    xrControllers.forEach((c) => {
      playerRig.add(c);
      c.addEventListener('connected', (e) => {
        if (e.data?.handedness === 'left') leftCtrl = c;
        else if (e.data?.handedness === 'right') rightCtrl = c;
      });
      c.addEventListener('disconnected', () => {
        if (leftCtrl === c) leftCtrl = null;
        if (rightCtrl === c) rightCtrl = null;
      });
    });

    gameAudio.dispose();
    gameAudio = createGameAudio({ xrKit });
  } catch (err) {
    console.warn('XR kit fallback:', err?.message || err);
  }
}

async function checkVrSupport() {
  if (!navigator.xr || typeof navigator.xr.isSessionSupported !== 'function') {
    vrSupported = false;
    btnEnterVr.textContent = '🥽 VR no disponible en este navegador';
    btnEnterVr.disabled = true;
    btnMpStartVr.disabled = true;
    vrSupportNote.textContent = 'Podés jugar en Pantalla ahora mismo, o abrir el link HTTPS del Hub en Meta Quest 3.';
    return;
  }
  try {
    const ok = await navigator.xr.isSessionSupported('immersive-vr');
    vrSupported = Boolean(ok);
    if (ok) {
      btnEnterVr.disabled = false;
      btnEnterVr.textContent = '🥽 Entrar en VR (Quest 3)';
      btnMpStartVr.disabled = false;
      vrSupportNote.textContent = 'Quest 3 / WebXR detectado. Soporta mandos y Hand Tracking.';
    } else {
      btnEnterVr.disabled = true;
      btnEnterVr.textContent = '🥽 VR requiere Quest 3 o ?emulate=1';
      btnMpStartVr.disabled = true;
      vrSupportNote.textContent = 'Tocá "Jugar en Pantalla" para PC/Celular o abrí en Meta Quest 3.';
    }
  } catch {
    vrSupported = false;
    btnEnterVr.disabled = true;
    btnMpStartVr.disabled = true;
    btnEnterVr.textContent = '🥽 VR no disponible';
    vrSupportNote.textContent = 'Tocá "Jugar en Pantalla" para jugar desde PC o Celular.';
  }
}

// UI Bindings
modeCards.forEach((card) => {
  card.addEventListener('click', () => {
    selectedMode = card.dataset.mode === 'inspector' ? 'inspector' : 'infiltrator';
    modeCards.forEach((c) => {
      const active = c === card;
      c.classList.toggle('active', active);
      c.setAttribute('aria-pressed', String(active));
    });
  });
});

btnPlayFlat.addEventListener('click', () => startSinglePlayerRound({ flat: true }));
btnResume?.addEventListener('click', () => resumeRound());
btnFlatMenu.addEventListener('click', () => pauseToMenu());
btnEndMenu.addEventListener('click', () => stopRoundToMenu());

btnRetry.addEventListener('click', () => {
  if (inMultiplayer) {
    if (mpSession.isHost) mpSession.startMatch({ seed: Date.now() });
    return;
  }
  startSinglePlayerRound({ flat: true });
});

btnSwitchMode.addEventListener('click', () => {
  selectedMode = selectedMode === 'infiltrator' ? 'inspector' : 'infiltrator';
  modeCards.forEach((c) => {
    const active = c.dataset.mode === selectedMode;
    c.classList.toggle('active', active);
    c.setAttribute('aria-pressed', String(active));
  });
  startSinglePlayerRound({ flat: true });
});

btnEnterVr.addEventListener('click', async () => {
  try {
    await enterVrSession({
      onStarted: () => startSinglePlayerRound({ flat: false })
    });
  } catch (err) {
    vrSupportNote.textContent = `No se pudo iniciar VR: ${err?.message || err}`;
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function sampleXrInputs(xrSession, dt, myRole) {
  let anyGrip = false;
  let anyBtnA = false;
  let rightTrigger = false;

  if (xrSession?.inputSources) {
    for (const src of xrSession.inputSources) {
      if (src.hand || !src.gamepad) continue;
      const gp = src.gamepad;
      if (gp.buttons?.[1]?.pressed) anyGrip = true;
      if (gp.buttons?.[4]?.pressed) anyBtnA = true;
      if (src.handedness === 'right') {
        rightTrigger = Boolean(gp.buttons?.[0]?.pressed);
      }
    }
  }

  const rightHand = xrKit?.hands?.right;
  const handPinch = Boolean(rightHand?.active && rightHand?.pinching);
  const handGrip = Boolean(xrKit?.hands?.left?.gripping || rightHand?.gripping);

  const acting = rightTrigger || handPinch;
  const blending = anyGrip || anyBtnA || handGrip;

  const triggerJustStarted = rightTrigger && !vrPrevTrigger;
  const pinchJustStarted = handPinch && !vrPrevPinch;
  vrPrevTrigger = rightTrigger;
  vrPrevPinch = handPinch;

  // Measure head & hand agitation for VR stealth realism
  camera.getWorldQuaternion(tmpQuat);
  let headAngSpeed = 0;
  if (vrHasPrevQuat) {
    const dot = Math.min(1, Math.abs(vrPrevCamQuat.dot(tmpQuat)));
    const angle = 2 * Math.acos(dot);
    headAngSpeed = angle / Math.max(0.005, dt);
  }
  vrPrevCamQuat.copy(tmpQuat);
  vrHasPrevQuat = true;

  let handSpeed = 0;
  if (rightHand?.active) {
    tmpVecA.copy(rightHand.wristPos);
  } else if (rightCtrl) {
    rightCtrl.getWorldPosition(tmpVecA);
  } else {
    tmpVecA.set(0, 0, 0);
  }
  if (tmpVecA.lengthSq() > 0) {
    if (vrHasPrevHandPos) {
      handSpeed = tmpVecA.distanceTo(vrPrevRightHandPos) / Math.max(0.005, dt);
    }
    vrPrevRightHandPos.copy(tmpVecA);
    vrHasPrevHandPos = true;
  }

  const agitation01 = Math.max(
    0,
    Math.min(1, Math.max((headAngSpeed - 2.4) / 3.0, (handSpeed - 1.3) / 1.8))
  );

  // Position champagne flute on right hand when blending
  if (blending && myRole === 'infiltrator' && (rightHand?.active || rightCtrl)) {
    glassGroup.visible = true;
    if (rightHand?.active) {
      glassGroup.position.copy(rightHand.palmPos);
      glassGroup.quaternion.copy(rightHand.wristQuat);
    } else if (rightCtrl) {
      rightCtrl.getWorldPosition(glassGroup.position);
      rightCtrl.getWorldQuaternion(glassGroup.quaternion);
    }
  } else {
    glassGroup.visible = false;
  }

  // Inspector aim laser in VR
  if (myRole === 'inspector' && isPlaying && !xrKit?.menu?.isOpen) {
    let origin = null;
    let dir = null;
    if (rightHand?.active) {
      origin = rightHand.aimOrigin;
      dir = rightHand.aimDir;
    } else if (rightCtrl) {
      rightCtrl.getWorldPosition(tmpVecB);
      rightCtrl.getWorldQuaternion(tmpQuat);
      tmpDir.set(0, 0, -1).applyQuaternion(tmpQuat).normalize();
      origin = tmpVecB;
      dir = tmpDir;
    }
    if (origin && dir) {
      raycaster.set(origin, dir);
      const hit = npcRenderer.resolveNpcHit(raycaster, 12);
      const endDist = hit ? hit.distance : 5.5;
      aimLine.visible = true;
      aimLine.position.copy(origin);
      aimLine.lookAt(
        origin.x + dir.x * 2,
        origin.y + dir.y * 2,
        origin.z + dir.z * 2
      );
      aimLine.scale.set(1, 1, endDist / 6);
      aimLineMat.color.setHex(hit ? 0xfacc15 : 0x38bdf8);

      if (hit) {
        aimReticle.visible = true;
        aimReticle.position.copy(hit.point);
        if (triggerJustStarted || pinchJustStarted) {
          getActiveTransport().sendAction({ name: 'accuse', npcId: hit.npcId });
        }
      } else {
        aimReticle.visible = false;
      }
    } else {
      aimLine.visible = false;
      aimReticle.visible = false;
    }
  } else {
    aimLine.visible = false;
    aimReticle.visible = false;
  }

  return { acting, blending, agitation01 };
}

let prevTimeMs = performance.now();

renderer.setAnimationLoop((nowMs, xrFrame) => {
  const dt = Math.min(0.1, Math.max(0.001, (nowMs - prevTimeMs) / 1000));
  prevTimeMs = nowMs;
  const timeSec = nowMs * 0.001;

  const isVR = renderer.xr.isPresenting;
  const xrSession = isVR ? renderer.xr.getSession() : null;
  const tr = getActiveTransport();
  const prevSnap = tr.getSnapshot();
  const prevMe = getLocalPlayer(prevSnap);
  const myRole = prevMe?.role || prevSnap?.mode || selectedMode;

  let xrInput = { acting: false, blending: false, agitation01: 0 };
  let calibratingMap = false;

  if (isVR && xrSession && sharedMapApi?.updateSharedMapCalibrationVR) {
    calibratingMap = Boolean(sharedMapApi.updateSharedMapCalibrationVR(xrSession, dt, { camera }));
  }

  let xrState = null;
  if (xrKit && isVR) {
    const refSpace = renderer.xr.getReferenceSpace();
    if (!calibratingMap) {
      xrState = xrKit.update(xrFrame, refSpace, dt, xrControllers);
      if (!xrState?.paused) {
        xrInput = sampleXrInputs(xrSession, dt, prevMe?.caught ? 'spectator' : myRole);
      }
    }
  }

  if (flatToastTimer > 0) {
    flatToastTimer -= dt;
    if (flatToastTimer <= 0) flatToastEl?.classList.add('hidden');
  }

  const shouldSimulate = isPlaying && !calibratingMap && (!(isPaused || xrState?.paused) || inMultiplayer);

  if (shouldSimulate) {
    let simX = 0;
    let simZ = 0;
    let simYaw = 0;
    let simSpeed = 0;
    let acting = false;
    let blending = false;
    let agitation01 = 0;

    if (isVR) {
      camera.getWorldPosition(tmpVecA);
      camera.getWorldQuaternion(tmpQuat);
      tmpDir.set(0, 0, -1).applyQuaternion(tmpQuat);
      const localSimX = tmpVecA.x - mapOffset.x;
      const localSimZ = tmpVecA.z - mapOffset.z;
      const resolved = resolveCollision(localSimX, localSimZ, 0.36);

      const pushX = resolved.x - localSimX;
      const pushZ = resolved.z - localSimZ;
      if (Math.abs(pushX) > 1e-4 || Math.abs(pushZ) > 1e-4) {
        playerRig.position.x += pushX;
        playerRig.position.z += pushZ;
      }

      simX = resolved.x;
      simZ = resolved.z;
      simYaw = Math.atan2(tmpDir.x, tmpDir.z);
      simSpeed = Math.hypot(
        playerRig.position.x - flatPrevPos.x,
        playerRig.position.z - flatPrevPos.z
      ) / dt;
      flatPrevPos.copy(playerRig.position);

      acting = !prevMe?.caught && xrInput.acting && !xrKit?.menu?.isOpen;
      blending = !prevMe?.caught && xrInput.blending && !xrKit?.menu?.isOpen;
      agitation01 = xrInput.agitation01;
    } else if (isFlatMode) {
      const sample = flatControls.sampleMove();
      camera.rotation.set(sample.pitch, sample.yaw, 0, 'YXZ');

      const forwardX = -Math.sin(sample.yaw);
      const forwardZ = -Math.cos(sample.yaw);
      const rightX = Math.cos(sample.yaw);
      const rightZ = -Math.sin(sample.yaw);

      const vx = (rightX * sample.moveX - forwardX * sample.moveZ) * sample.speedScale;
      const vz = (rightZ * sample.moveX - forwardZ * sample.moveZ) * sample.speedScale;

      const curSimX = playerRig.position.x - mapOffset.x;
      const curSimZ = playerRig.position.z - mapOffset.z;
      const nextPos = resolveCollision(curSimX + vx * dt, curSimZ + vz * dt, 0.36);

      let floorY = mapOffset.y;
      if (activeSharedMap?.colliderMeshes?.length) {
        downRay.set(new THREE.Vector3(mapOffset.x + nextPos.x, mapOffset.y + 1.8, mapOffset.z + nextPos.z), downDir);
        const hits = downRay.intersectObjects(activeSharedMap.colliderMeshes, true);
        if (hits.length > 0 && hits[0].point.y < mapOffset.y + 1.5) {
          floorY = hits[0].point.y;
        }
      }

      playerRig.position.set(mapOffset.x + nextPos.x, floorY, mapOffset.z + nextPos.z);

      simX = nextPos.x;
      simZ = nextPos.z;
      simYaw = Math.atan2(forwardX, forwardZ);
      simSpeed = sample.speedScale;
      acting = !prevMe?.caught && sample.acting;
      blending = !prevMe?.caught && sample.blending;
    }

    tr.sendInput({
      x: simX,
      z: simZ,
      yaw: simYaw,
      speed: simSpeed,
      acting,
      blending,
      agitation01
    });

    const snap = tr.step(dt);
    const me = getLocalPlayer(snap);
    const localPid = getLocalPlayerId();

    // Check if client received game_over without event
    if (snap && snap.phase !== 'playing' && !endScreenShown) {
      showEndScreen(snap);
    }

    if (simSpeed > 0.5) {
      footstepAccum += simSpeed * dt;
      if (footstepAccum > 1.35) {
        footstepAccum = 0;
        gameAudio.playFootstep(playerRig.position);
      }
    }
    if (me?.camouflaged && !wasBlendingSound) {
      gameAudio.playClink(playerRig.position);
    }
    wasBlendingSound = Boolean(me?.camouflaged);

    if (me?.acting) {
      taskTickAccum += dt;
      if (taskTickAccum > 0.45) {
        taskTickAccum = 0;
        gameAudio.playTaskTick(playerRig.position);
      }
    } else {
      taskTickAccum = 0;
    }

    gallery.syncFromSnapshot(snap, camera, timeSec, { localPlayer: me });
    npcRenderer.update(snap, timeSec, {
      localPlayerId: localPid,
      dt
    });

    // Update Inspector hover target highlight in flat mode
    if (isFlatMode && !isPaused && snap && (me?.role || snap.mode) === 'inspector' && !me?.caught) {
      raycaster.setFromCamera({ x: 0, y: 0 }, camera);
      inspectorHoverHit = npcRenderer.resolveNpcHit(raycaster, 12);
    } else {
      inspectorHoverHit = null;
    }

    if (isFlatMode && !isPaused && snap) syncHud(snap);

    if (isVR && wristHud && snap) {
      const wristCtrl = leftCtrl || xrControllers[0] || null;
      const roleNow = me?.role || snap.mode;
      const statusTxt = me?.caught
        ? '🚨 Atrapado (Espectador)'
        : roleNow === 'inspector'
        ? `🛡️ Placas: ${snap.badgesLeft}`
        : me?.camouflaged
        ? '🟢 Disimulado'
        : me?.seenByGuard
        ? '⚠️ Vista guardia'
        : '🟡 Normal';
      const objTxt =
        roleNow === 'inspector'
          ? `🔍 Impostores: ${snap.impostorsCaught}/${snap.totalImpostors}`
          : `✋ Tareas: ${snap.doneTasks}/${snap.totalTasks}`;
      const thirdTxt =
        roleNow === 'inspector'
          ? `💥 Sabotajes: ${snap.doneTasks}/${snap.totalTasks}`
          : (snap.guards || []).length > 0
          ? `🚨 Sospecha: ${Math.round(me?.suspicion || 0)}%`
          : `👥 Sala: ${(snap.players || []).length}`;

      wristHud.setLines(
        [objTxt, thirdTxt, `${statusTxt} · ${formatTime(snap.timeLeft)}`],
        {
          title: roleNow === 'inspector' ? '🔍 Inspector' : '🎭 Disimulá',
          accent: (me?.suspicion || 0) >= 70 || me?.caught ? '#ef4444' : '#f4c430'
        }
      );
      wristHud.update(dt, { camera, hands: xrKit?.hands, controller: wristCtrl });
    }
  } else if (!isPaused) {
    // Live animated gallery preview behind the start/end menu
    let idleSnap = inMultiplayer
      ? mpSession.getSnapshot()
      : localTransport.step(dt * 0.65);
    if (!inMultiplayer && idleSnap && idleSnap.phase !== 'playing' && !endScreenShown) {
      idleSnap = localTransport.start({ mode: 'infiltrator', seed: 42 });
    }
    if (!isVR) {
      playerRig.position.set(mapOffset.x + Math.sin(timeSec * 0.16) * 4.2, mapOffset.y, mapOffset.z + 5.8);
      playerRig.rotation.set(0, 0, 0);
      camera.position.set(0, 2.35, 0);
      camera.lookAt(mapOffset.x, mapOffset.y + 1.35, mapOffset.z - 1.8);
    }
    if (idleSnap) {
      gallery.syncFromSnapshot(idleSnap, camera, timeSec);
      npcRenderer.update(idleSnap, timeSec, { localPlayerId: getLocalPlayerId(), dt });
    }
  }

  renderer.render(scene, camera);
});

window.__disimula = {
  getSnapshot: () => getActiveTransport().getSnapshot(),
  getDrawCalls: () => renderer.info.render.calls,
  startGame: (mode = 'infiltrator') => {
    selectedMode = mode;
    startSinglePlayerRound({ flat: true });
  },
  mpSession
};

// Bootstrap preview crowd & shared systems
localTransport.start({ mode: 'infiltrator', seed: 42 });
initSharedSystems();
checkVrSupport();
