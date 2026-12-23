  // True (cryptographic) random in [0,1), used everywhere instead of Math.random()
  function trueRandom() {
    const buf = new Uint32Array(1);
    (crypto && crypto.getRandomValues) ? crypto.getRandomValues(buf) : (buf[0] = (Math.random() * 0x100000000) >>> 0);
    return buf[0] / 0x100000000;
  }
  window.trueRandom = trueRandom;
  // ==================== PLATFORM DETECTION ====================
  function detectIsMobile() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const narrow = window.innerWidth <= 768;
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return (coarse && touch) || narrow;
  }
  const IS_MOBILE = detectIsMobile();
  window.IS_MOBILE = IS_MOBILE;
  let currentPlatform = IS_MOBILE ? 'mobile' : 'desktop';
  function applyPlatformUI(plat) {
    currentPlatform = plat;
    document.body.classList.remove('platform-desktop', 'platform-mobile');
    document.body.classList.add(`platform-${plat}`);
    document.querySelectorAll('.plat-btn').forEach(b => {
      b.className = b.dataset.platform === plat
        ? 'plat-btn px-2.5 py-1 rounded-xl text-[11px] font-bold bg-violet-400 text-slate-950 shadow'
        : 'plat-btn px-2.5 py-1 rounded-xl text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white';
    });
  }
  applyPlatformUI(currentPlatform);

  // ==================== AUDIO ENGINE ====================
  class SoundEngine {
    constructor() { this.ctx = null; this.muted = false; this.noiseBuffer = null; }
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        const len = this.ctx.sampleRate * 1.5;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = trueRandom() * 2 - 1;
      } catch (e) { this.ctx = null; }
    }
    toggleMute() { this.muted = !this.muted; return this.muted; }
    playTone(freq, endFreq, dur, type = 'sine', vol = 0.12) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now); gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    }
    playNoise(dur, filterFreq = 400, vol = 0.18, q = 1.0) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now); filter.Q.value = q;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now); gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      src.start(now); src.stop(now + dur + 0.02);
    }
    jump() { this.playTone(220, 480, 0.12, 'triangle', 0.1); }
    hurt() { this.playTone(170, 65, 0.18, 'sawtooth', 0.14); }
    bonk() { this.playTone(320, 120, 0.14, 'square', 0.12); setTimeout(() => this.playTone(180, 600, 0.16, 'sine', 0.12), 55); }
    freeze() { this.playTone(900, 1600, 0.22, 'sine', 0.1); this.playNoise(0.25, 2200, 0.08, 1.5); }
    slip() { this.playTone(700, 220, 0.18, 'sawtooth', 0.11); setTimeout(() => this.playTone(220, 920, 0.18, 'sine', 0.1), 90); }
    magnet() { this.playTone(160, 460, 0.24, 'triangle', 0.12); }
    pickup() { this.playTone(523, 523, 0.1, 'sine', 0.12); setTimeout(() => this.playTone(659, 659, 0.1, 'sine', 0.12), 75); setTimeout(() => this.playTone(784, 784, 0.18, 'sine', 0.12), 150); }
    warning() { this.playTone(440, 660, 0.22, 'sawtooth', 0.07); setTimeout(() => this.playTone(440, 660, 0.22, 'sawtooth', 0.07), 280); }
    explosion() { this.playNoise(0.65, 320, 0.26, 0.7); this.playTone(110, 28, 0.45, 'sawtooth', 0.16); }
    thunder() { this.playNoise(0.95, 580, 0.24, 0.8); setTimeout(() => this.playNoise(0.7, 220, 0.18, 0.5), 160); }
    quake() { this.playNoise(0.35, 130, 0.12, 1.2); }
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.playTone(f, f, 0.22, 'triangle', 0.12), i * 110)); }
    lose() { [330, 277, 220, 165].forEach((f, i) => setTimeout(() => this.playTone(f, f * 0.96, 0.26, 'sawtooth', 0.09), i * 150)); }
  }
  const sfx = new SoundEngine();


  // ===== LOADING SCREEN (shown until boot completes) =====
  (function () {
    try {
      const ls = document.createElement('div');
      ls.id = 'loading-screen';
      ls.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,#0b1220,#1e293b);color:#e2e8f0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';
      ls.innerHTML = '<div style="width:52px;height:52px;border:5px solid #334155;border-top-color:#38bdf8;border-radius:50%;animation:nds-spin .9s linear infinite;margin-bottom:18px;"></div><div style="font-size:19px;font-weight:800;letter-spacing:.04em;">Loading Disaster Survival 3D…</div><div style="margin-top:8px;font-size:12px;color:#94a3b8;">Preparing 3D world</div><style>@keyframes nds-spin{to{transform:rotate(360deg)}}</style>';
      (document.body || document.documentElement).appendChild(ls);
    } catch (e) {}
  })();
  window.__hideLoadingScreen = function () {
    const el = document.getElementById('loading-screen');
    if (el) { el.style.transition = 'opacity .35s ease'; el.style.opacity = '0'; setTimeout(() => { try { el.remove(); } catch (e) {} }, 380); }
  };
