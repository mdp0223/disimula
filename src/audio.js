export function createGameAudio({ xrKit = null } = {}) {
  let fallbackCtx = null;
  let muted = false;
  let ambientTimer = null;
  let chordStep = 0;

  function getContext() {
    if (xrKit?.audio) {
      return xrKit.audio.ensureContext();
    }
    if (!fallbackCtx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) fallbackCtx = new AC();
    }
    if (fallbackCtx && fallbackCtx.state === 'suspended') {
      try { fallbackCtx.resume(); } catch {}
    }
    return fallbackCtx;
  }

  function unlock() {
    return getContext();
  }

  function playTone({ freq = 440, freqEnd = null, dur = 0.14, gain = 0.12, type = 'sine', worldPos = null } = {}) {
    if (muted) return;
    if (xrKit?.audio && worldPos) {
      xrKit.audio.playSpatial((c, dest, now) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (freqEnd && freqEnd !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
        }
        g.gain.setValueAtTime(gain, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g).connect(dest);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }, worldPos, { duration: dur + 0.08, reverbAmount: 0.35, refDistance: 2.0 });
      return;
    }

    const c = getContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd && freqEnd !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFootstep(worldPos = null) {
    playTone({ freq: 110, freqEnd: 65, dur: 0.055, gain: 0.04, type: 'triangle', worldPos });
  }

  function playClink(worldPos = null) {
    playTone({ freq: 1680, freqEnd: 1760, dur: 0.16, gain: 0.08, type: 'sine', worldPos });
    setTimeout(() => {
      playTone({ freq: 2240, freqEnd: 2210, dur: 0.14, gain: 0.06, type: 'sine', worldPos });
    }, 35);
  }

  function playTaskTick(worldPos = null) {
    playTone({ freq: 520, freqEnd: 620, dur: 0.06, gain: 0.05, type: 'triangle', worldPos });
  }

  function playTaskDone(worldPos = null) {
    if (xrKit?.audio?.playUi && !worldPos) {
      xrKit.audio.playUi('confirm');
    }
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playTone({ freq: f, dur: 0.16, gain: 0.09, type: 'triangle', worldPos }), idx * 70);
    });
  }

  function playAlert(band = 1, worldPos = null) {
    if (band >= 2) {
      playTone({ freq: 720, freqEnd: 940, dur: 0.16, gain: 0.12, type: 'sawtooth', worldPos });
      setTimeout(() => playTone({ freq: 940, freqEnd: 720, dur: 0.18, gain: 0.11, type: 'sawtooth', worldPos }), 120);
    } else {
      playTone({ freq: 540, freqEnd: 660, dur: 0.12, gain: 0.08, type: 'triangle', worldPos });
    }
  }

  function playAccuseResult(hit, worldPos = null) {
    if (hit) {
      [587.33, 739.99, 880].forEach((f, i) => {
        setTimeout(() => playTone({ freq: f, dur: 0.18, gain: 0.11, type: 'triangle', worldPos }), i * 65);
      });
    } else {
      playTone({ freq: 240, freqEnd: 150, dur: 0.28, gain: 0.13, type: 'sawtooth', worldPos });
    }
  }

  function playGameOver(won) {
    const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [349.23, 311.13, 261.63, 196];
    notes.forEach((f, i) => {
      setTimeout(() => playTone({ freq: f, dur: 0.24, gain: 0.11, type: won ? 'triangle' : 'sawtooth' }), i * 110);
    });
  }

  function startAmbience() {
    stopAmbience();
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0]   // G6
    ];
    ambientTimer = setInterval(() => {
      if (muted) return;
      const c = getContext();
      if (!c || c.state !== 'running') return;
      const chord = chords[chordStep % chords.length];
      chordStep++;
      chord.forEach((f, idx) => {
        setTimeout(() => {
          playTone({ freq: f, dur: 0.9, gain: 0.016, type: 'sine' });
        }, idx * 55);
      });
    }, 3400);
  }

  function stopAmbience() {
    if (ambientTimer) {
      clearInterval(ambientTimer);
      ambientTimer = null;
    }
  }

  return {
    unlock,
    setMuted(v) {
      muted = Boolean(v);
      if (muted) stopAmbience();
    },
    playFootstep,
    playClink,
    playTaskTick,
    playTaskDone,
    playAlert,
    playAccuseResult,
    playGameOver,
    startAmbience,
    stopAmbience,
    dispose() {
      stopAmbience();
      if (fallbackCtx) {
        try { fallbackCtx.close(); } catch {}
        fallbackCtx = null;
      }
    }
  };
}
