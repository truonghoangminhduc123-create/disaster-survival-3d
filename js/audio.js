// Tiny WebAudio synth engine. No audio files needed.
export class SoundEngine {
  constructor() {
    this.ctx = null; this.muted = false; this.noiseBuf = null; this.master = null; this.ambient = null;
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._startAmbient();
    } catch (e) { this.ctx = null; }
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }
  _startAmbient() {
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf; src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 320;
      const g = this.ctx.createGain(); g.gain.value = 0.05;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start();
      this.ambient = { src, f, g };
    } catch (e) { /* ignore */ }
  }
  setAmbient(intensity) {
    if (!this.ambient) return;
    this.ambient.g.gain.value = 0.04 + intensity * 0.05;
    this.ambient.f.frequency.value = 280 + intensity * 520;
  }
  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  noise(dur, vol = 0.2, freq = 1200, type = 'lowpass', delay = 0) {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t0); s.stop(t0 + dur + 0.03);
  }
  swing() { this.noise(0.16, 0.16, 2600, 'highpass'); this.tone(360, 0.12, 'triangle', 0.08, 180); }
  hit() { this.tone(180, 0.14, 'square', 0.16, 70); this.noise(0.1, 0.16, 900); }
  hurt() { this.tone(240, 0.2, 'sawtooth', 0.14, 90); }
  explode() { this.noise(0.55, 0.42, 700); this.tone(70, 0.5, 'sine', 0.32, 32); }
  pickup() { this.tone(660, 0.09, 'triangle', 0.14); this.tone(990, 0.12, 'triangle', 0.14, null, 0.07); }
  freeze() { this.tone(1300, 0.28, 'sine', 0.12, 320); this.noise(0.22, 0.1, 5200, 'highpass'); }
  magnet() { this.tone(240, 0.32, 'sawtooth', 0.1, 720); }
  slip() { this.tone(520, 0.26, 'sine', 0.14, 130); }
  thunder() { this.noise(0.7, 0.4, 2200); this.tone(55, 0.75, 'sine', 0.28, 28); }
  impact() { this.noise(0.4, 0.32, 420); this.tone(60, 0.36, 'sine', 0.25, 30); }
  click() { this.tone(720, 0.05, 'square', 0.07); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, null, i * 0.11)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.28, 'sawtooth', 0.1, null, i * 0.14)); }
  tick() { this.tone(880, 0.07, 'sine', 0.1); }
}
