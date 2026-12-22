// Actors (player + bots), pickups, bombs and banana peels.
import { GRAVITY, STEP_UP, ARENA, PICKUPS, makeLabelSprite } from './config.js';

export class Actor {
  constructor(game, opts) {
    this.game = game;
    this.name = opts.name;
    this.isPlayer = !!opts.isPlayer;
    this.color = opts.color;
    const T = window.THREE;
    this.pos = new T.Vector3(opts.x, 0, opts.z);
    this.ext = new T.Vector3(0, 0, 0);
    this.vy = 0;
    this.yaw = Math.random() * Math.PI * 2;
    this.radius = 0.55;
    this.height = 1.85;
    this.maxHp = 100;
    this.hp = 100;
    this.maxShield = 60;
    this.shield = 0;
    this.stamina = 100;
    this.alive = true;
    this.grounded = true;
    this.frozen = 0;
    this.stun = 0;
    this.slipImmune = 0;
    this.bombs = 3;
    this.bombRegen = 0;
    this.cooldowns = [0, 0, 0, 0, 0];
    this.tool = 0;
    this.walkPhase = Math.random() * 6;
    this.swing = 0;
    this.score = 0;
    this.damageFlash = 0;
    this.sprinting = false;
    this.speedMult = 1;
    this._px = opts.x; this._pz = opts.z;
    this._frozenVisual = false;
    this.buildMesh();
  }

