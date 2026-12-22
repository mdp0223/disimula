import { createGallerySim } from '../sim/gallery-sim.js';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Contrato JSON de transporte (Fase 1 + Fase 2):
 * - Single-Player: LocalSimTransport (simulación local en el navegador).
 * - Multijugador Local/Túnel HTTPS: WebSocket contra /__ws/disimula en local-hub.mjs.
 * - Multijugador Online sin PC (GitHub Pages): PeerJS WebRTC (sala disimula-<CODE>).
 */
export class LocalSimTransport {
  constructor() {
    this.sim = null;
    this.latestInput = {};
    this.listeners = new Set();
  }

  start({ mode = 'infiltrator', seed = Date.now() } = {}) {
    this.sim = createGallerySim({ mode, seed });
    this.latestInput = {};
    return this.getSnapshot();
  }

  sendInput(input = {}) {
    this.latestInput = { ...input };
  }

  sendAction(action = {}) {
    if (!this.sim) return null;
    let res = null;
    if (action.name === 'accuse' && action.npcId) {
      res = this.sim.accuseNpc(action.npcId);
    }
    this.#flushEvents();
    return res;
  }

  step(dt) {
    if (!this.sim) return null;
    const snap = this.sim.step(dt, this.latestInput);
    this.#flushEvents();
    return snap;
  }

  getSnapshot() {
    return this.sim ? this.sim.getSnapshot() : null;
  }

  onEvent(cb) {
    if (typeof cb !== 'function') return () => {};
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  #flushEvents() {
    if (!this.sim) return;
    const evs = this.sim.consumeEvents();
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      for (const cb of this.listeners) {
        try {
          cb(ev);
        } catch {}
      }
    }
  }
}

async function detectLocalWsHub() {
  if (typeof fetch !== 'function' || typeof window === 'undefined') return false;
  if (/\.github\.io$/i.test(window.location?.hostname || '')) return false;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 1100) : null;
  try {
    const res = await fetch(`/__hub_info.json?_t=${Date.now()}`, {
      cache: 'no-store',
      signal: ctrl?.signal
    });
    if (!res.ok) return false;
    const info = await res.json();
    return Boolean(info?.wsDisimula);
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function loadPeerJs() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('No browser environment'));
      return;
    }
    if (window.Peer) {
      resolve(window.Peer);
      return;
    }
    const existing = document.querySelector('script[data-peerjs-cdn="1"]');
    if (existing) {
      existing.addEventListener('load', () => (window.Peer ? resolve(window.Peer) : reject(new Error('PeerJS missing'))));
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar PeerJS')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
    script.dataset.peerjsCdn = '1';
    script.onload = () => (window.Peer ? resolve(window.Peer) : reject(new Error('PeerJS no disponible')));
    script.onerror = () => reject(new Error('No se pudo cargar el módulo online (PeerJS)'));
    document.head.appendChild(script);
  });
}

