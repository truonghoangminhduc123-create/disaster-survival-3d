  // ==================== GAME STATE ====================
  let gameState = 'title'; // 'title' | 'playing' | 'paused'
  let cameraMode = 'third';
  let spectating = false;
  let roundNum = 1;
  let phase = 'intermission';
  let phaseTimer = 8.0;
  let score = 0;
  let trollCount = 0;
  let currentDisaster = null;
  let disasterSpawnTimer = 0;
  let shakeAmt = 0;
  let damageVignette = 0;
  let lightningFlashAmt = 0;
  let camYaw = 0, camPitch = 0.28, camDist = 12.5, currentCamDist = 12.5;

  // Fast slab-ray AABB intersection for Roblox-style camera occlusion auto-zoom
  function getCameraOcclusionDist(ox, oy, oz, dx, dy, dz, maxDist) {
    let best = maxDist;
    const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
    const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
    const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;
    // Query only the collider-grid cells intersecting the camera ray's
    // bounding square instead of scanning every collider on every rendered frame.
    const camCandidates = window.queryColliderGrid
      ? window.queryColliderGrid(
          ox + dx * maxDist * 0.5,
          oz + dz * maxDist * 0.5,
          maxDist * 0.5 + 5
        )
      : colliders;
    for (let i = 0; i < camCandidates.length; i++) {
      const c = camCandidates[i];
      if (c.disabled || c.fallen) continue;
      const __cx = (c.minX + c.maxX) * 0.5 - ox;
      const __cz = (c.minZ + c.maxZ) * 0.5 - oz;
      const __r = Math.max(c.maxX - c.minX, c.maxZ - c.minZ) * 0.5 + 2;
      if (__cx * __cx + __cz * __cz > (maxDist + __r) * (maxDist + __r)) continue;
      let tmin = (c.minX - ox) * invX;
      let tmax = (c.maxX - ox) * invX;
      if (tmin > tmax) { const tmp = tmin; tmin = tmax; tmax = tmp; }
      let tymin = (c.minY - oy) * invY;
      let tymax = (c.maxY - oy) * invY;
      if (tymin > tymax) { const tmp = tymin; tymin = tymax; tymax = tmp; }
      if (tmin > tymax || tymin > tmax) continue;
      if (tymin > tmin) tmin = tymin;
      if (tymax < tmax) tmax = tymax;
      let tzmin = (c.minZ - oz) * invZ;
      let tzmax = (c.maxZ - oz) * invZ;
      if (tzmin > tzmax) { const tmp = tzmin; tzmin = tzmax; tzmax = tmp; }
      if (tmin > tzmax || tzmin > tmax) continue;
      if (tzmin > tmin) tmin = tzmin;
      if (tzmax < tmax) tmax = tzmax;
      if (tmax > 0.15 && tmin > 0.0 && tmin < best) {
        best = tmin;
      }
    }
    return best;
  }

  function bindInstantTap(el, handler) {
    if (!el) return;
    let lastFire = 0;
    const fire = (e) => {
      if (e) { e.stopPropagation(); }
      const now = performance.now();
      if (now - lastFire < 180) return;
      lastFire = now;
      handler(e);
    };
    el.addEventListener('pointerdown', e => { e.stopPropagation(); fire(e); });
    el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); fire(e); }, { passive: false });
    el.addEventListener('click', e => { e.stopPropagation(); fire(e); });
  }

  let menuOrbitAngle = 0;
  let lastCause = 'Lost to the disaster';
  let selectedToolIdx = 0;
  let toolCooldown = 0;

  const keys = {};
  let joyX = 0, joyY = 0, touchSprint = false, jumpQueued = false;

  // ==================== PLAYER & BOTS ====================
  const playerVisual = createCharacter(0x2563eb, 0x1e293b, 0xfcd5b5, true);
  const player = {
    name: 'You', x: LOBBY_X, y: LOBBY_Y + 0.5, z: LOBBY_Z, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
    grounded: false, prevVy: 0, fallPeakVy: 0, hp: 100, maxHp: 100, stamina: 100, alive: true, inLobby: true,
    walkPhase: 0, hurtCooldown: 0, shieldTime: 0, speedTime: 0,
    frozenTime: 0, slipTime: 0, trollStun: 0, swingAnim: 0, visual: playerVisual
  };

     const MAX_PLAYERS = 28;
  const FIRST_NAMES = ['Alex','Maya','Liam','Chloe','Noah','Zoe','Kai','Mia','Jake','Emma','Leo','Ava','Max','Ruby','Sam','Luna','Ryan','Aria','Cole','Nora'];
  const TAGS = ['Pro','VIP','GG','Storm','Sky','Troll','99','EZ','2K','Gaming','Solo','Fast','Chill','King','Ace','Boss'];
  const PERSONALITIES = [
    { id: 'brave',   label: 'Brave', icon: '🦁', speedMult: 1.04, risk: 0.8 },
    { id: 'coward',  label: 'Cautious',icon: '🐰', speedMult: 1.08, risk: 0.1 },
    { id: 'troll',   label: 'Troll',   icon: '😈', speedMult: 1.02, risk: 0.7 },
    { id: 'team',    label: 'Team', icon: '🤝', speedMult: 1.00, risk: 0.45 },
    { id: 'parkour', label: 'Parkour', icon: '🐒', speedMult: 1.10, risk: 0.75 },
    { id: 'lone',    label: 'Lone',  icon: '🐺', speedMult: 1.03, risk: 0.5 }
  ];
  const botPalettes = [
    [0xef4444,0x334155],[0x10b981,0x1e3a8a],[0xf59e0b,0x44403c],[0xa855f7,0x0f172a],
    [0xec4899,0x374151],[0x06b6d4,0x1e293b],[0x84cc16,0x3f3f46],[0xf97316,0x1e293b],
    [0x3b82f6,0x0f172a],[0x14b8a6,0x334155],[0xe11d48,0x1f2937],[0x8b5cf6,0x1e293b]
  ];
  const bots = [];
  const botLabelsEl = document.getElementById('bot-labels');
  const botMemory = {};
  let playerInfamy = 0;
  let serverChurnTimer = 5.5;

  function randomBotName() {
    const used = new Set(bots.map(b => b.name));
    for (let k = 0; k < 20; k++) {
      const name = FIRST_NAMES[Math.floor(trueRandom() * FIRST_NAMES.length)] + ' ' + TAGS[Math.floor(trueRandom() * TAGS.length)];
      if (!used.has(name)) return name;
    }
    return 'Player_' + Math.floor(100 + trueRandom() * 899);
  }

  function saveBotMemory(b) {
    botMemory[b.name] = {
      playerTrust: b.playerTrust, grudge: b.grudge,
      isAlly: b.isAlly, boycott: b.boycott, personality: b.personality
    };
  }

  // No-op stub so callers never emit text speech bubbles
  function botSay() {}

  function applyGrudge(b, amount) {
    if (!b || !b.alive) return;
    b.playerTrust = Math.max(-100, b.playerTrust - amount);
    b.grudge = Math.min(100, b.grudge + amount);
    b.isAlly = false;
    b.mood = 'angry';
    playerInfamy = Math.min(100, playerInfamy + Math.round(amount * 0.4));
    if (b.grudge >= 30 || playerInfamy >= 45) b.boycott = true;
    saveBotMemory(b);
  }

  function spawnOneBot(forceInLobby = false, announce = false) {
    if (bots.length >= MAX_PLAYERS - 1) return null;
    const name = randomBotName();
    const pal = botPalettes[Math.floor(trueRandom() * botPalettes.length)];
    const pers = PERSONALITIES[Math.floor(trueRandom() * PERSONALITIES.length)];
    const skinTones = [0xfad3b0, 0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffe0bd];
    const skinCol = skinTones[Math.floor(trueRandom() * skinTones.length)];
    const vis = createCharacter(pal[0], pal[1], skinCol, false);

    const labelEl = document.createElement('div');
    labelEl.className = 'bot-tag';
    const nameEl = document.createElement('div');
    nameEl.className = 'bot-nameplate';
    labelEl.appendChild(nameEl);
    botLabelsEl.appendChild(labelEl);

    const ang = trueRandom() * Math.PI * 2;
    const rad = 8 + trueRandom() * 24;
    const inLobby = forceInLobby || phase !== 'intermission';
    const bot = {
      name,
      personality: pers,
      x: inLobby ? LOBBY_X + (trueRandom() - 0.5) * 16 : Math.cos(ang) * rad,
      y: inLobby ? LOBBY_Y + 0.6 : 1.5,
      z: inLobby ? LOBBY_Z + (trueRandom() - 0.5) * 12 : Math.sin(ang) * rad,
      vx: 0, vy: 0, vz: 0, yaw: ang,
      grounded: false, prevVy: 0, fallPeakVy: 0,
      hp: 100, maxHp: 100, stamina: 100,
      alive: true, inLobby,
      walkPhase: trueRandom() * 6,
      targetX: 0, targetZ: 0,
      routeIdx: 0, routePick: Math.floor(trueRandom() * 3),
      thinkTimer: trueRandom() * 0.6,
      hurtCooldown: 0, frozenTime: 0, slipTime: 0, trollStun: 0,
      shieldTime: 0, speedTime: 0,
      toolCooldown: 2 + trueRandom() * 5,
      pushCooldown: 0,
      mood: 'happy',
      playerTrust: 0, grudge: 0,
      isAlly: pers.id === 'team',
      boycott: false,
      visual: vis, labelEl, nameEl,
      shirtColor: pal[0],
      targetTurn: 0,
      spreadAngle: trueRandom() * Math.PI * 2,
      spreadDist: 3.5 + trueRandom() * 8.5,
      shelterPref: Math.floor(trueRandom() * 16),
      hopTimer: 2.5 + trueRandom() * 5.5,
      glanceTimer: 1.8 + trueRandom() * 4.5,
      glanceYaw: 0,
      lastRecPlan: null,
      toolsLeft: { bat: 1, bomb: 1, freeze: 1, magnet: 1, banana: 1 },
      grudgeMap: {},
      path: [], pathIdx: 0, pathCd: 0,
      swingAnim: 0,
      lastGoalX: 0, lastGoalZ: 0
    };
    const mem = botMemory[name];
    if (mem) {
      bot.playerTrust = mem.playerTrust; bot.grudge = mem.grudge;
      bot.isAlly = mem.isAlly; bot.boycott = mem.boycott;
    }
    bots.push(bot);
    if (announce) pushFeed(`🟢 ${name} joined the server`, 'text-emerald-300');
    return bot;
  }

  function removeOneBot(announce = true) {
    if (bots.length <= 5) return;
    const idx = Math.floor(trueRandom() * bots.length);
    const b = bots.splice(idx, 1)[0];
    saveBotMemory(b);
    scene.remove(b.visual.group);
    if (b.labelEl && b.labelEl.parentNode) b.labelEl.remove();
    if (announce) pushFeed(`⚪ ${b.name} left the server`, 'text-slate-300');
  }

  function initBots() {
    const targetCount = Math.max(12, Math.min(MAX_PLAYERS - 1, bots.length || (14 + Math.floor(trueRandom() * 6))));
    // Keep existing bots alive/memorable & drop them into the new round arena!
    bots.forEach((b, i) => {
      saveBotMemory(b);
      const ang = (i / Math.max(1, targetCount)) * Math.PI * 2;
      const rad = 10 + trueRandom() * 18;
      b.x = Math.cos(ang) * rad; b.y = 2.0; b.z = Math.sin(ang) * rad;
      b.vx = b.vy = b.vz = 0; b.prevVy = 0; b.fallPeakVy = 0;
      b.hp = 100; b.stamina = 100; b.alive = true; b.inLobby = false;
      b.frozenTime = 0; b.slipTime = 0; b.trollStun = 0; b.routeIdx = 0;
      b.visual.group.visible = true;
      b.visual.iceBlock.visible = false;
      b.mood = b.boycott ? 'angry' : b.isAlly ? 'team' : 'happy';
    });
    while (bots.length < targetCount) spawnOneBot(false, false);
  }
  initBots();
  buildMap(MAP_KEYS[Math.floor(trueRandom() * MAP_KEYS.length)]);

  function freezeCharacter(ent, dur = 4.0) {
    if (!ent.alive) return;
    ent.frozenTime = Math.max(ent.frozenTime, dur);
    ent.vx = 0; ent.vz = 0;
    ent.visual.iceBlock.visible = true;
    sfx.freeze();
    spawnBurst(ent.x, ent.y + 1.4, ent.z, 0x3b82f6, 16, 7, 0.3);
    pushFeed(`🧊 ${ent.name} was frozen!`, 'text-sky-300');
    if (ent.labelEl) applyGrudge(ent, 30, 'frozen');
  }

  // ==================== OBJECTS & DISASTERS ====================
  const pickups = [], projectiles = [], bananas = [], disasterBombs = [], meteors = [], lightningBolts = [], lightningTelegraphs = [], particles = [];
  const coinsList = [];
  let playerCoins = 0;

  function spawnCoinsAndHealth() {
    coinsList.forEach(c => scene.remove(c.mesh));
    coinsList.length = 0;
    // Scatter 18 gleaming spinning Gold Coins across every map (streets, plazas, rooftops, halls!)
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + trueRandom() * 0.25;
      const rad = 10 + trueRandom() * 58;
      const cx = Math.cos(ang) * rad;
      const cz = Math.sin(ang) * rad;
      const cy = 1.35;
      const coinMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.48, metalness: 0.85, roughness: 0.18 })
      );
      coinMesh.rotation.z = Math.PI / 2;
      coinMesh.position.set(cx, cy, cz);
      coinMesh.castShadow = true;
      scene.add(coinMesh);
      coinsList.push({ mesh: coinMesh, x: cx, y: cy, z: cz, age: trueRandom() * 6 });
    }
    // Also spawn 4 extra glowing Health Medkits around the map!
    for (let i = 0; i < 4; i++) {
      spawnPickup();
    }
  }

  function spawnPickup() {
    if (pickups.length >= 5 || !pickupSpots.length) return;
    const types = ['medkit', 'shield', 'speed'];
    const type = types[Math.floor(trueRandom() * types.length)];
    const color = type === 'medkit' ? 0x22c55e : type === 'shield' ? 0xfacc15 : 0x06b6d4;
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45 }));
    const [x, y, z] = pickupSpots[Math.floor(trueRandom() * pickupSpots.length)];
    mesh.position.set(x, y, z); scene.add(mesh);
    pickups.push({ type, x, y, z, mesh, age: 0 });
  }


  // GIANT 3D TSUNAMI WAVE WALL (sweeping across the entire 200m island with white foam crest!)
  const tsunamiWaveGroup = new THREE.Group();
  const waveBody = new THREE.Mesh(
    new THREE.BoxGeometry(220, 14, 16),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.25, transparent: true, opacity: 0.84, roughness: 0.15, metalness: 0.2 })
  );
  waveBody.position.set(0, 7, 0);
  tsunamiWaveGroup.add(waveBody);
  const waveCrest = new THREE.Mesh(
    new THREE.BoxGeometry(222, 3.2, 8.5),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.35, transparent: true, opacity: 0.92, roughness: 0.3 })
  );
  waveCrest.position.set(0, 14.5, 2.8);
  tsunamiWaveGroup.add(waveCrest);
  tsunamiWaveGroup.visible = false;
  scene.add(tsunamiWaveGroup);
  let tsunamiWaveZ = -135, tsunamiWaveDir = 1;

  const tornadoGroup = new THREE.Group(); tornadoGroup.visible = false; if (typeof tsunamiWaveGroup !== 'undefined') tsunamiWaveGroup.visible = false;
  for (let i = 0; i < 14; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5 + i * 0.8, 0.65 + i * 0.1, 8, 16), new THREE.MeshStandardMaterial({ color: 0x64748b, transparent: true, opacity: 0.58 + (i % 2) * 0.14, flatShading: true }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 1.2 + i * 2.2; tornadoGroup.add(ring);
  }
  scene.add(tornadoGroup);
  const tornadoState = { x: 0, z: 0, targetX: 0, targetZ: 0, angle: 0 };

  const blackHoleGroup = new THREE.Group(); blackHoleGroup.visible = false;
  const bhCore = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 20), new THREE.MeshBasicMaterial({ color: 0x090014 }));
  const bhRing = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.9, 10, 32), new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide })); bhRing.rotation.x = Math.PI * 0.36;
  const bhRing2 = new THREE.Mesh(new THREE.TorusGeometry(9.0, 0.4, 8, 32), new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.75 })); bhRing2.rotation.x = -Math.PI * 0.25;
  blackHoleGroup.add(bhCore, bhRing, bhRing2); blackHoleGroup.position.set(0, 15, 0); scene.add(blackHoleGroup);
  const bhState = { x: 0, z: 0, angle: 0 };

  const rainCount = IS_MOBILE ? 120 : 900;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (trueRandom() - 0.5) * 140;
    rainPositions[i * 3 + 1] = trueRandom() * 50;
    rainPositions[i * 3 + 2] = (trueRandom() - 0.5) * 140;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.38, transparent: true, opacity: 0.85 });
  const rainSystem = new THREE.Points(rainGeo, rainMat);
  rainSystem.visible = false; scene.add(rainSystem);

  // Reuse particle meshes, geometry and materials instead of allocating on every explosion.
  const PARTICLE_POOL_LIMIT = IS_MOBILE ? 100 : 360;
  const particleMeshPool = [];
  const particleGeometryCache = new Map();
  const particleMaterialCache = new Map();
  let particleMeshCount = 0;

  function spawnBurst(x, y, z, color, count = 16, speed = 9, size = 0.35) {
    const burstCount = Math.min(
      PARTICLE_POOL_LIMIT - particles.length,
      IS_MOBILE ? Math.max(2, Math.round(count * 0.2)) : count
    );
    if (burstCount <= 0) return;
    const sizeKey = Math.round(size * 100);
    let geo = particleGeometryCache.get(sizeKey);
    if (!geo) {
      geo = new THREE.BoxGeometry(size, size, size);
      particleGeometryCache.set(sizeKey, geo);
    }
    const colorKey = color >>> 0;
    let mat = particleMaterialCache.get(colorKey);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorKey });
      particleMaterialCache.set(colorKey, mat);
    }
    for (let i = 0; i < burstCount; i++) {
      let m = particleMeshPool.pop();
      if (!m && particleMeshCount < PARTICLE_POOL_LIMIT) {
        m = new THREE.Mesh(geo, mat);
        m.castShadow = false; m.receiveShadow = false;
        particleMeshCount++;
      }
      if (!m) break;
      m.geometry = geo; m.material = mat; m.visible = true;
      m.position.set(x, y, z); m.scale.setScalar(1);
      if (!m.parent) scene.add(m);
      particles.push({ mesh: m, vx: (trueRandom() - 0.5) * speed * 2, vy: trueRandom() * speed + 2, vz: (trueRandom() - 0.5) * speed * 2, life: 0.45 + trueRandom() * 0.55 });
    }
  }

  function pushFeed(text, colorClass = 'text-slate-100') {
    document.querySelectorAll('.js-kill-feed').forEach(feed => {
      const div = document.createElement('div');
      div.className = `glass rounded-xl px-2.5 py-1 text-[10px] font-bold shadow ${colorClass}`;
      div.textContent = text; feed.prepend(div);
      while (feed.children.length > 4) feed.removeChild(feed.lastChild);
      setTimeout(() => { if (div.parentNode) div.remove(); }, 5000);
    });
  }

  function isInsideElevator(x, y, z) {
    for (let i = 0; i < elevators.length; i++) {
      const el = elevators[i];
      if (Math.abs(x - el.x) <= el.w / 2 + 0.35 && Math.abs(z - el.z) <= el.d / 2 + 0.35 && y >= el.y - 0.6 && y <= el.y + 3.7) return true;
    }
    return false;
  }

  function isUnderShelter(x, y, z) {
    if (isInsideElevator(x, y, z)) return true;
    for (let i = 0; i < shelters.length; i++) {
      const s = shelters[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ && y >= s.minY - 0.3 && y <= s.maxY) return true;
    }
    return false;
  }

  function resolveEntityPhysics(ent, dt, colList = colliders, clampBound = 98, radius = 0.5, height = 2.4) {
    const wasGrounded = ent.grounded;
    ent.prevVy = ent.vy;
    ent.vy -= 28 * dt;
    if (ent.vy < -42) ent.vy = -42;
    if (!wasGrounded && ent.vy < (ent.fallPeakVy || 0)) ent.fallPeakVy = ent.vy;

    const prevX = ent.x; ent.x += ent.vx * dt;
    const _candX = (colList === colliders && window.queryColliderGrid) ? window.queryColliderGrid(ent.x, ent.z, 2.5) : colList;
    for (let i = 0; i < _candX.length; i++) {
      const c = _candX[i]; if (c.disabled) continue;
      if (ent.y + height > c.minY + 0.08 && ent.y + 0.25 < c.maxY &&
          ent.x + radius > c.minX && ent.x - radius < c.maxX &&
          ent.z + radius > c.minZ && ent.z - radius < c.maxZ) {
        if (c.maxY - ent.y <= 1.2) ent.y = c.maxY; else { ent.x = prevX; ent.vx = 0; }
      }
    }

    const prevZ = ent.z; ent.z += ent.vz * dt;
    const _candZ = (colList === colliders && window.queryColliderGrid) ? window.queryColliderGrid(ent.x, ent.z, 2.5) : colList;
    for (let i = 0; i < _candZ.length; i++) {
      const c = _candZ[i]; if (c.disabled) continue;
      if (ent.y + height > c.minY + 0.08 && ent.y + 0.25 < c.maxY &&
          ent.x + radius > c.minX && ent.x - radius < c.maxX &&
          ent.z + radius > c.minZ && ent.z - radius < c.maxZ) {
        if (c.maxY - ent.y <= 1.2) ent.y = c.maxY; else { ent.z = prevZ; ent.vz = 0; }
      }
    }

    ent.y += ent.vy * dt; ent.grounded = false;
    const _candY = (colList === colliders && window.queryColliderGrid) ? window.queryColliderGrid(ent.x, ent.z, 2.5) : colList;
    for (let i = 0; i < _candY.length; i++) {
      const c = _candY[i]; if (c.disabled) continue;
      if (ent.x + radius * 0.85 > c.minX && ent.x - radius * 0.85 < c.maxX &&
          ent.z + radius * 0.85 > c.minZ && ent.z - radius * 0.85 < c.maxZ) {
        if (ent.vy <= 0 && ent.y <= c.maxY && ent.y >= c.minY - 0.5 && ent.y - ent.vy * dt >= c.maxY - 0.6) {
          ent.y = c.maxY; ent.vy = 0; ent.grounded = true;
        } else if (ent.vy > 0 && ent.y + height >= c.minY && ent.y + height <= c.maxY) {
          ent.y = c.minY - height; ent.vy = 0;
        }
      }
    }

    // TRUE OBB (Oriented Bounding Box) collision against FALLEN / TILTED VOXELS!
    // Transforms entity sample points into each block's exact rotated local space and pushes out along the tilted face normal.
    if (colList === colliders) {
      if (!window.__obbScratch) {
        window.__obbScratch = {
          invQ: new THREE.Quaternion(),
          localP: new THREE.Vector3(),
          pushLocal: new THREE.Vector3(),
          pushWorld: new THREE.Vector3(),
          normWorld: new THREE.Vector3()
        };
      }
      const sc = window.__obbScratch;
      const __fallenOBB = (window.__fallenList && window.__fallenList.length) ? window.__fallenList : destructibles;
      const __obbCandidates = window.__obbCandidates || (window.__obbCandidates = []);
      __obbCandidates.length = 0;
      const __obbGrid = window.__fallenSpatialGrid;
      const __obbGridDim = window.__fallenSpatialGridDim || 0;
      const __obbCellSize = window.__fallenSpatialGridSize || 0;
      const __obbGridHalf = window.__fallenSpatialGridHalf || 0;
      if (__obbGrid && __obbGridDim > 0 && __obbCellSize > 0) {
        const gx = Math.max(0, Math.min(__obbGridDim - 1, Math.floor((ent.x + __obbGridHalf) / __obbCellSize)));
        const gz = Math.max(0, Math.min(__obbGridDim - 1, Math.floor((ent.z + __obbGridHalf) / __obbCellSize)));
        // A 3-cell margin covers the largest destructible pieces plus entity radius.
        for (let oz = -3; oz <= 3; oz++) {
          const cz = gz + oz;
          if (cz < 0 || cz >= __obbGridDim) continue;
          for (let ox = -3; ox <= 3; ox++) {
            const cx = gx + ox;
            if (cx < 0 || cx >= __obbGridDim) continue;
            const bucket = __obbGrid[cz * __obbGridDim + cx];
            for (let k = 0; k < bucket.length; k++) __obbCandidates.push(bucket[k]);
          }
        }
      } else {
        for (let i = 0; i < __fallenOBB.length; i++) __obbCandidates.push(__fallenOBB[i]);
      }
      for (let i = 0; i < __obbCandidates.length; i++) {
        const d = __obbCandidates[i];
        if (!d.fallen || !d.mesh) continue;
        const mp = d.mesh.position;
        if (mp.y < -12) continue;
        const sx = d.mesh.scale ? d.mesh.scale.x : 1;
        const sy = d.mesh.scale ? d.mesh.scale.y : 1;
        const sz = d.mesh.scale ? d.mesh.scale.z : 1;
        const hw = Math.max(0.35, (d.w || 1) * 0.5 * sx);
        const hh = Math.max(0.35, (d.h || 1) * 0.5 * sy);
        const hd = Math.max(0.35, (d.d || 1) * 0.5 * sz);
        // Fast bounding-sphere broadphase reject
        const boundR = Math.hypot(hw, hh, hd) + radius + height * 0.5;
        const cdx = ent.x - mp.x, cdy = (ent.y + height * 0.5) - mp.y, cdz = ent.z - mp.z;
        if (cdx * cdx + cdy * cdy + cdz * cdz > boundR * boundR) continue;

        sc.invQ.copy(d.mesh.quaternion).invert();
        // Test 2 capsule sample points: feet (for smooth slope/ramp walking) and torso (for wall blocking)
        for (let sIdx = 0; sIdx < 2; sIdx++) {
          const syOff = sIdx === 0 ? 0.36 : height * 0.55;
          sc.localP.set(ent.x - mp.x, (ent.y + syOff) - mp.y, ent.z - mp.z).applyQuaternion(sc.invQ);
          const padR = sIdx === 0 ? radius * 0.72 : radius * 0.92;
          const padH = sIdx === 0 ? 0.36 : 0.42;
          const ex = hw + padR, ey = hh + padH, ez = hd + padR;
          if (Math.abs(sc.localP.x) < ex && Math.abs(sc.localP.y) < ey && Math.abs(sc.localP.z) < ez) {
            const penX = ex - Math.abs(sc.localP.x);
            const penY = ey - Math.abs(sc.localP.y);
            const penZ = ez - Math.abs(sc.localP.z);
            sc.pushLocal.set(0, 0, 0);
            if (penY <= penX && penY <= penZ) {
              sc.pushLocal.y = (sc.localP.y >= 0 ? 1 : -1) * penY;
            } else if (penX <= penZ) {
              sc.pushLocal.x = (sc.localP.x >= 0 ? 1 : -1) * penX;
            } else {
              sc.pushLocal.z = (sc.localP.z >= 0 ? 1 : -1) * penZ;
            }
            sc.normWorld.copy(sc.pushLocal).normalize().applyQuaternion(d.mesh.quaternion);
            sc.pushWorld.copy(sc.pushLocal).applyQuaternion(d.mesh.quaternion);
            ent.x += sc.pushWorld.x;
            ent.y += sc.pushWorld.y;
            ent.z += sc.pushWorld.z;
            if (sc.normWorld.y > 0.42) {
              // Walkable sloped/tilted surface!
              if (ent.vy < 0) ent.vy = 0;
              ent.grounded = true;
            } else if (sc.normWorld.y < -0.42 && ent.vy > 0) {
              ent.vy = 0;
            } else {
              // Slide smoothly along tilted face instead of sticking
              const vn = ent.vx * sc.normWorld.x + ent.vz * sc.normWorld.z;
              if (vn < 0) {
                ent.vx -= vn * sc.normWorld.x;
                ent.vz -= vn * sc.normWorld.z;
              }
            }
          }
        }
      }
    }

    // REAL PHYSICS FALL DAMAGE on hard landing!
    if (!wasGrounded && ent.grounded) {
      const impactSpeed = Math.abs(Math.min(ent.prevVy, ent.fallPeakVy || 0));
      ent.fallPeakVy = 0;
      if (impactSpeed > 15.5) {
        const dmg = Math.min(85, Math.round((impactSpeed - 15.0) * 4.0));
        if (ent.visual) ent.visual.squash = 0.68;
        if (dmg >= 6 && !ent.inLobby) {
          const isP = ent === player;
          damageEntity(ent, dmg, isP, 'Fell from too high!');
          if (isP) showToast(`💥 Hard landing! -${dmg} HP`, 'text-rose-300');
          spawnBurst(ent.x, ent.y + 0.15, ent.z, 0xd6d3d1, 8, 5, 0.2);
        }
      } else if (impactSpeed > 8 && ent.visual) {
        ent.visual.squash = 0.85;
      }
    }
    if (ent.grounded) ent.fallPeakVy = 0;

    if (colList === colliders) {
      ent.x = Math.max(-clampBound, Math.min(clampBound, ent.x));
      ent.z = Math.max(-clampBound, Math.min(clampBound, ent.z));
    } else {
      ent.x = Math.max(LOBBY_X - 12.6, Math.min(LOBBY_X + 12.6, ent.x));
      ent.z = Math.max(LOBBY_Z - 10.6, Math.min(LOBBY_Z + 10.6, ent.z));
      if (ent.y < LOBBY_Y - 0.5) { ent.y = LOBBY_Y + 0.5; ent.vy = 0; }
    }
  }

  // Solid ENTITY-vs-ENTITY collision separation (Player & ALL bots cannot walk through each other!)
  function resolveEntityCollisions() {
    const all = [player, ...bots];
    const minDist = 1.05;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      if (!a || (!a.alive && !a.inLobby)) continue;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        if (!b || (!b.alive && !b.inLobby)) continue;
        if (Math.abs(a.y - b.y) > 2.2) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.001 && dist < minDist) {
          const push = (minDist - dist) * 0.5;
          const nx = dx / dist, nz = dz / dist;
          a.x -= nx * push; a.z -= nz * push;
          b.x += nx * push; b.z += nz * push;
        }
      }
    }
  }

  function damageEntity(ent, amount, isPlayer = false, causeText = '') {
    if (!ent.alive || ent.hurtCooldown > 0) return;
    if (isPlayer && (ent.inLobby || ent.shieldTime > 0)) return;
    ent.hp = Math.max(0, ent.hp - amount);
    ent.hurtCooldown = isPlayer ? 0.55 : 0.7;
    if (isPlayer) {
      sfx.hurt(); shakeAmt = Math.max(shakeAmt, 0.35); damageVignette = 0.85;
      if (causeText) lastCause = causeText;
      if (ent.hp <= 0) sendPlayerToLobbyWaiting();
    } else if (ent.hp <= 0) {
      ent.alive = false; ent.inLobby = true;
      spawnBurst(ent.x, ent.y + 1.2, ent.z, 0xef4444, 14, 7, 0.32);
      ent.x = LOBBY_X + (trueRandom() - 0.5) * 14; ent.y = LOBBY_Y + 0.6; ent.z = LOBBY_Z + (trueRandom() - 0.5) * 10;
      ent.vx = ent.vy = ent.vz = 0; ent.hp = 100;
      pushFeed(`💀 ${ent.name} was eliminated!`, 'text-rose-300');
    }
  }

