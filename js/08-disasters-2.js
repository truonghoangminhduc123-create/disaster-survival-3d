  // Spatial broadphase for disaster/block interactions. Intact blocks are indexed by
  // their static collider; moving debris is queried from the per-frame fallen list.
  const activeFireBlocks = [];
  const activeFireBlockSet = new WeakSet();
  let __disasterIndexFirst = null, __disasterIndexLast = null, __disasterIndexLength = -1;
  let __disasterColliderToBlock = new WeakMap();
  let __disasterUnindexedBlocks = [];
  window.forEachNearbyDestructible = forEachNearbyDestructible;
  function isFireThreatNearby(x, z, radius) {
    const first = destructibles[0] || null;
    const last = destructibles[destructibles.length - 1] || null;
    if (first !== __disasterIndexFirst || last !== __disasterIndexLast || destructibles.length !== __disasterIndexLength) {
      __disasterColliderToBlock = new WeakMap();
      __disasterUnindexedBlocks = [];
      for (let i = 0; i < destructibles.length; i++) {
        const block = destructibles[i];
        if (block.colliderRef && typeof block.colliderRef === 'object') __disasterColliderToBlock.set(block.colliderRef, block);
        else __disasterUnindexedBlocks.push(block);
      }
      __disasterIndexFirst = first; __disasterIndexLast = last; __disasterIndexLength = destructibles.length;
    }
    const r2 = radius * radius;
    const nearby = window.queryColliderGrid ? window.queryColliderGrid(x, z, radius + 2) : null;
    if (nearby) {
      for (let i = 0; i < nearby.length; i++) {
        const block = __disasterColliderToBlock.get(nearby[i]);
        if (!block || !block.onFire || block.fallen) continue;
        const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
        if (dx * dx + dz * dz < r2) return true;
      }
    } else {
      for (let i = 0; i < destructibles.length; i++) {
        const block = destructibles[i];
        if (!block.onFire || block.fallen) continue;
        const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
        if (dx * dx + dz * dz < r2) return true;
      }
    }
    for (let i = 0; i < __disasterUnindexedBlocks.length; i++) {
      const block = __disasterUnindexedBlocks[i];
      if (!block.onFire || block.fallen) continue;
      const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
      if (dx * dx + dz * dz < r2) return true;
    }
    return false;
  }
  window.isFireThreatNearby = isFireThreatNearby;

  function forEachNearbyDestructible(x, z, radius, callback) {
    const first = destructibles[0] || null;
    const last = destructibles[destructibles.length - 1] || null;
    if (first !== __disasterIndexFirst || last !== __disasterIndexLast || destructibles.length !== __disasterIndexLength) {
      __disasterColliderToBlock = new WeakMap();
      __disasterUnindexedBlocks = [];
      for (let i = 0; i < destructibles.length; i++) {
        const block = destructibles[i];
        if (block.colliderRef && typeof block.colliderRef === 'object') __disasterColliderToBlock.set(block.colliderRef, block);
        else __disasterUnindexedBlocks.push(block);
      }
      __disasterIndexFirst = first; __disasterIndexLast = last; __disasterIndexLength = destructibles.length;
    }
    const r2 = radius * radius;
    const seen = new Set();
    if (window.queryColliderGrid) {
      const nearby = window.queryColliderGrid(x, z, radius + 2);
      for (let i = 0; i < nearby.length; i++) {
        const block = __disasterColliderToBlock.get(nearby[i]);
        if (!block || seen.has(block)) continue;
        seen.add(block);
        const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
        if (dx * dx + dz * dz <= r2) callback(block);
      }
    } else {
      for (let i = 0; i < destructibles.length; i++) {
        const block = destructibles[i];
        const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
        if (dx * dx + dz * dz <= r2) { seen.add(block); callback(block); }
      }
    }
    for (let i = 0; i < __disasterUnindexedBlocks.length; i++) {
      const block = __disasterUnindexedBlocks[i];
      if (seen.has(block)) continue;
      const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
      if (dx * dx + dz * dz <= r2) { seen.add(block); callback(block); }
    }
    const fallen = window.__fallenList;
    if (fallen) for (let i = 0; i < fallen.length; i++) {
      const block = fallen[i];
      if (seen.has(block)) continue;
      const dx = block.mesh.position.x - x, dz = block.mesh.position.z - z;
      if (dx * dx + dz * dz <= r2) callback(block);
    }
  }

  function updateDisaster(dt) {
    if (!currentDisaster || phase !== 'active') return;
    const d = currentDisaster;

    if (d.id === 'tsunami') {
      // REAL giant 3D rolling wave wall sweeping across the island!
      tsunamiWaveGroup.visible = true;
      tsunamiWaveZ += tsunamiWaveDir * 24 * dt;
      if (tsunamiWaveZ > 130) { tsunamiWaveZ = 130; tsunamiWaveDir = -1; tsunamiWaveGroup.rotation.y = Math.PI; }
      if (tsunamiWaveZ < -130) { tsunamiWaveZ = -130; tsunamiWaveDir = 1; tsunamiWaveGroup.rotation.y = 0; }
      tsunamiWaveGroup.position.set(0, Math.sin(performance.now() * 0.004) * 0.9, tsunamiWaveZ);

      targetWaterLevel = 11.8; waterMat.color.setHex(0x0369a1);
      if (typeof elevators !== 'undefined') elevators.forEach(el => { if (!el.broken && waterLevel > el.y + 0.5) breakElevator(el); });
      const hitWave = (ent, isPlayer) => {
        if (!ent.alive || (isPlayer && ent.inLobby)) return;
        const inWall = Math.abs(ent.z - tsunamiWaveZ) < 9.5 && ent.y < 14.5;
        if (inWall) {
          ent.vz = tsunamiWaveDir * 26;
          ent.vy = Math.max(ent.vy, 9.5);
          damageEntity(ent, 24, isPlayer, d.cause);
        } else if (ent.y < waterLevel - 0.7) {
          damageEntity(ent, 22, isPlayer, d.cause);
        }
      };
      hitWave(player, true);
      bots.forEach(b => hitWave(b, false));

      // Wave wall physically SMASHES lower walls & sweeps debris forward!
      for (let i = 0; i < 8; i++) {
        const b = destructibles[Math.floor(trueRandom() * destructibles.length)];
        if (!b || b.fallen) continue;
        const nearWall = Math.abs(b.mesh.position.z - tsunamiWaveZ) < 12 && b.mesh.position.y < 13;
        if (nearWall || b.mesh.position.y < waterLevel - 0.2) {
          damageBlock(b, nearWall ? 180 : 62 * dt * 10, 0x0c4a6e, {
            vx: (trueRandom() - 0.5) * 14,
            vy: 6 + trueRandom() * 8,
            vz: tsunamiWaveDir * (14 + trueRandom() * 10)
          });
        }
      }
    } else if (d.id === 'lava') {
      targetWaterLevel = 6.2;
      waterMat.color.setHex(0xf97316);
      if (typeof elevators !== 'undefined') elevators.forEach(el => { if (!el.broken && waterLevel > el.y + 0.5) breakElevator(el); }); waterMat.emissive.setHex(0xea580c); waterMat.emissiveIntensity = 0.85;
      if (player.alive && !player.inLobby && player.y < waterLevel - 0.1) { player.vy = 14.5; damageEntity(player, 28, true, d.cause); }
      bots.forEach(b => { if (b.alive && b.y < waterLevel - 0.1) { b.vy = 14; damageEntity(b, 26, false); } });
      // Molten lava actively melts submerged foundations and walls!
      for (let i = 0; i < 5; i++) {
        const b = destructibles[Math.floor(trueRandom() * destructibles.length)];
        if (b && !b.fallen && b.mesh.position.y < waterLevel + 0.4) {
          damageBlock(b, 65 * dt * 8, 0x450a0a, { vx: (trueRandom()-0.5)*6, vy: 2, vz: (trueRandom()-0.5)*6 });
        }
      }
    } else if (d.id === 'tornado') {
      tornadoGroup.visible = true; tornadoState.angle += dt * 4.5; tornadoGroup.rotation.y = tornadoState.angle;
      const dx = tornadoState.targetX - tornadoState.x, dz = tornadoState.targetZ - tornadoState.z, distT = Math.hypot(dx, dz);
      if (distT < 3.0) {
        tornadoState.targetX = (trueRandom() - 0.5) * 76;
        tornadoState.targetZ = (trueRandom() - 0.5) * 76;
      } else { tornadoState.x += (dx / distT) * 6.5 * dt; tornadoState.z += (dz / distT) * 6.5 * dt; }
      tornadoGroup.position.set(tornadoState.x, 0, tornadoState.z);
      const pull = (ent, isPlayer) => {
        if (!ent.alive || (isPlayer && ent.inLobby)) return;
        const px = tornadoState.x - ent.x, pz = tornadoState.z - ent.z, dd = Math.hypot(px, pz);
        if (dd < 20) {
          const f = (1 - dd / 20) * 34;
          ent.x += (px / Math.max(0.5, dd)) * f * dt * 0.5; ent.z += (pz / Math.max(0.5, dd)) * f * dt * 0.5;
          if (dd < 6.5) { ent.vy = Math.max(ent.vy, 12.5); damageEntity(ent, 15, isPlayer, d.cause); }
        }
      };
      pull(player, true); bots.forEach(b => pull(b, false));
      forEachNearbyDestructible(tornadoState.x, tornadoState.z, 14.5, b => {
        const bx = tornadoState.x - b.mesh.position.x, bz = tornadoState.z - b.mesh.position.z, dist = Math.hypot(bx, bz);
        if (!b.fallen) {
          b.fallen = true; if (b.colliderRef) b.colliderRef.disabled = true;
          b.vx = (bx / Math.max(0.5, dist)) * 12; b.vz = (bz / Math.max(0.5, dist)) * 12; b.vy = 13 + trueRandom() * 10;
          b.rx = 7; b.ry = 7;
        } else if (dist < 12.0 && (b.airTime || 0) < 1.15 && b.mesh.position.y < 14) {
          b.vx += (-bz / Math.max(0.8, dist)) * 14 * dt; b.vz += (bx / Math.max(0.8, dist)) * 14 * dt; b.vy += 12 * dt;
        }
      });
    } else if (d.id === 'blackhole') {
      blackHoleGroup.visible = true; bhState.angle += dt * 2.4;
      bhRing.rotation.z = bhState.angle; bhRing2.rotation.y = -bhState.angle * 1.4;
      bhState.x = Math.sin(bhState.angle * 0.25) * 18; bhState.z = Math.cos(bhState.angle * 0.25) * 18;
      blackHoleGroup.position.set(bhState.x, 15, bhState.z);
      const suck = (ent, isPlayer) => {
        if (!ent.alive || (isPlayer && ent.inLobby)) return;
        const px = bhState.x - ent.x, pz = bhState.z - ent.z, dd = Math.hypot(px, pz);
        if (dd < 44) {
          const f = (1 - dd / 44) * 23;
          ent.x += (px / Math.max(0.6, dd)) * f * dt; ent.z += (pz / Math.max(0.6, dd)) * f * dt;
          if (dd < 6.2 && Math.abs(ent.y - 15) < 10) { ent.vy = 9; damageEntity(ent, 16, isPlayer, d.cause); }
        }
      };
      suck(player, true); bots.forEach(b => suck(b, false));
      forEachNearbyDestructible(bhState.x, bhState.z, 16.0, b => {
        const bx = bhState.x - b.mesh.position.x, bz = bhState.z - b.mesh.position.z, dist = Math.hypot(bx, bz);
        if (!b.fallen && trueRandom() < dt * 1.5) {
          b.fallen = true; if (b.colliderRef) b.colliderRef.disabled = true;
          b.vx = (bx / Math.max(0.8, dist)) * 14; b.vz = (bz / Math.max(0.8, dist)) * 14; b.vy = 11; b.rx = 6; b.ry = 5;
        }
      });
    } else if (d.id === 'earthquake') {
      shakeAmt = Math.max(shakeAmt, 0.24 + Math.sin(performance.now() * 0.025) * 0.08);
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        sfx.quake();
        const intact = destructibles.filter(b => !b.fallen);
        for (let k = 0; k < Math.min(4, intact.length); k++) {
          const b = intact.splice(Math.floor(trueRandom() * intact.length), 1)[0];
          b.fallen = true; if (b.colliderRef) b.colliderRef.disabled = true;
          b.vx = (trueRandom() - 0.5) * 10; b.vy = 8 + trueRandom() * 6; b.vz = (trueRandom() - 0.5) * 10;
          b.rx = (trueRandom() - 0.5) * 9; b.ry = (trueRandom() - 0.5) * 9;
        }
        disasterSpawnTimer = 1.25;
      }
    } else if (d.id === 'meteor') {
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) { spawnMeteor(); disasterSpawnTimer = 0.68; }
    } else if (d.id === 'thunder') {
      rainSystem.visible = true; rainMat.color.setHex(0x93c5fd);
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) { spawnLightningTelegraph(); disasterSpawnTimer = 1.15; }
    } else if (d.id === 'bombrain') {
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) { spawnDisasterBomb(); disasterSpawnTimer = 1.0; }
    } else if (d.id === 'zombie') {
      if (zombies.length < 14) {
        disasterSpawnTimer -= dt;
        if (disasterSpawnTimer <= 0) {
          const zGroup = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.55), new THREE.MeshStandardMaterial({ color: 0x3f6212 }));
          body.position.y = 1.45; zGroup.add(body);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), new THREE.MeshStandardMaterial({ color: 0x65a30d, emissive: 0x365314, emissiveIntensity: 0.25 }));
          head.position.y = 2.5; zGroup.add(head);
          const armL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), new THREE.MeshStandardMaterial({ color: 0x65a30d }));
          armL.position.set(-0.62, 1.75, 0.45); armL.rotation.x = Math.PI / 2.2; zGroup.add(armL);
          const armR = armL.clone(); armR.position.x = 0.62; zGroup.add(armR);
          const ang = trueRandom() * Math.PI * 2, rad = 28 + trueRandom() * 18;
          const zx = Math.cos(ang) * rad, zz = Math.sin(ang) * rad;
          zGroup.position.set(zx, 0, zz);
          scene.add(zGroup);
          zombies.push({ mesh: zGroup, x: zx, y: 0, z: zz, vx: 0, vz: 0, atkCd: 0 });
          disasterSpawnTimer = 2.4;
        }
      }
      zombies.forEach(z => {
        z.atkCd = Math.max(0, z.atkCd - dt);
        let target = null, bestD = Infinity;
        [player, ...bots].forEach(e => {
          if (!e.alive || e.inLobby) return;
          const dist = Math.hypot(e.x - z.x, e.z - z.z);
          if (dist < bestD) { bestD = dist; target = e; }
        });
        if (target) {
          const dx = target.x - z.x, dz = target.z - z.z, m = Math.max(0.1, Math.hypot(dx, dz));
          const nx = z.x + (dx / m) * 4.5 * dt, nz = z.z + (dz / m) * 4.5 * dt;
          const hitQ = quarantineZones.find(q => q.door && !q.door.open && nx > q.minX && nx < q.maxX && nz > q.minZ && nz < q.maxZ);
          if (!hitQ) {
            z.x = nx; z.z = nz;
          } else if (z.atkCd <= 0) {
            // Swarming zombies batter down Quarantine door until it breaks open!
            hitQ.door.hp = (hitQ.door.hp !== undefined ? hitQ.door.hp : 100) - 8;
            spawnBurst(hitQ.door.x, hitQ.door.y + 1.8, hitQ.door.z, 0x10b981, 4, 4, 0.25);
            z.atkCd = 1.1;
            if (hitQ.door.hp <= 0) {
              hitQ.door.open = true; hitQ.door.targetAngle = -Math.PI * 0.65; hitQ.door.col.disabled = true;
              pushFeed('⚠️ Zombies broke open the Quarantine Door!', 'text-rose-300');
            }
          }
          z.mesh.position.set(z.x, Math.abs(Math.sin(performance.now() * 0.01 + z.x)) * 0.18, z.z);
          z.mesh.rotation.y = Math.atan2(dx, dz);
          if (m < 1.9 && z.atkCd <= 0 && Math.abs(target.y - z.y) < 2.6) {
            damageEntity(target, 13, target === player, d.cause);
            z.atkCd = 1.0;
          }
        }
      });
    } else if (d.id === 'alien') {
      if (ufos.length < 3) {
        const g = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 1.3, 14), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.25 }));
        g.add(disc);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 10), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.65, transparent: true, opacity: 0.85 }));
        dome.position.y = 0.8; g.add(dome);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(4.4, 24, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
        beam.position.y = -12; g.add(beam);
        const ux = (trueRandom() - 0.5) * 50, uz = (trueRandom() - 0.5) * 50;
        g.position.set(ux, 22, uz);
        scene.add(g);
        ufos.push({ group: g, x: ux, z: uz, tx: 0, tz: 0 });
      }
      ufos.forEach(u => {
        const dx = u.tx - u.x, dz = u.tz - u.z, m = Math.hypot(dx, dz);
        if (m < 2.5) { u.tx = (trueRandom() - 0.5) * 70; u.tz = (trueRandom() - 0.5) * 70; }
        else { u.x += (dx / m) * 10 * dt; u.z += (dz / m) * 10 * dt; }
        u.group.position.set(u.x, 22 + Math.sin(performance.now() * 0.004 + u.x) * 1.1, u.z);
        u.group.rotation.y += dt * 1.5;
        forEachNearbyDestructible(u.x, u.z, 5.5, b => { if (!b.fallen && trueRandom() < dt * 2.5) damageBlock(b, 180, 0x065f46, { vx: (trueRandom()-0.5)*5, vy: 16, vz: (trueRandom()-0.5)*5 }); });
        [player, ...bots].forEach(e => {
          if (!e.alive || e.inLobby) return;
          if (Math.hypot(e.x - u.x, e.z - u.z) < 4.6) {
            e.vy = Math.max(e.vy, 13.5);
            damageEntity(e, 8, e === player, d.cause);
          }
        });
      });
    } else if (d.id === 'superstorm') {
      tornadoGroup.visible = true; tornadoState.angle += dt * 5.2; tornadoGroup.rotation.y = tornadoState.angle;
      const dx = tornadoState.targetX - tornadoState.x, dz = tornadoState.targetZ - tornadoState.z, distT = Math.hypot(dx, dz);
      if (distT < 3.0) { tornadoState.targetX = (trueRandom() - 0.5) * 76; tornadoState.targetZ = (trueRandom() - 0.5) * 76; }
      else { tornadoState.x += (dx / distT) * 7.2 * dt; tornadoState.z += (dz / distT) * 7.2 * dt; }
      tornadoGroup.position.set(tornadoState.x, 0, tornadoState.z);
      // Superstorm also tears apart structures near the vortex
      forEachNearbyDestructible(tornadoState.x, tornadoState.z, 16.0, b => {
        const bx = tornadoState.x - b.mesh.position.x, bz = tornadoState.z - b.mesh.position.z, dist = Math.hypot(bx, bz);
        if (!b.fallen && trueRandom() < dt * 1.8) {
          b.fallen = true; if (b.colliderRef) b.colliderRef.disabled = true;
          b.vx = (bx / Math.max(0.5, dist)) * 12; b.vz = (bz / Math.max(0.5, dist)) * 12; b.vy = 13 + trueRandom() * 10;
          b.rx = 7; b.ry = 7;
        }
      });
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        if (trueRandom() < 0.55) spawnMeteor(); else spawnLightningTelegraph();
        disasterSpawnTimer = 1.0;
      }
    } else if (d.id === 'acid') {
      rainSystem.visible = true; rainMat.color.setHex(0x84cc16);
      // Fair, tense acid damage so players can sprint between shelters
      if (player.alive && !player.inLobby && !isUnderShelter(player.x, player.y, player.z)) damageEntity(player, 5.5, true, d.cause);
      bots.forEach(b => { if (b.alive && !isUnderShelter(b.x, b.y, b.z)) damageEntity(b, 4.8, false); });
      // Balanced acid corrosion: exposed roofs slowly turn green & thin over ~18-30s instead of evaporating instantly!
      if (destructibles.length > 0 && trueRandom() < 0.72) {
        for (let i = 0; i < 4; i++) {
          const b = destructibles[Math.floor(trueRandom() * destructibles.length)];
          if (!b || b.fallen) continue;
          const bx = b.mesh.position.x, by = b.mesh.position.y + b.h / 2, bz = b.mesh.position.z;
          if (!isUnderShelter(bx, by + 0.5, bz)) {
            damageBlock(b, 26 * dt, 0x4d7c0f, { vx: (trueRandom()-0.5)*2.5, vy: -1.2, vz: (trueRandom()-0.5)*2.5 });
          }
        }
      }
    } else if (d.id === 'volcano') {
      rainSystem.visible = true; rainMat.color.setHex(0xf97316);
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        spawnMeteor(true, false);
        if (trueRandom() < 0.45) spawnMeteor(true, false);
        disasterSpawnTimer = 0.62;
      }
      if (trueRandom() < dt * 2.2) shakeAmt = Math.max(shakeAmt, 0.25);
    } else if (d.id === 'sandstorm') {
      rainSystem.visible = true; rainMat.color.setHex(0xd97706);
      const windX = Math.sin(performance.now() * 0.0007) * 5.8 + 4.4;
      if (player.alive && !player.inLobby && !isUnderShelter(player.x, player.y, player.z)) {
        player.x += windX * dt;
        damageEntity(player, 6.2, true, d.cause);
      }
      bots.forEach(b => {
        if (b.alive && !b.inLobby && !isUnderShelter(b.x, b.y, b.z)) {
          b.x += windX * dt;
          damageEntity(b, 5.2, false);
        }
      });
      // Sandstorm slowly chips exposed structures
      if (destructibles.length > 0 && trueRandom() < 0.45) {
        for (let attempt = 0; attempt < 12; attempt++) {
          const sb = destructibles[Math.floor(trueRandom() * destructibles.length)];
          if (sb && !sb.fallen) {
            damageBlock(sb, 18 * dt, 0x92400e, { vx: 4, vy: 2, vz: 0 });
            break;
          }
        }
      }
    } else if (d.id === 'sinkhole') {
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        const pt = pickPredictiveTarget(0.5, 1.1, 3.0, 0.80);
        explodeAt(pt.x, 0.2, pt.z, 7.6, 17, 16, false, null);
        shakeAmt = Math.max(shakeAmt, 0.55);
        disasterSpawnTimer = 1.65;
      }
    } else if (d.id === 'laser') {
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        spawnLightningTelegraph(true);
        if (trueRandom() < 0.55) spawnLightningTelegraph(true);
        disasterSpawnTimer = 0.68;
      }
    } else if (d.id === 'hail') {
      rainSystem.visible = true; rainMat.color.setHex(0xbae6fd);
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        spawnMeteor(false, true);
        if (trueRandom() < 0.6) spawnMeteor(false, true);
        disasterSpawnTimer = 0.58;
      }
      if (player.alive && !player.inLobby && !isUnderShelter(player.x, player.y, player.z)) damageEntity(player, 4.2, true, d.cause);
    } else if (d.id === 'avalanche') {
      // Giant snowy boulders rush across the island knocking players off & smashing walls!
      disasterSpawnTimer -= dt;
      if (disasterSpawnTimer <= 0) {
        const bx = -96;
        const bz = (trueRandom() - 0.5) * 140;
        const size = 3.2 + trueRandom() * 2.8;
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(size, size, size),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 })
        );
        mesh.position.set(bx, size * 0.5 + 1.2, bz);
        mesh.castShadow = true;
        scene.add(mesh);
        avalancheBlocks.push({ mesh, x: bx, y: size * 0.5 + 1.2, z: bz, size, vx: 19 + trueRandom() * 8, vz: (trueRandom() - 0.5) * 4 });
        disasterSpawnTimer = 0.58;
      }
      for (let i = avalancheBlocks.length - 1; i >= 0; i--) {
        const ab = avalancheBlocks[i];
        ab.x += ab.vx * dt; ab.z += ab.vz * dt;
        ab.mesh.position.set(ab.x, ab.y + Math.abs(Math.sin(ab.x * 0.2)) * 0.8, ab.z);
        ab.mesh.rotation.z -= dt * 3.8;
        // Player & bot knockback + damage
        if (player.alive && !player.inLobby && Math.hypot(player.x - ab.x, player.z - ab.z) < ab.size * 0.72 && Math.abs(player.y - ab.y) < ab.size) {
          player.vx += 18; player.vy = Math.max(player.vy, 9);
          damageEntity(player, 18, true, d.cause);
        }
        bots.forEach(b => {
          if (b.alive && !b.inLobby && Math.hypot(b.x - ab.x, b.z - ab.z) < ab.size * 0.72 && Math.abs(b.y - ab.y) < ab.size) {
            b.vx += 16; b.vy = Math.max(b.vy, 8.5);
            damageEntity(b, 16, false);
          }
        });
        // Smash destructible blocks in avalanche path
        forEachNearbyDestructible(ab.x, ab.z, ab.size * 0.75, db => {
          if (!db.fallen && db.mesh.position.y < ab.size + 4) {
            damageBlock(db, 48 * dt, 0xe2e8f0, { vx: 12, vy: 5, vz: (trueRandom()-0.5)*5 });
          }
        });
        if (ab.x > 105) { scene.remove(ab.mesh); avalancheBlocks.splice(i, 1); }
      }
    } else if (d.id === 'fire') {
      // Spreading wildfire ignites structures across the map and burns nearby entities!
      // Keep a compact active-fire list. The previous implementation allocated and
      // scanned a fresh copy of every intact block on every rendered frame.
      if (destructibles.length && trueRandom() < dt * 5.0) {
        for (let attempt = 0; attempt < 12; attempt++) {
          const target = destructibles[Math.floor(trueRandom() * destructibles.length)];
          if (target && !target.fallen && !target.onFire) {
            target.onFire = true;
            if (!activeFireBlockSet.has(target)) {
              activeFireBlockSet.add(target);
              activeFireBlocks.push(target);
            }
            break;
          }
        }
      }
      for (let fi = activeFireBlocks.length - 1; fi >= 0; fi--) {
        const b = activeFireBlocks[fi];
        if (!b.mesh || !b.mesh.parent || b.fallen) {
          activeFireBlocks.splice(fi, 1);
          continue;
        }
        damageBlock(b, 14 * dt, 0xea580c, { vx: (trueRandom()-0.5)*4, vy: 4, vz: (trueRandom()-0.5)*4 });
        if (trueRandom() < dt * 2.5) {
          spawnBurst(b.mesh.position.x, b.mesh.position.y + b.h * 0.4, b.mesh.position.z, 0xf97316, 1, 2.5, 0.35);
        }
        const bx = b.mesh.position.x, bz = b.mesh.position.z;
        if (player.alive && !player.inLobby && Math.hypot(player.x - bx, player.z - bz) < 4.5 && Math.abs(player.y - b.mesh.position.y) < 3.6) {
          damageEntity(player, 7.5, true, d.cause);
        }
        for (let bi = 0; bi < bots.length; bi++) {
          const bot = bots[bi];
          if (bot.alive && !bot.inLobby && Math.hypot(bot.x - bx, bot.z - bz) < 4.5 && Math.abs(bot.y - b.mesh.position.y) < 3.6) {
            damageEntity(bot, 6.5, false);
          }
        }
      }
    } else if (d.id === 'flashflood') {
      // Rapid rising floodwaters across the entire island!
      targetWaterLevel = 10.6;
      if (typeof elevators !== 'undefined') elevators.forEach(el => { if (!el.broken && waterLevel > el.y + 0.5) breakElevator(el); });
      if (player.alive && !player.inLobby && player.y < waterLevel - 0.6) {
        damageEntity(player, 9.0, true, d.cause);
      }
      bots.forEach(b => {
        if (b.alive && !b.inLobby && b.y < waterLevel - 0.6) {
          damageEntity(b, 8.0, false);
        }
      });
      // Erode lower submerged structures gently
      if (destructibles.length > 0 && trueRandom() < 0.4) {
        for (let attempt = 0; attempt < 12; attempt++) {
          const sb = destructibles[Math.floor(trueRandom() * destructibles.length)];
          if (sb && !sb.fallen && sb.mesh.position.y < waterLevel) {
            damageBlock(sb, 16 * dt, 0x1e3a8a, { vx: (trueRandom()-0.5)*3, vy: 1.5, vz: (trueRandom()-0.5)*3 });
            break;
          }
        }
      }
    } else if (d.id === 'deadlyvirus') {
      // Contagious Roblox NDS-style Deadly Virus: starts on 1 random entity, spreads when close!
      const allLive = bots.filter(b => b.alive && !b.inLobby);
      if (player.alive && !player.inLobby) allLive.push(player);
      if (infectedSet.size === 0 && allLive.length > 0) {
        const patientZero = allLive[Math.floor(trueRandom() * allLive.length)];
        infectedSet.add(patientZero.name);
        pushFeed(`🦠 ${patientZero.name} is infected! Avoid crowds!`, 'text-lime-300');
      }
      allLive.forEach(ent => {
        if (!infectedSet.has(ent.name)) return;
        // Emit green infected cough droplets
        if (trueRandom() < dt * 4.5) {
          spawnBurst(ent.x, ent.y + 1.9, ent.z, 0x84cc16, 1, 2.2, 0.35);
        }
        // Gradual HP drain on infected players
        damageEntity(ent, 3.6, ent === player, d.cause);
        // Spread to anyone standing within 6.2m!
        allLive.forEach(other => {
          if (other === ent || infectedSet.has(other.name)) return;
          if (Math.hypot(other.x - ent.x, other.z - ent.z) < 6.2 && Math.abs(other.y - ent.y) < 3.0) {
            if (trueRandom() < dt * 0.85) {
              infectedSet.add(other.name);
              if (other === player) showToast('🦠 You caught the Deadly Virus! Avoid others!', 'text-lime-300');
              else pushFeed(`🦠 ${other.name} got infected!`, 'text-lime-300');
            }
          }
        });
      });
    } else if (d.id === 'blizzard') {
      rainSystem.visible = true; rainMat.color.setHex(0xf8fafc);
      if (player.alive && !player.inLobby && !isUnderShelter(player.x, player.y, player.z)) { player.x += 3.6 * dt; damageEntity(player, 11.0, true, d.cause); }
      bots.forEach(b => { if (b.alive && !isUnderShelter(b.x, b.y, b.z)) { b.x += 3.4 * dt; damageEntity(b, 7.5, false); } });
      // Blizzard chips exposed structures
      if (destructibles.length > 0 && trueRandom() < 0.35) {
        for (let attempt = 0; attempt < 12; attempt++) {
          const bb = destructibles[Math.floor(trueRandom() * destructibles.length)];
          if (bb && !bb.fallen && !isUnderShelter(bb.mesh.position.x, bb.mesh.position.y + 1, bb.mesh.position.z)) {
            damageBlock(bb, 12 * dt, 0xe2e8f0, { vx: (trueRandom()-0.5)*3, vy: 1.5, vz: (trueRandom()-0.5)*3 });
            break;
          }
        }
      }
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]; m.t += dt; const p = Math.min(1, m.t / m.dur);
      m.mesh.position.set(m.startX + (m.tx - m.startX) * p, m.startY + (0.5 - m.startY) * p * p, m.startZ + (m.tz - m.startZ) * p);
      m.mesh.rotation.x += dt * 4; m.ring.scale.set(0.65 + p * 0.65, 0.65 + p * 0.65, 1);
      if (p >= 1) { explodeAt(m.tx, 0.8, m.tz, 8.4, 24, 30, false); scene.remove(m.mesh); scene.remove(m.ring); meteors.splice(i, 1); }
    }
    for (let i = disasterBombs.length - 1; i >= 0; i--) {
      const b = disasterBombs[i]; b.life -= dt; b.vy -= 26 * dt; b.y += b.vy * dt;
      if (b.y < 0.95) { b.y = 0.95; b.vy = -b.vy * 0.55; }
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.material.emissiveIntensity = 0.4 + Math.abs(Math.sin(b.life * 18)) * 0.9;
      if (b.life <= 0) { explodeAt(b.x, b.y, b.z, 8.0, 22, 28, false); scene.remove(b.mesh); disasterBombs.splice(i, 1); }
    }
    for (let i = lightningTelegraphs.length - 1; i >= 0; i--) {
      const t = lightningTelegraphs[i]; t.timer -= dt;
      t.ring.material.opacity = 0.35 + Math.abs(Math.sin(t.timer * 14)) * 0.6;
      if (t.timer <= 0) { strikeLightning(t.x, t.z); scene.remove(t.ring); lightningTelegraphs.splice(i, 1); }
    }
    for (let i = lightningBolts.length - 1; i >= 0; i--) {
      const l = lightningBolts[i]; l.life -= dt;
      if (l.life <= 0) { scene.remove(l.mesh); lightningBolts.splice(i, 1); }
    }
  }

  function updateTrollObjects(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i]; p.life -= dt;
      p.vy -= (p.type === 'bomb' ? 24 : 3) * dt;
      p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7; p.mesh.rotation.y += dt * 5;
      if (p.type === 'bomb' && p.mesh.position.y < 0.5) { p.mesh.position.y = 0.5; p.vy = Math.abs(p.vy) * 0.55; p.vx *= 0.8; p.vz *= 0.8; }
      if (p.type === 'ice') {
        let hit = false;
        bots.forEach(b => {
          if (!b.alive || hit || (p.ownerBot && b === p.ownerBot)) return;
          if (Math.hypot(b.x - p.mesh.position.x, b.z - p.mesh.position.z) < 1.8 && Math.abs((b.y + 1.2) - p.mesh.position.y) < 2.4) {
            freezeCharacter(b, 4.0); hit = true;
            if (p.ownerBot) {
              b.grudgeMap = b.grudgeMap || {};
              b.grudgeMap[p.ownerBot.name] = (b.grudgeMap[p.ownerBot.name] || 0) + 34;
              pushFeed(`❄️ ${p.ownerBot.name} froze ${b.name}!`, 'text-cyan-300');
            } else {
              trollCount++; score += 20;
              b.grudgeMap = b.grudgeMap || {};
              b.grudgeMap['You'] = (b.grudgeMap['You'] || 0) + 32;
            }
          }
        });
        if (!hit && p.ownerBot && player.alive && !player.inLobby &&
            Math.hypot(player.x - p.mesh.position.x, player.z - p.mesh.position.z) < 1.6 && Math.abs((player.y + 1.2) - p.mesh.position.y) < 2.3) {
          freezeCharacter(player, 2.2); hit = true;
          showToast(`❄️ ${p.ownerBot.name} froze you!`, 'text-cyan-300');
        }
        if (hit) p.life = 0;
      }
      if (p.life <= 0) {
        if (p.type === 'bomb') {
          if (p.ownerBot) explodeAt(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 6.8, 19, 14, false, p.ownerBot);
          else explodeAt(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 7.0, 22, 0, true, null);
        }
        scene.remove(p.mesh); projectiles.splice(i, 1);
      }
    }

    for (let i = bananas.length - 1; i >= 0; i--) {
      const bn = bananas[i]; bn.age += dt;
      let slipped = false;
      bots.forEach(b => {
        if (!b.alive || slipped || b.slipTime > 0 || b.frozenTime > 0) return;
        if (bn.ownerBot && b === bn.ownerBot && bn.age < 1.6) return;
        if (Math.hypot(b.x - bn.x, b.z - bn.z) < 1.4 && Math.abs(b.y - bn.y) < 1.6) {
          b.slipTime = 1.1; b.vy = 13.5; b.vx = (trueRandom() - 0.5) * 14; b.vz = (trueRandom() - 0.5) * 14;
          slipped = true; sfx.slip();
          if (bn.ownerBot) {
            b.grudgeMap = b.grudgeMap || {};
            b.grudgeMap[bn.ownerBot.name] = (b.grudgeMap[bn.ownerBot.name] || 0) + 28;
            pushFeed(`🍌 ${b.name} slipped on ${bn.ownerBot.name}'s banana!`, 'text-yellow-300');
          } else {
            trollCount++; score += 20;
            pushFeed(`🍌 ${b.name} slipped on a banana!`, 'text-yellow-300');
            applyGrudge(b, 22, 'banana');
            b.grudgeMap = b.grudgeMap || {};
            b.grudgeMap['You'] = (b.grudgeMap['You'] || 0) + 26;
          }
        }
      });
      if (!slipped && bn.age > 1.4 && player.alive && !player.inLobby && player.slipTime <= 0 &&
          Math.hypot(player.x - bn.x, player.z - bn.z) < 1.3 && Math.abs(player.y - bn.y) < 1.6) {
        player.slipTime = 0.95; player.vy = 12.5;
        player.vx = (trueRandom() - 0.5) * 12; player.vz = (trueRandom() - 0.5) * 12;
        slipped = true; sfx.slip();
        showToast('🍌 Oops! You slipped on a banana peel!', 'text-yellow-300');
      }
      if (slipped) { scene.remove(bn.mesh); bananas.splice(i, 1); }
    }
  }

  function hasObstacleAhead(ent, dirX, dirZ) {
    const px = ent.x + dirX * 1.4, pz = ent.z + dirZ * 1.4;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i]; if (c.disabled) continue;
      if (px > c.minX - 0.3 && px < c.maxX + 0.3 && pz > c.minZ - 0.3 && pz < c.maxZ + 0.3) {
        if (c.maxY > ent.y + 0.35 && c.maxY <= ent.y + 2.6) return true;
      }
    }
    return false;
  }

  // === LIVELY, PLAYFUL 15 FPS INTERPOLATED ANIMATION (CHARISMATIC, NOT BABYISH) ===
  function lerpNum(a, b, t) { return a + (b - a) * t; }

