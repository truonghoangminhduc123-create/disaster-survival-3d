// Disaster Survival 3D — Remastered: main game loop, rules, tools, bots and camera.
import {
  ARENA, MAPS, MAP_KEYS, DISASTERS, DISASTER_KEYS, TOOLS, BOT_NAMES, BOT_COLORS, PICKUPS,
  rand, pick, clamp, distXZ,
} from './config.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Player, Bot, Pickup, Bomb, Peel } from './entities.js';
import { DisasterManager } from './disasters.js';
import { UI } from './ui.js';

const T = window.THREE;
const mapEnv = (key) => {
  const c = MAPS[key];
  return { skyTop: c.skyTop, skyBottom: c.skyBottom, fog: c.fogColor, fogDensity: c.fogDensity, sun: c.sunColor, sunI: c.sunIntensity };
};
const disasterEnv = (key) => {
  const c = DISASTERS[key];
  return { skyTop: c.skyTop, skyBottom: c.skyBottom, fog: c.fogColor, fogDensity: c.fogDensity, sun: c.sunColor, sunI: c.sunIntensity };
};

// ---------------- particle / effect system ----------------
class FX {
  constructor(game) {
    this.game = game;
    this.boxGeo = new T.BoxGeometry(1, 1, 1);
    this.ringGeo = new T.TorusGeometry(1, 0.07, 6, 36);
    this.mats = new Map();
    this.items = []; this.rings = []; this.beams = [];
  }
  mat(color) {
    if (!this.mats.has(color)) this.mats.set(color, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.6 }));
    return this.mats.get(color);
  }
  burst(x, y, z, color, n = 8, speed = 6, size = 0.3, life = 0.5, gravity = 12) {
    const mat = this.mat(color);
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(this.boxGeo, mat);
      m.scale.setScalar(size * rand(0.5, 1.35));
      m.position.set(x + rand(-0.3, 0.3), y + rand(-0.2, 0.3), z + rand(-0.3, 0.3));
      this.game.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      this.items.push({
        mesh: m, vx: Math.cos(a) * speed * rand(0.3, 1), vy: rand(0.3, 1) * speed, vz: Math.sin(a) * speed * rand(0.3, 1),
        life: life * rand(0.7, 1.25), max: life, g: gravity, spin: rand(-9, 9),
      });
    }
  }
  ring(x, z, r, color) {
    const m = new T.Mesh(this.ringGeo, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }));
    m.rotation.x = Math.PI / 2;
    m.position.set(x, 0.3, z);
    m.scale.set(0.5, 0.5, 1);
    this.game.scene.add(m);
    this.rings.push({ mesh: m, t: 0, dur: 0.45, r });
  }
  beam(x, y, z, dx, dz, len, color) {
    const m = new T.Mesh(this.boxGeo, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }));
    m.scale.set(0.16, 0.16, len);
    m.position.set(x + dx * len / 2, y, z + dz * len / 2);
    m.rotation.y = Math.atan2(dx, dz);
    this.game.scene.add(m);
    this.beams.push({ mesh: m, life: 0.16 });
  }
  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) { if (p.mesh.parent) p.mesh.parent.remove(p.mesh); this.items.splice(i, 1); continue; }
      p.vy -= p.g * dt;
      p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
      if (p.mesh.position.y < 0.1 && p.vy < 0) { p.mesh.position.y = 0.1; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; }
      p.mesh.rotation.x += p.spin * dt; p.mesh.rotation.z += p.spin * dt;
      const s = Math.max(0.02, p.life / p.max);
      p.mesh.scale.setScalar(p.mesh.scale.x * (0.985));
      if (s < 0.25) p.mesh.visible = Math.random() > 0.3;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      const k = clamp(r.t / r.dur, 0, 1);
      const s = 0.5 + k * r.r;
      r.mesh.scale.set(s, s, 1);
      r.mesh.material.opacity = 0.85 * (1 - k);
      if (k >= 1) { if (r.mesh.parent) r.mesh.parent.remove(r.mesh); r.mesh.material.dispose(); this.rings.splice(i, 1); }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      b.mesh.material.opacity = Math.max(0, b.life / 0.16) * 0.75;
      if (b.life <= 0) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); b.mesh.material.dispose(); this.beams.splice(i, 1); }
    }
  }
  clear() {
    for (const p of this.items) if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
    for (const r of this.rings) { if (r.mesh.parent) r.mesh.parent.remove(r.mesh); }
    for (const b of this.beams) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); }
    this.items = []; this.rings = []; this.beams = [];
  }
}

class Game {
  constructor() {
    this.container = document.getElementById('game-container');
    this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 900);

    this.world = new World(this.scene);
    this.audio = new SoundEngine();
    this.dm = new DisasterManager(this);
    this.fx = new FX(this);

    this.actors = [];
    this.bots = [];
    this.pickups = []; this.bombs = []; this.peels = [];

    this.player = new Player(this, { name: 'You', color: 0xf59e0b, isPlayer: true, x: 0, z: 0 });
    for (let i = 0; i < 11; i++) this.bots.push(new Bot(this, { name: BOT_NAMES[i], color: BOT_COLORS[i], x: 40 + i * 2, z: 40 }));
    this.actors = [this.player, ...this.bots];

    this.ui = new UI(this);
    this.input = new Input(this.renderer.domElement, this);

    this.state = 'menu';
    this.paused = false;
    this.round = 0;
    this.roundTime = 0;
    this.stateTimer = 0;
    this.selectedTool = 0;
    this.currentMap = 'metropolis';
    this.currentDisaster = null;
    this.lastMap = null; this.lastDisaster = null;
    this.spectate = null; this.spectateT = 0;
    this.pickupTimer = 0;
    this.hurtFlash = 0;
    this.flashAmt = 0;
    this.shakeAmt = 0;
    this.orbitT = 0;
    this.menuT = 0;
    this.inspectorOpen = false;
    this.inspectorSel = 'You';
    this.inspectorTimer = 0;
    this._sprintBlocked = false;
    this.best = 0; this.bestRound = 0;
    try {
      this.best = parseInt(localStorage.getItem('ds3d_best') || '0', 10) || 0;
      this.bestRound = parseInt(localStorage.getItem('ds3d_best_round') || '0', 10) || 0;
    } catch (e) { /* ignore */ }

