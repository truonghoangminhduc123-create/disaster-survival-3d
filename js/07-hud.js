  // ==================== UI HELPERS ====================
  const elHudDesktop = document.getElementById('hud-desktop');
  const elHudMobile = document.getElementById('hud-mobile');
  const elTitle = document.getElementById('title-screen');
  const elPause = document.getElementById('pause-screen');
  const elWaitBanner = document.getElementById('wait-banner');
  const elWaitSub = document.getElementById('wait-subtitle');
  const elBtnSpectate = document.getElementById('btn-toggle-spectate');
  const elCrosshair = document.getElementById('crosshair');
  const elToastBox = document.getElementById('toast-box');
  const elToastText = document.getElementById('toast-text');
  const elVigDamage = document.getElementById('vignette-damage');
  const elVigWater = document.getElementById('vignette-water');
  const elVigAcid = document.getElementById('vignette-acid');
  const elVigLava = document.getElementById('vignette-lava');
  const elVigIce = document.getElementById('vignette-ice');
  const elFlash = document.getElementById('lightning-flash');
  const elWinnersOverlay = document.getElementById('winners-overlay');
  const elWinnersTitle = document.getElementById('winners-title');
  const elWinnersSubtitle = document.getElementById('winners-subtitle');
  const elWinnersTimer = document.getElementById('winners-timer');
  const elWinnersProgress = document.getElementById('winners-progress');
  const elWinnersList = document.getElementById('winners-list');
  const elWinnersIcon = document.getElementById('winners-icon');
  const elWinnersScrollHint = document.getElementById('winners-scroll-hint');

  // Ensure scrolling the winners list never drags/rotates the 3D camera
  if (elWinnersList) {
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel'].forEach(ev => {
      elWinnersList.addEventListener(ev, e => { e.stopPropagation(); }, { passive: ev !== 'wheel' ? true : true });
    });
  }

  function showWinnersOverlay(survivors, totalPlayers, disasterObj) {
    if (!elWinnersOverlay || !elWinnersList) return;
    elWinnersIcon.textContent = disasterObj ? disasterObj.icon : '🏆';
    elWinnersTitle.textContent = survivors.length > 0 ? `ROUND ${roundNum} SURVIVORS` : `ROUND ${roundNum} — WIPEOUT`;
    elWinnersSubtitle.textContent = `${survivors.length} / ${totalPlayers} players survived` + (disasterObj ? ` • ${disasterObj.name}` : '');
    elWinnersTimer.textContent = '5s';
    elWinnersProgress.style.width = '100%';
    elWinnersList.scrollTop = 0;

    if (survivors.length === 0) {
      elWinnersList.innerHTML = `<div class="py-6 text-center text-xs font-bold text-zinc-400">Nobody survived this disaster. Loading next map...</div>`;
      elWinnersScrollHint.textContent = '0 survivors';
    } else {
      elWinnersList.innerHTML = survivors.map((s, idx) => {
        const colHex = '#' + (s.color !== undefined ? s.color.toString(16).padStart(6, '0') : '3b82f6');
        const hpPct = Math.max(0, Math.min(100, Math.round(s.hp)));
        const hpCol = hpPct >= 60 ? 'text-emerald-400' : (hpPct >= 30 ? 'text-amber-300' : 'text-rose-400');
        return `<div class="winner-row ${s.isYou ? 'is-you' : ''} px-3 py-2 flex items-center justify-between gap-2.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="text-[11px] font-black text-zinc-500 w-5 text-right tabular-nums">${idx + 1}</span>
            <span class="w-3 h-3 shrink-0 rounded-[1px] border border-white/20" style="background:${colHex}"></span>
            <span class="text-xs font-bold ${s.isYou ? 'text-emerald-300' : 'text-zinc-100'} truncate">${escHtml(s.name)}</span>
            ${s.isYou ? '<span class="px-1.5 py-0.5 text-[9px] font-black bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 rounded-[2px] shrink-0">YOU</span>' : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-[11px] font-black tabular-nums ${hpCol}">${hpPct} HP</span>
          </div>
        </div>`;
      }).join('');
      elWinnersScrollHint.textContent = survivors.length > 5 ? `Scroll to see all ${survivors.length} survivors` : `${survivors.length} survivor${survivors.length > 1 ? 's' : ''}`;
    }
    elWinnersOverlay.classList.remove('hidden');
  }

  function hideWinnersOverlay() {
    if (elWinnersOverlay) elWinnersOverlay.classList.add('hidden');
  }
  const elBestTitle = document.getElementById('best-score-title');
  const elUseToolIcon = document.getElementById('use-tool-icon');

  function updateBestTitle() {
    elBestTitle.textContent = bestScore > 0 ? `🏅 Best Score: ${bestScore} pts` : '';
  }
  updateBestTitle();

  let toastTimeout = null;
  function showToast(msg, colorClass = 'text-amber-200') {
    elToastText.textContent = msg;
    elToastText.className = `glass rounded-full px-4 py-1.5 text-xs sm:text-sm font-extrabold shadow-xl whitespace-nowrap ${colorClass}`;
    elToastBox.style.opacity = '1';
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => { elToastBox.style.opacity = '0'; }, 2300);
  }

  function showHUDs(show) {
    elHudDesktop.classList.toggle('hud-visible', show);
    elHudMobile.classList.toggle('hud-visible', show);
  }

  function setCameraMode(mode) {
    cameraMode = mode;
    const label = mode === 'first' ? '1st' : mode === 'wide' ? 'Wide' : '3rd';
    document.querySelectorAll('.js-cam-label').forEach(el => el.textContent = label);
    elCrosshair.style.display = (mode === 'first' && gameState === 'playing' && !spectating) ? 'block' : 'none';
    if (!spectating && deathTimer <= 0) player.visual.group.visible = mode !== 'first';
    document.querySelectorAll('.cam-btn').forEach(b => {
      b.className = b.dataset.cam === mode
        ? 'cam-btn px-2.5 py-1 rounded-xl text-[11px] font-bold bg-sky-400 text-slate-950 shadow'
        : 'cam-btn px-2.5 py-1 rounded-xl text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white';
    });
  }

  function cycleCameraMode() {
    const order = ['third', 'first', 'wide'];
    const next = order[(order.indexOf(cameraMode) + 1) % order.length];
    setCameraMode(next);
    showToast(next === 'first' ? '👁️ First-Person View' : next === 'wide' ? '🦅 Wide Camera View' : '🎥 Third-Person View', 'text-sky-200');
  }


  const MAX_TOOL_CHARGES = { bat: 999, bomb: 1, freeze: 3, magnet: 2, banana: 999 };
  const toolCharges = { bat: 999, bomb: 1, freeze: 3, magnet: 2, banana: 999 };
  function resetToolCharges() {
    TOOLS.forEach(t => { toolCharges[t.id] = MAX_TOOL_CHARGES[t.id] || 1; });
    updateToolChargesUI();
  }
  function updateToolChargesUI() {
    document.querySelectorAll('.tool-slot').forEach(btn => {
      const idx = parseInt(btn.dataset.tool, 10);
      const t = TOOLS[idx];
      if (!t) return;
      const left = toolCharges[t.id] || 0;
      btn.style.opacity = left > 0 ? '1' : '0.42';
      btn.style.filter = left > 0 ? '' : 'grayscale(0.85)';
      let badge = btn.querySelector('.tool-charge-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'tool-charge-badge ml-0.5 px-1 py-0.2 rounded text-[9px] font-black leading-none';
        btn.appendChild(badge);
      }
      if (left > 0) {
        badge.textContent = (left >= 999) ? '∞' : String(left);
        badge.style.background = 'rgba(16,185,129,0.35)';
        badge.style.color = '#a7f3d0';
        badge.style.border = '1px solid rgba(52,211,153,0.55)';
      } else {
        badge.textContent = '0';
        badge.style.background = 'rgba(239,68,68,0.28)';
        badge.style.color = '#fecaca';
        badge.style.border = '1px solid rgba(248,113,113,0.45)';
      }
    });
  }

  function selectTool(idx) {
    selectedToolIdx = Math.max(0, Math.min(TOOLS.length - 1, idx));
    document.querySelectorAll('.tool-slot').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.tool, 10) === selectedToolIdx);
    });
    if (elUseToolIcon) elUseToolIcon.textContent = TOOLS[selectedToolIdx].icon;
  }

  let deathPieces = [];
  let deathTimer = 0;

  function clearDeathPieces() {
    deathPieces.forEach(p => scene.remove(p.mesh));
    deathPieces.length = 0;
  }

  function spawnRobloxDeathParts(ent) {
    clearDeathPieces();
    const vis = ent && ent.visual;
    const wPos = new THREE.Vector3();
    const wQuat = new THREE.Quaternion();
    const sources = [];
    if (vis && vis.group) {
      vis.group.updateMatrixWorld(true);
      const limbMesh = (obj) => {
        if (!obj) return null;
        if (obj.isMesh) return obj;
        if (obj.children) return obj.children.find(c => c.isMesh) || null;
        return null;
      };
      [
        { node: vis.head,  hh: 0.38, ox: 0 },
        { node: vis.torso, hh: 0.52, ox: 0 },
        { node: limbMesh(vis.armL), hh: 0.49, ox: -0.55 },
        { node: limbMesh(vis.armR), hh: 0.49, ox:  0.55 },
        { node: limbMesh(vis.legL), hh: 0.46, ox: -0.22 },
        { node: limbMesh(vis.legR), hh: 0.46, ox:  0.22 }
      ].forEach(item => {
        if (item.node) sources.push(item);
      });
      // Hide intact character immediately so only the detached UV parts scatter!
      vis.group.visible = false;
    }

    if (sources.length > 0) {
      sources.forEach(({ node, hh, ox }) => {
        // Clone BOTH Layer-1 base UV mesh AND attached Layer-2 skin overlay (hat/jacket/sleeve/pants)!
        const cloned = node.clone(true);
        node.getWorldPosition(wPos);
        node.getWorldQuaternion(wQuat);
        cloned.position.copy(wPos);
        cloned.position.y = Math.max(hh + 0.05, cloned.position.y);
        cloned.quaternion.copy(wQuat);
        cloned.castShadow = true;
        cloned.traverse(c => {
          if (c.isMesh && c.material) {
            c.visible = true;
            // Keep overlay layers from casting self-shadow onto inner skin
            if (c !== cloned) { c.castShadow = false; c.receiveShadow = false; }
          }
        });
        scene.add(cloned);
        deathPieces.push({
          mesh: cloned,
          vx: (trueRandom() - 0.5) * 11 + ox * 4.5 + (ent.vx || 0) * 0.25,
          vy: 5.2 + trueRandom() * 7.8,
          vz: (trueRandom() - 0.5) * 11 + (ent.vz || 0) * 0.25,
          rx: (trueRandom() - 0.5) * 11,
          ry: (trueRandom() - 0.5) * 11,
          rz: (trueRandom() - 0.5) * 11,
          hh,
          groundY: Math.max(0, ent.y || 0)
        });
      });
    } else {
      // Fallback only if entity visual missing
      [
        { w: 0.76, h: 0.76, d: 0.76, oy: 2.22, ox: 0,    col: 0xfcd5b5 },
        { w: 0.86, h: 1.05, d: 0.46, oy: 1.32, ox: 0,    col: 0x2563eb }
      ].forEach(pt => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(pt.w, pt.h, pt.d),
          new THREE.MeshStandardMaterial({ color: pt.col, roughness: 0.65 })
        );
        m.position.set(ent.x + pt.ox, Math.max(0.5, ent.y + pt.oy), ent.z);
        scene.add(m);
        deathPieces.push({
          mesh: m,
          vx: (trueRandom() - 0.5) * 14, vy: 5.5 + trueRandom() * 8.0, vz: (trueRandom() - 0.5) * 14,
          rx: (trueRandom() - 0.5) * 12, ry: (trueRandom() - 0.5) * 12, rz: (trueRandom() - 0.5) * 12,
          hh: pt.h * 0.5
        });
      });
    }
    spawnBurst(ent.x, ent.y + 1.2, ent.z, 0xef4444, 12, 6, 0.3);
  }

  function updateDeathPieces(dt) {
    for (let i = deathPieces.length - 1; i >= 0; i--) {
      const p = deathPieces[i];
      p.vy -= 28 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.y += p.ry * dt;
      p.mesh.rotation.z += p.rz * dt;
      const restY = Math.max(p.hh, (p.groundY || 0) + p.hh);
      if (p.mesh.position.y < restY) {
        p.mesh.position.y = restY;
        p.vy = Math.abs(p.vy) * 0.35;
        p.vx *= 0.65; p.vz *= 0.65;
        p.rx *= 0.55; p.ry *= 0.55; p.rz *= 0.55;
      }
    }
    if (deathTimer > 0) {
      deathTimer -= dt;
      if (deathTimer <= 0) {
        finishSendPlayerToLobby();
      }
    }
  }

  function finishSendPlayerToLobby() {
    clearDeathPieces();
    player.inLobby = true;
    player.hp = 100;
    player.frozenTime = 0; player.slipTime = 0; player.trollStun = 0;
    player.visual.iceBlock.visible = false;
    player.x = LOBBY_X; player.y = LOBBY_Y + 0.5; player.z = LOBBY_Z - 3;
    player.vx = 0; player.vy = 0; player.vz = 0;
    player.visual.group.visible = cameraMode !== 'first';
    camYaw = 0; camPitch = 0.28;
    spectating = false;
    elBtnSpectate.textContent = '👁️ Spectate Players';
    elWaitBanner.classList.remove('hidden');
  }

  function sendPlayerToLobbyWaiting() {
    if (deathTimer > 0 || (player.inLobby && !player.alive)) return;
    sfx.lose();
    saveBest(score);
    player.alive = false;
    player.visual.group.visible = false; // Hide intact body while Roblox parts scatter!
    spawnRobloxDeathParts(player);
    deathTimer = 2.0; // Watch shattered body for 2 seconds before moving camera & player to Lobby!
    showToast('💀 OOF! Respawning in Lobby in 2s...', 'text-rose-200');
    pushFeed(`💀 Eliminated: ${lastCause}`, 'text-rose-300');
  }

  // No arena is built during title-screen initialization; the first Play must build one.
  // Keep this false so deployNewRound(true) takes the normal buildMap path on first join.
  let prebuiltMapReady = false;

  function deployNewRound(reusePrebuiltMap = false) {
    hideWinnersOverlay();
    const usePrebuiltMap = reusePrebuiltMap && prebuiltMapReady;
    let nextMap;
    if (usePrebuiltMap) {
      nextMap = currentMapKey;
      prebuiltMapReady = false;
    } else {
      // Every subsequent round still picks a different random map.
      const otherMaps = MAP_KEYS.filter(k => k !== currentMapKey);
      nextMap = otherMaps[Math.floor(trueRandom() * otherMaps.length)];
      buildMap(nextMap);
    }
    document.querySelectorAll('.js-map-badge').forEach(el => el.textContent = `${MAPS[nextMap].icon} ${MAPS[nextMap].name}`);

    clearDisasterEntities();
    projectiles.forEach(p => scene.remove(p.mesh)); projectiles.length = 0;
    bananas.forEach(b => scene.remove(b.mesh)); bananas.length = 0;
    pickups.forEach(p => scene.remove(p.mesh)); pickups.length = 0;
    spawnPickup(); spawnPickup(); spawnPickup();
    spawnCoinsAndHealth();

    // Persist all bot emotions before refreshing positions for the new round
    bots.forEach(b => saveBotMemory(b));
    // Teleport player from 3D Lobby Tower down into the new map!
    player.alive = true;
    player.inLobby = false;
    player.hp = 100; player.stamina = 100;
    player.x = 0; player.y = 2.0; player.z = 12;
    player.vx = player.vy = player.vz = 0;
    player.frozenTime = 0; player.slipTime = 0; player.trollStun = 0;
    player.visual.iceBlock.visible = false;
    player.visual.group.visible = cameraMode !== 'first';
    spectating = false;
    elWaitBanner.classList.add('hidden');
    initBots();
    bots.forEach(b => {
      b.toolsLeft = { bat: 999, bomb: 1, freeze: 3, magnet: 2, banana: 999 };
      b.stamina = 100;
      b.path = []; b.pathIdx = 0; b.pathCd = 0;
      if (!b.grudgeMap) b.grudgeMap = {};
    });

    resetToolCharges();
    currentDisaster = null;
    phase = 'intermission';
    phaseTimer = 4.5;
    showToast(`${MAPS[nextMap].icon} Round ${roundNum}: ${MAPS[nextMap].name}!`, 'text-emerald-200');
  }

  function startGame() {
    sfx.init();
    roundNum = 1; score = 0; trollCount = 0;
    gameState = 'playing';
    elTitle.classList.add('hidden');
    elPause.classList.add('hidden');
    showHUDs(true);
    setCameraMode(cameraMode);
    selectTool(0);
    resetToolCharges();
    deployNewRound(true);
    updateHUD();
  }

  const throwRaycaster = new THREE.Raycaster();
  const throwPointer = new THREE.Vector2();
  const throwGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);

  function getWorldPointFromScreen(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    throwPointer.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    throwPointer.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    throwRaycaster.setFromCamera(throwPointer, camera);
    const hits = throwRaycaster.intersectObjects(worldGroup.children, true);
    if (hits && hits.length > 0 && hits[0].point) return hits[0].point.clone();
    const planeHit = new THREE.Vector3();
    if (throwRaycaster.ray.intersectPlane(throwGroundPlane, planeHit)) return planeHit;
    return null;
  }

  function useActiveTool(targetPoint = null) {
    if (gameState !== 'playing' || player.inLobby || !player.alive || player.frozenTime > 0 || toolCooldown > 0) return;
    sfx.init();
    const tool = TOOLS[selectedToolIdx];
    if ((toolCharges[tool.id] || 0) <= 0) {
      showToast(`⛔ ${tool.name} already used this round!`, 'text-rose-200');
      toolCooldown = 0.25;
      return;
    }
    if (tool.id !== 'bat' && tool.id !== 'banana') toolCharges[tool.id] -= 1;
    updateToolChargesUI();
    toolCooldown = tool.cooldown;
    const dir = new THREE.Vector3(
      -Math.sin(camYaw) * Math.cos(camPitch * 0.65),
      cameraMode === 'first' ? -Math.sin(camPitch) : 0.16,
      -Math.cos(camYaw) * Math.cos(camPitch * 0.65)
    ).normalize();

    if (tool.id === 'bat') {
      player.swingAnim = 0.28; sfx.bonk();
      let hits = 0;
      bots.forEach(b => {
        if (!b.alive) return;
        if (Math.hypot(b.x - player.x, b.z - player.z) < 5.5 && Math.abs(b.y - player.y) < 3.0) {
          const dx = b.x - player.x, dz = b.z - player.z, mag = Math.max(0.5, Math.hypot(dx, dz));
          b.vx = (dx / mag) * 22; b.vz = (dz / mag) * 22; b.vy = 16; b.trollStun = 0.85;
          spawnBurst(b.x, b.y + 1.5, b.z, 0xfbbf24, 12, 8, 0.28);
          trollCount++; score += 15; hits++;
          pushFeed(`🏏 You launched ${b.name}!`, 'text-amber-200');
          applyGrudge(b, 26, 'grudge');
        }
      });
      if (hits > 0) showToast(`🏏 WHACK! Launched ${hits} player(s)!`, 'text-amber-300');
    } else if (tool.id === 'bomb') {
      let vx = dir.x * 18, vy = Math.max(6, dir.y * 14 + 7), vz = dir.z * 18;
      if (targetPoint) {
        const dx = targetPoint.x - player.x, dy = (targetPoint.y + 0.3) - (player.y + 1.8), dz = targetPoint.z - player.z;
        const dist = Math.max(0.8, Math.hypot(dx, dz));
        const clampedDist = Math.min(48, dist);
        const spd = Math.min(30, Math.max(11, clampedDist * 1.15));
        const tHit = Math.max(0.28, clampedDist / spd);
        vx = (dx / dist) * spd;
        vz = (dz / dist) * spd;
        vy = Math.max(4.5, Math.min(24, (dy + 0.5 * 22 * tHit * tHit) / tHit));
        player.yaw = Math.atan2(dx, dz);
      }
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xef4444, emissiveIntensity: 0.5 }));
      m.position.set(player.x, player.y + 1.8, player.z); scene.add(m);
      projectiles.push({ type: 'bomb', mesh: m, vx, vy, vz, life: 1.6 });
      sfx.jump();
    } else if (tool.id === 'freeze') {
      let vx = dir.x * 32, vy = dir.y * 20 + 2, vz = dir.z * 32;
      if (targetPoint) {
        const dx = targetPoint.x - player.x, dy = (targetPoint.y + 0.6) - (player.y + 1.7), dz = targetPoint.z - player.z;
        const mag = Math.max(0.5, Math.hypot(dx, dy, dz));
        vx = (dx / mag) * 34; vy = (dy / mag) * 34 + 1.0; vz = (dz / mag) * 34;
        player.yaw = Math.atan2(dx, dz);
      }
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x3b82f6, emissiveIntensity: 0.9 }));
      m.position.set(player.x, player.y + 1.7, player.z); scene.add(m);
      projectiles.push({ type: 'ice', mesh: m, vx, vy, vz, life: 2.0 });
      sfx.freeze();
    } else if (tool.id === 'magnet') {
      sfx.magnet(); spawnBurst(player.x, player.y + 1.4, player.z, 0xc084fc, 16, 10, 0.25);
      let pulled = 0;
      bots.forEach(b => {
        if (!b.alive) return;
        const dist = Math.hypot(b.x - player.x, b.z - player.z);
        if (dist < 22 && dist > 1.5) {
          const dx = player.x - b.x, dz = player.z - b.z, mag = Math.max(0.5, Math.hypot(dx, dz));
          b.vx = (dx / mag) * 22; b.vz = (dz / mag) * 22; b.vy = 10; b.trollStun = 0.65;
          pulled++; trollCount++; score += 10;
          applyGrudge(b, 14, 'grudge');
        }
      });
      showToast(pulled > 0 ? `🧲 Pulled ${pulled} player(s)!` : '🧲 Magnet pulse!', 'text-fuchsia-300');
    } else if (tool.id === 'banana') {
      const peel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.15, 6, 12, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
      peel.rotation.x = Math.PI / 2;
      if (targetPoint) {
        const dx = targetPoint.x - player.x, dz = targetPoint.z - player.z;
        const d = Math.hypot(dx, dz);
        const r = Math.min(30, d);
        const px = d > 0.1 ? player.x + (dx / d) * r : player.x;
        const pz = d > 0.1 ? player.z + (dz / d) * r : player.z;
        peel.position.set(px, Math.max(0.18, targetPoint.y + 0.15), pz);
      } else {
        peel.position.set(player.x - dir.x * 1.4, player.y + 0.18, player.z - dir.z * 1.4);
      }
      scene.add(peel);
      bananas.push({ mesh: peel, x: peel.position.x, y: peel.position.y, z: peel.position.z, age: 0 });
      sfx.playTone(580, 740, 0.1, 'triangle', 0.08);
      if (bananas.length > 10) { const old = bananas.shift(); scene.remove(old.mesh); }
    }
  }

  const _envTmpColor = new THREE.Color();
  function applyEnv(env, lerp = 0.04) {
    _envTmpColor.setHex(env.skyColor); scene.background.lerp(_envTmpColor, lerp);
    if (scene.fog) {
      _envTmpColor.setHex(env.fogColor); scene.fog.color.lerp(_envTmpColor, lerp);
      scene.fog.density += (env.fogDensity - scene.fog.density) * lerp;
    }
    _envTmpColor.setHex(env.sunColor); sunLight.color.lerp(_envTmpColor, lerp);
    sunLight.intensity += (env.sunIntensity - sunLight.intensity) * lerp;
  }

  function clearSpecialEntities() {
    zombies.forEach(z => scene.remove(z.mesh)); zombies.length = 0;
    ufos.forEach(u => scene.remove(u.group)); ufos.length = 0;
  }

  const avalancheBlocks = [];
  const infectedSet = new Set();

  function clearDisasterEntities() {
    avalancheBlocks.forEach(a => scene.remove(a.mesh));
    avalancheBlocks.length = 0;
    infectedSet.clear();
    clearSpecialEntities();
    tornadoGroup.visible = false; if (typeof tsunamiWaveGroup !== 'undefined') tsunamiWaveGroup.visible = false; blackHoleGroup.visible = false; rainSystem.visible = false;
    targetWaterLevel = -2.2;
    waterMat.color.setHex(MAPS[currentMapKey].water);
    waterMat.emissive.setHex(0x000000); waterMat.emissiveIntensity = 0;
    meteors.forEach(m => { scene.remove(m.mesh); scene.remove(m.ring); }); meteors.length = 0;
    disasterBombs.forEach(b => scene.remove(b.mesh)); disasterBombs.length = 0;
    lightningBolts.forEach(l => scene.remove(l.mesh)); lightningBolts.length = 0;
    lightningTelegraphs.forEach(t => scene.remove(t.ring)); lightningTelegraphs.length = 0;
  }