function randomCode() {
  let c = '';
  for (let i = 0; i < 4; i++) {
    c += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return c;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function compactSnapshot(snap) {
  if (!snap) return null;
  return {
    ...snap,
    elapsed: round2(snap.elapsed),
    timeLeft: round2(snap.timeLeft),
    players: (snap.players || []).map((p) => ({
      ...p,
      x: round2(p.x),
      z: round2(p.z),
      yaw: round2(p.yaw),
      speed: round2(p.speed),
      suspicion: round2(p.suspicion),
      peakSuspicion: round2(p.peakSuspicion)
    })),
    npcs: (snap.npcs || []).map((n) => ({
      ...n,
      x: round2(n.x),
      z: round2(n.z),
      yaw: round2(n.yaw),
      speed: round2(n.speed),
      stepPhase: round2(n.stepPhase)
    })),
    guards: (snap.guards || []).map((g) => ({
      ...g,
      x: round2(g.x),
      z: round2(g.z),
      yaw: round2(g.yaw),
      alertLevel: round2(g.alertLevel),
      stepPhase: round2(g.stepPhase)
    }))
  };
}

export class MultiplayerSession {
  constructor() {
    this.transportKind = null; // 'ws' | 'peerjs'
    this.isHost = false;
    this.code = '';
    this.playerId = '';
    this.lobby = [];
    this.started = false;

    this.ws = null;
    this.peer = null;
    this.hostConn = null; // client -> host (PeerJS)
    this.peerConns = new Map(); // host -> clients (PeerJS): playerId -> { conn, peerId }
    this.nextPeerNum = 2;

    this.sim = null;
    this.inputsById = {};
    this.latestInput = {};
    this.latestSnap = null;
    this.netAccum = 0;

    this.lobbyListeners = new Set();
    this.matchStartListeners = new Set();
    this.eventListeners = new Set();
    this.statusListeners = new Set();
    this.disconnectListeners = new Set();
  }

  onLobby(cb) {
    this.lobbyListeners.add(cb);
    return () => this.lobbyListeners.delete(cb);
  }

  onMatchStart(cb) {
    this.matchStartListeners.add(cb);
    return () => this.matchStartListeners.delete(cb);
  }

  onEvent(cb) {
    this.eventListeners.add(cb);
    return () => this.eventListeners.delete(cb);
  }

  onStatus(cb) {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  onDisconnect(cb) {
    this.disconnectListeners.add(cb);
    return () => this.disconnectListeners.delete(cb);
  }

  #emitLobby() {
    for (const cb of this.lobbyListeners) {
      try { cb({ code: this.code, lobby: this.lobby, isHost: this.isHost, started: this.started, playerId: this.playerId, transportKind: this.transportKind }); } catch {}
    }
  }

  #emitMatchStart(snap) {
    for (const cb of this.matchStartListeners) {
      try { cb(snap); } catch {}
    }
  }

  #emitEvent(ev) {
    for (const cb of this.eventListeners) {
      try { cb(ev); } catch {}
    }
  }

  #emitStatus(text, isError = false) {
    for (const cb of this.statusListeners) {
      try { cb(text, isError); } catch {}
    }
  }

  #emitDisconnect(reason) {
    for (const cb of this.disconnectListeners) {
      try { cb(reason); } catch {}
    }
  }

  async createRoom({ name = 'Jugador', device = 'pc' } = {}) {
    this.leaveRoom({ silent: true });
    const hasWs = await detectLocalWsHub();
    if (hasWs) {
      return this.#createWsRoom({ name, device });
    }
    return this.#createPeerRoom({ name, device });
  }

  async joinRoom({ code, name = 'Jugador', device = 'pc' } = {}) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(cleanCode)) {
      throw new Error('El código debe tener 4 letras.');
    }
    this.leaveRoom({ silent: true });
    const hasWs = await detectLocalWsHub();
    if (hasWs) {
      return this.#joinWsRoom({ code: cleanCode, name, device });
    }
    return this.#joinPeerRoom({ code: cleanCode, name, device });
  }

  #wsUrl() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/__ws/disimula`;
  }

  #wsSend(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  #createWsRoom({ name, device }) {
    this.transportKind = 'ws';
    this.#emitStatus('Creando sala en servidor local…');
    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(this.#wsUrl());
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.#wsSend({ type: 'create_room', name, device });
      });

      ws.addEventListener('message', (evt) => {
        const msg = this.#safeParse(evt.data);
        if (!msg) return;
        if (msg.type === 'room_joined' && !settled) {
          settled = true;
          this.isHost = true;
          this.code = msg.code;
          this.playerId = msg.playerId;
          this.lobby = msg.lobby || [];
          this.started = Boolean(msg.started);
          this.#emitStatus('');
          this.#emitLobby();
          resolve({ code: this.code, playerId: this.playerId, transportKind: 'ws' });
          return;
        }
        if (msg.type === 'error' && !settled) {
          settled = true;
          reject(new Error(msg.message || 'No se pudo crear la sala'));
          return;
        }
        this.#handleWsMessage(msg);
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          reject(new Error('Error conectando al WebSocket del Hub'));
        }
      });

      ws.addEventListener('close', () => {
        if (this.ws === ws) {
          this.ws = null;
          if (settled) this.#emitDisconnect('Conexión cerrada');
        }
      });
    });
  }

  #joinWsRoom({ code, name, device }) {
    this.transportKind = 'ws';
    this.#emitStatus('Conectando a la sala local…');
    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(this.#wsUrl());
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.#wsSend({ type: 'join_room', code, name, device });
      });

      ws.addEventListener('message', (evt) => {
        const msg = this.#safeParse(evt.data);
        if (!msg) return;
        if (msg.type === 'room_joined' && !settled) {
          settled = true;
          this.isHost = false;
          this.code = msg.code;
          this.playerId = msg.playerId;
          this.lobby = msg.lobby || [];
          this.started = Boolean(msg.started);
          this.#emitStatus('');
          this.#emitLobby();
          resolve({ code: this.code, playerId: this.playerId, transportKind: 'ws' });
          return;
        }
        if (msg.type === 'error' && !settled) {
          settled = true;
          this.leaveRoom({ silent: true });
          reject(new Error(msg.message || 'No se pudo unir a la sala'));
          return;
        }
        this.#handleWsMessage(msg);
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          reject(new Error('Error de conexión con la sala'));
        }
      });

      ws.addEventListener('close', () => {
        if (this.ws === ws) {
          this.ws = null;
          if (settled) this.#emitDisconnect('Se perdió la conexión con el servidor local.');
        }
      });
    });
  }

  #handleWsMessage(msg) {
    if (msg.type === 'lobby_update') {
      this.lobby = Array.isArray(msg.lobby) ? msg.lobby : [];
      this.started = Boolean(msg.started);
      this.#emitLobby();
    } else if (msg.type === 'peer_joined') {
      if (this.isHost && this.started && this.sim && msg.player?.id) {
        // Late joiners wait for next round or receive lobby update
        this.#wsSend({ type: 'set_lobby', lobby: this.lobby, started: this.started });
      }
    } else if (msg.type === 'peer_left') {
      if (this.isHost && msg.playerId) {
        delete this.inputsById[msg.playerId];
      }
    } else if (msg.type === 'from_client' && this.isHost) {
      this.#onClientPayload(msg.from, msg.payload);
    } else if (msg.type === 'from_host' && !this.isHost) {
      this.#onHostPayload(msg.payload);
    } else if (msg.type === 'room_closed') {
      this.leaveRoom({ silent: true });
      this.#emitDisconnect('El anfitrión cerró la sala.');
    }
  }

  async #createPeerRoom({ name, device }) {
    this.transportKind = 'peerjs';
    this.#emitStatus('Cargando red online…');
    const Peer = await loadPeerJs();
    this.#emitStatus('Creando sala online…');

    return new Promise((resolve, reject) => {
      let settled = false;
      const tryOpen = (attempt) => {
        const code = randomCode();
        const peer = new Peer(`disimula-${code}`, { debug: 0 });
        this.peer = peer;

        peer.on('open', () => {
          if (settled) return;
          settled = true;
          this.isHost = true;
          this.code = code;
          this.playerId = 'p_1';
          this.nextPeerNum = 2;
          this.lobby = [{
            id: 'p_1',
            name: String(name || 'Jugador').trim().slice(0, 14) || 'Jugador',
            device,
            role: 'infiltrator',
            isHost: true
          }];
          this.started = false;
          this.#emitStatus('');
          this.#emitLobby();
          resolve({ code, playerId: this.playerId, transportKind: 'peerjs' });
        });

        peer.on('connection', (conn) => {
          let pid = null;
          conn.on('data', (data) => {
            if (!data || typeof data !== 'object') return;
            if (data.type === 'hello' && !pid) {
              if (this.lobby.length >= 8) {
                try { conn.send({ type: 'error', message: 'La sala está llena (máximo 8).' }); } catch {}
                setTimeout(() => { try { conn.close(); } catch {} }, 300);
                return;
              }
              pid = `p_${this.nextPeerNum++}`;
              let pName = String(data.name || 'Amigo').trim().slice(0, 14) || 'Amigo';
              if (this.lobby.some((p) => p.name === pName)) {
                pName = `${pName.slice(0, 11)} ${this.lobby.length + 1}`;
              }
              const inspectors = this.lobby.filter((p) => p.role === 'inspector').length;
              const role = inspectors === 0 ? 'inspector' : 'infiltrator';
              this.peerConns.set(pid, conn);
              this.lobby.push({
                id: pid,
                name: pName,
                device: data.device || 'pc',
                role,
                isHost: false
              });
              try {
                conn.send({
                  type: 'room_joined',
                  code: this.code,
                  playerId: pid,
                  isHost: false,
                  started: this.started,
                  lobby: this.lobby
                });
              } catch {}
              this.#broadcastPeerLobby();
              return;
            }
            if (pid) {
              this.#onClientPayload(pid, data);
            }
          });

          const drop = () => {
            if (!pid || !this.peerConns.has(pid)) return;
            this.peerConns.delete(pid);
            delete this.inputsById[pid];
            this.lobby = this.lobby.filter((p) => p.id !== pid);
            this.#broadcastPeerLobby();
          };
          conn.on('close', drop);
          conn.on('error', drop);
        });

        peer.on('error', (err) => {
          if (!settled && err?.type === 'unavailable-id' && attempt < 4) {
            try { peer.destroy(); } catch {}
            tryOpen(attempt + 1);
            return;
          }
          if (!settled) {
            settled = true;
            reject(new Error(`Error online (${err?.type || 'conexión'})`));
          }
        });
      };
      tryOpen(0);
    });
  }

  async #joinPeerRoom({ code, name, device }) {
    this.transportKind = 'peerjs';
    this.#emitStatus('Cargando red online…');
    const Peer = await loadPeerJs();
    this.#emitStatus('Conectando a la sala online…');

    return new Promise((resolve, reject) => {
      let settled = false;
      const peer = new Peer({ debug: 0 });
      this.peer = peer;

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.leaveRoom({ silent: true });
          reject(new Error('No se pudo conectar con la sala. Revisá el código o probá en la misma red Wi-Fi.'));
        }
      }, 14000);

      peer.on('open', () => {
        const conn = peer.connect(`disimula-${code}`, { reliable: true });
        this.hostConn = conn;
        conn.on('open', () => {
          conn.send({ type: 'hello', name, device });
        });
        conn.on('data', (data) => {
          if (!data || typeof data !== 'object') return;
          if (data.type === 'room_joined' && !settled) {
            settled = true;
            clearTimeout(timeout);
            this.isHost = false;
            this.code = data.code;
            this.playerId = data.playerId;
            this.lobby = data.lobby || [];
            this.started = Boolean(data.started);
            this.#emitStatus('');
            this.#emitLobby();
            resolve({ code: this.code, playerId: this.playerId, transportKind: 'peerjs' });
            return;
          }
          if (data.type === 'error' && !settled) {
            settled = true;
            clearTimeout(timeout);
            this.leaveRoom({ silent: true });
            reject(new Error(data.message || 'No se pudo entrar'));
            return;
          }
          this.#onHostPayload(data);
        });
        conn.on('close', () => {
          clearTimeout(timeout);
          if (settled && this.hostConn === conn) {
            this.leaveRoom({ silent: true });
            this.#emitDisconnect('El anfitrión cerró la sala.');
          }
        });
      });

      peer.on('error', (err) => {
        clearTimeout(timeout);
        if (!settled) {
          settled = true;
          this.leaveRoom({ silent: true });
          const msg = err?.type === 'peer-unavailable'
            ? 'No existe una sala con ese código.'
            : `Error online (${err?.type || 'conexión'})`;
          reject(new Error(msg));
        }
      });
    });
  }

  #broadcastPeerLobby() {
    const msg = {
      type: 'lobby_update',
      code: this.code,
      started: this.started,
      lobby: this.lobby
    };
    for (const conn of this.peerConns.values()) {
      if (conn.open) {
        try { conn.send(msg); } catch {}
      }
    }
    this.#emitLobby();
  }

  #sendToHost(payload) {
    if (this.transportKind === 'ws') {
      this.#wsSend({ type: 'relay_to_host', payload });
    } else if (this.transportKind === 'peerjs' && this.hostConn?.open) {
      try { this.hostConn.send(payload); } catch {}
    }
  }

  #broadcastToClients(payload) {
    if (this.transportKind === 'ws') {
      this.#wsSend({ type: 'relay_to_all', payload });
    } else if (this.transportKind === 'peerjs') {
      for (const conn of this.peerConns.values()) {
        if (conn.open) {
          try { conn.send(payload); } catch {}
        }
      }
    }
  }

  #onClientPayload(playerId, payload) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.type === 'input') {
      this.inputsById[playerId] = payload.input || {};
    } else if (payload.type === 'action' && this.sim) {
      if (payload.action?.name === 'accuse' && payload.action?.npcId) {
        this.sim.accuseTarget(playerId, payload.action.npcId);
        this.#flushHostEvents();
      }
    }
  }

  #onHostPayload(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.type === 'lobby_update') {
      this.lobby = Array.isArray(payload.lobby) ? payload.lobby : [];
      this.started = Boolean(payload.started);
      this.#emitLobby();
    } else if (payload.type === 'match_start') {
      this.started = true;
      this.latestSnap = payload.snapshot || null;
      this.#emitMatchStart(this.latestSnap);
    } else if (payload.type === 'snapshot') {
      this.latestSnap = payload.snapshot || null;
      if (Array.isArray(payload.events)) {
        for (let i = 0; i < payload.events.length; i++) {
          this.#emitEvent(payload.events[i]);
        }
      }
    } else if (payload.type === 'events' && Array.isArray(payload.events)) {
      for (let i = 0; i < payload.events.length; i++) {
        this.#emitEvent(payload.events[i]);
      }
    }
  }

  #safeParse(raw) {
    try {
      return typeof raw === 'string' ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  togglePlayerRole(targetPlayerId) {
    if (!this.isHost) return;
    const target = this.lobby.find((p) => p.id === targetPlayerId);
    if (!target) return;
    target.role = target.role === 'inspector' ? 'infiltrator' : 'inspector';
    if (this.transportKind === 'ws') {
      this.#wsSend({ type: 'set_lobby', lobby: this.lobby, started: this.started });
    } else {
      this.#broadcastPeerLobby();
    }
    this.#emitLobby();
  }

  startMatch({ seed = Date.now() } = {}) {
    if (!this.isHost || !this.lobby.length) return null;
    this.started = true;
    this.inputsById = {};
    this.netAccum = 0;
    this.sim = createGallerySim({
      seed,
      players: this.lobby.map((p, idx) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        variant: idx % 6
      }))
    });
    const snap = this.sim.getSnapshot();
    this.latestSnap = snap;
    if (this.transportKind === 'ws') {
      this.#wsSend({ type: 'set_lobby', lobby: this.lobby, started: true });
    } else {
      this.#broadcastPeerLobby();
    }
    this.#broadcastToClients({ type: 'match_start', snapshot: compactSnapshot(snap) });
    this.#emitMatchStart(snap);
    return snap;
  }

  sendInput(input = {}) {
    this.latestInput = { ...input };
    if (this.isHost) {
      this.inputsById[this.playerId] = this.latestInput;
    }
  }

  sendAction(action = {}) {
    if (this.isHost) {
      if (!this.sim) return null;
      let res = null;
      if (action.name === 'accuse' && action.npcId) {
        res = this.sim.accuseTarget(this.playerId, action.npcId);
      }
      this.#flushHostEvents();
      return res;
    }
    this.#sendToHost({ type: 'action', action });
    return null;
  }

  #flushHostEvents() {
    if (!this.sim) return [];
    const evs = this.sim.consumeEvents();
    for (let i = 0; i < evs.length; i++) {
      this.#emitEvent(evs[i]);
    }
    return evs;
  }

  step(dt) {
    this.netAccum += dt;

    if (this.isHost) {
      if (!this.sim) return this.latestSnap;
      this.inputsById[this.playerId] = this.latestInput;
      const snap = this.sim.stepMultiplayer(dt, this.inputsById);
      this.latestSnap = snap;
      const evs = this.#flushHostEvents();

      if (this.netAccum >= 0.05 || evs.length > 0) {
        this.netAccum = 0;
        this.#broadcastToClients({
          type: 'snapshot',
          snapshot: compactSnapshot(snap),
          events: evs
        });
      }
      return snap;
    }

    // Client: send local input to host at 20 Hz
    if (this.netAccum >= 0.05) {
      this.netAccum = 0;
      this.#sendToHost({ type: 'input', input: this.latestInput });
    }
    return this.latestSnap;
  }

  getSnapshot() {
    return this.isHost && this.sim ? this.sim.getSnapshot() : this.latestSnap;
  }

  leaveRoom({ silent = false } = {}) {
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      try { old.close(); } catch {}
    }
    if (this.peer) {
      const oldP = this.peer;
      this.peer = null;
      try { oldP.destroy(); } catch {}
    }
    this.hostConn = null;
    this.peerConns.clear();
    this.sim = null;
    this.latestSnap = null;
    this.inputsById = {};
    this.lobby = [];
    this.code = '';
    this.playerId = '';
    this.isHost = false;
    this.started = false;
    this.transportKind = null;
    if (!silent) {
      this.#emitLobby();
    }
  }
}