    // hidden actors on the menu backdrop
    for (const a of this.actors) a.mesh.visible = false;
    this.world.build('metropolis');
    this.world.applyEnv(mapEnv('metropolis'), true);
    this.ui.showBest(this.best, this.bestRound);
    this.ui.show('title-screen', true);
    this.ui.setHudVisible(false);
    this.ui.setBanner('🌤️', 'READY', '—', 'Pick a map and disaster. Survive until the timer ends.');

    window.addEventListener('resize', () => this.onResize());
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // ================= MENU / PAUSE / PLATFORM =================
  setPlatform(plat) { this.ui.setPlatform(plat); this.audio.init(); this.audio.click(); }
  toggleMute() {
    this.audio.init();
    const muted = this.audio.toggleMute();
    document.querySelectorAll('.js-btn-mute').forEach((b) => (b.textContent = muted ? '🔇' : '🔊'));
  }
  startGame() {
    this.audio.init();
    this.audio.click();
    this.player.score = 0;
    for (const b of this.bots) b.score = 0;
    this.round = 0;
    this.ui.show('title-screen', false);
    this.ui.show('pause-screen', false);
    this.paused = false;
    this.startRound();
  }
  backToMenu() {
    this.paused = false;
    this.ui.show('pause-screen', false);
    this.ui.show('winners-overlay', false);
    this.ui.show('inspector-modal', false);
    this.inspectorOpen = false;
    this.dm.clear();
    this.clearEntities();
    this.fx.clear();
    for (const a of this.actors) { a.alive = true; a.mesh.visible = false; }
    this.world.build('metropolis');
    this.world.applyEnv(mapEnv('metropolis'), true);
    this.state = 'menu';
    this.ui.setHudVisible(false);
    this.ui.show('title-screen', true);
    this.ui.showBest(this.best, this.bestRound);
    this.audio.setAmbient(0.1);
  }
  togglePause(force) {
    if (this.state !== 'playing' && this.state !== 'countdown') return;
    const next = force === undefined ? !this.paused : !!force;
    if (next === this.paused) return;
    this.paused = next;
    this.ui.show('pause-screen', this.paused);
    this.audio.click();
  }
  toggleInspector(force) {
    if (this.state === 'menu') return;
    const next = force === undefined ? !this.inspectorOpen : !!force;
    this.inspectorOpen = next;
    this.ui.show('inspector-modal', next);
    if (next) { this.inspectorTimer = 0; this.renderInspector(); }
    this.audio.click();
  }
  inspectorSelect(name) {
    this.inspectorSel = name;
    this.renderInspector();
  }
  inspectorNearest() {
    let best = null, bd = Infinity;
    for (const a of this.actors) {
      if (a === this.player) continue;
      const d = distXZ(a.pos.x, a.pos.z, this.player.pos.x, this.player.pos.z);
      if (d < bd) { bd = d; best = a; }
    }
    if (best) this.inspectorSelect(best.name);
  }
  renderInspector() {
    if (!this.player || !this.ui) return;
    if (this.inspectorSel !== 'You' && !this.actors.some((a) => a.name === this.inspectorSel)) this.inspectorSel = 'You';
    this.ui.renderInspector(this);
  }

