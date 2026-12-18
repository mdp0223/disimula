export function createFlatControls({
  canvas,
  joyZone,
  joyKnob,
  btnAct,
  btnBlend,
  onPrimaryTap = null,
  onMenuKey = null
} = {}) {
  const keys = new Set();
  let yaw = 0;
  let pitch = -0.05;
  let enabled = false;
  let isTouchMode = false;

  // Touch joystick state
  let joyPointerId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;
  let joyX = 0; // -1..1
  let joyY = 0; // -1..1 (negative = forward)
  const JOY_RADIUS = 46;

  // Touch look / drag-look state
  let lookPointerId = null;
  let lookLastX = 0;
  let lookLastY = 0;
  let lookStartX = 0;
  let lookStartY = 0;
  let lookMovedDist = 0;

  let actHold = false;
  let blendHold = false;
  let blendToggle = false;
  let primaryTapQueued = false;

  function detectTouch() {
    isTouchMode = true;
    document.body.dataset.touch = 'true';
  }

  if (typeof window !== 'undefined') {
    if (window.matchMedia?.('(pointer: coarse)')?.matches || 'ontouchstart' in window) {
      detectTouch();
    }
  }

  function onKeyDown(e) {
    if (!enabled) return;
    const code = e.code;
    keys.add(code);
    if (code === 'KeyE') {
      if (!actHold) primaryTapQueued = true;
      actHold = true;
    } else if (code === 'Space' || code === 'KeyF') {
      blendHold = true;
      if (code === 'Space') e.preventDefault();
    } else if (code === 'KeyM' || code === 'Escape') {
      onMenuKey?.();
    }
  }

  function onKeyUp(e) {
    const code = e.code;
    keys.delete(code);
    if (code === 'KeyE') {
      actHold = false;
    } else if (code === 'Space' || code === 'KeyF') {
      blendHold = false;
    }
  }

  function onMouseMove(e) {
    if (!enabled) return;
    if (document.pointerLockElement === canvas) {
      yaw -= e.movementX * 0.0024;
      pitch = Math.max(-1.12, Math.min(1.12, pitch - e.movementY * 0.0022));
    }
  }

  function onCanvasPointerDown(e) {
    if (!enabled) return;
    if (e.pointerType === 'touch') {
      detectTouch();
      if (lookPointerId === null) {
        lookPointerId = e.pointerId;
        lookLastX = e.clientX;
        lookLastY = e.clientY;
        lookStartX = e.clientX;
        lookStartY = e.clientY;
        lookMovedDist = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch {}
      }
      return;
    }

    // Desktop mouse
    if (document.pointerLockElement !== canvas) {
      // Allow drag-look + request pointer lock
      lookPointerId = e.pointerId;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
      lookStartX = e.clientX;
      lookStartY = e.clientY;
      lookMovedDist = 0;
      if (e.button === 0 && !isTouchMode) {
        try { canvas.requestPointerLock?.(); } catch {}
      }
    }
    if (e.button === 0) {
      actHold = true;
      primaryTapQueued = true;
      onPrimaryTap?.(e.clientX, e.clientY, false);
    }
  }

  function onCanvasPointerMove(e) {
    if (!enabled) return;
    if (e.pointerId === lookPointerId && document.pointerLockElement !== canvas) {
      const dx = e.clientX - lookLastX;
      const dy = e.clientY - lookLastY;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
      lookMovedDist += Math.hypot(dx, dy);
      const sens = e.pointerType === 'touch' ? 0.0046 : 0.0032;
      yaw -= dx * sens;
      pitch = Math.max(-1.12, Math.min(1.12, pitch - dy * sens));
    }
  }

  function onCanvasPointerUp(e) {
    if (e.pointerId === lookPointerId) {
      if (e.pointerType === 'touch' && lookMovedDist < 12) {
        onPrimaryTap?.(e.clientX, e.clientY, true);
      }
      lookPointerId = null;
    }
    if (e.pointerType !== 'touch' && e.button === 0) {
      actHold = false;
    }
  }

  // Virtual Joystick handlers
  function updateJoyKnob(dx, dy) {
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(JOY_RADIUS, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0 ? Math.sin(ang) * clamped : 0;
    joyX = kx / JOY_RADIUS;
    joyY = ky / JOY_RADIUS;
    if (joyKnob) {
      joyKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    }
  }

  function onJoyDown(e) {
    if (!enabled) return;
    detectTouch();
    e.preventDefault();
    e.stopPropagation();
    if (joyPointerId !== null) return;
    joyPointerId = e.pointerId;
    const rect = joyZone.getBoundingClientRect();
    joyOriginX = rect.left + rect.width * 0.5;
    joyOriginY = rect.top + rect.height * 0.5;
    updateJoyKnob(e.clientX - joyOriginX, e.clientY - joyOriginY);
    try { joyZone.setPointerCapture(e.pointerId); } catch {}
  }

  function onJoyMove(e) {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoyKnob(e.clientX - joyOriginX, e.clientY - joyOriginY);
  }

  function onJoyUp(e) {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    updateJoyKnob(0, 0);
  }

  function onActDown(e) {
    e.preventDefault();
    e.stopPropagation();
    actHold = true;
    primaryTapQueued = true;
    onPrimaryTap?.(null, null, false);
  }

  function onActUp(e) {
    e.preventDefault();
    actHold = false;
  }

  function onBlendDown(e) {
    e.preventDefault();
    e.stopPropagation();
    blendToggle = !blendToggle;
    btnBlend?.classList.toggle('active', blendToggle);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  canvas?.addEventListener('pointerdown', onCanvasPointerDown);
  window.addEventListener('pointermove', onCanvasPointerMove);
  window.addEventListener('pointerup', onCanvasPointerUp);
  window.addEventListener('pointercancel', onCanvasPointerUp);

  joyZone?.addEventListener('pointerdown', onJoyDown);
  joyZone?.addEventListener('pointermove', onJoyMove);
  joyZone?.addEventListener('pointerup', onJoyUp);
  joyZone?.addEventListener('pointercancel', onJoyUp);

  btnAct?.addEventListener('pointerdown', onActDown);
  btnAct?.addEventListener('pointerup', onActUp);
  btnAct?.addEventListener('pointercancel', onActUp);
  btnBlend?.addEventListener('pointerdown', onBlendDown);

  return {
    setEnabled(v) {
      enabled = Boolean(v);
      if (!enabled) {
        keys.clear();
        actHold = false;
        blendHold = false;
        blendToggle = false;
        btnBlend?.classList.remove('active');
        joyPointerId = null;
        lookPointerId = null;
        updateJoyKnob(0, 0);
        if (document.pointerLockElement === canvas) {
          try { document.exitPointerLock?.(); } catch {}
        }
      }
    },
    setYawPitch(nextYaw, nextPitch = -0.05) {
      yaw = nextYaw;
      pitch = nextPitch;
    },
    getYawPitch() {
      return { yaw, pitch };
    },
    resetBlendToggle() {
      blendToggle = false;
      btnBlend?.classList.remove('active');
    },
    consumePrimaryTap() {
      const q = primaryTapQueued;
      primaryTapQueued = false;
      return q;
    },
    sampleMove() {
      let mx = joyX;
      let mz = joyY; // negative = forward
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;

      const len = Math.hypot(mx, mz);
      let moveX = 0;
      let moveZ = 0;
      let speedScale = 0;

      if (len > 0.08) {
        const clamped = Math.min(1, len);
        moveX = mx / len;
        moveZ = mz / len;
        // On touch joystick: gentle push (<0.72) walks at NPC pace (1.3 m/s), full push sprints (2.85 m/s)
        // On keyboard: normal is NPC pace (1.35 m/s), Shift sprints (2.85 m/s)
        const keySprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
        if (joyPointerId !== null) {
          speedScale = clamped > 0.78 ? 2.85 : 1.32 * (clamped / 0.78);
        } else {
          speedScale = keySprint ? 2.85 : 1.35;
        }
      }

      const blending = (blendHold || blendToggle) && !actHold;
      if (speedScale > 0.45 && blendToggle) {
        blendToggle = false;
        btnBlend?.classList.remove('active');
      }

      return {
        moveX,
        moveZ,
        speedScale,
        yaw,
        pitch,
        acting: actHold,
        blending
      };
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      canvas?.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointermove', onCanvasPointerMove);
      window.removeEventListener('pointerup', onCanvasPointerUp);
      window.removeEventListener('pointercancel', onCanvasPointerUp);
    }
  };
}
