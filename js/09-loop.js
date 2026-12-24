  // ==================== MAIN LOOP ====================
  const _cloudTmpColor = new THREE.Color();
  let pointerLockCooldown = false;
  let lastTime = performance.now(), rafId = null;
  let hudRefreshAccumulator = 0;
  let botLabelRefreshAccumulator = 0;

  // Reusable spatial hash for debris broadphase; buckets are recycled every physics step.
  const DEBRIS_GRID_SIZE = 8;
  const DEBRIS_GRID_HALF = 256;
  const DEBRIS_GRID_DIM = 64;
  const debrisGrid = Array.from({ length: DEBRIS_GRID_DIM * DEBRIS_GRID_DIM }, () => []);
  const debrisGridUsed = [];

  // Bounded, distance-prioritized debris integration budget per fixed physics step.
  const PHYS_BODY_BUDGET = IS_MOBILE ? 180 : 360;
  const physScheduled = [];

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    // Keep mobile gameplay responsive at up to 60 FPS; the mobile DPR cap in setup controls GPU cost instead of hard-capping the whole game at 30 FPS.
    if (IS_MOBILE && now - lastTime < 16.67) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now; const tSec = now * 0.001;

    waterLevel += (targetWaterLevel - waterLevel) * Math.min(1, dt * 0.9);
    waterMesh.position.y = waterLevel;
    const posArr = waterGeo.attributes.position.array;
    const waveAmp = (phase === 'active' && currentDisaster && currentDisaster.id === 'tsunami') ? 0.72 : 0.28;
    for (let i = 0; i < posArr.length; i += 3) {
      posArr[i + 1] = Math.sin(waterBasePos[i] * 0.1 + tSec * 2.1) * waveAmp + Math.cos(waterBasePos[i + 2] * 0.09 + tSec * 1.6) * waveAmp * 0.7;
    }
    waterGeo.attributes.position.needsUpdate = true;

    const _cloudTarget = phase === 'active' && currentDisaster ? 0x64748b : 0xffffff;
    clouds.forEach(c => {
      c.position.x += c.userData.speed * (phase === 'active' && currentDisaster ? 3.2 : 1.0) * dt;
      if (c.position.x > 160) c.position.x = -160;
      _cloudTmpColor.setHex(_cloudTarget); c.userData.mat.color.lerp(_cloudTmpColor, 0.02);
    });

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i]; pt.life -= dt; pt.vy -= 18 * dt;
      pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.05, pt.life));
      if (pt.life <= 0) { pt.mesh.visible = false; particleMeshPool.push(pt.mesh); particles.splice(i, 1); }
    }

    if (typeof window.__physAccum === 'undefined') window.__physAccum = 0;
    const PHYS_DT = 1 / 15;
    window.__physAccum = Math.min(PHYS_DT * 3, window.__physAccum + dt);

    if (!window.__fallenList) window.__fallenList = [];
    const fallenList = window.__fallenList;
    while (window.__physAccum >= PHYS_DT) {
      window.__physAccum -= PHYS_DT;
      // Debris membership changes only when gameplay/disaster events mark a block
      // as fallen. Refresh the list at the physics cadence (15 Hz), not every render.
      fallenList.length = 0;
      for (let __fi = 0; __fi < destructibles.length; __fi++) {
        const __block = destructibles[__fi];
        if (__block.fallen) fallenList.push(__block);
      }

      // Nearest moving debris receives CPU first; an age bonus guarantees that
      // distant bodies eventually get a turn instead of starving forever.
      physScheduled.length = 0;
      const px = player && Number.isFinite(player.x) ? player.x : 0;
      const pz = player && Number.isFinite(player.z) ? player.z : 0;
      for (let i = 0; i < fallenList.length; i++) {
        const d = fallenList[i];
        if (d.__physSleeping && Math.abs(d.vx || 0) < 0.08 &&
            Math.abs(d.vy || 0) < 0.08 && Math.abs(d.vz || 0) < 0.08 &&
            Math.abs(d.rx || 0) < 0.05 && Math.abs(d.ry || 0) < 0.05 &&
            Math.abs(d.rz || 0) < 0.05) continue;
        const dx = (d.currX !== undefined ? d.currX : d.mesh.position.x) - px;
        const dz = (d.currZ !== undefined ? d.currZ : d.mesh.position.z) - pz;
        d.__physPriority = dx * dx + dz * dz;
        d.__physAge = (d.__physAge || 0) + 1;
        physScheduled.push(d);
      }
      physScheduled.sort((a, b) =>
        (a.__physPriority - Math.min(90000, a.__physAge * 36)) -
        (b.__physPriority - Math.min(90000, b.__physAge * 36))
      );
      if (physScheduled.length > PHYS_BODY_BUDGET) physScheduled.length = PHYS_BODY_BUDGET;
      for (let i = 0; i < physScheduled.length; i++) {
        physScheduled[i].__physAge = 0;
        physScheduled[i].__physScheduledOrder = i;
      }

      for (let i = 0; i < physScheduled.length; i++) {
        const d = physScheduled[i];
        if (d.__physSleeping) {
          // Wake automatically when a disaster applies a new impulse.
          if (Math.abs(d.vx || 0) < 0.08 && Math.abs(d.vy || 0) < 0.08 &&
              Math.abs(d.vz || 0) < 0.08 && Math.abs(d.rx || 0) < 0.05 &&
              Math.abs(d.ry || 0) < 0.05 && Math.abs(d.rz || 0) < 0.05) continue;
          d.__physSleeping = false;
        }
        if (!d.__physInit) {
          d.__physInit = true;
          d.currX = d.prevX = d.mesh.position.x;
          d.currY = d.prevY = d.mesh.position.y;
          d.currZ = d.prevZ = d.mesh.position.z;
          d.currRx = d.prevRx = d.mesh.rotation.x;
          d.currRy = d.prevRy = d.mesh.rotation.y;
          d.currRz = d.prevRz = d.mesh.rotation.z;
        }
        d.prevX = d.currX; d.prevY = d.currY; d.prevZ = d.currZ;
        d.prevRx = d.currRx; d.prevRy = d.currRy; d.prevRz = d.currRz;

        d.airTime = (d.airTime || 0) + PHYS_DT;
        d.vy -= 36 * PHYS_DT;
        if (d.airTime > 1.8 && d.vy > -14) d.vy -= 22 * PHYS_DT;
        d.currX += d.vx * PHYS_DT;
        d.currY += d.vy * PHYS_DT;
        d.currZ += d.vz * PHYS_DT;
        d.currRx += d.rx * PHYS_DT;
        d.currRy += d.ry * PHYS_DT;
        d.currRz += d.rz * PHYS_DT;

        const onIsland = Math.abs(d.currX) < 100 && Math.abs(d.currZ) < 100;
        const floorY = onIsland ? (d.h || 1) * 0.5 : -24;
        if (d.currY < floorY) {
          d.currY = floorY;
          d.airTime = 0;
          if (onIsland && d.bounces < 2 && Math.abs(d.vy) > 3.0) {
            d.vy = -d.vy * 0.30; d.vx *= 0.62; d.vz *= 0.62; d.rx *= 0.52; d.ry *= 0.52; d.rz *= 0.52; d.bounces++;
          } else {
            d.vy = 0; d.vx *= 0.72; d.vz *= 0.72; d.rx *= 0.66; d.ry *= 0.66; d.rz *= 0.66;
          }
        }
        // Settled debris no longer needs continuous physics integration.
        if (d.currY <= floorY + 0.001 &&
            Math.abs(d.vx) < 0.08 && Math.abs(d.vy) < 0.08 && Math.abs(d.vz) < 0.08 &&
            Math.abs(d.rx) < 0.05 && Math.abs(d.ry) < 0.05 && Math.abs(d.rz) < 0.05) {
          d.vx = d.vy = d.vz = d.rx = d.ry = d.rz = 0;
          d.__physSleeping = true;
          d.prevX = d.currX; d.prevY = d.currY; d.prevZ = d.currZ;
          d.prevRx = d.currRx; d.prevRy = d.currRy; d.prevRz = d.currRz;
        }
      }

      // Debris-vs-Debris broadphase: test only same/adjacent 8-unit cells.
      const cap = Math.min(physScheduled.length, 90);
      for (let bi = 0; bi < debrisGridUsed.length; bi++) debrisGridUsed[bi].length = 0;
      debrisGridUsed.length = 0;

      for (let i = 0; i < fallenList.length; i++) {
        const d = fallenList[i];
        d.__debrisOrder = i;
        const gx = Math.max(0, Math.min(DEBRIS_GRID_DIM - 1, Math.floor((d.currX + DEBRIS_GRID_HALF) / DEBRIS_GRID_SIZE)));
        const gz = Math.max(0, Math.min(DEBRIS_GRID_DIM - 1, Math.floor((d.currZ + DEBRIS_GRID_HALF) / DEBRIS_GRID_SIZE)));
        d.__debrisGX = gx;
        d.__debrisGZ = gz;
        const bucket = debrisGrid[gz * DEBRIS_GRID_DIM + gx];
        if (bucket.length === 0) debrisGridUsed.push(bucket);
        bucket.push(d);
      }
      window.__fallenSpatialGrid = debrisGrid;
      window.__fallenSpatialGridDim = DEBRIS_GRID_DIM;
      window.__fallenSpatialGridSize = DEBRIS_GRID_SIZE;
      window.__fallenSpatialGridHalf = DEBRIS_GRID_HALF;

      for (let i = 0; i < cap; i++) {
        const a = physScheduled[i];
        const aRad = Math.min(3.5, Math.max(a.w || 1, a.d || 1) * 0.42);
        const aHh = (a.h || 1) * 0.5;
        for (let oz = -1; oz <= 1; oz++) {
          const gz = a.__debrisGZ + oz;
          if (gz < 0 || gz >= DEBRIS_GRID_DIM) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const gx = a.__debrisGX + ox;
            if (gx < 0 || gx >= DEBRIS_GRID_DIM) continue;
            const bucket = debrisGrid[gz * DEBRIS_GRID_DIM + gx];
            for (let k = 0; k < bucket.length; k++) {
              const b = bucket[k];
              if (b === a || b.__physScheduledOrder === undefined || b.__physScheduledOrder >= cap) continue;
              const bRad = Math.min(3.5, Math.max(b.w || 1, b.d || 1) * 0.42);
              const bHh = (b.h || 1) * 0.5;
              const dx = b.currX - a.currX, dz = b.currZ - a.currZ;
              const minHoriz = (aRad + bRad) * 0.72;
              if (Math.abs(dx) > minHoriz || Math.abs(dz) > minHoriz) continue;
              const dy = b.currY - a.currY;
              const minVert = aHh + bHh;
              if (Math.abs(dy) < minVert) {
                if (Math.abs(dy) > minVert * 0.42) {
                  const pushY = (minVert - Math.abs(dy)) * 0.5;
                  if (dy >= 0) { b.currY += pushY; b.vy = Math.max(0, b.vy * 0.2); }
                  else { a.currY += pushY; a.vy = Math.max(0, a.vy * 0.2); }
                } else {
                  const dist = Math.max(0.05, Math.hypot(dx, dz));
                  const push = (minHoriz - dist) * 0.35;
                  const nx = dx / dist, nz = dz / dist;
                  a.currX -= nx * push; a.currZ -= nz * push;
                  b.currX += nx * push; b.currZ += nz * push;
                }
              }
            }
          }
        }
      }

      for (let i = 0; i < fallenList.length; i++) {
        const d = fallenList[i];
        if (d.colliderRef) d.colliderRef.disabled = true;
      }
    }

    const physAlpha = Math.max(0, Math.min(1, window.__physAccum / PHYS_DT));
    for (let i = 0; i < fallenList.length; i++) {
      const d = fallenList[i];
      if (!d.__physInit) continue;
      if (!d.__shadowDisabled) {
        d.mesh.castShadow = false;
        d.mesh.receiveShadow = false;
        d.__shadowDisabled = true;
      }
      if (d.__physSleeping) continue;
      d.mesh.position.set(
        d.prevX + (d.currX - d.prevX) * physAlpha,
        d.prevY + (d.currY - d.prevY) * physAlpha,
        d.prevZ + (d.currZ - d.prevZ) * physAlpha
      );
      d.mesh.rotation.set(
        d.prevRx + (d.currRx - d.prevRx) * physAlpha,
        d.prevRy + (d.currRy - d.prevRy) * physAlpha,
        d.prevRz + (d.currRz - d.prevRz) * physAlpha
      );
    }

    // Refresh the broadphase at render positions for accurate entity-vs-debris OBB queries.
    for (let bi = 0; bi < debrisGridUsed.length; bi++) debrisGridUsed[bi].length = 0;
    debrisGridUsed.length = 0;
    for (let i = 0; i < fallenList.length; i++) {
      const d = fallenList[i];
      const px = d.mesh.position.x, pz = d.mesh.position.z;
      const gx = Math.max(0, Math.min(DEBRIS_GRID_DIM - 1, Math.floor((px + DEBRIS_GRID_HALF) / DEBRIS_GRID_SIZE)));
      const gz = Math.max(0, Math.min(DEBRIS_GRID_DIM - 1, Math.floor((pz + DEBRIS_GRID_HALF) / DEBRIS_GRID_SIZE)));
      const bucket = debrisGrid[gz * DEBRIS_GRID_DIM + gx];
      if (bucket.length === 0) debrisGridUsed.push(bucket);
      bucket.push(d);
    }
    window.__fallenSpatialGrid = debrisGrid;
    window.__fallenSpatialGridDim = DEBRIS_GRID_DIM;
    window.__fallenSpatialGridSize = DEBRIS_GRID_SIZE;
    window.__fallenSpatialGridHalf = DEBRIS_GRID_HALF;

    if (rainSystem.visible) {
      const rArr = rainGeo.attributes.position.array;
      const isSnow = currentDisaster && currentDisaster.id === 'blizzard';
      for (let i = 0; i < rainCount; i++) {
        rArr[i * 3 + 1] -= (isSnow ? 12 : 34) * dt; rArr[i * 3] -= (isSnow ? -6 : 4) * dt;
        if (rArr[i * 3 + 1] < 0) {
          rArr[i * 3 + 1] = 46 + trueRandom() * 10;
          rArr[i * 3] = (trueRandom() - 0.5) * 130;
          rArr[i * 3 + 2] = (trueRandom() - 0.5) * 130;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    const baseMapCfg = MAPS[currentMapKey] || MAPS.tropical;
    const calmEnv = { skyColor: baseMapCfg.sky, fogColor: baseMapCfg.fog, fogDensity: 0.0036, sunColor: baseMapCfg.sun, sunIntensity: 1.15 };

    if (gameState === 'title') {
      menuOrbitAngle += dt * 0.16;
      camera.position.set(LOBBY_X + Math.sin(menuOrbitAngle) * 34, LOBBY_Y + 14, LOBBY_Z + Math.cos(menuOrbitAngle) * 30);
      camera.lookAt(0, 6, 10);
      applyEnv(calmEnv, 0.05);
      renderer.render(scene, camera); if (!window.__gameBootReady) { window.__gameBootReady = true; if (window.__hideLoadingScreen) window.__hideLoadingScreen(); } return;
    }
    if (gameState === 'paused') { if (document.pointerLockElement === renderer.domElement) try { document.exitPointerLock(); } catch (e) {} renderer.render(scene, camera); return; }

    if (gameState === 'playing') {
      phaseTimer -= dt;
      if (phase === 'intermission') {
        applyEnv(calmEnv, 0.03);
        if (phaseTimer <= 0) {
          if (roundNum % 3 === 0) {
            currentDisaster = SPECIAL_DISASTERS[SPECIAL_DISASTER_KEYS[Math.floor(trueRandom() * SPECIAL_DISASTER_KEYS.length)]];
            pushFeed(`⚠️ SPECIAL DISASTER (Round ${roundNum}): ${currentDisaster.icon} ${currentDisaster.name}!`, 'text-fuchsia-300');
          } else {
            currentDisaster = DISASTERS[DISASTER_KEYS[Math.floor(trueRandom() * DISASTER_KEYS.length)]];
          }
          phase = 'warning'; phaseTimer = 15.0; sfx.warning();
          showToast(`${currentDisaster.icon} ${currentDisaster.name} INCOMING!`, 'text-rose-200');
          spawnPickup();
        }
      } else if (phase === 'warning') {
        applyEnv(currentDisaster, 0.03);
        if (phaseTimer <= 0) {
          phase = 'active'; phaseTimer = currentDisaster.duration; disasterSpawnTimer = 0.35;
          if (currentDisaster.id === 'tornado') { tornadoState.x = -46; tornadoState.z = -40; tornadoState.targetX = 0; tornadoState.targetZ = 0; }
          showToast(`🚨 ${currentDisaster.name} STARTED!`, 'text-amber-300');
        }
      } else if (phase === 'active') {
        applyEnv(currentDisaster, 0.04); updateDisaster(dt);
        const botsAlive = bots.filter(b => b.alive).length;
        if (phaseTimer <= 0 || (!player.alive && botsAlive === 0)) {
          const endedDisaster = currentDisaster;
          phase = 'survived'; phaseTimer = 5.0; clearDisasterEntities();
          const survivors = [];
          if (player.alive && !player.inLobby) {
            const bonus = 100 + Math.round(player.hp * 0.5);
            score += bonus; saveBest(score); sfx.win();
            survivors.push({ name: player.name || 'You', hp: player.hp, color: 0x2563eb, isYou: true });
            showToast(`🎉 SURVIVED! +${bonus} pts`, 'text-emerald-300');
            bots.forEach(b => { if (b.alive && !b.boycott) { b.mood = 'happy'; botSay(b, 'survived', 'team', 3.0); } });
          } else {
            showToast('🔄 Round over! Survivors shown for 5s...', 'text-amber-200');
          }
          bots.forEach(b => {
            if (b.alive && !b.inLobby) {
              survivors.push({ name: b.name, hp: b.hp, color: b.shirtColor || 0x10b981, isYou: false });
            }
          });
          showWinnersOverlay(survivors, bots.length + 1, endedDisaster);
        }
      } else if (phase === 'survived') {
        applyEnv(calmEnv, 0.04);
        if (elWinnersTimer) elWinnersTimer.textContent = `${Math.max(0, Math.ceil(phaseTimer))}s`;
        if (elWinnersProgress) elWinnersProgress.style.width = `${Math.max(0, Math.min(100, (phaseTimer / 5.0) * 100))}%`;
        if (phaseTimer <= 0) {
          hideWinnersOverlay();
          clearDeathPieces(); deathTimer = 0;
          player.inLobby = true; player.alive = true; player.hp = 100;
          player.x = LOBBY_X; player.y = LOBBY_Y + 0.5; player.z = LOBBY_Z - 3;
          player.vx = 0; player.vy = 0; player.vz = 0;
          player.visual.group.visible = cameraMode !== 'first';
          bots.forEach(b => {
            b.inLobby = true; b.alive = true; b.hp = 100;
            b.x = LOBBY_X + (trueRandom() - 0.5) * 18;
            b.y = LOBBY_Y + 0.6;
            b.z = LOBBY_Z + (trueRandom() - 0.5) * 12;
            b.vx = b.vy = b.vz = 0;
          });
          phase = 'lobby_intermission'; phaseTimer = 5.0;
          showToast('🏢 Lobby Intermission — Next map in 5s!', 'text-sky-200');
        }
      } else if (phase === 'lobby_intermission') {
        applyEnv(calmEnv, 0.05);
        if (phaseTimer <= 0) {
          roundNum += 1;
          deployNewRound();
        }
      }

      updateDeathPieces(dt); updateInteractives(dt); updateStructuralSupport(dt); updatePlayer(dt); updateTrollObjects(dt); updateBots(dt); resolveEntityCollisions();
      serverChurnTimer -= dt;
      if (serverChurnTimer <= 0) {
        serverChurnTimer = 7 + trueRandom() * 8;
        if (bots.length < MAX_PLAYERS - 1 && trueRandom() < 0.85) spawnOneBot(true, true);
        else if (bots.length > 6) removeOneBot(true);
      }
      damageVignette = Math.max(0, damageVignette - dt * 2.1);
      lightningFlashAmt = Math.max(0, lightningFlashAmt - dt * 3.5);
      shakeAmt = Math.max(0, shakeAmt - dt * 1.8);
      const sx = (trueRandom() - 0.5) * shakeAmt, sy = (trueRandom() - 0.5) * shakeAmt;

      if (spectating) {
        const aliveBot = bots.find(b => b.alive);
        if (aliveBot) {
          camera.position.set(aliveBot.x + Math.sin(camYaw) * 16, aliveBot.y + 8, aliveBot.z + Math.cos(camYaw) * 16);
          camera.lookAt(aliveBot.x, aliveBot.y + 1.5, aliveBot.z);
        } else {
          camera.position.set(Math.sin(tSec * 0.3) * 55, 28, Math.cos(tSec * 0.3) * 55);
          camera.lookAt(0, 4, 0);
        }
      } else {
        const headX = player.x, headY = player.y + 2.1, headZ = player.z;
        const cosP = Math.cos(camPitch);
        const dirX = Math.sin(camYaw) * cosP;
        const dirY = Math.sin(camPitch);
        const dirZ = Math.cos(camYaw) * cosP;
        const wantFirst = camDist <= 1.2;
        const hitDist = wantFirst ? camDist : getCameraOcclusionDist(headX, headY, headZ, dirX, dirY, dirZ, camDist);
        const targetDist = hitDist < camDist ? Math.max(0.95, hitDist - 0.55) : camDist;
        const lerpRate = targetDist < currentCamDist ? 30 : 10;
        currentCamDist += (targetDist - currentCamDist) * Math.min(1, dt * lerpRate);

        const inFirst = currentCamDist <= 1.25;
        // Roblox-style: fade player opacity as camera approaches (no hard hide)
        const prox = Math.max(0, Math.min(1, (currentCamDist - 0.6) / 1.4));
        const playerAlpha = Math.max(0.12, prox);
        if (player.visual && player.visual.group) {
          if (!player.visual._matCache) {
            const __mats = [];
            player.visual.group.traverse(o => {
              if (o.isMesh && o.material) {
                const mm = Array.isArray(o.material) ? o.material : [o.material];
                for (let __mi = 0; __mi < mm.length; __mi++) { const m = mm[__mi]; if (m && __mats.indexOf(m) < 0) __mats.push(m); }
              }
            });
            player.visual._matCache = __mats;
          }
          const __pmats = player.visual._matCache;
          for (let __pi = 0; __pi < __pmats.length; __pi++) {
            const m = __pmats[__pi];
            if (m) { m.transparent = true; m.opacity = playerAlpha; m.depthWrite = playerAlpha > 0.9; }
          }
        }
        cameraMode = currentCamDist <= 1.0 ? 'first' : (currentCamDist >= 18 ? 'wide' : 'third');
        // Unlock pointer if moved away from close range
        if (document.pointerLockElement === renderer.domElement && currentCamDist > 2.0) {
          try { document.exitPointerLock(); } catch (e) {}
        }
        player.visual.group.visible = deathTimer <= 0 && (player.alive || player.inLobby);
        const crossAlpha = Math.max(0, Math.min(1, (2.0 - currentCamDist) / 1.4));
        if (gameState === 'playing' && !spectating && crossAlpha > 0.02) {
          elCrosshair.style.display = 'block';
          elCrosshair.style.opacity = crossAlpha.toFixed(3);
        } else {
          elCrosshair.style.display = 'none';
          elCrosshair.style.opacity = '0';
        }

        if (inFirst) {
          camera.position.set(headX + sx * 0.35, headY + 0.15 + sy * 0.35, headZ);
          camera.lookAt(headX - dirX * 12, headY + 0.15 - dirY * 12, headZ - dirZ * 12);
        } else {
          const tx = headX + dirX * currentCamDist;
          const ty = Math.max(waterLevel + 1.0, headY + dirY * currentCamDist);
          const tz = headZ + dirZ * currentCamDist;
          camera.position.set(tx + sx, ty + sy, tz);
          camera.lookAt(headX, headY - 0.25, headZ);
        }
      }
      hudRefreshAccumulator += dt;
      if (hudRefreshAccumulator >= 1 / 15) {
        hudRefreshAccumulator %= 1 / 15;
        updateHUD();
      }
    }
    botLabelRefreshAccumulator += dt;
    if (botLabelRefreshAccumulator >= 1 / 20) {
      botLabelRefreshAccumulator %= 1 / 20;
      updateBotLabels();
    }
    if (recOpen) { recRefreshTimer -= dt; if (recRefreshTimer <= 0) { recRefreshTimer = 0.25; renderRecursiveInspector(); } }
    renderer.render(scene, camera);
  }

  // ==================== INPUT & EVENTS ====================
