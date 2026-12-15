// Procedural Web Audio API SFX Engine for 3D FPS
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(1.6);
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _createNoiseBuffer(duration) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * duration);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _playNoise(dur, freq, type, vol) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(now); src.stop(now + dur);
  }

  _playTone(f0, f1, dur, type = 'sine', vol = 0.2) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur);
  }

  shoot(id) {
    this.init();
    if (id === 'pistol') { this._playNoise(0.11, 1600, 'bandpass', 0.25); this._playTone(210, 55, 0.08, 'triangle', 0.22); }
    else if (id === 'shotgun') { this._playNoise(0.28, 720, 'lowpass', 0.42); this._playTone(135, 34, 0.22, 'sawtooth', 0.34); }
    else if (id === 'rifle') { this._playNoise(0.09, 2100, 'bandpass', 0.22); this._playTone(250, 75, 0.065, 'square', 0.14); }
    else if (id === 'sniper') { this._playNoise(0.32, 1200, 'bandpass', 0.42); this._playTone(340, 42, 0.26, 'sawtooth', 0.32); }
    else if (id === 'tesla') { this._playTone(1250, 280, 0.14, 'sawtooth', 0.18); this._playNoise(0.12, 3200, 'highpass', 0.18); }
    else if (id === 'turret') { this._playNoise(0.06, 2600, 'highpass', 0.11); this._playTone(360, 120, 0.055, 'square', 0.08); }
  }

  emptyClick() { this.init(); this._playTone(900, 620, 0.035, 'square', 0.09); }
  reload() { this.init(); this._playTone(420, 680, 0.07, 'triangle', 0.12); setTimeout(() => this._playTone(720, 520, 0.08, 'square', 0.1), 160); }
  melee() { this.init(); this._playNoise(0.14, 1400, 'bandpass', 0.2); this._playTone(320, 95, 0.11, 'sine', 0.15); }
  hit(headshot = false) {
    this.init();
    if (headshot) {
      this._playTone(1350, 2100, 0.07, 'triangle', 0.18);
      setTimeout(() => this._playTone(1750, 2400, 0.06, 'sine', 0.12), 40);
    } else {
      this._playNoise(0.055, 950, 'lowpass', 0.14);
    }
  }
  footstep() { this.init(); this._playNoise(0.045, 420, 'lowpass', 0.055); }
  zombieDie(big = false) { this.init(); this._playTone(big ? 110 : 175, 42, big ? 0.35 : 0.2, 'sawtooth', big ? 0.22 : 0.13); }
  bossRoar() { this.init(); this._playTone(92, 36, 0.85, 'sawtooth', 0.38); this._playNoise(0.75, 380, 'lowpass', 0.32); }
  molotovBreak() { this.init(); this._playNoise(0.22, 3400, 'highpass', 0.28); this._playNoise(0.42, 650, 'lowpass', 0.34); }
  shockwave() { this.init(); this._playTone(960, 110, 0.42, 'sawtooth', 0.26); this._playNoise(0.35, 2400, 'highpass', 0.26); }
  thunder() { this.init(); this._playNoise(1.35, 190, 'lowpass', 0.34); this._playTone(72, 24, 1.1, 'triangle', 0.22); }
  playerHurt() { this.init(); this._playTone(170, 65, 0.22, 'sawtooth', 0.28); this._playNoise(0.16, 520, 'lowpass', 0.24); }
  woodCrack() { this.init(); this._playNoise(0.14, 900, 'bandpass', 0.24); this._playTone(140, 55, 0.11, 'square', 0.14); }
  repair() { this.init(); this._playTone(280, 110, 0.07, 'triangle', 0.22); setTimeout(() => this._playTone(540, 760, 0.08, 'sine', 0.12), 75); }
  explosion() { this.init(); this._playNoise(0.65, 340, 'lowpass', 0.55); this._playTone(95, 22, 0.55, 'sawtooth', 0.42); }
  dash() { this.init(); this._playNoise(0.16, 1800, 'bandpass', 0.18); this._playTone(240, 520, 0.12, 'sine', 0.1); }
  pickup() { this.init(); this._playTone(580, 920, 0.11, 'sine', 0.15); setTimeout(() => this._playTone(880, 1320, 0.12, 'sine', 0.12), 70); }
  buy() { this.init(); this._playTone(520, 780, 0.08, 'triangle', 0.16); setTimeout(() => this._playTone(780, 1170, 0.13, 'triangle', 0.16), 85); }
  ability() { this.init(); this._playTone(360, 720, 0.14, 'triangle', 0.18); setTimeout(() => this._playTone(540, 1080, 0.18, 'sine', 0.16), 70); }
  crateDrop() { this.init(); this._playTone(760, 260, 0.36, 'sine', 0.14); }
  crateOpen() { this.init(); this._playTone(480, 720, 0.08, 'square', 0.12); setTimeout(() => this._playTone(880, 1320, 0.16, 'sine', 0.16), 100); }
  waveStart() { this.init(); this._playTone(130, 110, 0.55, 'sawtooth', 0.22); }
  waveClear() { this.init(); this._playTone(392, 440, 0.16, 'triangle', 0.16); setTimeout(() => this._playTone(659, 784, 0.32, 'triangle', 0.18), 220); }
}

window.SFX = new SoundEngine();
