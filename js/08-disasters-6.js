  function breakElevator(el) {
    if (!el || el.broken) return;
    el.broken = true;
    if (el.colliderRef) el.colliderRef.disabled = true;
    if (el.col) el.col.disabled = true;
    if (el.backCol) el.backCol.disabled = true;
    if (el.leftCol) el.leftCol.disabled = true;
    if (el.rightCol) el.rightCol.disabled = true;
    if (el.roofCol) el.roofCol.disabled = true;
    if (el.doorCol) el.doorCol.disabled = true;
    if (el.cabin && el.cabin.parent) el.cabin.parent.remove(el.cabin);
    spawnBurst(el.x, el.y + 2, el.z, 0x94a3b8, 24, 14, 0.45);
  }
  function triggerElevatorFloor(el, floorIdx) {
    if (!el) return;
    const clamped = Math.max(0, Math.min(el.floors, floorIdx));
    el.targetFloor = clamped;
    el.doorOpen = false;
    showToast(`🛗 ${el.label} → ${clamped === 0 ? 'Ground' : 'Floor ' + clamped}`, 'text-sky-200');
    renderElevatorPanel(el);
  }

  function triggerElevator(el, deltaFloor) {
    if (!el) return;
    triggerElevatorFloor(el, el.targetFloor + deltaFloor);
  }

  function renderElevatorPanel(el) {
    if (!el) return;
    elElevDisplay.textContent = el.currentFloor === 0 ? 'T' : `L${el.currentFloor}`;
    let html = '';
    for (let f = 0; f <= el.floors; f++) {
      const label = f === 0 ? 'T' : String(f);
      const isTarget = f === el.targetFloor;
      const isCurr = f === el.currentFloor;
      const cls = isTarget
        ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg scale-105'
        : isCurr
        ? 'bg-emerald-500/40 text-emerald-100 border-emerald-300/70'
        : 'bg-white/10 text-white border-white/25 hover:bg-white/20';
      html += `<button data-floor="${f}" class="elev-fl-btn w-9 h-9 rounded-xl border font-black text-xs transition active:scale-90 ${cls}">${label}</button>`;
    }
    elElevButtons.innerHTML = html;
    elElevButtons.querySelectorAll('.elev-fl-btn').forEach(btn => {
      btn.addEventListener('click', () => triggerElevatorFloor(el, parseInt(btn.dataset.floor, 10)));
    });
  }

  function updateInteractives(dt) {
    doors.forEach(d => {
      d.angle += (d.targetAngle - d.angle) * Math.min(1, dt * 8.5);
      d.pivot.rotation.y = d.angle;
    });

    elevators.forEach(el => {
      if (el.broken) return;
      const targetY = 0.28 + el.targetFloor * el.fh;
      const oldY = el.y;
      const diff = targetY - el.y;
      const moving = Math.abs(diff) > 0.04;
      if (moving) {
        el.doorOpen = false;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), 6.2 * dt);
        el.y += step;
        el.cabin.position.y = el.y;
        el.col.minY = el.y - 0.24; el.col.maxY = el.y + 0.24;
        const wMinY = el.y + 0.24, wMaxY = el.y + 3.74;
        if (el.backCol)  { el.backCol.minY = wMinY;  el.backCol.maxY = wMaxY; }
        if (el.leftCol)  { el.leftCol.minY = wMinY;  el.leftCol.maxY = wMaxY; }
        if (el.rightCol) { el.rightCol.minY = wMinY; el.rightCol.maxY = wMaxY; }
        if (el.roofCol)  { el.roofCol.minY = el.y + 3.64; el.roofCol.maxY = el.y + 3.87; }
        if (el.doorCol)  { el.doorCol.minY = wMinY;  el.doorCol.maxY = el.y + 3.69; }
        const dy = el.y - oldY;
        const padX = el.w / 2 - 0.45, padZ = el.d / 2 - 0.45;
        [player, ...bots].forEach(ent => {
          if (!ent.alive || ent.inLobby) return;
          const insideHoriz = Math.abs(ent.x - el.x) < el.w / 2 - 0.1 && Math.abs(ent.z - el.z) < el.d / 2 - 0.1;
          const insideVert = ent.y >= el.y - 0.4 && ent.y <= el.y + 3.9;
          if (insideHoriz && insideVert) {
            ent.y += dy;
            ent.vy = 0;
            ent.grounded = true;
            ent.x = Math.max(el.x - padX, Math.min(el.x + padX, ent.x));
            ent.z = Math.max(el.z - padZ, Math.min(el.z + padZ, ent.z));
          }
        });
      } else {
        if (el.currentFloor !== el.targetFloor) {
          el.currentFloor = el.targetFloor;
          el.doorOpen = true;
          if (nearbyElevator === el) renderElevatorPanel(el);
        }
      }
      const targetSlide = el.doorOpen ? 1.0 : 0.0;
      el.doorSlide += (targetSlide - el.doorSlide) * Math.min(1, dt * 7.5);
      const dScale = Math.max(0.08, 1.0 - el.doorSlide * 0.9);
      const halfSpan = el.w * 0.25;
      el.doorL.scale.x = dScale;
      el.doorR.scale.x = dScale;
      el.doorL.position.x = -el.w / 2 + halfSpan * dScale;
      el.doorR.position.x = el.w / 2 - halfSpan * dScale;
      if (el.doorCol) el.doorCol.disabled = (el.doorOpen && el.doorSlide > 0.55);
    });

    nearbyDoor = null; nearbyElevator = null;
    if (gameState !== 'playing' || !player.alive || player.inLobby) {
      elInteractPrompt.classList.add('hidden');
      lastPanelElev = null;
      return;
    }
    let bestD = 5.6;
    for (const d of doors) {
      const dist = Math.hypot(player.x - d.x, player.z - d.z);
      if (dist < bestD && Math.abs(player.y - d.y) < 4.0) { bestD = dist; nearbyDoor = d; }
    }
    let bestE = 4.8;
    for (const el of elevators) {
      const dist = Math.hypot(player.x - el.x, player.z - el.z);
      if (dist < bestE && Math.abs(player.y - el.y) < 3.6) { bestE = dist; nearbyElevator = el; }
    }

    if (nearbyElevator) {
      elInteractPrompt.classList.remove('hidden');
      elBtnInteractMain.classList.add('hidden');
      elElevPanel.classList.remove('hidden');
      if (lastPanelElev !== nearbyElevator) {
        lastPanelElev = nearbyElevator;
        renderElevatorPanel(nearbyElevator);
      }
    } else if (nearbyDoor) {
      elInteractPrompt.classList.remove('hidden');
      elBtnInteractMain.classList.remove('hidden');
      elElevPanel.classList.add('hidden');
      elInteractIcon.textContent = '🚪';
      elInteractText.textContent = nearbyDoor.open ? `Close ${nearbyDoor.label}` : `Open ${nearbyDoor.label}`;
      lastPanelElev = null;
    } else {
      elInteractPrompt.classList.add('hidden');
      lastPanelElev = null;
    }
  }

  bindInstantTap(elBtnInteractMain, () => {
    if (nearbyDoor) triggerDoor(nearbyDoor);
  });
  bindInstantTap(elBtnElevDoor, () => {
    if (nearbyElevator) nearbyElevator.doorOpen = !nearbyElevator.doorOpen;
  });

  // Incremental support solver: large maps are checked in bounded slices instead
  // of rescanning the entire destructible array after every small collapse.
  let structuralSupportCursor = 0;
  function checkStructuralSupport() {
    const total = destructibles.length;
    if (!total) { structuralSupportCursor = 0; return; }
    if (structuralSupportCursor >= total) structuralSupportCursor = 0;
    let collapsed = 0, scanned = 0;
    const scanBudget = Math.min(512, total);
    while (scanned < scanBudget && collapsed < 12) {
      const b = destructibles[structuralSupportCursor];
      structuralSupportCursor = (structuralSupportCursor + 1) % total;
      scanned++;
      if (!b || b.fallen) continue;
      const bottomY = b.mesh.position.y - b.h / 2;
      if (bottomY <= 0.85) continue;
      const hx = b.w / 2 + 0.35, hz = b.d / 2 + 0.35;
      const bx = b.mesh.position.x, bz = b.mesh.position.z;
      let supported = false;
      const __cand = (window.queryColliderGrid) ? window.queryColliderGrid(bx, bz, Math.max(hx, hz) + 1) : colliders;
      for (let i = 0; i < __cand.length; i++) {
        const c = __cand[i];
        if (c.disabled || c === b.colliderRef) continue;
        if (c.maxY >= bottomY - 1.0 && c.maxY <= bottomY + 0.6 &&
            bx + hx > c.minX && bx - hx < c.maxX && bz + hz > c.minZ && bz - hz < c.maxZ) {
          supported = true; break;
        }
      }
      if (!supported) {
        b.fallen = true; b.airTime = 0;
        if (b.colliderRef) b.colliderRef.disabled = true;
        b.vx = (trueRandom() - 0.5) * 2.5; b.vy = -2.0; b.vz = (trueRandom() - 0.5) * 2.5;
        b.rx = (trueRandom() - 0.5) * 3.0; b.rz = (trueRandom() - 0.5) * 3.0;
        collapsed++;
      }
    }
  }

  function updateStructuralSupport(dt) {
    supportCheckTimer -= dt;
    if (supportCheckTimer <= 0) {
      supportCheckTimer = 0.5;
      if (destructibles.some(b => b.fallen)) checkStructuralSupport();
    }
  }

  const __hudEls = {};
  function hudEls(sel){ if(!__hudEls[sel]) __hudEls[sel]=Array.from(document.querySelectorAll(sel)); return __hudEls[sel]; }
  function updateBotLabels() {
    const w = window.innerWidth, h = window.innerHeight;
    bots.forEach(b => {
      if (!b.labelEl) return;
      if (!b.alive || gameState === 'title') {
        b.labelEl.style.display = 'none';
        return;
      }
      projVec.set(b.x, b.y + 3.25, b.z);
      projVec.project(camera);
      const dist = camera.position.distanceTo(b.visual.group.position);
      if (projVec.z > 1 || dist > 95) {
        b.labelEl.style.display = 'none';
        return;
      }
      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;
      b.labelEl.style.display = 'flex';
      b.labelEl.style.left = `${sx}px`;
      b.labelEl.style.top = `${sy}px`;
      b.labelEl.style.opacity = String(Math.max(0.45, Math.min(1, 1 - (dist - 35) / 70)));
    });
  }

  function updatePlayer(dt) {
    player.hurtCooldown = Math.max(0, player.hurtCooldown - dt);
    player.shieldTime = Math.max(0, player.shieldTime - dt);
    player.speedTime = Math.max(0, player.speedTime - dt);
    player.frozenTime = Math.max(0, player.frozenTime - dt);
    player.slipTime = Math.max(0, player.slipTime - dt);
    player.trollStun = Math.max(0, player.trollStun - dt);
    player.swingAnim = Math.max(0, player.swingAnim - dt);
    toolCooldown = Math.max(0, toolCooldown - dt);
    player.visual.iceBlock.visible = player.frozenTime > 0;

    if (spectating || deathTimer > 0) return;
    if (player.slipTime > 0 || player.trollStun > 0) {
      player.visual.group.rotation.y += dt * 14;
      resolveEntityPhysics(player, dt, player.inLobby ? lobbyColliders : colliders);
      player.visual.group.position.set(player.x, player.y, player.z);
      return;
    }

    let ix = joyX, iz = joyY;
    if (keys['KeyW'] || keys['ArrowUp']) iz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) iz += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    if (keys['KeyQ']) camYaw += 1.9 * dt;
    if (keys['KeyE']) camYaw -= 1.9 * dt;

    const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
    const sprinting = (keys['ShiftLeft'] || keys['ShiftRight'] || touchSprint) && len > 0.1 && player.stamina > 4;
    player.stamina = sprinting ? Math.max(0, player.stamina - 28 * dt) : Math.min(100, player.stamina + 22 * dt);
    const moveSpeed = 10.2 * (player.speedTime > 0 ? 1.42 : 1.0) * (sprinting ? 1.42 : 1.0);
    const sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
    if (len > 0.08) {
      player.vx = (ix * cosY + iz * sinY) * moveSpeed;
      player.vz = (-ix * sinY + iz * cosY) * moveSpeed;
      player.yaw = Math.atan2(player.vx, player.vz);
      player.walkPhase += dt * (sprinting ? 14 : 10);
    } else { player.vx *= 0.78; player.vz *= 0.78; }

    if ((keys['Space'] || jumpQueued) && player.grounded) { player.vy = 14.0; player.grounded = false; sfx.jump(); }
    jumpQueued = false;

    resolveEntityPhysics(player, dt, player.inLobby ? lobbyColliders : colliders);

    if (!player.inLobby) {
      if (player.y < -14) { lastCause = 'Fell into the abyss!'; player.hp = 0; sendPlayerToLobbyWaiting(); return; }
      if (player.y < waterLevel - 0.85 && (!currentDisaster || (currentDisaster.id !== 'tsunami' && currentDisaster.id !== 'lava'))) {
        damageEntity(player, 14, true, 'Drowned in the ocean!');
      }
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i]; p.age += dt; p.mesh.rotation.y += dt * 2.4; p.mesh.position.y = p.y + Math.sin(p.age * 3.5) * 0.22;
        if (Math.hypot(player.x - p.x, player.z - p.z) < 1.8 && Math.abs(player.y - p.y) < 2.2) {
          sfx.pickup();
          if (p.type === 'medkit') { player.hp = Math.min(player.maxHp, player.hp + 35); showToast('💚 +35 HP!', 'text-emerald-300'); }
          else if (p.type === 'shield') { player.shieldTime = 7; showToast('🛡️ Shield active (7s)!', 'text-amber-300'); }
          else { player.speedTime = 8; showToast('⚡ Speed boost (8s)!', 'text-cyan-300'); }
          score += 25; scene.remove(p.mesh); pickups.splice(i, 1);
        }
      }
      for (let i = coinsList.length - 1; i >= 0; i--) {
        const cn = coinsList[i];
        cn.age += dt;
        cn.mesh.rotation.y += dt * 3.8;
        cn.mesh.position.y = cn.y + Math.sin(cn.age * 4.2) * 0.25;
        if (Math.hypot(player.x - cn.x, player.z - cn.z) < 2.0 && Math.abs(player.y - cn.y) < 2.6) {
          playerCoins += 10; score += 15; sfx.pickup();
          spawnBurst(cn.x, cn.y, cn.z, 0xfbbf24, 8, 5, 0.25);
          showToast(`🪙 +10 Coins! (Total: ${playerCoins})`, 'text-amber-300');
          scene.remove(cn.mesh); coinsList.splice(i, 1);
          continue;
        }
        let botGrabbed = false;
        for (let bi = 0; bi < bots.length; bi++) {
          const b = bots[bi];
          if (b.alive && !b.inLobby && Math.hypot(b.x - cn.x, b.z - cn.z) < 1.9 && Math.abs(b.y - cn.y) < 2.5) {
            b.coins = (b.coins || 0) + 10;
            spawnBurst(cn.x, cn.y, cn.z, 0xfbbf24, 5, 4, 0.2);
            scene.remove(cn.mesh); coinsList.splice(i, 1);
            botGrabbed = true; break;
          }
        }
        if (botGrabbed) continue;
      }
    }

    animateCharacter(player, dt, len > 0.08 ? moveSpeed : 0, player.swingAnim > 0);
  }

  function updateHUD() {
    const hpPct = `${(player.hp / player.maxHp) * 100}%`;
    hudEls('.js-hp-bar').forEach(el => el.style.width = hpPct);
    hudEls('.js-hp-text').forEach(el => el.textContent = currentPlatform === 'mobile' ? String(Math.ceil(player.hp)) : `${Math.ceil(player.hp)} / ${player.maxHp}`);
    hudEls('.js-stamina-bar').forEach(el => el.style.width = `${player.stamina}%`);
    hudEls('.js-stamina-text').forEach(el => el.textContent = `${Math.round(player.stamina)}%`);

    hudEls('.js-status-pill').forEach(pill => {
      if (player.inLobby) {
        pill.className = 'js-status-pill mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full text-center bg-amber-400/30 text-amber-200 border border-amber-300/45';
        pill.textContent = '🗼 LOBBY TOWER';
      } else if (player.shieldTime > 0) {
        pill.className = 'js-status-pill mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full text-center bg-amber-400/30 text-amber-200 border border-amber-300/45';
        pill.textContent = `🛡️ Shield ${player.shieldTime.toFixed(1)}s`;
      } else if (player.speedTime > 0) {
        pill.className = 'js-status-pill mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full text-center bg-cyan-400/30 text-cyan-200 border border-amber-300/45';
        pill.textContent = `⚡ Speed ${player.speedTime.toFixed(1)}s`;
      } else { pill.className = 'js-status-pill hidden'; }
    });

    const aliveBots = bots.filter(b => b.alive).length;
    const aliveTotal = aliveBots + (player.alive && !player.inLobby ? 1 : 0);
    hudEls('.js-score-text').forEach(el => el.textContent = currentPlatform === 'mobile' ? `${score}` : `🏆 ${score}`);
    hudEls('.js-round-text').forEach(el => el.textContent = `Round ${roundNum}`);
    const totalRoom = bots.length + 1;
    hudEls('.js-alive-text').forEach(el => el.textContent = currentPlatform === 'mobile' ? `${aliveTotal}/${totalRoom}` : `👥 ${aliveTotal}/${totalRoom} (max ${MAX_PLAYERS})`);
    hudEls('.js-troll-text').forEach(el => el.textContent = `🤪 ${trollCount}`);

    if (player.inLobby) {
      elWaitSub.textContent = `${aliveBots} players alive • Next map in ${Math.max(0, Math.ceil(phaseTimer))}s`;
    }

    hudEls('.js-banner-timer').forEach(el => el.textContent = `${Math.max(0, Math.ceil(phaseTimer))}s`);
    hudEls('.js-banner-box').forEach(box => box.classList.toggle('warn-pulse', phase === 'warning'));
    if (phase === 'intermission') {
      hudEls('.js-banner-icon').forEach(e => e.textContent = '🌤️');
      hudEls('.js-banner-title').forEach(e => e.textContent = 'INTERMISSION');
      hudEls('.js-banner-tip').forEach(e => e.textContent = `Map: ${MAPS[currentMapKey].name} • Random disaster incoming!`);
    } else if ((phase === 'warning' || phase === 'active') && currentDisaster) {
      hudEls('.js-banner-icon').forEach(e => e.textContent = currentDisaster.icon);
      hudEls('.js-banner-title').forEach(e => e.textContent = (phase === 'warning' ? 'INCOMING: ' : '') + currentDisaster.name);
      hudEls('.js-banner-tip').forEach(e => e.textContent = currentDisaster.tip);
    } else if (phase === 'survived') {
      hudEls('.js-banner-icon').forEach(e => e.textContent = '🎉');
      hudEls('.js-banner-title').forEach(e => e.textContent = 'ROUND OVER');
      hudEls('.js-banner-tip').forEach(e => e.textContent = 'Viewing survivors...');
    } else if (phase === 'lobby_intermission') {
      hudEls('.js-banner-icon').forEach(e => e.textContent = '🏢');
      hudEls('.js-banner-title').forEach(e => e.textContent = 'LOBBY INTERMISSION');
      hudEls('.js-banner-tip').forEach(e => e.textContent = 'Next random map deploys soon!');
    }

    elVigDamage.style.opacity = String(Math.max(0, damageVignette));
    const hasLava = currentDisaster && currentDisaster.id === 'lava';
    elVigWater.style.opacity = (!player.inLobby && !hasLava && player.alive && player.y < waterLevel - 0.5) ? '0.85' : '0';
    elVigLava.style.opacity = (!player.inLobby && hasLava && player.alive && player.y < waterLevel - 0.1) ? '0.88' : '0';
    elVigAcid.style.opacity = (!player.inLobby && phase === 'active' && currentDisaster && currentDisaster.id === 'acid' && !isUnderShelter(player.x, player.y, player.z)) ? '0.7' : '0';
    elVigIce.style.opacity = (!player.inLobby && phase === 'active' && currentDisaster && currentDisaster.id === 'blizzard' && !isUnderShelter(player.x, player.y, player.z)) ? '0.52' : '0';
    elFlash.style.opacity = String(Math.max(0, lightningFlashAmt));
  }