  buildMesh() {
    const T = window.THREE;
    this.mesh = new T.Group();
    this.body = new T.Group();
    this.mesh.add(this.body);
    const c = this.color;
    const torsoMat = new T.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.1 });
    const limbMat = new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(0.68), roughness: 0.7 });
    const skinMat = new T.MeshStandardMaterial({ color: 0xf2c9a0, roughness: 0.8 });
    const legMat = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
    this.tintMats = [torsoMat, limbMat];
    const box = new T.BoxGeometry(1, 1, 1);
    const mk = (w, h, d, x, y, z, mat) => {
      const m = new T.Mesh(box, mat);
      m.scale.set(w, h, d); m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true;
      return m;
    };
    this.body.add(mk(0.86, 0.86, 0.5, 0, 1.12, 0, torsoMat));
    this.body.add(mk(0.54, 0.54, 0.54, 0, 1.82, 0, skinMat));
    this.body.add(mk(0.58, 0.16, 0.58, 0, 2.12, 0, limbMat));
    // chest stripe so players and bots read well from a distance
    this.body.add(mk(0.88, 0.14, 0.54, 0, 1.36, 0, new T.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })));

    this.armL = new T.Group(); this.armL.position.set(-0.62, 1.5, 0);
    this.armL.add(mk(0.24, 0.82, 0.24, 0, -0.38, 0, limbMat)); this.body.add(this.armL);
    this.armR = new T.Group(); this.armR.position.set(0.62, 1.5, 0);
    this.armR.add(mk(0.24, 0.82, 0.24, 0, -0.38, 0, limbMat)); this.body.add(this.armR);
    this.legL = new T.Group(); this.legL.position.set(-0.22, 0.72, 0);
    this.legL.add(mk(0.3, 0.74, 0.3, 0, -0.37, 0, legMat)); this.body.add(this.legL);
    this.legR = new T.Group(); this.legR.position.set(0.22, 0.72, 0);
    this.legR.add(mk(0.3, 0.74, 0.3, 0, -0.37, 0, legMat)); this.body.add(this.legR);

    this.itemMesh = mk(0.15, 0.55, 0.15, 0, -0.88, 0.1, new T.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.6, roughness: 0.3, emissive: 0xf59e0b, emissiveIntensity: 0.45 }));
    this.armR.add(this.itemMesh);

    this.iceMat = new T.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6, roughness: 0.1, emissive: 0x38bdf8, emissiveIntensity: 0.55 });
    this.ice = new T.Mesh(box, this.iceMat);
    this.ice.scale.set(1.35, 2.3, 1.35); this.ice.position.y = 1.15; this.ice.visible = false;
    this.body.add(this.ice);

    this.mesh.position.copy(this.pos);
    if (!this.isPlayer) {
      this.label = makeLabelSprite(this.name, this.color);
      this.label.position.set(0, 2.9, 0);
      this.mesh.add(this.label);
    }
    this.game.scene.add(this.mesh);
  }

  resetForRound(x, z) {
    this.pos.set(x, 0, z);
    this._px = x; this._pz = z;
    this.ext.set(0, 0, 0);
    this.vy = 0;
    this.yaw = Math.atan2(-x, -z);
    this.hp = this.maxHp; this.shield = 0;
    this.alive = true; this.grounded = true;
    this.frozen = 0; this.stun = 0; this.slipImmune = 0;
    this.bombs = 3; this.bombRegen = 0;
    this.cooldowns = [0, 0, 0, 0, 0];
    this.swing = 0; this.damageFlash = 0;
    this.stamina = 100;
    this.speedMult = 1;
    this._frozenVisual = false;
    this.setFrozenVisual(false);
    this.mesh.visible = true;
    this.mesh.position.copy(this.pos);
    if (this.label) this.label.visible = true;
  }

  knock(vx, vz, vy = 0) {
    this.ext.x += vx; this.ext.z += vz;
    if (vy > 0) { this.vy = Math.max(this.vy, vy); this.grounded = false; }
  }

  applyDamage(dmg, cause, attacker) {
    if (!this.alive || dmg <= 0) return 0;
    if (this.shield > 0) {
      const a = Math.min(this.shield, dmg);
      this.shield -= a; dmg -= a;
    }
    if (dmg > 0) this.hp -= dmg;
    this.damageFlash = 1;
    if (this.isPlayer) this.game.onPlayerHurt(Math.min(1, dmg / 30));
    if (this.hp <= 0) {
      this.hp = 0;
      this.die(cause, attacker);
      return dmg;
    }
    return dmg;
  }

  heal(v) { this.hp = Math.min(this.maxHp, this.hp + v); }
  addShield(v) { this.shield = Math.min(this.maxShield, this.shield + v); }

  die(cause, attacker) {
    if (!this.alive) return;
    this.alive = false;
    this.mesh.visible = false;
    this.game.onActorDeath(this, cause, attacker);
  }

  updatePhysics(dt) {
    const w = this.game.world;
    const prevY = this.pos.y;
    this.vy -= GRAVITY * dt;
    this.pos.y += this.vy * dt;
    const floor = w.floorAt(this.pos.x, this.pos.z, prevY, this.radius * 0.8);
    if (this.pos.y <= floor) {
      if (this.vy < -16.5) {
        this.applyDamage(Math.min(55, (-this.vy - 16.5) * 2.1), 'Hard landing', null);
      }
      this.pos.y = floor;
      this.vy = 0;
      this.grounded = true;
    } else if (this.vy <= 0 && floor > prevY && floor - prevY <= STEP_UP + 0.02 && this.pos.y <= floor + 0.08) {
      this.pos.y = floor; this.vy = 0; this.grounded = true;
    } else {
      this.grounded = false;
    }
    if (Math.abs(this.ext.x) + Math.abs(this.ext.z) > 0.01) {
      const f = Math.exp(-dt * 3.8);
      this.ext.x *= f; this.ext.z *= f;
      if (Math.abs(this.ext.x) < 0.05) this.ext.x = 0;
      if (Math.abs(this.ext.z) < 0.05) this.ext.z = 0;
    }
  }

  updateStatus(dt) {
    for (let i = 0; i < 5; i++) if (this.cooldowns[i] > 0) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
    if (this.bombs < 3) {
      this.bombRegen += dt;
      if (this.bombRegen >= 6) { this.bombRegen = 0; this.bombs++; }
    }
    if (this.frozen > 0) { this.frozen -= dt; if (this.frozen <= 0) this.setFrozenVisual(false); }
    if (this.stun > 0) this.stun -= dt;
    if (this.slipImmune > 0) this.slipImmune -= dt;
    if (this.swing > 0) this.swing -= dt;
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 4);
  }

  setFrozenVisual(on) {
    if (on === this._frozenVisual) return;
    this._frozenVisual = on;
    this.ice.visible = on;
    for (const m of this.tintMats) {
      m.emissive.setHex(on ? 0x38bdf8 : 0x000000);
      m.emissiveIntensity = on ? 0.75 : 0;
    }
  }

  updateVisual(dt) {
    const spd = Math.hypot(this.pos.x - this._px, this.pos.z - this._pz) / Math.max(dt, 1e-4);
    this._px = this.pos.x; this._pz = this.pos.z;
    const moving = this.alive && this.grounded && spd > 0.6 && this.frozen <= 0 && this.stun <= 0;
    if (moving) this.walkPhase += dt * (5.5 + spd * 0.95);
    const m = moving ? Math.min(1, 0.35 + spd / 8) : 0;
    const sw = Math.sin(this.walkPhase);
    this.legL.rotation.x = sw * 0.75 * m;
    this.legR.rotation.x = -sw * 0.75 * m;
    this.armL.rotation.x = -sw * 0.6 * m;
    this.armR.rotation.x = sw * 0.6 * m;
    if (this.swing > 0) {
      const p = 1 - this.swing / 0.28;
      this.armR.rotation.x = -2.3 * Math.sin(p * Math.PI);
    }
    if (!this.grounded && this.alive) {
      this.legL.rotation.x = 0.4; this.legR.rotation.x = -0.3;
      this.armL.rotation.x = -0.95; this.armR.rotation.x = -0.95;
    }
    if (this.frozen > 0) {
      this.armL.rotation.x = -0.25; this.armR.rotation.x = -0.25;
    }
    this.body.rotation.z = this.stun > 0 ? Math.sin(performance.now() * 0.02) * 0.3 : 0;
    this.body.rotation.x = this.stun > 0 ? 0.18 : 0;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
    if (this.label) {
      this.label.visible = this.alive;
      // keep the name label facing camera (sprites do automatically) and readable at a distance
    }
  }
}

