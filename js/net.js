// WebRTC P2P Online Co-op Networking Layer (PeerJS — works on GitHub Pages with zero backend)
class NetManager {
  constructor() {
    this.mode = 'solo'; // 'solo' | 'host' | 'client'
    this.peer = null;
    this.roomCode = '';
    this.myId = 'local';
    this.myName = this._loadName();
    this.myClass = this._loadClass();
    this.connections = new Map(); // host: peerId -> DataConnection
    this.hostConn = null;         // client: DataConnection to host
    this.lobbyPlayers = [];       // [{ id, name, colorIdx, isHost, classId }]
    this.connected = false;
    this.pingMs = 0;
    this._pingInterval = null;
    this._callbacks = {};
  }

  _loadName() {
    try {
      const n = localStorage.getItem('siginak3d_player_name');
      if (n && n.trim()) return n.trim().slice(0, 14);
    } catch (_) {}
    return 'Oyuncu' + Math.floor(10 + Math.random() * 89);
  }

  setName(name) {
    const clean = (name || '').trim().slice(0, 14) || 'Oyuncu';
    this.myName = clean;
    try { localStorage.setItem('siginak3d_player_name', clean); } catch (_) {}
  }

  _loadClass() {
    try {
      const c = localStorage.getItem('siginak3d_player_class');
      if (c && ['commando', 'engineer', 'medic', 'pyro'].includes(c)) return c;
    } catch (_) {}
    return 'commando';
  }

  setClass(classId) {
    const valid = ['commando', 'engineer', 'medic', 'pyro'].includes(classId) ? classId : 'commando';
    this.myClass = valid;
    try { localStorage.setItem('siginak3d_player_class', valid); } catch (_) {}
  }

  changeClass(classId) {
    this.setClass(classId);
    if (this.mode === 'host') {
      const me = this.lobbyPlayers.find((p) => p.id === 'host');
      if (me) me.classId = this.myClass;
      this.broadcast({ t: 'lobby', lobby: this.lobbyPlayers });
      this._emit('lobby', this.lobbyPlayers, this.roomCode, true);
    } else if (this.mode === 'client') {
      this.sendToHost({ t: 'setClass', classId: this.myClass });
    }
  }

  on(event, fn) {
    this._callbacks[event] = fn;
  }

  _emit(event, ...args) {
    if (this._callbacks[event]) this._callbacks[event](...args);
  }

  _peerIdForCode(code) {
    return `siginak-3d-v1-${String(code).trim().toUpperCase()}`;
  }

  _randomCode() {
    return String(1000 + Math.floor(Math.random() * 9000));
  }