  onKey(code) {
    if (this.state === 'menu') {
      if (code === 'Enter' || code === 'Space') this.startGame();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.inspectorOpen) this.toggleInspector(false);
      else this.togglePause();
    } else if (code === 'KeyM') this.toggleMute();
    else if (code === 'KeyI') this.toggleInspector();
    else if (code.startsWith('Digit')) {
      const n = parseInt(code.slice(5), 10) - 1;
      if (n >= 0 && n < TOOLS.length) this.selectTool(n);
    }
  }
  selectTool(idx) {
    if (idx < 0 || idx >= TOOLS.length) return;
    if (this.state === 'menu') return;
    this.selectedTool = idx;
    this.player.tool = idx;
    this.audio.init();
    this.audio.click();
    this.ui.refreshTools();
  }

  // ================= ROUND FLOW =================
  aliveCount() {
    let n = 0;
    for (const a of this.actors) if (a.alive) n++;
    return n;
  }
  clearEntities() {
    for (const pk of this.pickups) pk.dispose();
    this.pickups = [];
    for (const b of this.bombs) b.dispose();
    this.bombs = [];
    for (const p of this.peels) p.dispose();
    this.peels = [];
  }

  startRound() {
    this.round++;
    const map = pick(MAP_KEYS.filter((k) => k !== this.lastMap));
    const dis = pick(DISASTER_KEYS.filter((k) => k !== this.lastDisaster));
    this.lastMap = map; this.lastDisaster = dis;
    this.currentMap = map; this.currentDisaster = dis;

    this.dm.clear();
    this.clearEntities();
    this.fx.clear();
    this.world.build(map);
    this.world.applyEnv(mapEnv(map), true);

    const sp = this.world.spawnPoints.slice().sort(() => Math.random() - 0.5);
    this.actors.forEach((a, i) => {
      const p = sp[i % sp.length] || { x: 0, z: 0 };
      a.resetForRound(clamp(p.x + rand(-1.2, 1.2), -ARENA.half + 2, ARENA.half - 2), clamp(p.z + rand(-1.2, 1.2), -ARENA.half + 2, ARENA.half - 2));
      a.tool = 0;
      if (!a.isPlayer) {
        a.brain = { type: 'wander', target: null, attackTarget: null, label: 'Wander', tree: null };
        a.thinkTimer = Math.random() * 0.25;
        a.wander = null; a.wanderT = 0;
        a.attackCd = 0;
        a.aim = null;
      }
    });
    this.selectedTool = 0;
    this.player.tool = 0;
    this._sprintBlocked = false;
    this.hurtFlash = 0; this.flashAmt = 0; this.shakeAmt = 0;
    this.pickupTimer = 0.4;
    this.spectate = null; this.spectateT = 0;
    this.orbitT = 0;

    this.state = 'countdown';
    this.stateTimer = 3.2;
    this.roundTime = DISASTERS[dis].duration;
    if (this.input) { this.input.camYaw = this.player.yaw + Math.PI; this.input.camPitch = 0.42; this.input.camDist = 10.5; }
    this.ui.show('winners-overlay', false);
    this.ui.show('pause-screen', false);
    this.ui.setHudVisible(true);
    this.ui.showBest(this.best, this.bestRound);
    this.ui.setBanner('⚠️', 'GET READY', '3s', `${MAPS[map].name} · ${DISASTERS[dis].name}: ${DISASTERS[dis].tip}`);
    this.ui.updateHud();
    this.audio.init();
    this.audio.setAmbient(0.15);
  }

  beginPlaying() {
    this.state = 'playing';
    this.dm.start(this.currentDisaster);
    this.roundTime = DISASTERS[this.currentDisaster].duration;
    this.audio.tone(880, 0.16, 'triangle', 0.16);
    this.ui.toast(`${DISASTERS[this.currentDisaster].icon} ${DISASTERS[this.currentDisaster].name}!`);
    this.ui.feed(`<b>Round ${this.round}</b> · ${MAPS[this.currentMap].name} · ${DISASTERS[this.currentDisaster].name}`, 'sys');
  }

  endRound() {
    if (this.state !== 'playing') return;
    this.state = 'roundend';
    this.stateTimer = 6.5;
    this.dm.clear();
    this.world.setWaterLevel(ARENA.waterBase);
    this.world.applyEnv(mapEnv(this.currentMap), true);
    this.clearEntities();
    this.fx.clear();
    this.audio.setAmbient(0.1);

    const alive = this.actors.filter((a) => a.alive);
    for (const a of alive) a.score += 150;
    const survived = this.player.alive;
    if (survived) { this.audio.win(); this.ui.toast('🎉 You survived! +150 pts'); }
    else this.audio.lose();
    if (this.player.score > this.best) {
      this.best = Math.floor(this.player.score);
      this.bestRound = Math.max(this.bestRound, this.round);
      try { localStorage.setItem('ds3d_best', String(this.best)); localStorage.setItem('ds3d_best_round', String(this.bestRound)); } catch (e) { /* ignore */ }
    }
    const survivors = alive.slice().sort((a, b) => b.score - a.score);
    this.ui.showWinners(survivors, this.actors.length, this.currentDisaster, survived);
    this.ui.updateWinnersTimer(this.stateTimer);
    this.ui.show('winners-overlay', true);
    this.ui.show('pause-screen', false);
    this.paused = false;
    if (this.player.score > 0) this.ui.showBest(this.best, this.bestRound);
  }

  // ================= DEATH & FEEDBACK =================
  flash(v) {
    this.flashAmt = Math.max(this.flashAmt, v);
  }
  shake(v) {
    this.shakeAmt = Math.max(this.shakeAmt, v);
  }
  onPlayerHurt(k) {
    this.hurtFlash = Math.max(this.hurtFlash, k);
    this.shakeAmt = Math.max(this.shakeAmt, k * 0.6);
    this.audio.hurt();
  }
  onActorDeath(actor, cause, attacker) {
    let html;
    const tone = actor.isPlayer ? 'bad' : 'neutral';
    if (attacker && attacker !== actor) {
      html = `<b>${attacker.name}</b> eliminated <b>${actor.name}</b><span class="feed-cause">${cause}</span>`;
      attacker.score += 75;
    } else {
      html = `<b>${actor.name}</b>${cause ? `<span class="feed-cause">${cause}</span>` : ''}`;
    }
    this.ui.feed(html, tone);
    if (actor.isPlayer) {
      this.spectate = null; this.spectateT = 0;
      this.ui.toast('☠ You were eliminated — spectating');
      this.audio.lose();
      this.world.moveActor(actor, 0, 0);
    } else if (attacker === this.player) {
      this.audio.tone(880, 0.1, 'triangle', 0.14);
    }
    if (this.state === 'playing' && this.aliveCount() <= 1) this.endRound();
  }

  // ================= TOOLS =================
  aimDir(actor) {
    if (actor.isPlayer) {
      const y = this.input.camYaw;
      return { x: -Math.sin(y), z: -Math.cos(y) };
    }
    if (actor.aim) return actor.aim;
    return { x: Math.sin(actor.yaw), z: Math.cos(actor.yaw) };
  }

  tryUseTool(actor) {
    if (this.state !== 'playing' || !actor.alive || actor.frozen > 0 || actor.stun > 0) return;
    const idx = actor.tool;
    const tool = TOOLS[idx];
    if (!tool || actor.cooldowns[idx] > 0) return;
    const aim = this.aimDir(actor);
    if (tool.id === 'sword') {
      actor.cooldowns[idx] = tool.cooldown;
      actor.swing = 0.28;
      this.audio.swing();
      let hit = false;
      for (const o of this.actors) {
        if (o === actor || !o.alive) continue;
        const dx = o.pos.x - actor.pos.x, dz = o.pos.z - actor.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 3.7 || Math.abs(o.pos.y - actor.pos.y) > 2.2) continue;
        const dot = d > 0.01 ? (dx / d) * aim.x + (dz / d) * aim.z : 1;
        if (dot < 0.2) continue;
        o.applyDamage(34, `Blade of ${actor.name}`, actor);
        o.knock((dx / (d || 1)) * 15, (dz / (d || 1)) * 15, 4.5);
        if (o.frozen > 0) { o.frozen = 0; o.setFrozenVisual(false); }
        this.fx.burst(o.pos.x, 1.3, o.pos.z, 0xffe4a3, 8, 5, 0.22, 0.35, 6);
        hit = true;
      }
      if (hit) this.audio.hit();
    } else if (tool.id === 'bomb') {
      if (actor.bombs <= 0) {
        if (actor === this.player) this.ui.toast('💣 No bombs — they recharge over time');
        return;
      }
      actor.bombs--;
      actor.cooldowns[idx] = tool.cooldown;
      this.bombs.push(new Bomb(this.scene, actor, actor.pos.x + aim.x * 1.1, actor.pos.y + 1.7, actor.pos.z + aim.z * 1.1, aim.x * 17, 8.5, aim.z * 17));
      this.audio.tone(220, 0.16, 'triangle', 0.12, 520);
    } else if (tool.id === 'freeze') {
      actor.cooldowns[idx] = tool.cooldown;
      this.audio.freeze();
      this.fx.beam(actor.pos.x, actor.pos.y + 1.4, actor.pos.z, aim.x, aim.z, 10, 0x7dd3fc);
      let hit = false;
      for (const o of this.actors) {
        if (o === actor || !o.alive) continue;
        const dx = o.pos.x - actor.pos.x, dz = o.pos.z - actor.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 10 || Math.abs(o.pos.y - actor.pos.y) > 2.5) continue;
        const dot = d > 0.01 ? (dx / d) * aim.x + (dz / d) * aim.z : 1;
        if (dot < 0.68) continue;
        o.frozen = Math.max(o.frozen, 2.4);
        o.setFrozenVisual(true);
        o.applyDamage(8, `Freeze Ray of ${actor.name}`, actor);
        this.fx.burst(o.pos.x, 1.2, o.pos.z, 0x7dd3fc, 6, 3, 0.22, 0.5, 2);
        hit = true;
      }
      if (hit) this.audio.hit();
    } else if (tool.id === 'magnet') {
      actor.cooldowns[idx] = tool.cooldown;
      this.audio.magnet();
      this.fx.ring(actor.pos.x, actor.pos.z, 9, 0x38bdf8);
      for (const pk of this.pickups) {
        const dx = actor.pos.x - pk.x, dz = actor.pos.z - pk.z;
        const d = Math.hypot(dx, dz);
        if (d < 15 && d > 0.2) {
          pk.x += (dx / d) * Math.min(d, 7);
          pk.z += (dz / d) * Math.min(d, 7);
          pk.group.position.set(pk.x, 0, pk.z);
        }
      }
      for (const o of this.actors) {
        if (o === actor || !o.alive) continue;
        const dx = actor.pos.x - o.pos.x, dz = actor.pos.z - o.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 8 || d < 0.01 || Math.abs(o.pos.y - actor.pos.y) > 3) continue;
        o.knock((dx / d) * 16, (dz / d) * 16, 2);
        o.applyDamage(10, `Magnet of ${actor.name}`, actor);
        this.fx.burst(o.pos.x, 1.2, o.pos.z, 0x38bdf8, 4, 3, 0.18, 0.35, 2);
      }
    } else if (tool.id === 'banana') {
      actor.cooldowns[idx] = tool.cooldown;
      this.audio.slip();
      if (this.peels.length >= 8) { const old = this.peels.shift(); old.dispose(); }
      const peel = new Peel(this.scene, actor.pos.x + aim.x * 1.4, actor.pos.z + aim.z * 1.4);
      peel.owner = actor;
      this.peels.push(peel);
    }
    if (actor === this.player) this.ui.refreshTools();
  }

  explode(x, y, z, radius, dmg, owner) {
    this.fx.burst(x, y + 0.5, z, 0xfb923c, 22, 11, 0.45, 0.62, 14);
    this.fx.burst(x, y + 0.5, z, 0x1f2937, 10, 7, 0.5, 0.8, 8);
    this.fx.ring(x, z, radius, 0xfb923c);
    this.audio.explode();
    const pd = distXZ(this.player.pos.x, this.player.pos.z, x, z);
    if (pd < radius * 4) this.shakeAmt = Math.max(this.shakeAmt, (1 - pd / (radius * 4)) * 1.0);
    for (const a of this.actors) {
      if (!a.alive) continue;
      const d = distXZ(a.pos.x, a.pos.z, x, z);
      if (d > radius || Math.abs(a.pos.y - y) > 4) continue;
      const falloff = 1 - 0.6 * (d / radius);
      const self = a === owner;
      const nx = d > 0.01 ? (a.pos.x - x) / d : 1;
      const nz = d > 0.01 ? (a.pos.z - z) / d : 0;
      a.knock(nx * 17 * falloff, nz * 17 * falloff, (self ? 4 : 7) * falloff);
      a.applyDamage(dmg * falloff * (self ? 0.35 : 1), self ? 'Own bomb' : `Bomb of ${owner.name}`, self ? null : owner);
    }
  }

  // ================= UPDATES: ACTORS =================
  updatePlayer(dt) {
    const p = this.player, inp = this.input;
    if (!p.alive) return;
    const yaw = inp.camYaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = -fz, rz = fx;
    const mv = inp.moveVector();
    let dx = fx * mv.y + rx * mv.x;
    let dz = fz * mv.y + rz * mv.x;
    const len = Math.hypot(dx, dz);
    const canAct = p.frozen <= 0 && p.stun <= 0;
    if (len > 0.001) { dx /= len; dz /= len; }
    const moving = len > 0.1;
    const wantSprint = inp.isSprinting() && moving && canAct;
    if (wantSprint && !this._sprintBlocked && p.stamina > 0) {
      p.stamina = Math.max(0, p.stamina - 20 * dt);
      if (p.stamina <= 0) this._sprintBlocked = true;
    } else {
      p.stamina = Math.min(100, p.stamina + 15 * dt);
      if (p.stamina >= 25) this._sprintBlocked = false;
    }
    const sprinting = wantSprint && !this._sprintBlocked;
    let speed = 7.4 * p.speedMult * (sprinting ? 1.45 : 1);
    if (p.pos.y + 1.0 < this.world.waterY) speed *= 0.58;
    const vx = canAct ? dx * speed : 0, vz = canAct ? dz * speed : 0;
    this.world.moveActor(p, (vx + p.ext.x) * dt, (vz + p.ext.z) * dt);
    if (canAct && moving) p.yaw = Math.atan2(dx, dz);
    const jump = inp.consumeJump();
    if (jump && canAct && p.grounded) {
      p.vy = 9.6; p.grounded = false;
      this.audio.tone(300, 0.12, 'sine', 0.07, 520);
    }
    if (inp.consumeUse() && canAct) this.tryUseTool(p);
    p.updatePhysics(dt);
  }

  updateBots(dt) {
    for (const b of this.bots) {
      if (!b.alive) continue;
      if (b.frozen > 0 || b.stun > 0) {
        this.world.moveActor(b, b.ext.x * dt, b.ext.z * dt);
        b.updatePhysics(dt);
        continue;
      }
      b.thinkTimer -= dt;
      if (b.thinkTimer <= 0) {
        b.thinkTimer = 0.2 + Math.random() * 0.14;
        this.botThink(b);
      }
      const brain = b.brain;
      let dx = 0, dz = 0;
      const tgt = brain.target;
      if (tgt) {
        const tx = tgt.x - b.pos.x, tz = tgt.z - b.pos.z;
        const d = Math.hypot(tx, tz);
        const stop = tgt.stopDist || 0.8;
        if (d > stop) {
          dx = tx / d; dz = tz / d;
          const feet = b.pos.y, r = b.radius * 0.85;
          if (this.world.blockedAt(b.pos.x + dx * 1.3, b.pos.z + dz * 1.3, feet, r, b.height)) {
            const base = Math.atan2(dx, dz);
            let found = false;
            for (const off of [0.6, -0.6, 1.1, -1.1, 1.7, -1.7]) {
              const nx = Math.sin(base + off), nz = Math.cos(base + off);
              if (!this.world.blockedAt(b.pos.x + nx * 1.3, b.pos.z + nz * 1.3, feet, r, b.height)) { dx = nx; dz = nz; found = true; break; }
            }
            if (!found) { dx = -dx; dz = -dz; }
          }
          b.yaw = Math.atan2(dx, dz);
        }
      }
      const urgent = brain.type === 'flee' || brain.type === 'shelter' || brain.type === 'high' || brain.type === 'heat';
      const sprint = urgent && b.stamina > 8;
      if (sprint) b.stamina = Math.max(0, b.stamina - 15 * dt);
      else b.stamina = Math.min(100, b.stamina + 12 * dt);
      let speed = 6.8 * b.speedMult * (sprint ? 1.36 : 1);
      if (b.pos.y + 1.0 < this.world.waterY) speed *= 0.58;
      this.world.moveActor(b, (dx * speed + b.ext.x) * dt, (dz * speed + b.ext.z) * dt);
      if (b.grounded && (dx || dz) && urgent && this.world.blockedAt(b.pos.x + dx * 1.1, b.pos.z + dz * 1.1, b.pos.y, b.radius * 0.85, b.height)) b.vy = 9.6;
      b.updatePhysics(dt);

      // melee combat
      if (b.attackCd > 0) b.attackCd -= dt;
      const foe = brain.attackTarget;
      if (foe && foe.alive) {
        const d = distXZ(b.pos.x, b.pos.z, foe.pos.x, foe.pos.z);
        if (d < 2.75 && Math.abs(foe.pos.y - b.pos.y) < 2.2 && b.attackCd <= 0) {
          b.attackCd = 0.95;
          b.swing = 0.28;
          b.yaw = Math.atan2(foe.pos.x - b.pos.x, foe.pos.z - b.pos.z);
          foe.applyDamage(15, `Blade of ${b.name}`, b);
          foe.knock(((foe.pos.x - b.pos.x) / (d || 1)) * 9, ((foe.pos.z - b.pos.z) / (d || 1)) * 9, 2.5);
          this.fx.burst(foe.pos.x, 1.3, foe.pos.z, 0xffe4a3, 5, 4, 0.2, 0.3, 6);
          if (d < 12) this.audio.hit();
        }
      }
    }
  }

  nearestEnemy(b, range) {
    let best = null, bd = range;
    for (const o of this.actors) {
      if (o === b || !o.alive) continue;
      if (Math.abs(o.pos.y - b.pos.y) > 4) continue;
      const d = distXZ(b.pos.x, b.pos.z, o.pos.x, o.pos.z);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  safeShelter(x, z) {
    const list = this.world.shelters.slice().sort((a, b) => distXZ(a.cx, a.cz, x, z) - distXZ(b.cx, b.cz, x, z));
    for (const s of list) {
      if (!this.dm.fireAt(s.cx, s.cz)) return { x: s.cx, z: s.cz, name: 'Shelter', tag: 'shelter' };
    }
    const h = this.world.nearestSafe('high', x, z);
    return h ? { x: h.x, z: h.z, name: 'High ground', tag: 'high' } : { x: 0, z: 0, name: 'Center', tag: 'open' };
  }

  botThink(b) {
    const w = this.world, dm = this.dm, key = dm.key;
    const th = dm.threatAt(b.pos.x, b.pos.z, b.pos.y);
    const hp = b.hp;
    const foe = this.nearestEnemy(b, 10);
    let type = 'wander', target = null, attackTarget = null, label = 'Wander';
    let fix = null;

    // 1. Disaster response
    if (key === 'meteor' || key === 'lightning' || key === 'acid') {
      fix = this.safeShelter(b.pos.x, b.pos.z);
      if (fix) { type = 'shelter'; label = 'Shelter'; target = { x: fix.x, z: fix.z, stopDist: 1.0 }; }
    } else if (key === 'blizzard') {
      const s = this.safeShelter(b.pos.x, b.pos.z);
      let best = s ? { ...s } : null;
      const heat = w.nearestSafe('heat', b.pos.x, b.pos.z);
      if (heat) {
        const h = { x: heat.x, z: heat.z, name: 'Bonfire', tag: 'heat' };
        if (!best || distXZ(b.pos.x, b.pos.z, h.x, h.z) < distXZ(b.pos.x, b.pos.z, best.x, best.z)) best = h;
      }
      if (best) { fix = best; type = best.tag === 'heat' ? 'heat' : 'shelter'; label = best.tag === 'heat' ? 'Warm up' : 'Shelter'; target = { x: best.x, z: best.z, stopDist: 1.6 }; }
    } else if (key === 'flood') {
      const s = w.nearestSafe('high', b.pos.x, b.pos.z);
      if (s && (w.waterY > -1.6 || th.level > 0.25)) { fix = { x: s.x, z: s.z, name: 'High ground', tag: 'high' }; type = 'high'; label = 'Climb'; target = { x: s.x, z: s.z, stopDist: 1.0 }; }
    } else if (key === 'tornado') {
      const tn = dm.tornadoPos();
      if (tn && th.level > 0.18) {
        const dx = b.pos.x - tn.x, dz = b.pos.z - tn.z;
        const d = Math.hypot(dx, dz) || 1;
        let tx = clamp(b.pos.x + (dx / d) * 26, -ARENA.half + 5, ARENA.half - 5);
        let tz = clamp(b.pos.z + (dz / d) * 26, -ARENA.half + 5, ARENA.half - 5);
        if (distXZ(tx, tz, tn.x, tn.z) < 22) { tx = clamp(-tn.x, -ARENA.half + 5, ARENA.half - 5); tz = clamp(-tn.z, -ARENA.half + 5, ARENA.half - 5); }
        fix = { x: tx, z: tz, name: 'Run from tornado', tag: 'flee' };
        type = 'flee'; label = 'Flee'; target = { x: tx, z: tz, stopDist: 0.5 };
      }
    } else if (key === 'wildfire') {
      if (th.level > 0.3) {
        const s = this.safeShelter(b.pos.x, b.pos.z);
        if (s) { fix = s; type = 'flee'; label = 'Flee fire'; target = { x: s.x, z: s.z, stopDist: 1.0 }; }
      }
    } else if (key === 'quake') {
      let near = null, nd = Infinity;
      for (const h of dm.hazards) {
        if (h.struck) continue;
        const d = distXZ(b.pos.x, b.pos.z, h.x, h.z);
        if (d < nd) { nd = d; near = h; }
      }
      if (near && nd < near.r + 3.5) {
        const dx = b.pos.x - near.x, dz = b.pos.z - near.z, d = Math.hypot(dx, dz) || 1;
        fix = { x: clamp(b.pos.x + (dx / d) * 11, -ARENA.half + 4, ARENA.half - 4), z: clamp(b.pos.z + (dz / d) * 11, -ARENA.half + 4, ARENA.half - 4), name: 'Dodge debris', tag: 'flee' };
        type = 'flee'; label = 'Dodge'; target = { x: fix.x, z: fix.z, stopDist: 0.5 };
      }
    }

    // 2. If hiding, keep brawling with nearby rivals (but do not leave cover)
    if (fix && foe && th.level < 0.45) attackTarget = foe;

    // 3. Low health -> medkit
    let loot = null;
    if (!fix && hp < 55) {
      let bd = 40;
      for (const pk of this.pickups) {
        if (pk.type !== 'medkit' && !(pk.type === 'shield' && b.shield < 20)) continue;
        const d = distXZ(b.pos.x, b.pos.z, pk.x, pk.z);
        if (d < bd) { bd = d; loot = pk; }
      }
      if (loot) { type = 'loot'; label = 'Loot'; target = { x: loot.x, z: loot.z, stopDist: 0.8 }; }
    }

    // 4. Fight
    if (!fix && !loot && foe && th.level < 0.3) {
      type = 'fight'; label = 'Fight';
      target = { x: foe.pos.x, z: foe.pos.z, stopDist: 2.1 };
      attackTarget = foe;
      if (foe.isPlayer && b.bombs > 0 && b.lootBombCd === undefined) b.lootBombCd = 0;
    }

    // 5. Wander
    if (!target) {
      type = 'wander'; label = 'Wander';
      b.wanderT -= 0.25;
      if (!b.wander || b.wanderT <= 0 || distXZ(b.pos.x, b.pos.z, b.wander.x, b.wander.z) < 2.5) {
        const spots = w.pickupSpots;
        if (spots.length) {
          const s = pick(spots);
          b.wander = { x: s.x + rand(-2, 2), z: s.z + rand(-2, 2) };
        } else b.wander = { x: rand(-30, 30), z: rand(-30, 30) };
        b.wanderT = rand(5, 9);
      }
      target = { x: b.wander.x, z: b.wander.z, stopDist: 1.0 };
    }

    // Decision tree for the AI inspector
    const threatNode = { label: `Threat: ${th.label}`, score: th.level, meta: `level ${th.level.toFixed(2)} · water ${w.waterY.toFixed(1)} · ${dm.cfg ? dm.cfg.name : 'Calm'}`, children: [] };
    if (fix) threatNode.children.push({ label: `→ ${fix.name} (${fix.x.toFixed(0)}, ${fix.z.toFixed(0)})`, score: 0.95, meta: 'Move to the safe spot', chosen: true });
    else threatNode.children.push({ label: '→ Hold position', score: 0.1, meta: 'No immediate hazard at this spot', chosen: true });
    const lootNode = { label: 'Loot: medkit / shield', score: loot ? 0.8 : 0.05, meta: `HP ${Math.round(hp)}/100 · bombs ${b.bombs}` };
    const fightNode = { label: foe ? `Fight ${foe.name}` : 'Fight: no target', score: attackTarget ? 0.6 : 0.05, meta: foe ? `${distXZ(b.pos.x, b.pos.z, foe.pos.x, foe.pos.z).toFixed(1)}m away` : 'No enemy within 10m' };
    const wanderNode = { label: 'Wander the arena', score: 0.25, meta: `Stamina ${Math.round(b.stamina)}%` };
    const nodes = [threatNode, lootNode, fightNode, wanderNode];
    let chosenIdx = 3;
    if (fix) chosenIdx = 0;
    else if (loot) chosenIdx = 1;
    else if (attackTarget) chosenIdx = 2;
    nodes.forEach((n, i) => { n.chosen = i === chosenIdx; });
    if (chosenIdx === 0) threatNode.score = Math.max(threatNode.score, 0.9);
    const tree = {
      label: `SURVIVE(${b.name})`, score: 1, chosen: true,
      meta: `State: ${label} · HP ${Math.round(hp)} · Score ${Math.floor(b.score)}`, children: nodes,
    };
    b.brain = { type, target, attackTarget, label, tree };
    b.target = target;
  }

  playerTree() {
    const p = this.player, w = this.world, dm = this.dm;
    const th = dm.threatAt(p.pos.x, p.pos.z, p.pos.y);
    const tool = TOOLS[this.selectedTool];
    const cd = p.cooldowns[this.selectedTool];
    const covered = !!w.isSheltered(p.pos.x, p.pos.y, p.pos.z);
    const warm = covered || !!w.isNearHeat(p.pos.x, p.pos.z);
    const nodes = [
      { label: `Hazard: ${th.label}`, score: th.level, chosen: th.level > 0.3, meta: `level ${th.level.toFixed(2)} · water ${w.waterY.toFixed(1)}`, children: [] },
      { label: `Tool: ${tool.name}`, score: cd <= 0 ? 0.7 : 0.2, chosen: cd <= 0 && th.level <= 0.3, meta: cd <= 0 ? 'Ready to use' : `Cooling down ${cd.toFixed(2)}s · bombs ${p.bombs}` },
      { label: 'Shelter status', score: covered ? 0.5 : 0.15, chosen: false, meta: warm ? 'Covered / warm — safe from meteors, acid, rain and lightning' : 'Exposed — find a roof or high ground' },
      { label: 'Keep moving', score: 0.4, chosen: cd > 0 && th.level <= 0.3, meta: `HP ${Math.round(p.hp)} · stamina ${Math.round(p.stamina)}% · score ${Math.floor(p.score)}` },
    ];
    if (!nodes.some((n) => n.chosen)) nodes[3].chosen = true;
    return { label: `SURVIVE(${p.name})`, score: 1, chosen: true, meta: `Manual control · Round ${this.round} · ${dm.cfg ? dm.cfg.name : 'Calm'}`, children: nodes };
  }

  updatePickups(dt) {
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0 && this.pickups.length < 7 && this.world.pickupSpots.length) {
      this.pickupTimer = 3.4;
      for (let tries = 0; tries < 6; tries++) {
        const s = pick(this.world.pickupSpots);
        if (this.pickups.some((p) => distXZ(p.x, p.z, s.x, s.z) < 6)) continue;
        const r = Math.random();
        const type = r < 0.45 ? 'medkit' : r < 0.75 ? 'shield' : 'ammo';
        this.pickups.push(new Pickup(this.scene, type, s.x, s.z));
        break;
      }
    }
    for (const pk of this.pickups) pk.update(dt);
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      let taken = false;
      for (const a of this.actors) {
        if (!a.alive || Math.abs(a.pos.y) > 2.2) continue;
        if (distXZ(a.pos.x, a.pos.z, pk.x, pk.z) > 1.5) continue;
        const def = PICKUPS[pk.type];
        if (pk.type === 'medkit' && a.hp >= a.maxHp) continue;
        if (pk.type === 'shield' && a.shield >= a.maxShield) continue;
        if (pk.type === 'ammo' && a.bombs >= 5) continue;
        if (pk.type === 'medkit') a.heal(def.heal);
        else if (pk.type === 'shield') a.addShield(def.shield);
        else a.bombs = Math.min(5, a.bombs + def.bombs);
        a.score += 5;
        this.fx.burst(pk.x, 1.0, pk.z, def.color, 8, 4, 0.24, 0.45, 4);
        if (a === this.player) {
          this.audio.pickup();
          this.ui.toast(pk.type === 'medkit' ? '✚ +35 HP' : pk.type === 'shield' ? '◆ +45 Shield' : '● +2 Bombs');
          this.ui.refreshTools();
        }
        pk.dispose();
        this.pickups.splice(i, 1);
        taken = true;
        break;
      }
      if (taken) continue;
    }
  }

  updateBombs(dt) {
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      const boom = b.update(dt);
      if (boom) {
        this.explode(b.pos.x, b.pos.y, b.pos.z, 5.6, 55, b.owner);
        b.dispose();
        this.bombs.splice(i, 1);
      }
    }
  }

  updatePeels(dt) {
    for (let i = this.peels.length - 1; i >= 0; i--) {
      const pk = this.peels[i];
      pk.life -= dt;
      let victim = null;
      if (pk.life > 0) {
        for (const a of this.actors) {
          if (!a.alive || a.slipImmune > 0 || a.frozen > 0 || !a.grounded) continue;
          if (Math.abs(a.pos.y) > 1.2) continue;
          if (distXZ(a.pos.x, a.pos.z, pk.x, pk.z) < 1.35) { victim = a; break; }
        }
      }
      if (victim) {
        victim.stun = Math.max(victim.stun, 1.4);
        victim.slipImmune = 2.6;
        victim.vy = 4.2; victim.grounded = false;
        const owner = pk.owner;
        if (owner && owner !== victim) {
          victim.applyDamage(12, `Slipped on ${owner.name}'s peel`, owner);
          if (victim.isPlayer) this.ui.toast('🍌 You slipped!');
          if (owner === this.player) { this.ui.toast(`🍌 ${victim.name} slipped!`); this.audio.slip(); }
        }
        pk.dispose();
        this.peels.splice(i, 1);
        continue;
      }
      if (pk.life <= 0) { pk.dispose(); this.peels.splice(i, 1); }
    }
  }

  // ================= CAMERA / ENV / VIGNETTES =================
  updateCamera(dt) {
    const p = this.player;
    let tgt = p;
    let yaw = this.input.camYaw, pitch = this.input.camPitch, dist = this.input.camDist;
    if (!p.alive) {
      this.spectateT += dt;
      if (!this.spectate || !this.spectate.alive) {
        const alive = this.bots.filter((b) => b.alive);
        this.spectate = alive.length ? alive.reduce((a, b) => (a.score >= b.score ? a : b)) : null;
      }
      if (this.spectate) {
        tgt = this.spectate;
        yaw = this.input.camYaw + Math.sin(this.spectateT * 0.25) * 0.8;
        dist = 12;
      }
    }
    const tx = tgt.pos.x, tz = tgt.pos.z;
    const ty = Math.max(tgt.pos.y + 1.7, this.world.waterY + 1.2);
    const cosP = Math.cos(pitch);
    const ox = Math.sin(yaw) * cosP * dist, oy = Math.sin(pitch) * dist, oz = Math.cos(yaw) * cosP * dist;
    const desired = new T.Vector3(tx + ox, Math.max(this.world.waterY + 0.9, ty + oy), tz + oz);
    const k = 1 - Math.exp(-dt * 11);
    this.camera.position.lerp(desired, k);
    const sh = this.shakeAmt + this.dm.shake;
    if (sh > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * sh * 0.8;
      this.camera.position.y += (Math.random() - 0.5) * sh * 0.8;
    }
    this.camera.lookAt(tx, ty - 0.25, tz);
  }

  updateOrbitCamera(dt) {
    this.orbitT += dt;
    const a = this.orbitT * 0.2;
    this.camera.position.set(Math.sin(a) * 54, 34, Math.cos(a) * 54);
    this.camera.lookAt(0, 3, 0);
  }

  updateEnv() {
    if (this.dm.active) {
      this.world.applyEnv(disasterEnv(this.dm.key));
      this.audio.setAmbient(0.85);
    } else {
      this.world.applyEnv(mapEnv(this.currentMap));
      this.audio.setAmbient(0.15);
    }
  }

  updateVignettes(dt) {
    const p = this.player;
    const t = { damage: this.hurtFlash, water: 0, acid: 0, fire: 0, ice: 0 };
    if (this.state === 'playing' && p.alive) {
      if (p.pos.y + 1.0 < this.world.waterY) t.water = 1;
      if (this.dm.key === 'acid' && !this.world.isSheltered(p.pos.x, p.pos.y, p.pos.z)) t.acid = 0.75;
      if (this.dm.key === 'blizzard' && !this.world.isSheltered(p.pos.x, p.pos.y, p.pos.z) && !this.world.isNearHeat(p.pos.x, p.pos.z)) t.ice = 0.75;
      if (this.dm.key === 'wildfire' && this.dm.fireAt(p.pos.x, p.pos.z)) t.fire = 0.8;
    }
    this.ui.setVignettes(t);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.4);
    this.flashAmt = Math.max(0, this.flashAmt - dt * 2.8);
    this.ui.setFlash(this.flashAmt);
  }

  // ================= MAIN LOOP =================
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;

    if (this.state === 'menu') {
      this.menuT += dt;
      this.world.update(dt);
      const a = this.menuT * 0.085;
      this.camera.position.set(Math.sin(a) * 66, 30 + Math.sin(this.menuT * 0.13) * 4, Math.cos(a) * 66);
      this.camera.lookAt(0, 5, 0);
    } else if (!this.paused) {
      this.world.update(dt);
      if (this.state === 'countdown') {
        this.stateTimer -= dt;
        this.updateCamera(dt);
        for (const a of this.actors) { if (a.alive) a.updateVisual(dt); }
        this.ui.setBanner('⚠️', 'GET READY', Math.max(0, Math.ceil(this.stateTimer)) + 's', `${MAPS[this.currentMap].name} · ${DISASTERS[this.currentDisaster].name}: ${DISASTERS[this.currentDisaster].tip}`);
        this.ui.updateHud();
        this.ui.drawMinimap();
        if (this.stateTimer <= 0) this.beginPlaying();
      } else if (this.state === 'playing') {
        this.roundTime -= dt;
        for (const a of this.actors) if (a.alive) a.score += 2 * dt;
        this.updatePlayer(dt);
        this.updateBots(dt);
        this.updatePickups(dt);
        this.updateBombs(dt);
        this.updatePeels(dt);
        this.dm.update(dt);
        this.fx.update(dt);
        for (const a of this.actors) {
          a.updateStatus(dt);
          if (a.alive) a.updateVisual(dt);
        }
        this.updateCamera(dt);
        this.updateEnv();
        this.updateVignettes(dt);
        this.ui.updateHud();
        this.ui.drawMinimap();
        if (this.inspectorOpen) {
          this.inspectorTimer -= dt;
          if (this.inspectorTimer <= 0) { this.inspectorTimer = 0.25; this.renderInspector(); }
        }
        if (this.roundTime <= 0 || this.aliveCount() <= 1) this.endRound();
      } else if (this.state === 'roundend') {
        this.stateTimer -= dt;
        this.fx.update(dt);
        for (const a of this.actors) {
          a.updateStatus(dt);
          if (a.alive) a.updateVisual(dt);
        }
        this.updateOrbitCamera(dt);
        this.ui.updateWinnersTimer(this.stateTimer);
        this.ui.updateHud();
        this.updateVignettes(dt);
        if (this.stateTimer <= 0) {
          this.ui.show('winners-overlay', false);
          this.startRound();
        }
      }
    }
    if (this.inspectorOpen && this.paused && this.state !== 'menu') {
      this.inspectorTimer -= dt;
      if (this.inspectorTimer <= 0) { this.inspectorTimer = 0.3; this.renderInspector(); }
    }
    this.renderer.render(this.scene, this.camera);
  }
}

function boot() {
  try {
    window.__game = new Game();
  } catch (err) {
    console.error('Game failed to start:', err);
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:12px;left:12px;z-index:99;background:#7f1d1d;padding:10px 14px;border-radius:6px;font:600 13px monospace;max-width:90vw;white-space:pre-wrap;';
    d.textContent = 'Startup error: ' + (err && err.message ? err.message : err) + '\nYour browser may not support WebGL.';
    document.body.appendChild(d);
  }
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
else boot();
