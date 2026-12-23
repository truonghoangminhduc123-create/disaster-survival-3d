  // ==================== EXPLOSIONS & DISASTERS ====================
  function explodeAt(x, y, z, radius, force, dmg, isPlayerTroll = false, ownerBot = null) {
    sfx.explosion();
    shakeAmt = Math.max(shakeAmt, isPlayerTroll ? 0.35 : 0.65);
    spawnBurst(x, y + 0.5, z, 0xf97316, 20, 12, 0.42);
    spawnBurst(x, y + 0.8, z, 0xfef08a, 10, 8, 0.26);

    bots.forEach(b => {
      if (!b.alive) return;
      const dist = Math.hypot(b.x - x, b.z - z);
      if (dist < radius && Math.abs(b.y - y) < radius * 1.2) {
        const dx = b.x - x, dz = b.z - z, mag = Math.max(0.5, Math.hypot(dx, dz));
        b.vx = (dx / mag) * force; b.vz = (dz / mag) * force; b.vy = Math.max(b.vy, force * 0.72);
        b.trollStun = 0.75;
        if (isPlayerTroll) { trollCount++; score += 20; pushFeed(`💣 Blasted ${b.name}!`, 'text-orange-300'); applyGrudge(b, 35, 'grudge'); b.grudgeMap = b.grudgeMap || {}; b.grudgeMap['You'] = (b.grudgeMap['You'] || 0) + 38; }
        else if (ownerBot && ownerBot !== b) {
          b.grudgeMap = b.grudgeMap || {};
          b.grudgeMap[ownerBot.name] = (b.grudgeMap[ownerBot.name] || 0) + 40;
          b.mood = 'angry';
          pushFeed(`💣 ${ownerBot.name} blasted ${b.name}!`, 'text-orange-300');
          damageEntity(b, Math.max(8, dmg * 0.45), false);
        }
        else damageEntity(b, dmg, false);
      }
    });

    if (player.alive && !player.inLobby && Math.hypot(player.x - x, player.z - z) < radius && Math.abs(player.y - y) < radius) {
      const dx = player.x - x, dz = player.z - z, mag = Math.max(0.5, Math.hypot(dx, dz));
      player.vx = (dx / mag) * (isPlayerTroll ? 15 : force);
      player.vz = (dz / mag) * (isPlayerTroll ? 15 : force);
      player.vy = Math.max(player.vy, isPlayerTroll ? 11 : 9);
      player.trollStun = isPlayerTroll ? 0.4 : 0;
      if (!isPlayerTroll) damageEntity(player, dmg, true, DISASTERS.bombrain.cause);
    }

    if (typeof elevators !== 'undefined') elevators.forEach(el => {
      if (el.broken) return;
      if (Math.hypot(el.x - x, el.z - z) < radius + 2.0 && Math.abs((el.y + 2) - y) < radius + 4.0) breakElevator(el);
    });
    const blastRadius = radius + 3.0;
    const blastRadiusSq = blastRadius * blastRadius;
    const applyBlastToBlock = d => {
      if (d.fallen) return;
      const dx = d.mesh.position.x - x;
      const dy = d.mesh.position.y - y;
      const dz = d.mesh.position.z - z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq >= blastRadiusSq) return;
      const dist = Math.sqrt(distSq);
      d.fallen = true; if (d.colliderRef) d.colliderRef.disabled = true;
      const mag = Math.max(0.6, Math.hypot(dx, dz));
      const blast = (1 - Math.min(1, dist / (radius + 3.5))) * 20 + 6;
      d.vx = (dx / mag) * blast + (trueRandom() - 0.5) * 5;
      d.vy = 8 + trueRandom() * 12;
      d.vz = (dz / mag) * blast + (trueRandom() - 0.5) * 5;
      d.rx = (trueRandom() - 0.5) * 10; d.ry = (trueRandom() - 0.5) * 10; d.rz = (trueRandom() - 0.5) * 10;
    };
    if (window.forEachNearbyDestructible) window.forEachNearbyDestructible(x, z, blastRadius, applyBlastToBlock);
    else for (let i = 0; i < destructibles.length; i++) applyBlastToBlock(destructibles[i]);
  }

  // Predictive targeting: ~70% of hazards lead RIGHT IN FRONT of a random moving player/bot!
  function pickPredictiveTarget(leadMin = 0.9, leadMax = 1.65, jitter = 3.2, chance = 0.72) {
    const aliveList = bots.filter(b => b.alive && !b.inLobby);
    if (player.alive && !player.inLobby) aliveList.push(player);
    if (aliveList.length > 0 && trueRandom() < chance) {
      const target = aliveList[Math.floor(trueRandom() * aliveList.length)];
      const lead = leadMin + trueRandom() * (leadMax - leadMin);
      const tx = Math.max(-88, Math.min(88, target.x + (target.vx || 0) * lead + (trueRandom() - 0.5) * jitter));
      const tz = Math.max(-88, Math.min(88, target.z + (target.vz || 0) * lead + (trueRandom() - 0.5) * jitter));
      return { x: tx, z: tz, predicted: true };
    }
    return { x: (trueRandom() - 0.5) * 165, z: (trueRandom() - 0.5) * 165, predicted: false };
  }

  function spawnMeteor(isMagma = false, isHail = false) {
    const pt = pickPredictiveTarget(isMagma ? 0.85 : 1.0, isMagma ? 1.55 : 1.75, 2.8, 0.72);
    const tx = pt.x, tz = pt.z;
    const ringCol = isHail ? 0x7dd3fc : (isMagma ? 0xf97316 : 0xef4444);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, isHail ? 4.2 : 4.8, 24), new THREE.MeshBasicMaterial({ color: ringCol, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(tx, 0.35, tz); scene.add(ring);
    const bodyMat = isHail
      ? new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15 })
      : new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: isMagma ? 0xff4500 : 0xea580c, emissiveIntensity: isMagma ? 1.15 : 0.9 });
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(isHail ? 1.45 : 1.9, 0), bodyMat);
    const sx = tx + (trueRandom() - 0.5) * 20, sz = tz + (trueRandom() - 0.5) * 20;
    mesh.position.set(sx, 62, sz); scene.add(mesh);
    meteors.push({ mesh, ring, startX: sx, startY: 62, startZ: sz, tx, tz, t: 0, dur: isMagma ? 1.18 : (isHail ? 1.25 : 1.32) });
  }

  function spawnDisasterBomb() {
    const pt = pickPredictiveTarget(0.8, 1.45, 3.5, 0.68);
    const x = pt.x, z = pt.z;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: 0xf97316, emissiveIntensity: 0.55 }));
    mesh.position.set(x, 42, z); scene.add(mesh);
    disasterBombs.push({ mesh, x, y: 42, z, vy: -8, life: 2.6 });
  }

  function spawnLightningTelegraph(isLaser = false) {
    const pt = pickPredictiveTarget(0.65, 1.2, 2.2, isLaser ? 0.80 : 0.68);
    const tx = pt.x, tz = pt.z;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, isLaser ? 3.8 : 4.2, 24), new THREE.MeshBasicMaterial({ color: isLaser ? 0x38bdf8 : 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(tx, 0.35, tz); scene.add(ring);
    lightningTelegraphs.push({ ring, x: tx, z: tz, timer: isLaser ? 0.85 : 0.98 });
  }

  function strikeLightning(x, z) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.65, 65, 6), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    mesh.position.set(x, 32, z); scene.add(mesh);
    lightningBolts.push({ mesh, life: 0.22 });
    lightningFlashAmt = 0.72; shakeAmt = Math.max(shakeAmt, 0.55); sfx.thunder();
    spawnBurst(x, 0.8, z, 0xa855f7, 18, 10, 0.35);
    const strikeBlock = d => {
      if (!d.fallen && Math.hypot(d.mesh.position.x - x, d.mesh.position.z - z) < 6.0) {
        d.fallen = true; if (d.colliderRef) d.colliderRef.disabled = true;
        d.vx = (trueRandom() - 0.5) * 14; d.vy = 10; d.vz = (trueRandom() - 0.5) * 14; d.rx = 6; d.ry = 6;
      }
    };
    if (window.forEachNearbyDestructible) window.forEachNearbyDestructible(x, z, 6.0, strikeBlock);
    else for (let i = 0; i < destructibles.length; i++) strikeBlock(destructibles[i]);
    if (player.alive && !player.inLobby && !isUnderShelter(player.x, player.y, player.z) && Math.hypot(player.x - x, player.z - z) < 5.0) damageEntity(player, 30, true, DISASTERS.thunder.cause);
    bots.forEach(b => { if (b.alive && !isUnderShelter(b.x, b.y, b.z) && Math.hypot(b.x - x, b.z - z) < 5.0) damageEntity(b, 30, false); });
  }