  _peerConfig() {
    return {
      debug: 0,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun.cloudflare.com:3478' },
        ],
      },
    };
  }

  async _ensurePeerJS() {
    if (typeof window.Peer !== 'undefined') return true;
    const urls = [
      'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
      'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    ];
    for (const url of urls) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = url;
          s.async = true;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Script load failed'));
          document.head.appendChild(s);
        });
        if (typeof window.Peer !== 'undefined') return true;
      } catch (_) {}
    }
    return false;
  }

  disconnect() {
    if (this._pingInterval) {
      clearInterval(this._pingInterval);
      this._pingInterval = null;
    }
    for (const conn of this.connections.values()) {
      try { conn.close(); } catch (_) {}
    }
    this.connections.clear();
    if (this.hostConn) {
      try { this.hostConn.close(); } catch (_) {}
      this.hostConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    this.mode = 'solo';
    this.roomCode = '';
    this.myId = 'local';
    this.lobbyPlayers = [];
    this.connected = false;
    this.pingMs = 0;
  }

  async hostRoom(name, retries = 3) {
    this.disconnect();
    this.setName(name);
    this._emit('status', 'Bağlanıyor...', 'info');

    const ok = await this._ensurePeerJS();
    if (!ok) {
      this._emit('status', 'PeerJS yüklenemedi.', 'error');
      return false;
    }

    const code = this._randomCode();
    const peerId = this._peerIdForCode(code);

    return new Promise((resolve) => {
      let settled = false;
      const peer = new window.Peer(peerId, this._peerConfig());
      this.peer = peer;

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.disconnect();
          this._emit('status', 'Bağlantı zaman aşımı. Tekrar dene.', 'error');
          resolve(false);
        }
      }, 10000);

      peer.on('open', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        this.mode = 'host';
        this.roomCode = code;
        this.myId = 'host';
        this.connected = true;
        this.lobbyPlayers = [{ id: 'host', name: this.myName, colorIdx: 0, isHost: true, classId: this.myClass }];
        this._emit('status', `Oda hazır: ${code}`, 'ok');
        this._emit('lobby', this.lobbyPlayers, code, true);
        resolve(true);
      });

      peer.on('connection', (conn) => {
        this._handleIncomingGuest(conn);
      });

      peer.on('error', (err) => {
        if (!settled) {
          clearTimeout(timeout);
          settled = true;
          if (err && err.type === 'unavailable-id' && retries > 0) {
            this.hostRoom(name, retries - 1).then(resolve);
          } else {
            this.disconnect();
            this._emit('status', `Bağlantı hatası: ${err.type || err.message}`, 'error');
            resolve(false);
          }
        }
      });
    });
  }

  _handleIncomingGuest(conn) {
    conn.on('open', () => {
      if (this.lobbyPlayers.length >= 4) {
        conn.send({ t: 'reject', reason: 'Oda dolu (4/4).' });
        setTimeout(() => conn.close(), 200);
        return;
      }
      this.connections.set(conn.peer, conn);
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'hello') {
        if (this.lobbyPlayers.length >= 4) {
          conn.send({ t: 'reject', reason: 'Oda dolu (4/4).' });
          setTimeout(() => conn.close(), 200);
          return;
        }
        const usedColors = new Set(this.lobbyPlayers.map((p) => p.colorIdx));
        let colorIdx = 1;
        for (let i = 0; i < 4; i++) {
          if (!usedColors.has(i)) { colorIdx = i; break; }
        }
        const guestName = String(msg.name || 'Oyuncu').trim().slice(0, 14) || 'Oyuncu';
        const guestClass = ['commando', 'engineer', 'medic', 'pyro'].includes(msg.classId) ? msg.classId : 'commando';
        const info = { id: conn.peer, name: guestName, colorIdx, isHost: false, classId: guestClass };
        this.lobbyPlayers.push(info);
        conn.send({ t: 'welcome', id: conn.peer, roomCode: this.roomCode, lobby: this.lobbyPlayers });
        this.broadcast({ t: 'lobby', lobby: this.lobbyPlayers });
        this._emit('lobby', this.lobbyPlayers, this.roomCode, true);
        this._emit('playerJoin', info, conn);
      } else if (msg.t === 'setClass') {
        const sender = this.lobbyPlayers.find((p) => p.id === conn.peer);
        if (sender && ['commando', 'engineer', 'medic', 'pyro'].includes(msg.classId)) {
          sender.classId = msg.classId;
          this.broadcast({ t: 'lobby', lobby: this.lobbyPlayers });
          this._emit('lobby', this.lobbyPlayers, this.roomCode, true);
        }
      } else if (msg.t === 'ping') {
        conn.send({ t: 'pong', ts: msg.ts });
      } else if (msg.t === 'input') {
        this._emit('clientInput', conn.peer, msg);
      } else if (msg.t === 'action') {
        this._emit('clientAction', conn.peer, msg);
      }
    });

    const cleanup = () => {
      if (!this.connections.has(conn.peer)) return;
      this.connections.delete(conn.peer);
      const removed = this.lobbyPlayers.find((p) => p.id === conn.peer);
      this.lobbyPlayers = this.lobbyPlayers.filter((p) => p.id !== conn.peer);
      this.broadcast({ t: 'lobby', lobby: this.lobbyPlayers });
      this._emit('lobby', this.lobbyPlayers, this.roomCode, true);
      if (removed) this._emit('playerLeave', removed);
    };

    conn.on('close', cleanup);
    conn.on('error', cleanup);
  }

  async joinRoom(code, name) {
    const cleanCode = String(code || '').replace(/[^0-9A-Za-z]/g, '').trim().toUpperCase();
    if (!cleanCode) {
      this._emit('status', 'Geçerli bir oda kodu gir.', 'error');
      return false;
    }
    this.disconnect();
    this.setName(name);
    this._emit('status', `Oda ${cleanCode} aranıyor...`, 'info');

    const ok = await this._ensurePeerJS();
    if (!ok) {
      this._emit('status', 'PeerJS yüklenemedi.', 'error');
      return false;
    }

    return new Promise((resolve) => {
      let settled = false;
      const peer = new window.Peer(undefined, this._peerConfig());
      this.peer = peer;

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.disconnect();
          this._emit('status', `Oda ${cleanCode} bulunamadı.`, 'error');
          resolve(false);
        }
      }, 11000);

      peer.on('open', () => {
        const conn = peer.connect(this._peerIdForCode(cleanCode), { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          conn.send({ t: 'hello', name: this.myName, classId: this.myClass });
        });

        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return;
          if (msg.t === 'reject') {
            clearTimeout(timeout);
            if (!settled) { settled = true; resolve(false); }
            this.disconnect();
            this._emit('status', msg.reason || 'Katılım reddedildi.', 'error');
            return;
          }
          if (msg.t === 'welcome') {
            clearTimeout(timeout);
            this.mode = 'client';
            this.roomCode = msg.roomCode || cleanCode;
            this.myId = msg.id;
            this.connected = true;
            this.lobbyPlayers = msg.lobby || [];
            this._emit('status', `Oda ${this.roomCode} bağlandı`, 'ok');
            this._emit('lobby', this.lobbyPlayers, this.roomCode, false);
            this._startPingLoop();
            if (!settled) { settled = true; resolve(true); }
            return;
          }
          if (msg.t === 'pong') {
            this.pingMs = Math.max(1, Math.round(performance.now() - msg.ts));
            return;
          }
          if (msg.t === 'lobby') {
            this.lobbyPlayers = msg.lobby || [];
            this._emit('lobby', this.lobbyPlayers, this.roomCode, false);
          } else if (msg.t === 'start') {
            this._emit('gameStart', msg);
          } else if (msg.t === 'state') {
            this._emit('state', msg);
          } else if (msg.t === 'fx') {
            this._emit('fx', msg.list || []);
          } else if (msg.t === 'gameover') {
            this._emit('gameover', msg);
          } else if (msg.t === 'restart') {
            this._emit('restart', msg);
          }
        });

        conn.on('close', () => {
          if (this.mode === 'client') {
            this.disconnect();
            this._emit('hostDisconnected');
          }
        });

        conn.on('error', () => {
          if (!settled) {
            clearTimeout(timeout);
            settled = true;
            this.disconnect();
            this._emit('status', `Oda ${cleanCode} bağlantısı kurulamadı.`, 'error');
            resolve(false);
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          clearTimeout(timeout);
          settled = true;
          this.disconnect();
          const msg = err && err.type === 'peer-unavailable'
            ? `Oda ${cleanCode} bulunamadı.`
            : `Ağ hatası: ${err.type || err.message}`;
          this._emit('status', msg, 'error');
          resolve(false);
        }
      });
    });
  }

  _startPingLoop() {
    if (this._pingInterval) clearInterval(this._pingInterval);
    this._pingInterval = setInterval(() => {
      if (this.hostConn && this.hostConn.open) {
        this.hostConn.send({ t: 'ping', ts: performance.now() });
      }
    }, 2500);
  }

  broadcast(packet) {
    if (this.mode !== 'host') return;
    for (const conn of this.connections.values()) {
      if (conn.open) {
        try { conn.send(packet); } catch (_) {}
      }
    }
  }

  sendTo(peerId, packet) {
    const conn = this.connections.get(peerId);
    if (conn && conn.open) {
      try { conn.send(packet); } catch (_) {}
    }
  }

  sendToHost(packet) {
    if (this.mode === 'client' && this.hostConn && this.hostConn.open) {
      try { this.hostConn.send(packet); } catch (_) {}
    }
  }
}

window.PLAYER_COLORS = [
  { hex: 0x3b82f6, css: '#60a5fa', label: 'Mavi' },
  { hex: 0x10b981, css: '#34d399', label: 'Yeşil' },
  { hex: 0xf59e0b, css: '#fbbf24', label: 'Turuncu' },
  { hex: 0xa855f7, css: '#c084fc', label: 'Mor' },
];

window.Net = new NetManager();
