  // ==================== GIANT RECURSIVE AI DECISION INSPECTOR ====================
  const elRecModal = document.getElementById('recursive-modal');
  const elRecList = document.getElementById('rec-entity-list');
  const elRecTree = document.getElementById('rec-tree-container');
  const elRecStats = document.getElementById('rec-header-stats');
  const elRecCount = document.getElementById('rec-count');
  const elRecBtnClose = document.getElementById('btn-rec-close');
  const elRecBtnFollow = document.getElementById('btn-rec-follow');
  let recOpen = false;
  let recSelectedName = null;
  let recAutoNearest = false;
  let recRefreshTimer = 0;

  function findNearestOther(b) {
    let best = null, bestD = Infinity;
    const candidates = [player, ...bots];
    for (const o of candidates) {
      if (o === b || !o.alive || o.inLobby !== b.inLobby) continue;
      const d = Math.hypot(o.x - b.x, o.z - b.z);
      if (d < bestD) { bestD = d; best = o; }
    }
    return { entity: best, dist: bestD };
  }

  function buildRecursiveNode(nodeId, title, score, meta, children = [], depth = 0, maxDepth = 6) {
    const out = { id: nodeId, title, score: Math.round(score), meta, depth, chosen: false, children: [] };
    if (depth < maxDepth && children.length > 0) {
      out.children = children.map(c => buildRecursiveNode(c.id, c.title, c.score, c.meta, c.children || [], depth + 1, maxDepth));
      let bestChild = null;
      for (const ch of out.children) {
        if (!bestChild || ch.score > bestChild.score) bestChild = ch;
      }
      if (bestChild) bestChild.chosen = true;
    }
    return out;
  }

  function evaluateBotRecursiveTree(b) {
    const p = b.personality || { id: 'lone', label: 'Lone', speedMult: 1.0, risk: 0.5 };
    const speedNow = Math.hypot(b.vx, b.vz);
    const dis = currentDisaster;
    const disName = dis ? dis.name : 'None';
    const underRoof = isUnderShelter(b.x, b.y, b.z);
    const near = findNearestOther(b);
    const nearName = near.entity ? near.entity.name : 'None';
    const nearDist = Number.isFinite(near.dist) ? near.dist.toFixed(1) + 'm' : '∞';
    const fallingDanger = !b.grounded && Math.abs(Math.min(b.vy, b.fallPeakVy || 0)) > 12;
    const survScore = b.inLobby ? 20 : (dis ? (underRoof ? 62 : 95) : 35) + (100 - b.hp) * 0.35 + (p.id === 'coward' ? 18 : 0);
    const terrainScore = b.inLobby ? 40 : (p.id === 'parkour' ? 88 : 56) + (b.y > 4 ? 14 : 0) + (fallingDanger ? 25 : 0);
    const socialScore = b.inLobby ? 55 : (p.id === 'team' ? 78 : p.id === 'troll' ? 86 : 44) + (b.grudge * 0.5) + (near.entity && near.dist < 14 ? 16 : 0);
    const trollScore = b.inLobby ? 15 : (b.toolCooldown <= 0.1 ? 82 : 28) + (p.id === 'troll' ? 24 : 0) + (b.boycott ? 18 : 0);

    const root = buildRecursiveNode('root', `evaluateEntity("${b.name}")`, Math.max(survScore, terrainScore, socialScore, trollScore),
      `GOAP: ${b.aiTelemetry ? b.aiTelemetry.goal : 'INIT'} • Threat: ${b.aiTelemetry ? b.aiTelemetry.threatNow : 0} • RoofHP: ${b.lastShelterInteg !== undefined ? b.lastShelterInteg + '%' : 'N/A'} • ${p.label} • HP: ${Math.round(b.hp)}`, [
        { id: 'survival', title: '1. Survival & Disaster Assessment', score: survScore, meta: `Disaster: ${disName} • Shelter: ${underRoof ? 'Covered' : 'Exposed'}`, children: [
          { id: 'disaster_check', title: '1.1 Hazard Risk Analysis', score: dis ? (underRoof ? 48 : 96) : 20, meta: dis ? `Type: ${dis.id} • Dist from center: ${Math.hypot(b.x, b.z).toFixed(1)}m` : 'Intermission between rounds', children: [
            { id: 'leaf_evade', title: '→ Evade / Seek High Ground', score: dis && !underRoof ? 94 : 32, meta: `Target speed: ${((b.inLobby ? 5.2 : 8.2) * p.speedMult).toFixed(1)} m/s` },
            { id: 'leaf_shelter', title: '→ Hold Under Shelter', score: dis && underRoof ? 91 : 22, meta: `isUnderShelter = ${underRoof}` }
          ] },
          { id: 'fall_physics', title: '1.2 Fall Physics & HP Check', score: fallingDanger ? 92 : 30, meta: `grounded=${b.grounded} • vy=${b.vy.toFixed(1)} • fallPeakVy=${(b.fallPeakVy || 0).toFixed(1)}`, children: [
            { id: 'leaf_fall_ok', title: '→ Safe Landing (< 15.5 m/s)', score: fallingDanger ? 25 : 70, meta: 'Below fall damage threshold' },
            { id: 'leaf_fall_warn', title: '→ Fall Damage Warning', score: fallingDanger ? 95 : 10, meta: 'Ready for landing squash-and-stretch' }
          ] }
        ] },
        { id: 'terrain', title: '2. Terrain & Voxel Physics', score: terrainScore, meta: `Pos: (${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}) → Target: (${b.targetX.toFixed(1)}, ${b.targetZ.toFixed(1)})`, children: [
          { id: 'climb', title: '2.1 Live Recursive Lookahead (Depth 6)', score: b.lastRecPlan ? Math.max(10, Math.min(100, b.lastRecPlan.bestScore + 50)) : (p.id === 'parkour' ? 90 : 58), meta: b.lastRecPlan ? `Nodes: ${b.lastRecPlan.nodes} • Best: ${b.lastRecPlan.reason} (${b.lastRecPlan.bestScore}) • ${b.lastRecPlan.top3.map(t => `${t.reason}:${t.score}`).join(' | ')}` : `routePick=${b.routePick} • Colliders: ${colliders.length}`, children: [
            { id: 'leaf_jump', title: '→ Jump Obstacle / Climb', score: (b.grounded && p.id === 'parkour') ? 88 : 42, meta: 'Jump impulse = 13.8 m/s' },
            { id: 'leaf_walk', title: '→ Surface Navigation', score: 66, meta: 'Checking solid entity & voxel collisions' }
          ] }
        ] },
        { id: 'social', title: '3. Interactions & Multi-Round Memory', score: socialScore, meta: `Nearest player: ${nearName} (${nearDist}) • Player infamy: ${playerInfamy}`, children: [
          { id: 'memory', title: '3.1 Long-Term Memory Read', score: 50 + Math.abs(b.playerTrust) * 0.4 + b.grudge * 0.6, meta: (() => { const gm = b.grudgeMap || {}; const top = Object.entries(gm).sort((a,c) => c[1]-a[1])[0]; const tools = b.toolsLeft ? Object.entries(b.toolsLeft).filter(([,v]) => v > 0).map(([k]) => k).join('/') || 'none' : 'all'; return `A*: ${(b.path||[]).length} wps • Stamina: ${Math.round(b.stamina??100)}% • Tools: ${tools} • Rival: ${top ? `${top[0]} (${Math.round(top[1])})` : 'none'}`; })(), children: [
            { id: 'leaf_ally', title: '→ Stick Together / Assist', score: b.isAlly ? 86 : 24, meta: 'Internal AI state only (no badges)' },
            { id: 'leaf_avoid', title: '→ Avoid / Wary', score: b.boycott ? 90 : 30, meta: 'Active when grudge >= 30 or infamy >= 45' }
          ] }
        ] },
        { id: 'troll', title: '4. Troll Tool Strategy', score: trollScore, meta: `toolCooldown=${b.toolCooldown.toFixed(2)}s • Risk tolerance: ${Math.round(p.risk * 100)}%`, children: [
          { id: 'troll_pick', title: '4.1 Situational Tool Selection', score: b.toolCooldown <= 0.1 ? 85 : 22, meta: 'Bat / Bomb / Banana only', children: [
            { id: 'leaf_bat', title: '→ Push Bat Melee (< 5m)', score: (near.entity && near.dist < 5) ? 92 : 20, meta: 'Knockback along facing vector' },
            { id: 'leaf_bomb', title: '→ Bounce Bomb Mid-Range', score: (near.entity && near.dist >= 5 && near.dist < 18) ? 84 : 26, meta: 'Destroys voxels & launches' },
            { id: 'leaf_banana', title: '→ Drop Banana Behind', score: 48, meta: 'Short slip stun' }
          ] }
        ] }
      ], 0, 6);
    root.chosen = true;
    return root;
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  function renderRecursiveNodeHTML(node) {
    const badge = node.chosen
      ? '<span class="px-1.5 py-0.5 rounded bg-emerald-400/25 text-emerald-200 border border-emerald-400/40 text-[10px] font-black">PICKED</span>'
      : '<span class="px-1.5 py-0.5 rounded bg-white/10 text-slate-300 text-[10px] font-bold">EVAL</span>';
    const childrenHtml = node.children.map(renderRecursiveNodeHTML).join('');
    return `
      <div class="rec-node ${node.chosen ? 'chosen' : ''}">
        <div class="rec-card ${node.chosen ? 'chosen' : ''}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold ${node.chosen ? 'chosen' : 'text-slate-100'}">${escHtml(node.title)}</div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] tabular-nums ${node.chosen ? 'text-amber-300 font-black' : 'text-slate-300'}">score: ${node.score}</span>
              ${badge}
            </div>
          </div>
          <div class="text-[11px] text-slate-300/90 mt-1">${escHtml(node.meta)}</div>
        </div>
        ${childrenHtml}
      </div>`;
  }

  function renderRecursiveInspector() {
    if (!recOpen || !elRecModal) return;
    const totalRoom = 1 + bots.length;
    elRecCount.textContent = `${totalRoom}/${MAX_PLAYERS}`;

    if (recAutoNearest && bots.length > 0) {
      let best = bots[0], bestD = Infinity;
      for (const b of bots) {
        const d = Math.hypot(b.x - player.x, b.z - player.z);
        if (d < bestD) { bestD = d; best = b; }
      }
      recSelectedName = best.name;
    }

    let selected = bots.find(b => b.name === recSelectedName) || bots[0] || null;
    if (selected) recSelectedName = selected.name;

    elRecList.innerHTML = bots.map(b => {
      const active = selected && b.name === selected.name;
      const pLabel = b.personality ? b.personality.label : 'Lone';
      const stateTxt = b.inLobby ? 'Lobby' : (b.alive ? `${Math.round(b.hp)} HP` : 'Out');
      return `<button data-rec-bot="${escHtml(b.name)}" class="rec-pick text-left shrink-0 md:shrink w-40 md:w-full rounded-xl px-2.5 py-2 border transition ${active ? 'bg-emerald-500/25 border-emerald-400/60 text-white' : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'}">
        <div class="flex items-center justify-between gap-1 text-xs font-bold">
          <span class="truncate">${escHtml(b.name)}</span>
          <span class="text-[10px] ${b.inLobby ? 'text-sky-300' : 'text-emerald-300'} tabular-nums">${stateTxt}</span>
        </div>
        <div class="text-[10px] text-slate-300/85 mt-0.5 truncate">Style: ${escHtml(pLabel)}</div>
      </button>`;
    }).join('');

    elRecList.querySelectorAll('.rec-pick').forEach(btn => {
      bindInstantTap(btn, () => {
        recAutoNearest = false;
        elRecBtnFollow.classList.remove('bg-sky-400', 'text-slate-950');
        recSelectedName = btn.dataset.recBot;
        renderRecursiveInspector();
      });
    });

    if (!selected) {
      elRecStats.innerHTML = '<span class="text-slate-300">No players in server yet.</span>';
      elRecTree.innerHTML = '';
      return;
    }

    const p = selected.personality || { label: 'Lone', speedMult: 1.0, risk: 0.5 };
    elRecStats.innerHTML = `
      <span class="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">${escHtml(selected.name)}</span>
      <span class="px-2 py-0.5 rounded-lg bg-white/10 text-slate-200">Style: ${escHtml(p.label)}</span>
      <span class="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-200">HP: ${Math.round(selected.hp)}</span>
      <span class="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-200">Zone: ${selected.inLobby ? 'Lobby Tower' : 'Arena'}</span>
      <span class="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-200">Grudge: ${selected.grudge} | Trust: ${selected.playerTrust}</span>
      <span class="px-2 py-0.5 rounded-lg bg-violet-500/20 text-violet-200">Speed×${p.speedMult.toFixed(2)}</span>
    `;

    const tree = evaluateBotRecursiveTree(selected);
    elRecTree.innerHTML = renderRecursiveNodeHTML(tree);
  }

  function toggleRecursiveModal(forceState) {
    recOpen = typeof forceState === 'boolean' ? forceState : !recOpen;
    elRecModal.classList.toggle('hidden', !recOpen);
    if (recOpen) renderRecursiveInspector();
  }

  document.querySelectorAll('.js-btn-recursive').forEach(btn => bindInstantTap(btn, () => toggleRecursiveModal()));
  elRecBtnClose.addEventListener('click', () => toggleRecursiveModal(false));
  elRecBtnFollow.addEventListener('click', () => {
    recAutoNearest = !recAutoNearest;
    elRecBtnFollow.classList.toggle('bg-sky-400', recAutoNearest);
    elRecBtnFollow.classList.toggle('text-slate-950', recAutoNearest);
    renderRecursiveInspector();
  });

  const GAME_KEYS = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Digit1','Digit2','Digit3','Digit4','Digit5','KeyF','KeyG','KeyV','KeyB','KeyM','Escape']);
  function _keyCode(e) { return e.code || ('Key' + String(e.key || '').toUpperCase()); }
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    const code = _keyCode(e);
    if (code) keys[code] = true;
    if (e.key && e.key.length === 1) keys['Key' + e.key.toUpperCase()] = true;
    if (GAME_KEYS.has(e.code) || GAME_KEYS.has(code)) e.preventDefault();
    if ((e.code === 'Escape' || code === 'Escape') && (gameState === 'playing' || gameState === 'paused')) togglePause();
    if ((e.code === 'KeyV' || code === 'KeyV') && gameState === 'playing') cycleCameraMode();
    if ((e.code === 'KeyB' || code === 'KeyB') && gameState !== 'title') toggleRecursiveModal();
    if ((e.code === 'KeyG' || code === 'KeyG') && gameState === 'playing') { if (nearbyElevator) triggerElevator(nearbyElevator, nearbyElevator.targetFloor < nearbyElevator.floors ? 1 : -1); else if (nearbyDoor) triggerDoor(nearbyDoor); }
    if ((e.code === 'KeyF' || code === 'KeyF') && gameState === 'playing') useActiveTool();
    if (e.code === 'Digit1' || code === 'Digit1') selectTool(0);
    if (e.code === 'Digit2' || code === 'Digit2') selectTool(1);
    if (e.code === 'Digit3' || code === 'Digit3') selectTool(2);
    if (e.code === 'Digit4' || code === 'Digit4') selectTool(3);
    if (e.code === 'Digit5' || code === 'Digit5') selectTool(4);
  });
  window.addEventListener('keyup', e => {
    const code = _keyCode(e);
    if (code) keys[code] = false;
    if (e.key && e.key.length === 1) keys['Key' + e.key.toUpperCase()] = false;
  });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in keys) keys[k] = false; });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== renderer.domElement) {
      pointerLockCooldown = true;
      setTimeout(() => { pointerLockCooldown = false; }, 600);
    } else {
      pointerLockCooldown = false;
    }
  });

  let draggingCam = false, camTouchId = null, lastCamX = 0, lastCamY = 0;
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
  try { renderer.domElement.tabIndex = 0; renderer.domElement.style.outline = 'none'; } catch (e) {}
  document.addEventListener('click', () => {
    if (gameState === 'playing' && currentCamDist < 2.0 && renderer.domElement.requestPointerLock && document.pointerLockElement !== renderer.domElement && !pointerLockCooldown) {
      try { renderer.domElement.requestPointerLock(); } catch (e) {}
    }
  });
  let downCamX = 0, downCamY = 0, camMovedDist = 0, camTouchStartT = 0;
  renderer.domElement.addEventListener('mousedown', e => {
    if (gameState !== 'playing') return;
    if (e.button === 2) { useActiveTool(getWorldPointFromScreen(e.clientX, e.clientY)); return; }
    if (renderer.domElement.requestPointerLock && currentCamDist < 2.0) {
      try { renderer.domElement.requestPointerLock(); } catch (err) {}
    }
    draggingCam = true; lastCamX = downCamX = e.clientX; lastCamY = downCamY = e.clientY; camMovedDist = 0;
  });
  window.addEventListener('mousemove', e => {
    if (gameState !== 'playing') return;
    if (document.pointerLockElement === renderer.domElement) {
      camYaw -= (e.movementX || 0) * 0.0026;
      camPitch = Math.max(-0.55, Math.min(1.15, camPitch + (e.movementY || 0) * 0.0021));
      return;
    }
    if (!draggingCam) return;
    const dx = e.clientX - lastCamX, dy = e.clientY - lastCamY;
    camMovedDist += Math.hypot(dx, dy);
    camYaw -= dx * 0.0065;
    camPitch = Math.max(-0.55, Math.min(1.15, camPitch + dy * 0.0055));
    lastCamX = e.clientX; lastCamY = e.clientY;
  });
  window.addEventListener('mouseup', e => {
    if (draggingCam && gameState === 'playing' && camMovedDist < 10) {
      const tid = TOOLS[selectedToolIdx].id;
      if (tid === 'bomb' || tid === 'freeze' || tid === 'banana') {
        useActiveTool(getWorldPointFromScreen(e.clientX, e.clientY));
      }
    }
    draggingCam = false;
  });
  renderer.domElement.addEventListener('wheel', e => {
    if (gameState !== 'playing') return;
    camDist = Math.max(0.5, Math.min(26, camDist + e.deltaY * 0.014));
    if (renderer.domElement.requestPointerLock && camDist < 1.5 && !pointerLockCooldown) {
      try { renderer.domElement.requestPointerLock(); } catch (err) {}
    }
  }, { passive: true });

  const joyBase = document.getElementById('joystick-base'), joyKnob = document.getElementById('joystick-knob');
  let joyTouchId = null, joyMouseDown = false;
  const camTouches = new Map();
  let pinchActive = false, pinchStartDist = 0, pinchStartCamDist = 12.5;

  function isInLeftMoveZone(clientX, clientY) {
    return clientX < window.innerWidth * 0.42 && clientY > window.innerHeight * 0.30;
  }
  function getCamPair() {
    const arr = Array.from(camTouches.values());
    return arr.length >= 2 ? [arr[0], arr[1]] : null;
  }
  function getPairDist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function updateJoy(cx0, cy0) {
    const r = joyBase.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, maxR = r.width * 0.36;
    let dx = cx0 - cx, dy = cy0 - cy, d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyX = dx / maxR; joyY = dy / maxR;
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }
  function resetJoy() { joyX = 0; joyY = 0; joyKnob.style.transform = 'translate(-50%, -50%)'; }

  joyBase.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation();
    const t = e.changedTouches[0];
    if (joyTouchId === null) {
      joyTouchId = t.identifier;
      camTouches.delete(joyTouchId);
      updateJoy(t.clientX, t.clientY);
    }
  }, { passive: false });
  joyBase.addEventListener('touchmove', e => {
    e.preventDefault(); e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) updateJoy(t.clientX, t.clientY);
    }
  }, { passive: false });
  function endJoyOnly(e) {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId) { joyTouchId = null; resetJoy(); }
    }
  }
  joyBase.addEventListener('touchend', endJoyOnly, { passive: false });
  joyBase.addEventListener('touchcancel', endJoyOnly, { passive: false });
  joyBase.addEventListener('mousedown', e => { e.stopPropagation(); joyMouseDown = true; updateJoy(e.clientX, e.clientY); });
  window.addEventListener('mousemove', e => { if (joyMouseDown) updateJoy(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (joyMouseDown) { joyMouseDown = false; resetJoy(); } });

  renderer.domElement.addEventListener('touchstart', e => {
    if (gameState !== 'playing') return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) continue;
      if (document.body.classList.contains('platform-mobile') && joyTouchId === null && isInLeftMoveZone(t.clientX, t.clientY)) {
        joyTouchId = t.identifier;
        updateJoy(t.clientX, t.clientY);
        continue;
      }
      if (camTouches.size < 8) {
        camTouches.set(t.identifier, {
          x: t.clientX, y: t.clientY, downX: t.clientX, downY: t.clientY,
          moved: 0, startT: performance.now()
        });
      }
    }
    const pair = getCamPair();
    if (pair) {
      pinchActive = true;
      pinchStartDist = getPairDist(pair[0], pair[1]);
      pinchStartCamDist = camDist;
    }
  }, { passive: true });

  renderer.domElement.addEventListener('touchmove', e => {
    if (gameState !== 'playing') return;
    let movedCam = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) {
        updateJoy(t.clientX, t.clientY);
        continue;
      }
      const rec = camTouches.get(t.identifier);
      if (!rec) continue;
      const dx = t.clientX - rec.x, dy = t.clientY - rec.y;
      rec.moved += Math.hypot(dx, dy);
      rec.x = t.clientX; rec.y = t.clientY;
      movedCam = { dx, dy };
    }
    if (camTouches.size >= 2) {
      const pair = getCamPair();
      if (pair) {
        if (!pinchActive) {
          pinchActive = true;
          pinchStartDist = getPairDist(pair[0], pair[1]);
          pinchStartCamDist = camDist;
        } else if (pinchStartDist > 8) {
          const d = getPairDist(pair[0], pair[1]);
          camDist = Math.max(0.5, Math.min(26, pinchStartCamDist * (pinchStartDist / Math.max(12, d))));
        }
      }
    } else if (camTouches.size === 1 && movedCam) {
      camYaw -= movedCam.dx * 0.0075;
      camPitch = Math.max(-0.55, Math.min(1.15, camPitch + movedCam.dy * 0.006));
    }
  }, { passive: true });

  function endCanvasTouch(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) {
        joyTouchId = null; resetJoy();
        continue;
      }
      const rec = camTouches.get(t.identifier);
      if (rec) {
        if (gameState === 'playing' && !pinchActive && rec.moved < 12 && (performance.now() - rec.startT) < 320) {
          const tid = TOOLS[selectedToolIdx].id;
          if (tid === 'bomb' || tid === 'freeze' || tid === 'banana') {
            useActiveTool(getWorldPointFromScreen(t.clientX, t.clientY));
          }
        }
        camTouches.delete(t.identifier);
      }
    }
    if (camTouches.size < 2) pinchActive = false;
  }
  renderer.domElement.addEventListener('touchend', endCanvasTouch, { passive: true });
  renderer.domElement.addEventListener('touchcancel', endCanvasTouch, { passive: true });

  bindInstantTap(document.getElementById('btn-jump'), () => { jumpQueued = true; });
  const btnSprint = document.getElementById('btn-sprint');
  btnSprint.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); touchSprint = true; }, { passive: false });
  btnSprint.addEventListener('touchend', e => { e.stopPropagation(); touchSprint = false; }, { passive: false });
  btnSprint.addEventListener('touchcancel', e => { e.stopPropagation(); touchSprint = false; }, { passive: false });
  btnSprint.addEventListener('mousedown', e => { e.stopPropagation(); touchSprint = true; });
  window.addEventListener('mouseup', () => { touchSprint = false; });
  bindInstantTap(document.getElementById('btn-use-tool'), () => { useActiveTool(); });

  bindInstantTap(elBtnSpectate, () => {
    spectating = !spectating;
    elBtnSpectate.textContent = spectating ? '🗼 Return to Lobby Tower' : '👁️ Spectate Players';
    elCrosshair.style.display = 'none';
  });

  document.querySelectorAll('.tool-slot').forEach(btn => {
    bindInstantTap(btn, () => selectTool(parseInt(btn.dataset.tool, 10)));
  });
  document.querySelectorAll('.js-btn-cam').forEach(btn => bindInstantTap(btn, cycleCameraMode));
  document.querySelectorAll('.js-btn-mute').forEach(btn => bindInstantTap(btn, () => {
    sfx.init(); const m = sfx.toggleMute();
    document.querySelectorAll('.js-btn-mute').forEach(b => b.textContent = m ? '🔇' : '🔊');
  }));
  let lastPauseToggle = 0;
  function togglePause() {
    const now = performance.now();
    if (now - lastPauseToggle < 400) return;
    lastPauseToggle = now;
    if (gameState === 'playing') {
      gameState = 'paused'; elPause.classList.remove('hidden');
      try { document.exitPointerLock(); } catch (e) {}
    } else if (gameState === 'paused') {
      gameState = 'playing'; elPause.classList.add('hidden'); lastTime = performance.now();
    }
  }
  document.querySelectorAll('.js-btn-pause').forEach(btn => bindInstantTap(btn, togglePause));
  bindInstantTap(document.getElementById('btn-resume'), togglePause);
  document.getElementById('btn-start').addEventListener('click', startGame);
  document.getElementById('btn-menu-pause').addEventListener('click', () => {
    gameState = 'title'; clearDisasterEntities(); showHUDs(false);
    elPause.classList.add('hidden'); elWaitBanner.classList.add('hidden'); elTitle.classList.remove('hidden');
    updateBestTitle();
  });

  document.querySelectorAll('.cam-btn').forEach(btn => btn.addEventListener('click', () => setCameraMode(btn.dataset.cam)));
  document.querySelectorAll('.plat-btn').forEach(btn => btn.addEventListener('click', () => applyPlatformUI(btn.dataset.platform)));

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Start the renderer as soon as the core game scripts are ready.
  // Do not wait for window.load: remote fonts/stylesheets can delay that event
  // even though Three.js and the game UI are already usable.
  function startRenderLoop() {
    if (rafId) return;
    lastTime = performance.now();
    animate(lastTime);
  }
  startRenderLoop();
  // Mark boot complete only after the first render-loop call returns successfully.
  window.__gameBootReady = true;
  if (window.__hideLoadingScreen) window.__hideLoadingScreen();

  // Keep the load hook as an idempotent fallback for browsers restoring the page.
  window.addEventListener('load', () => {
    startRenderLoop();
    if (window.__hideLoadingScreen) window.__hideLoadingScreen();
  });
