// ==================== ALL-BOT 3D BRAIN / A* ROUTE OVERLAY ====================
  let brain3DEnabled = false;
  const brain3DBotVisuals = new Map();
  const brain3DColors = [0x43f5b0, 0x58b8ff, 0xffbd59, 0xc28bff, 0xff718b, 0x7ce5ed];

  function createBrain3DBotVisual(bot, index) {
    const color = brain3DColors[index % brain3DColors.length];
    const group = new THREE.Group();
    group.name = 'BotBrain3D_' + (bot.name || index);
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({
      color, dashSize: 0.75, gapSize: 0.32, transparent: true, opacity: 0.98,
      depthTest: false, depthWrite: false
    }));
    line.frustumCulled = false;
    line.renderOrder = 1000;
    group.add(line);

    const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({
      color, size: 0.28, sizeAttenuation: true, transparent: true, opacity: 1,
      depthTest: false, depthWrite: false
    }));
    dots.frustumCulled = false;
    dots.renderOrder = 1001;
    group.add(dots);

    const target = new THREE.Group();
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd36a, wireframe: true, depthTest: false, depthWrite: false })
    );
    target.add(crystal);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.045, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false })
    );
    ring.rotation.x = Math.PI / 2;
    target.add(ring);
    target.renderOrder = 1002;
    group.add(target);

    const beacon = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 2.2, 0)]),
      new THREE.LineBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.65, depthTest: false, depthWrite: false })
    );
    target.add(beacon);

    scene.add(group);
    return { group, line, dots, target, color };
  }

  function disposeBrain3DBotVisual(visual) {
    scene.remove(visual.group);
    visual.line.geometry.dispose();
    visual.line.material.dispose();
    visual.dots.geometry.dispose();
    visual.dots.material.dispose();
    visual.target.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  function updateBrain3DInspector() {
    if (!brain3DEnabled || gameState !== 'playing') {
      for (const visual of brain3DBotVisuals.values()) visual.group.visible = false;
      return;
    }

    const activeBots = bots.filter(bot => bot && bot.alive);
    const activeSet = new Set(activeBots);
    for (const [bot, visual] of brain3DBotVisuals) {
      if (!activeSet.has(bot)) {
        disposeBrain3DBotVisual(visual);
        brain3DBotVisuals.delete(bot);
      }
    }

    activeBots.forEach((bot, index) => {
      let visual = brain3DBotVisuals.get(bot);
      if (!visual) {
        visual = createBrain3DBotVisual(bot, index);
        brain3DBotVisuals.set(bot, visual);
      }
      visual.group.visible = true;

      const pathIndex = Math.max(0, Number(bot.pathIdx) || 0);
      const rawPath = Array.isArray(bot.path) ? bot.path.slice(pathIndex) : [];
      const baseY = Number.isFinite(bot.y) ? bot.y : 0;
      const routeY = baseY + 1.25;
      const points = [new THREE.Vector3(bot.x, routeY, bot.z)];

      for (const wp of rawPath) {
        if (!wp || !Number.isFinite(wp.x) || !Number.isFinite(wp.z)) continue;
        const wpY = Number.isFinite(wp.y) ? Math.max(routeY, wp.y + 1.0) : routeY;
        points.push(new THREE.Vector3(wp.x, wpY, wp.z));
      }

      const hasTarget = Number.isFinite(bot.targetX) && Number.isFinite(bot.targetZ);
      if (hasTarget) {
        const targetPoint = new THREE.Vector3(bot.targetX, routeY, bot.targetZ);
        if (points.length === 1 || points[points.length - 1].distanceTo(targetPoint) > 0.65) points.push(targetPoint);
        visual.target.position.set(bot.targetX, routeY + 0.35, bot.targetZ);
        visual.target.visible = true;
      } else {
        visual.target.visible = false;
      }

      visual.line.geometry.dispose();
      visual.line.geometry = new THREE.BufferGeometry().setFromPoints(points);
      visual.line.computeLineDistances();

      const dotPositions = [];
      for (let i = 1; i < points.length; i++) {
        dotPositions.push(points[i].x, points[i].y + 0.08, points[i].z);
      }
      visual.dots.geometry.dispose();
      visual.dots.geometry = new THREE.BufferGeometry();
      visual.dots.geometry.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    });
  }

  function toggleBrain3D() {
    brain3DEnabled = !brain3DEnabled;
    if (!brain3DEnabled) {
      for (const visual of brain3DBotVisuals.values()) visual.group.visible = false;
    } else {
      updateBrain3DInspector();
    }
    document.querySelectorAll('.js-btn-recursive').forEach(btn => {
      btn.classList.toggle('bg-emerald-400/25', brain3DEnabled);
      btn.classList.toggle('ring-2', brain3DEnabled);
      btn.classList.toggle('ring-emerald-300/70', brain3DEnabled);
      btn.setAttribute('aria-pressed', String(brain3DEnabled));
      btn.title = brain3DEnabled ? 'Hide all bot routes' : 'Show all bot routes';
    });
  }

  document.querySelectorAll('.js-btn-recursive').forEach(btn => bindInstantTap(btn, toggleBrain3D));
  window.setInterval(updateBrain3DInspector, 180);

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Escape' && (gameState === 'playing' || gameState === 'paused')) togglePause();
    if (e.code === 'KeyV' && gameState === 'playing') cycleCameraMode();
    if (e.code === 'KeyB' && gameState !== 'title') toggleBrain3D();
    if (e.code === 'KeyR' && gameState === 'playing') { if (nearbyElevator) triggerElevator(nearbyElevator, nearbyElevator.targetFloor < nearbyElevator.floors ? 1 : -1); else if (nearbyDoor) triggerDoor(nearbyDoor); }
    if (e.code === 'KeyF' && gameState === 'playing') useActiveTool();
    if (e.code === 'Digit1') selectTool(0);
    if (e.code === 'Digit2') selectTool(1);
    if (e.code === 'Digit3') selectTool(2);
    if (e.code === 'Digit4') selectTool(3);
    if (e.code === 'Digit5') selectTool(4);
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  let draggingCam = false, camTouchId = null, lastCamX = 0, lastCamY = 0;
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
  let downCamX = 0, downCamY = 0, camMovedDist = 0, camTouchStartT = 0;
  renderer.domElement.addEventListener('mousedown', e => {
    if (gameState !== 'playing') return;
    if (e.button === 2) { useActiveTool(getWorldPointFromScreen(e.clientX, e.clientY)); return; }
    draggingCam = true; lastCamX = downCamX = e.clientX; lastCamY = downCamY = e.clientY; camMovedDist = 0;
  });
  window.addEventListener('mousemove', e => {
    if (!draggingCam || gameState !== 'playing') return;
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
  // Desktop mouse wheel: smooth Roblox zoom from First-Person (0.5m) to Wide (26m)
  renderer.domElement.addEventListener('wheel', e => {
    if (gameState !== 'playing') return;
    camDist = Math.max(0.5, Math.min(26, camDist + e.deltaY * 0.014));
  }, { passive: true });

  // STRICT SPLIT TOUCH AREAS (fixes walking + camera swipe accidentally pinching!)
  //   LEFT ZONE  (x < 42% screen width, bottom 65%): Movement Joystick ONLY
  //   RIGHT ZONE (x >= 42% screen width): Camera Orbit (1 finger) & Pinch-to-Zoom (2 fingers BOTH in right zone)
  const joyBase = document.getElementById('joystick-base'), joyKnob = document.getElementById('joystick-knob');
  let joyTouchId = null, joyMouseDown = false;
  const camTouches = new Map(); // ONLY touches that started inside the RIGHT camera zone!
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

  // Direct joystick zone touch (never leaks to camera or pinch)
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

  // Canvas split-zone touch handler (supports up to 10 simultaneous touches cleanly)
  renderer.domElement.addEventListener('touchstart', e => {
    if (gameState !== 'playing') return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId) continue;
      // Left-bottom fallback area automatically drives joystick if thumb slightly misses circle!
      if (document.body.classList.contains('platform-mobile') && joyTouchId === null && isInLeftMoveZone(t.clientX, t.clientY)) {
        joyTouchId = t.identifier;
        updateJoy(t.clientX, t.clientY);
        continue;
      }
      // Otherwise assign strictly to RIGHT Camera/Pinch zone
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
      // ONLY pinch when 2+ fingers are in the RIGHT camera zone!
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
      // 1 finger in camera zone ALWAYS orbits camera smoothly, NEVER zooms!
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

  // Instant multi-touch-safe action buttons (work simultaneously while running with joystick/WASD!)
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
  function togglePause() {
    if (gameState === 'playing') { gameState = 'paused'; elPause.classList.remove('hidden'); }
    else if (gameState === 'paused') { gameState = 'playing'; elPause.classList.add('hidden'); lastTime = performance.now(); }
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

  window.addEventListener('load', () => {
    if (rafId) cancelAnimationFrame(rafId);
    lastTime = performance.now();
    animate(lastTime);
  });