export class Player extends Actor {}
export class Bot extends Actor {}

export class Pickup {
  constructor(scene, type, x, z) {
    const T = window.THREE;
    this.type = type;
    this.x = x; this.z = z;
    const def = PICKUPS[type];
    this.group = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: def.color, emissive: def.color, emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.2 });
    this.core = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.6), mat);
    this.core.rotation.set(Math.PI / 4, 0, Math.PI / 4);
    this.core.position.y = 1.0;
    this.core.castShadow = true;
    this.group.add(this.core);
    this.beam = new T.Mesh(new T.CylinderGeometry(0.1, 0.45, 5, 8, 1, true), new T.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }));
    this.beam.position.y = 2.6;
    this.group.add(this.beam);
    this.phase = Math.random() * 6;
    this.group.position.set(x, 0, z);
    scene.add(this.group);
  }
  update(dt) {
    this.phase += dt;
    this.core.position.y = 1.0 + Math.sin(this.phase * 2.6) * 0.16;
    this.core.rotation.y += dt * 1.9;
  }
  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}

export class Bomb {
  constructor(scene, owner, x, y, z, vx, vy, vz) {
    const T = window.THREE;
    this.owner = owner;
    this.pos = new T.Vector3(x, y, z);
    this.vel = new T.Vector3(vx, vy, vz);
    this.fuse = 1.45;
    this.mat = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.4, emissive: 0xf97316, emissiveIntensity: 0.35 });
    this.mesh = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), this.mat);
    this.mesh.castShadow = true;
    scene.add(this.mesh);
  }
  update(dt) {
    this.fuse -= dt;
    this.vel.y -= 24 * dt;
    this.pos.addScaledVector(this.vel, dt);
    if (this.pos.y < 0.3) {
      this.pos.y = 0.3;
      this.vel.y = Math.abs(this.vel.y) * 0.42;
      this.vel.x *= 0.72; this.vel.z *= 0.72;
    }
    const lim = ARENA.half + 2;
    if (Math.abs(this.pos.x) > lim) { this.pos.x = Math.sign(this.pos.x) * lim; this.vel.x *= -0.5; }
    if (Math.abs(this.pos.z) > lim) { this.pos.z = Math.sign(this.pos.z) * lim; this.vel.z *= -0.5; }
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.x += dt * 7; this.mesh.rotation.z += dt * 5;
    this.mat.emissiveIntensity = 0.4 + Math.max(0, 1 - this.fuse) * 0.9 * (0.55 + 0.45 * Math.sin(this.fuse * 26));
    return this.fuse <= 0;
  }
  dispose() { if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
}

export class Peel {
  constructor(scene, x, z) {
    const T = window.THREE;
    this.x = x; this.z = z; this.life = 28;
    const mat = new T.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.4, roughness: 0.5 });
    this.mesh = new T.Mesh(new T.BoxGeometry(0.6, 0.14, 0.6), mat);
    this.mesh.position.set(x, 0.12, z);
    this.mesh.rotation.y = Math.random() * 3;
    scene.add(this.mesh);
  }
  dispose() { if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
}
