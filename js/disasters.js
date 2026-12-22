// Disaster simulation: hazards, tornado, wildfire grid, flood, blizzard, acid rain, lightning, quake.
import { DISASTERS, ARENA, rand, randInt, pick, clamp, distXZ } from './config.js';

const FIRE_CELL = 7;
const FIRE_LIMIT = 210;

export class DisasterManager {
  constructor(game) {
    const T = window.THREE;
    this.T = T;
    this.game = game;
    this.key = null;
    this.cfg = null;
    this.phase = 'idle';
    this.t = 0;
    this.duration = 0;
    this.hazards = [];
    this.bolts = [];
    this.fireCells = new Map();
    this.snow = null;
    this.tornado = null;
    this.shake = 0;
    this.group = new T.Group();
    game.scene.add(this.group);

    this.geo = {
      ring: new T.TorusGeometry(1, 0.06, 6, 36),
      flameA: new T.ConeGeometry(0.78, 1, 5),
      flameB: new T.ConeGeometry(0.5, 1, 5),
      rock: new T.IcosahedronGeometry(1, 0),
      box: new T.BoxGeometry(1, 1, 1),
      sphere: new T.SphereGeometry(1, 10, 8),
      torus: new T.TorusGeometry(1, 0.26, 8, 20),
    };
    this.mat = {
      ringMeteor: new T.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.85 }),
      ringLight: new T.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 }),
      ringDebris: new T.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 }),
      meteor: new T.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xfb923c, emissiveIntensity: 1.3, roughness: 0.9, flatShading: true }),
      debris: new T.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.95, flatShading: true }),
      bolt: new T.MeshBasicMaterial({ color: 0xfff8c8 }),
      fireBase: new T.MeshStandardMaterial({ color: 0x431407, emissive: 0xf97316, emissiveIntensity: 0.8, roughness: 0.9 }),
      flameA: new T.MeshStandardMaterial({ color: 0xff7a18, emissive: 0xf97316, emissiveIntensity: 1.2, roughness: 0.6, flatShading: true }),
      flameB: new T.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.2, roughness: 0.6, flatShading: true }),
      tornado: new T.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72, roughness: 0.8, flatShading: true, emissive: 0x334155, emissiveIntensity: 0.5 }),
      swirl: new T.MeshStandardMaterial({ color: 0x475569, transparent: true, opacity: 0.6, roughness: 0.9, flatShading: true }),
    };
  }

  get active() { return this.phase === 'active'; }

  start(key) {
    this.clear();
    this.key = key;
    this.cfg = DISASTERS[key];
    this.phase = 'active';
    this.t = 0;
    this.duration = this.cfg.duration;
    this._spawnTimer = 0.2;
    if (key === 'wildfire') this._initFire();
    else if (key === 'tornado') this._initTornado();
    else if (key === 'blizzard') this._initSnow();
    else if (key === 'acid') this._initRain();
  }

  clear() {
    this.phase = 'idle';
    this.key = null;
    this.cfg = null;
    this.t = 0;
    this.shake = 0;
    for (const h of this.hazards) this._removeHazard(h);
    this.hazards = [];
    for (const b of this.bolts) if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
    this.bolts = [];
    for (const cell of this.fireCells.values()) { /* meshes are in group */ }
    this.fireCells.clear();
    while (this.group.children.length) this.group.remove(this.group.children[0]);
    this.snow = null;
    this.tornado = null;
    this.game.world.setWaterLevel(ARENA.waterBase);
  }

  // ================= HAZARDS =================
  _makeHazard(type, x, z, r, dmg, delay, fall, blockable) {
    const T = this.T;
    const ringMat = type === 'meteor' ? this.mat.ringMeteor : type === 'lightning' ? this.mat.ringLight : this.mat.ringDebris;
    const ring = new T.Mesh(this.geo.ring, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(r, r, 1);
    ring.position.set(x, 0.16, z);
    this.group.add(ring);
    let obj = null;
    if (type === 'meteor') {
      obj = new T.Mesh(this.geo.rock, this.mat.meteor);
      obj.scale.setScalar(1.5);
      obj.position.set(x, 90, z);
      obj.visible = false;
      obj.castShadow = true;
      this.group.add(obj);
    } else if (type === 'debris') {
      obj = new T.Mesh(this.geo.box, this.mat.debris);
      obj.scale.set(rand(1.2, 2.0), rand(1.0, 1.6), rand(1.2, 2.0));
      obj.position.set(x, 46, z);
      obj.visible = false;
      obj.castShadow = true;
      this.group.add(obj);
    }
    const h = { type, x, z, r, dmg, delay, fall, blockable, t: 0, ring, obj, struck: false, after: 0 };
    this.hazards.push(h);
    return h;
  }

  _removeHazard(h) {
    if (h.ring && h.ring.parent) h.ring.parent.remove(h.ring);
    if (h.obj && h.obj.parent) h.obj.parent.remove(h.obj);
  }

  _impact(h) {
    const game = this.game, world = game.world;
    const pd = distXZ(game.player.pos.x, game.player.pos.z, h.x, h.z);
    if (h.type === 'lightning') {
      const T = this.T;
      const bolt = new T.Mesh(this.geo.box, this.mat.bolt);
      bolt.scale.set(0.42, 72, 0.42);
      bolt.position.set(h.x, 35, h.z);
      this.group.add(bolt);
      this.bolts.push({ mesh: bolt, life: 0.16 });
      game.audio.thunder();
      game.flash(0.5);
      game.fx.burst(h.x, 0.6, h.z, 0xfde047, 14, 8, 0.3, 0.45, 10);
    } else if (h.type === 'meteor') {
      game.audio.impact();
      game.fx.burst(h.x, 0.6, h.z, 0xfb923c, 18, 10, 0.42, 0.65, 16);
      game.fx.burst(h.x, 0.6, h.z, 0x57534e, 10, 6, 0.45, 0.85, 12);
    } else {
      game.audio.impact();
      game.fx.burst(h.x, 0.5, h.z, 0xa8a29e, 14, 8, 0.4, 0.6, 15);
    }
    if (h.type !== 'lightning' && pd < 50) game.shake((1 - pd / 50) * 0.95);
    const cause = this.cfg ? this.cfg.cause : 'Disaster';
    for (const a of game.actors) {
      if (!a.alive) continue;
      const d = distXZ(a.pos.x, a.pos.z, h.x, h.z);
      if (d > h.r) continue;
      if (h.blockable && world.isSheltered(a.pos.x, a.pos.y, a.pos.z)) continue;
      const falloff = 1 - 0.55 * (d / h.r);
      const nx = d > 0.01 ? (a.pos.x - h.x) / d : 1;
      const nz = d > 0.01 ? (a.pos.z - h.z) / d : 0;
      a.knock(nx * 13 * falloff, nz * 13 * falloff, (h.type === 'meteor' ? 7 : 4) * falloff);
      a.applyDamage(h.dmg * falloff, cause, null);
    }
  }

  _updateHazards(dt) {
    const keep = [];
    for (const h of this.hazards) {
      h.t += dt;
      const fallStart = h.delay - h.fall;
      if (h.obj && h.t >= fallStart && !h.struck) {
        const p = clamp((h.t - fallStart) / h.fall, 0, 1);
        h.obj.visible = true;
        h.obj.position.set(h.x, (h.type === 'meteor' ? 85 : 44) * (1 - p * p), h.z);
        h.obj.rotation.x += dt * 6; h.obj.rotation.z += dt * 4;
      }
      if (h.ring) {
        const s = 1 + Math.sin(h.t * 16) * 0.05;
        h.ring.scale.set(h.r * s, h.r * s, 1);
      }
      if (!h.struck && h.t >= h.delay) {
        h.struck = true;
        if (h.ring && h.ring.parent) h.ring.parent.remove(h.ring);
        if (h.obj && h.obj.parent) h.obj.parent.remove(h.obj);
        h.obj = null;
        this._impact(h);
        h.after = 0;
        continue; // struck hazards are done
      }
      if (!h.struck) keep.push(h);
    }
    this.hazards = keep;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.life <= 0) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); this.bolts.splice(i, 1); }
    }
  }

  // ================= WILDFIRE =================
  _initFire() {
    let placed = 0, guard = 0;
    while (placed < 4 && guard++ < 100) {
      const a = Math.random() * Math.PI * 2, r = rand(8, 55);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.game.world.isSheltered(x, 0, z)) continue;
      if (this._igniteCell(Math.floor(x / FIRE_CELL), Math.floor(z / FIRE_CELL))) placed++;
    }
    this._fireSpreadTimer = 0.5;
  }
  _fireCellCenter(i, j) { return { x: (i + 0.5) * FIRE_CELL, z: (j + 0.5) * FIRE_CELL }; }
  _igniteCell(i, j) {
    const key = `${i},${j}`;
    if (this.fireCells.has(key)) return false;
    if (this.fireCells.size >= FIRE_LIMIT) return false;
    const c = this._fireCellCenter(i, j);
    if (Math.abs(c.x) > ARENA.half - 3 || Math.abs(c.z) > ARENA.half - 3) return false;
    const T = this.T;
    const g = new T.Group();
    const base = new T.Mesh(this.geo.box, this.mat.fireBase);
    base.scale.set(FIRE_CELL - 0.3, 0.16, FIRE_CELL - 0.3);
    base.position.set(c.x, 0.1, c.z);
    g.add(base);
    const flames = [];
    for (let k = 0; k < 3; k++) {
      const f = new T.Mesh(k === 1 ? this.geo.flameB : this.geo.flameA, k === 1 ? this.mat.flameB : this.mat.flameA);
      const fx = c.x + rand(-2.1, 2.1), fz = c.z + rand(-2.1, 2.1);
      f.position.set(fx, 0.6, fz);
      f.scale.y = rand(1.1, 2.0);
      f.castShadow = false;
      g.add(f);
      flames.push({ mesh: f, baseY: 0.45, h: f.scale.y, seed: Math.random() * 10 });
    }
    this.group.add(g);
    this.fireCells.set(key, { i, j, x: c.x, z: c.z, g, flames });
    return true;
  }
  fireAt(x, z) {
    const i = Math.floor(x / FIRE_CELL), j = Math.floor(z / FIRE_CELL);
    return this.fireCells.get(`${i},${j}`) || null;
  }
  fireNear(x, z, dist) {
    for (const c of this.fireCells.values()) {
      if (Math.abs(c.x - x) < dist && Math.abs(c.z - z) < dist) return c;
    }
    return null;
  }
  _updateFire(dt) {
    const game = this.game;
    this._fireSpreadTimer -= dt;
    if (this._fireSpreadTimer <= 0 && this.fireCells.size < FIRE_LIMIT) {
      this._fireSpreadTimer = 0.48;
      const cells = Array.from(this.fireCells.values());
      const tries = Math.min(cells.length, 7);
      for (let k = 0; k < tries; k++) {
        const src = cells[Math.floor(Math.random() * cells.length)];
        const dir = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        if (Math.random() < 0.52) this._igniteCell(src.i + dir[0], src.j + dir[1]);
      }
    }
    for (const c of this.fireCells.values()) {
      for (const f of c.flames) {
        const s = 0.8 + Math.sin(this.t * 11 + f.seed) * 0.22 + Math.sin(this.t * 23 + f.seed * 2) * 0.1;
        f.mesh.scale.y = f.h * (1 + s * 0.45);
        f.mesh.position.y = 0.3 + f.mesh.scale.y * 0.5;
      }
    }
    const cause = this.cfg.cause;
    for (const a of game.actors) {
      if (!a.alive) continue;
      if (this.fireAt(a.pos.x, a.pos.z)) {
        a.applyDamage(17 * dt, cause, null);
        if (a.isPlayer && Math.random() < dt * 8) game.fx.burst(a.pos.x, 1.0, a.pos.z, 0xfb923c, 2, 3, 0.25, 0.4, 4);
      }
    }
  }

  // ================= TORNADO =================
  _initTornado() {
    const T = this.T;
    const g = new T.Group();
    const rings = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const r = 3.3 - t * 2.2;
      const ring = new T.Mesh(this.geo.torus, i % 2 ? this.mat.tornado : this.mat.swirl);
      ring.scale.set(r, 0.6 + t * 0.5, r);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.8 + i * 2.3;
      ring.rotation.z = i * 0.7;
      g.add(ring);
      rings.push(ring);
    }
    const debris = [];
    for (let i = 0; i < 10; i++) {
      const d = new T.Mesh(this.geo.box, i % 3 === 0 ? this.mat.debris : this.mat.meteor);
      d.scale.setScalar(rand(0.4, 0.9));
      g.add(d);
      debris.push({ mesh: d, a: Math.random() * Math.PI * 2, r: rand(2.4, 6.5), h: rand(1, 14), sp: rand(2.2, 4.2) });
    }
    this.group.add(g);
    const ang = Math.random() * Math.PI * 2;
    const start = { x: Math.cos(ang) * 78, z: Math.sin(ang) * 78 };
    this.tornado = { x: start.x, z: start.z, vx: 0, vz: 0, speed: 7.5, heading: Math.atan2(-start.x, -start.z) + rand(-0.5, 0.5), turnT: 1.2, g, rings, debris };
  }
  tornadoPos() { return this.tornado ? { x: this.tornado.x, z: this.tornado.z } : null; }
  _updateTornado(dt) {
    const tn = this.tornado;
    if (!tn) return;
    tn.turnT -= dt;
    if (tn.turnT <= 0) {
      tn.turnT = rand(1.0, 2.2);
      // steer gently toward the centre, then wander
      const toC = Math.atan2(-tn.z, -tn.x);
      let h = tn.heading + rand(-0.55, 0.55);
      if (distXZ(tn.x, tn.z, 0, 0) > 30) h = toC + (Math.random() - 0.5) * 1.3;
      tn.heading = h;
      tn.speed = rand(6.5, 9.0);
    }
    tn.x += Math.cos(tn.heading) * tn.speed * dt;
    tn.z += Math.sin(tn.heading) * tn.speed * dt;
    if (Math.abs(tn.x) > 84) { tn.heading = Math.PI - tn.heading; tn.x = clamp(tn.x, -84, 84); }
    if (Math.abs(tn.z) > 84) { tn.heading = -tn.heading; tn.z = clamp(tn.z, -84, 84); }
    tn.g.position.set(tn.x, 0, tn.z);
    for (const r of tn.rings) r.rotation.z += dt * 3.5;
    tn.g.rotation.y += dt * 2.2;
    for (const d of tn.debris) {
      d.a += dt * d.sp;
      const rr = d.r * (1 + Math.sin(this.t * 2 + d.a) * 0.12);
      d.mesh.position.set(Math.cos(d.a) * rr, d.h + Math.sin(this.t * 3 + d.a) * 1.2, Math.sin(d.a) * rr);
      d.mesh.rotation.x += dt * 4; d.mesh.rotation.y += dt * 5;
    }
    const game = this.game;
    const pd = distXZ(game.player.pos.x, game.player.pos.z, tn.x, tn.z);
    if (pd < 34) game.shake((1 - pd / 34) * 0.35);
    for (const a of game.actors) {
      if (!a.alive) continue;
      const dx = tn.x - a.pos.x, dz = tn.z - a.pos.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d < 22) {
        const pull = 1 - d / 22;
        const nx = dx / d, nz = dz / d;
        a.ext.x += (nx * 30 + -nz * 15) * pull * dt;
        a.ext.z += (nz * 30 + nx * 15) * pull * dt;
      }
      if (d < 3.8) {
        a.applyDamage(26 * dt, this.cfg.cause, null);
        if (a.grounded && Math.random() < dt * 2.2) {
          a.vy = rand(10, 14);
          a.grounded = false;
          a.ext.x += rand(-9, 9); a.ext.z += rand(-9, 9);
        }
      }
    }
  }

  // ================= FLOOD =================
  _updateFlood(dt) {
    const game = this.game;
    const p = clamp(this.t / this.duration, 0, 1);
    const peak = 4.2;
    let lvl;
    if (p < 0.30) lvl = peak * (p / 0.30);
    else if (p < 0.82) lvl = peak;
    else lvl = peak * Math.max(0, 1 - (p - 0.82) / 0.18);
    const waterY = ARENA.waterBase + lvl;
    game.world.setWaterLevel(waterY);
    const cause = this.cfg.cause;
    for (const a of game.actors) {
      if (!a.alive) continue;
      if (a.pos.y + 1.0 < waterY) {
        a.applyDamage(16 * dt, cause, null);
        if (a.isPlayer && Math.random() < dt * 6) game.fx.burst(a.pos.x, waterY + 0.1, a.pos.z, 0x7dd3fc, 2, 3, 0.2, 0.4, 2);
      }
    }
  }

  // ================= SNOW / RAIN =================
  _initSnow() {
    const T = this.T;
    const N = 800;
    const pos = new Float32Array(N * 3);
    this._fallInit = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      this._fallInit[i * 3] = rand(-38, 38);
      this._fallInit[i * 3 + 1] = rand(0, 34);
      this._fallInit[i * 3 + 2] = rand(-38, 38);
      pos[i * 3] = this._fallInit[i * 3]; pos[i * 3 + 1] = this._fallInit[i * 3 + 1]; pos[i * 3 + 2] = this._fallInit[i * 3 + 2];
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: 0xffffff, size: 0.38, transparent: true, opacity: 0.92, depthWrite: false });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false;
    this.group.add(pts);
    this.snow = { pts, geo, N, fall: 7, drift: 5, kind: 'snow' };
  }
  _initRain() {
    const T = this.T;
    const N = 700;
    const pos = new Float32Array(N * 3);
    this._fallInit = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      this._fallInit[i * 3] = rand(-34, 34);
      this._fallInit[i * 3 + 1] = rand(0, 32);
      this._fallInit[i * 3 + 2] = rand(-34, 34);
      pos[i * 3] = this._fallInit[i * 3]; pos[i * 3 + 1] = this._fallInit[i * 3 + 1]; pos[i * 3 + 2] = this._fallInit[i * 3 + 2];
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: 0xa3e635, size: 0.26, transparent: true, opacity: 0.95, depthWrite: false });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false;
    this.group.add(pts);
    this.snow = { pts, geo, N, fall: 26, drift: 1.5, kind: 'rain' };
  }
  _updateWeather(dt) {
    const s = this.snow;
    if (!s) return;
    const arr = s.geo.attributes.position.array;
    const p = this.game.player.pos;
    for (let i = 0; i < s.N; i++) {
      let x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2];
      y -= s.fall * dt;
      x += s.drift * dt * (s.kind === 'snow' ? 1 : -0.3);
      if (y < 0) { y += 34; x = rand(-38, 38); z = rand(-38, 38); arr[i * 3] = x; arr[i * 3 + 2] = z; }
      if (x > 38) x -= 76; else if (x < -38) x += 76;
      arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
    }
    s.geo.attributes.position.needsUpdate = true;
    s.pts.position.set(p.x, 0, p.z);
  }

  // ================= MAIN UPDATE =================
  update(dt) {
    if (this.phase !== 'active') return;
    this.t += dt;
    const game = this.game;
    this._spawnTimer -= dt;
    this.shake = 0;

    if (this.key === 'meteor') {
      if (this._spawnTimer <= 0) {
        this._spawnTimer = rand(0.34, 0.52);
        const exposed = game.actors.filter(a => a.alive && !game.world.isSheltered(a.pos.x, a.pos.y, a.pos.z));
        let x, z;
        if (exposed.length && Math.random() < 0.78) {
          const a = pick(exposed);
          x = a.pos.x + rand(-2.5, 2.5); z = a.pos.z + rand(-2.5, 2.5);
        } else {
          const a = Math.random() * Math.PI * 2, r = rand(5, 78);
          x = Math.cos(a) * r; z = Math.sin(a) * r;
        }
        x = clamp(x, -ARENA.half + 2, ARENA.half - 2);
        z = clamp(z, -ARENA.half + 2, ARENA.half - 2);
        this._makeHazard('meteor', x, z, 6.2, 56, 1.0, 0.34, true);
      }
      this._updateHazards(dt);
    } else if (this.key === 'tornado') {
      this._updateTornado(dt);
    } else if (this.key === 'wildfire') {
      this._updateFire(dt);
    } else if (this.key === 'flood') {
      this._updateFlood(dt);
    } else if (this.key === 'blizzard') {
      this._updateWeather(dt);
      for (const a of game.actors) {
        if (!a.alive) continue;
        if (game.world.isSheltered(a.pos.x, a.pos.y, a.pos.z) || game.world.isNearHeat(a.pos.x, a.pos.z)) { a.speedMult = 1; continue; }
        a.speedMult = 0.75;
        a.applyDamage(11 * dt, this.cfg.cause, null);
      }
    } else if (this.key === 'acid') {
      this._updateWeather(dt);
      for (const a of game.actors) {
        if (!a.alive) continue;
        if (game.world.isSheltered(a.pos.x, a.pos.y, a.pos.z)) continue;
        a.applyDamage(13 * dt, this.cfg.cause, null);
        if (a.isPlayer && Math.random() < dt * 6) game.fx.burst(a.pos.x, 2.1, a.pos.z, 0xa3e635, 2, 2.5, 0.18, 0.35, 1);
      }
    } else if (this.key === 'lightning') {
      if (this._spawnTimer <= 0) {
        this._spawnTimer = rand(0.42, 0.68);
        const exposed = game.actors.filter(a => a.alive && !game.world.isSheltered(a.pos.x, a.pos.y, a.pos.z));
        let x, z;
        if (exposed.length && Math.random() < 0.72) {
          const a = pick(exposed);
          x = a.pos.x + rand(-1.2, 1.2); z = a.pos.z + rand(-1.2, 1.2);
        } else {
          const ang = Math.random() * Math.PI * 2, r = rand(5, 78);
          x = Math.cos(ang) * r; z = Math.sin(ang) * r;
        }
        x = clamp(x, -ARENA.half + 2, ARENA.half - 2);
        z = clamp(z, -ARENA.half + 2, ARENA.half - 2);
        this._makeHazard('lightning', x, z, 4.6, 58, 0.72, 0.18, true);
      }
      this._updateHazards(dt);
    } else if (this.key === 'quake') {
      this.shake = 0.55;
      if (this._spawnTimer <= 0) {
        this._spawnTimer = rand(0.28, 0.5);
        let x, z;
        const alive = game.actors.filter(a => a.alive);
        if (alive.length && Math.random() < 0.5) {
          const a = pick(alive);
          x = a.pos.x + rand(-3.5, 3.5); z = a.pos.z + rand(-3.5, 3.5);
        } else {
          const ang = Math.random() * Math.PI * 2, r = rand(4, 80);
          x = Math.cos(ang) * r; z = Math.sin(ang) * r;
        }
        x = clamp(x, -ARENA.half + 2, ARENA.half - 2);
        z = clamp(z, -ARENA.half + 2, ARENA.half - 2);
        this._makeHazard('debris', x, z, 3.6, 36, 0.95, 0.32, false);
      }
      this._updateHazards(dt);
    }
  }

  // danger estimate for bot threat checks, 0..1
  threatAt(x, z, y) {
    if (this.phase !== 'active') return { level: 0, label: 'Calm' };
    const game = this.game, world = game.world;
    let level = 0, label = this.cfg.name;
    if (this.key === 'meteor' || this.key === 'lightning' || this.key === 'quake') {
      for (const h of this.hazards) {
        if (h.struck) continue;
        const d = distXZ(x, z, h.x, h.z);
        if (d < h.r + 2.5) { level = Math.max(level, 0.95 - (d / (h.r + 2.5)) * 0.35); label = h.type === 'lightning' ? 'Lightning strike!' : h.type === 'debris' ? 'Falling debris' : 'Meteor impact'; }
      }
      if (this.key !== 'quake' && !world.isSheltered(x, y, z)) { level = Math.max(level, 0.55); label = this.key === 'lightning' ? 'Exposed to lightning' : 'Exposed to meteors'; }
    } else if (this.key === 'tornado') {
      const tn = this.tornado;
      if (tn) {
        const d = distXZ(x, z, tn.x, tn.z);
        if (d < 22) { level = Math.max(level, (22 - d) / 22); label = 'Tornado pull'; }
      }
    } else if (this.key === 'wildfire') {
      if (this.fireAt(x, z)) { level = 1; label = 'Standing in fire'; }
      else if (this.fireNear(x, z, 9)) { level = 0.65; label = 'Fire nearby'; }
    } else if (this.key === 'flood') {
      const wy = world.waterY;
      if (y + 1.2 < wy) { level = 0.85; label = 'Underwater'; }
      else if (wy > -0.6 && y < 2.0) {
        const d = distXZ(x, z, 0, 0);
        // danger only if the actor is low
        level = Math.max(level, 0.6 * clamp((wy + 1.6 - y) / 3, 0, 1));
        label = 'Rising water';
      }
    } else if (this.key === 'blizzard') {
      if (!world.isSheltered(x, y, z) && !world.isNearHeat(x, z)) { level = 0.6; label = 'Freezing cold'; }
    } else if (this.key === 'acid') {
      if (!world.isSheltered(x, y, z)) { level = 0.65; label = 'Acid rain exposure'; }
    }
    return { level, label };
  }
}
