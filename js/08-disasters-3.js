  function animateCharacter(ent, dt, horizSpeed, swinging = false) {
    const v = ent.visual;
    v.group.position.set(ent.x, ent.y, ent.z);
    v.group.rotation.y = ent.yaw;
    if (v.swordMesh && ent !== player) v.swordMesh.visible = swinging || (ent.swingAnim || 0) > 0.05;

    v.squash += (1.0 - v.squash) * Math.min(1, dt * 13);
    const inv = 1 / Math.sqrt(Math.max(0.66, v.squash));
    v.group.scale.set(inv, v.squash, inv);

    const t15 = Math.floor(performance.now() / (1000 / 15)) / 15;
    const wPhase = ent.walkPhase || 0;

    let tTorsoRx = 0, tTorsoRy = 0, tTorsoRz = 0, tTorsoY = 1.32;
    let tHeadY = 2.22, tHeadRx = 0, tHeadRy = 0, tHeadRz = 0;
    let tArmLRx = 0, tArmLRz = 0, tArmRRx = 0, tArmRRz = 0;
    let tLegLRx = 0, tLegRRx = 0;

    const inFloodWater = !ent.inLobby && typeof waterMesh !== 'undefined' && waterMesh.visible && waterLevel > ent.y + 0.35;
    if (ent.interactAnim > 0) ent.interactAnim = Math.max(0, ent.interactAnim - dt);
    if (ent.emoteTimer > 0) { ent.emoteTimer = Math.max(0, ent.emoteTimer - dt); if (ent.emoteTimer <= 0) ent.emote = ''; }

    if (inFloodWater) {
      // Full swimming / treading-water stroke animation (Player & Bots!)
      const st = Math.sin(t15 * 7.2 + (ent.x || 0) * 0.3);
      const st2 = Math.cos(t15 * 7.2 + (ent.x || 0) * 0.3);
      tTorsoRx = horizSpeed > 1.0 ? 0.42 : 0.12;
      tTorsoY = 1.36 + st * 0.08;
      tHeadY = 2.26 + st * 0.08;
      tHeadRx = -0.25;
      tArmLRx = -1.6 + st * 0.65; tArmLRz = -0.35 - Math.abs(st2) * 0.35;
      tArmRRx = -1.6 - st * 0.65; tArmRRz = 0.35 + Math.abs(st2) * 0.35;
      tLegLRx = st * 0.62; tLegRRx = -st * 0.62;
    } else if (ent.crouching) {
      // Expressive crouch / duck-and-brace under shelter during disasters!
      tTorsoRx = 0.38; tTorsoY = 1.02; tHeadY = 1.88; tHeadRx = -0.20;
      tArmLRx = -0.75; tArmLRz = -0.22;
      tArmRRx = -0.75; tArmRRz = 0.22;
      tLegLRx = -0.55; tLegRRx = -0.55;
    } else if (ent.emote === 'cheer' || ent.emote === 'wave') {
      // Lively Lobby / Survival victory cheer & wave gesture!
      const wv = Math.sin(t15 * 11.5 + (ent.z || 0) * 0.4);
      const hop = Math.abs(Math.sin(t15 * 6.5));
      tTorsoY = 1.32 + hop * 0.12;
      tHeadY = 2.22 + hop * 0.12;
      tHeadRz = wv * 0.09;
      tArmRRx = -2.45 + wv * 0.28; tArmRRz = 0.38 + wv * 0.26;
      if (ent.emote === 'cheer') {
        tArmLRx = -2.45 - wv * 0.28; tArmLRz = -0.38 - wv * 0.26;
      } else {
        tArmLRx = 0.08; tArmLRz = -0.10;
      }
      tLegLRx = hop * 0.18; tLegRRx = -hop * 0.18;
    } else if (!ent.grounded) {
      if (ent.vy < -6.5) {
        // Expressive balanced mid-air drop (fun cartoon anticipation, not frantic flailing!)
        const drift = Math.sin(t15 * 10);
        tTorsoRx = -0.14; tTorsoRy = drift * 0.10; tTorsoRz = drift * 0.06; tTorsoY = 1.32;
        tHeadY = 2.22; tHeadRx = 0.18; tHeadRz = -drift * 0.06;
        tArmLRx = -1.25 + drift * 0.25; tArmLRz = -0.48;
        tArmRRx = -1.25 - drift * 0.25; tArmRRz = 0.48;
        tLegLRx = 0.36 + drift * 0.18; tLegRRx = -0.30 - drift * 0.18;
      } else {
        // Snappy heroic hop launch pose
        tTorsoRx = 0.13; tTorsoRy = 0.06; tTorsoRz = 0; tTorsoY = 1.35;
        tHeadY = 2.25; tHeadRx = -0.09; tHeadRz = 0;
        tArmLRx = -1.05; tArmLRz = -0.22;
        tArmRRx = -0.78; tArmRRz = 0.22;
        tLegLRx = 0.56; tLegRRx = -0.38;
      }
    } else if (horizSpeed > 8.6) {
      // Energetic bouncy sprint with playful shoulder counter-twist & crisp stride!
      const sw = Math.sin(wPhase) * 0.96;
      const bounce = Math.abs(Math.sin(wPhase));
      tTorsoRx = 0.20;
      tTorsoRy = -Math.sin(wPhase) * 0.14;
      tTorsoRz = Math.sin(wPhase) * 0.065;
      tTorsoY = 1.32 + bounce * 0.09;
      tHeadY = 2.22 + bounce * 0.08;
      tHeadRx = -0.05 + Math.cos(wPhase * 2) * 0.05;
      tHeadRy = Math.sin(wPhase) * 0.10;
      tHeadRz = -Math.sin(wPhase) * 0.05;
      tLegLRx = sw; tLegRRx = -sw;
      tArmLRx = -sw * 1.05; tArmLRz = -0.08 - bounce * 0.08;
      tArmRRx = sw * 1.05;  tArmRRz = 0.08 + bounce * 0.08;
    } else if (horizSpeed > 0.5) {
      // Lively casual swagger walk
      const sw = Math.sin(wPhase) * 0.56;
      const bounce = Math.abs(Math.sin(wPhase));
      tTorsoRx = 0.06;
      tTorsoRy = -Math.sin(wPhase) * 0.08;
      tTorsoRz = Math.sin(wPhase) * 0.035;
      tTorsoY = 1.32 + bounce * 0.045;
      tHeadY = 2.22 + bounce * 0.04;
      tHeadRx = Math.cos(wPhase * 2) * 0.025;
      tHeadRy = Math.sin(wPhase * 0.5) * 0.08;
      tLegLRx = sw; tLegRRx = -sw;
      tArmLRx = -sw * 0.88; tArmLRz = -0.04;
      tArmRRx = sw * 0.88;  tArmRRz = 0.04;
    } else {
      // Relaxed, expressive idle breathing & occasional curious glance
      const id = (ent.x || 0) * 0.25 + (ent.z || 0) * 0.2;
      const breath = Math.sin(t15 * 2.4 + id);
      tTorsoRx = 0.02 * breath; tTorsoRy = Math.sin(t15 * 1.1 + id) * 0.06; tTorsoRz = breath * 0.02;
      tTorsoY = 1.32 + Math.abs(breath) * 0.025;
      tHeadY = 2.22 + Math.abs(breath) * 0.025;
      tHeadRy = Math.sin(t15 * 1.25 + id) * 0.22;
      tHeadRz = Math.sin(t15 * 0.8 + id) * 0.04;
      tArmLRx = breath * 0.06; tArmLRz = -0.04 - Math.abs(breath) * 0.03;
      tArmRRx = -breath * 0.06; tArmRRz = 0.04 + Math.abs(breath) * 0.03;
    }

    // Punchy Diamond Sword cross-slash blended smoothly over any state!
    if ((ent.interactAnim || 0) > 0 && !swinging) {
      // Crisp forward arm reach when opening doors or pressing elevator buttons!
      tArmRRx = -1.32;
      tArmRRz = 0.08;
      tTorsoRy += -0.14;
    }
    if (swinging || (ent.swingAnim || 0) > 0.05) {
      const sa = Math.max(0, Math.min(1, ent.swingAnim || 0.7));
      tArmRRx = -2.35 + (1 - sa) * 3.1;
      tArmRRz = 0.28;
      tTorsoRy += (sa - 0.5) * 0.32;
      tTorsoRz += (sa - 0.5) * 0.10;
    }

    const blend = Math.min(1, 1 - Math.exp(-13.5 * Math.max(0.008, dt)));
    const fastBlend = Math.min(1, 1 - Math.exp(-23.0 * Math.max(0.008, dt)));

    v.torso.rotation.x = lerpNum(v.torso.rotation.x, tTorsoRx, blend);
    v.torso.rotation.y = lerpNum(v.torso.rotation.y, tTorsoRy, blend);
    v.torso.rotation.z = lerpNum(v.torso.rotation.z, tTorsoRz, blend);
    v.torso.position.y = lerpNum(v.torso.position.y, tTorsoY, blend);

    v.head.position.y = lerpNum(v.head.position.y, tHeadY, blend);
    v.head.rotation.x = lerpNum(v.head.rotation.x, tHeadRx, blend);
    v.head.rotation.y = lerpNum(v.head.rotation.y, tHeadRy, blend);
    v.head.rotation.z = lerpNum(v.head.rotation.z, tHeadRz, blend);

    v.armL.rotation.x = lerpNum(v.armL.rotation.x, tArmLRx, blend);
    v.armL.rotation.z = lerpNum(v.armL.rotation.z, tArmLRz, blend);
    v.armR.rotation.x = lerpNum(v.armR.rotation.x, tArmRRx, (swinging || (ent.swingAnim || 0) > 0.05) ? fastBlend : blend);
    v.armR.rotation.z = lerpNum(v.armR.rotation.z, tArmRRz, blend);

    v.legL.rotation.x = lerpNum(v.legL.rotation.x, tLegLRx, blend);
    v.legR.rotation.x = lerpNum(v.legR.rotation.x, tLegRRx, blend);
  }

    // === 10X AUTONOMOUS BOT AI BRAIN (PREDICTIVE THREAT MAP + ROOF INTEGRITY + UTILITY GOAP) ===
  function predictHazardThreat(bot, x, y, z, tAhead = 0.8) {
    let threat = 0;
    // 1. Meteors (urgency grows sharply as impact approaches!)
    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      const rem = Math.max(0.05, m.dur - m.t);
      const dd = Math.hypot(x - m.tx, z - m.tz);
      if (dd < 13.5) threat += ((13.5 - dd) / 13.5) * (rem < 0.75 ? 95 : 58);
    }
    // 2. Lightning & Solar Lasers
    for (let i = 0; i < lightningTelegraphs.length; i++) {
      const lt = lightningTelegraphs[i];
      const dd = Math.hypot(x - lt.x, z - lt.z);
      if (dd < 12.0) threat += ((12.0 - dd) / 12.0) * (lt.timer < 0.55 ? 92 : 55);
    }
    // 3. Falling Disaster Bombs
    for (let i = 0; i < disasterBombs.length; i++) {
      const db = disasterBombs[i];
      const dd = Math.hypot(x - db.x, z - db.z);
      if (dd < 13.0) threat += ((13.0 - dd) / 13.0) * 68;
    }
    // 4. Rolling Avalanche Boulders (linearly predict future X/Z!)
    if (typeof avalancheBlocks !== 'undefined') {
      for (let i = 0; i < avalancheBlocks.length; i++) {
        const ab = avalancheBlocks[i];
        const fx = ab.x + ab.vx * tAhead, fz = ab.z + ab.vz * tAhead;
        const dd = Math.hypot(x - fx, z - fz);
        if (dd < ab.size + 9.0) threat += ((ab.size + 9.0 - dd) / (ab.size + 9.0)) * 88;
      }
    }
    // 5. Deadly Virus infected entities (strict social distancing!)
    if (typeof infectedSet !== 'undefined' && infectedSet.size > 0) {
      const allEnts = [player, ...bots];
      for (let i = 0; i < allEnts.length; i++) {
        const e = allEnts[i];
        if (!e || e === bot || !e.alive || e.inLobby || !infectedSet.has(e.name)) continue;
        const fx = e.x + (e.vx || 0) * tAhead, fz = e.z + (e.vz || 0) * tAhead;
        const dd = Math.hypot(x - fx, z - fz);
        if (dd < 14.0) threat += ((14.0 - dd) / 14.0) * 82;
      }
    }
    // 6. Active Fire blocks
    for (let i = 0; i < destructibles.length; i++) {
      const db = destructibles[i];
      if (!db.onFire || db.fallen) continue;
      const dd = Math.hypot(x - db.mesh.position.x, z - db.mesh.position.z);
      if (dd < 7.5 && Math.abs(y - db.mesh.position.y) < 4.5) threat += ((7.5 - dd) / 7.5) * 64;
    }
    // 7. Tornado, Black Hole, Zombies & UFO beams
    if (currentDisaster && phase === 'active') {
      const did = currentDisaster.id;
      if (did === 'tornado' || did === 'superstorm') {
        const tx = tornadoState.x + Math.sign(tornadoState.targetX - tornadoState.x) * 6.5 * tAhead;
        const tz = tornadoState.z + Math.sign(tornadoState.targetZ - tornadoState.z) * 6.5 * tAhead;
        const td = Math.hypot(x - tx, z - tz);
        if (td < 22) threat += ((22 - td) / 22) * 85;
      }
      if (did === 'blackhole') {
        const bd = Math.hypot(x - bhState.x, z - bhState.z);
        if (bd < 26) threat += ((26 - bd) / 26) * 90;
      }
      if (did === 'tsunami' || did === 'flashflood' || did === 'lava') {
        if (y < waterLevel + 2.2) threat += (waterLevel + 2.2 - y) * 18 + 30;
      }
    }
    for (let i = 0; i < zombies.length; i++) {
      const zmb = zombies[i];
      const zd = Math.hypot(x - zmb.x, z - zmb.z);
      if (zd < 16) threat += ((16 - zd) / 16) * 76;
    }
    for (let i = 0; i < ufos.length; i++) {
      const u = ufos[i];
      const ud = Math.hypot(x - u.x, z - u.z);
      if (ud < 12) threat += ((12 - ud) / 12) * 82;
    }
    return Math.min(180, threat);
  }

  function evaluateShelterIntegrity(sp, bot) {
    let totalRatio = 0, roofCount = 0, onFireCount = 0;
    for (let i = 0; i < destructibles.length; i++) {
      const d = destructibles[i];
      if (d.fallen) continue;
      if (Math.abs(d.mesh.position.x - sp.x) < 10 && Math.abs(d.mesh.position.z - sp.z) < 10 && d.mesh.position.y > 3.0) {
        roofCount++;
        totalRatio += Math.max(0, (d.hp ?? 100) / Math.max(1, d.maxHp || 100));
        if (d.onFire) onFireCount++;
      }
    }
    if (roofCount === 0) return 0.12;
    let avg = totalRatio / roofCount;
    if (onFireCount > 0) avg -= onFireCount * 0.25;
    // Crowding penalty inside shelter
    let crowd = 0;
    for (let i = 0; i < bots.length; i++) {
      const o = bots[i];
      if (o === bot || !o.alive || o.inLobby) continue;
      if (Math.hypot(o.x - sp.x, o.z - sp.z) < 9.0) crowd++;
    }
    return Math.max(0.05, avg - crowd * 0.08);
  }

  function selectBotGOAPGoal(bot) {
    const p = bot.personality || PERSONALITIES[0];
    const threatNow = predictHazardThreat(bot, bot.x, bot.y, bot.z, 0.7);
    const did = (currentDisaster && phase !== 'intermission') ? currentDisaster.id : null;
    const utilities = {
      EVADE_IMMINENT_HAZARD: threatNow * (p.id === 'coward' ? 1.25 : 1.05),
      SEEK_SHELTER: 0,
      CLIMB_HIGH_GROUND: 0,
      QUARANTINE_DEFENSE: 0,
      SOCIAL_DISTANCE: 0,
      SCAVENGE_PICKUP: 0,
      ENGAGE_RIVAL: 0,
      PATROL_EXPLORE: 18
    };
    if (did && ['acid', 'blizzard', 'thunder', 'sandstorm', 'hail', 'laser'].includes(did)) {
      utilities.SEEK_SHELTER = isUnderShelter(bot.x, bot.y, bot.z) ? 46 : (88 + (p.id === 'coward' ? 16 : 0));
    }
    if (did && ['tsunami', 'flashflood', 'lava'].includes(did)) {
      utilities.CLIMB_HIGH_GROUND = (bot.y < waterLevel + 5.5) ? 98 : 60;
    }
    if (did === 'zombie') {
      utilities.QUARANTINE_DEFENSE = quarantineZones.length > 0 ? 84 : 40;
    }
    if (did === 'deadlyvirus') {
      utilities.SOCIAL_DISTANCE = 92;
    }
    // Pickup utility when hurt or exposed during disaster
    if (!bot.inLobby && pickups.length > 0) {
      let bestPickScore = 0;
      for (let i = 0; i < pickups.length; i++) {
        const pk = pickups[i];
        const dist = Math.hypot(pk.x - bot.x, pk.z - bot.z);
        if (dist > 34) continue;
        let need = pk.type === 'medkit' ? (bot.hp < 78 ? (100 - bot.hp) * 1.15 : 15) : (did ? 62 : 28);
        const s = need - dist * 1.1;
        if (s > bestPickScore) bestPickScore = s;
      }
      utilities.SCAVENGE_PICKUP = Math.max(0, bestPickScore);
    }
    // Rival engagement utility (when bot holds grudge + has a tool + isn't about to die)
    const gm = bot.grudgeMap || {};
    const topRival = Object.entries(gm).sort((a, c) => c[1] - a[1])[0];
    const hasTool = bot.toolsLeft && Object.values(bot.toolsLeft).some(v => v > 0);
    if (topRival && topRival[1] >= 20 && hasTool && threatNow < 45 && !bot.inLobby) {
      utilities.ENGAGE_RIVAL = Math.min(82, 42 + topRival[1] * 0.45 + (p.id === 'troll' ? 18 : 0));
    }
    // Hysteresis bonus so bots stay committed to a chosen goal instead of jittering!
    if (bot.currentGoal && utilities[bot.currentGoal] !== undefined) {
      utilities[bot.currentGoal] += 11;
    }
    let bestGoal = 'PATROL_EXPLORE', bestVal = -Infinity;
    for (const [g, v] of Object.entries(utilities)) {
      if (v > bestVal) { bestVal = v; bestGoal = g; }
    }
    bot.currentGoal = bestGoal;
    bot.aiTelemetry = {
      goal: bestGoal,
      goalScore: Math.round(bestVal),
      threatNow: Math.round(threatNow),
      utilities,
      topRival: topRival ? `${topRival[0]} (${Math.round(topRival[1])})` : 'none'
    };
    return bestGoal;
  }

  // === REAL A* PATHFINDING (DOORS, WALLS, STAIRS, OBSTACLES) ===
  const ASTAR_CELL = 4.0;
  const ASTAR_HALF = 22; // covers -88m .. +88m in 4m grid cells

  // === 10x PRO NAVIGATION: EXACT THIN-WALL SEGMENT CHECK + 9-RAY CONTEXT STEERING ===
  function pointHitsWall(wx, wz, refY, activeCols, pad = 0.58) {
    if (Math.abs(wx) > 95 || Math.abs(wz) > 95) return true;
    // Doorway openings are ALWAYS passable (bots open closed doors automatically!)
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (Math.abs(wx - d.x) < 2.4 && Math.abs(wz - d.z) < 2.4 && Math.abs(refY - d.y) < 3.8) return false;
    }
    for (let i = 0; i < activeCols.length; i++) {
      const c = activeCols[i];
      if (c.disabled || c.minY < -0.5) continue;
      if (wx >= c.minX - pad && wx <= c.maxX + pad && wz >= c.minZ - pad && wz <= c.maxZ + pad) {
        if (c.minY > refY + 2.6) continue; // overhead roof/bridge
        if (c.maxY <= refY + 0.45) continue; // floor under feet
        if (c.maxY <= refY + 2.35) continue; // climbable stair/step
        return true;
      }
    }
    return false;
  }

  function lineBlockedByWall(x1, z1, x2, z2, refY, activeCols, pad = 0.52) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.ceil(dist / 0.85));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      if (pointHitsWall(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, refY, activeCols, pad)) return true;
    }
    return false;
  }

  function computeSmartWallAvoidance(bot, goalDirX, goalDirZ) {
    const activeCols = bot.inLobby ? lobbyColliders : colliders;
    const baseAngle = Math.atan2(goalDirZ, goalDirX);
    // 9 candidate feeler directions around the goal heading
    const offsets = [0, 0.48, -0.48, 0.96, -0.96, 1.48, -1.48, 2.08, -2.08];
    const prefSign = bot.lastTurnSign || ((bot.routePick % 2 === 0) ? 1 : -1);
    let bestScore = -1e9;
    let bestDX = goalDirX, bestDZ = goalDirZ;
    let bestOff = 0;

    for (let i = 0; i < offsets.length; i++) {
      const off = offsets[i];
      const ang = baseAngle + off;
      const cx = Math.cos(ang), cz = Math.sin(ang);
      const nearHit = pointHitsWall(bot.x + cx * 1.15, bot.z + cz * 1.15, bot.y, activeCols, 0.56);
      const midHit  = !nearHit && pointHitsWall(bot.x + cx * 2.25, bot.z + cz * 2.25, bot.y, activeCols, 0.52);
      const farHit  = !nearHit && !midHit && pointHitsWall(bot.x + cx * 3.45, bot.z + cz * 3.45, bot.y, activeCols, 0.46);
      let sc = Math.cos(off) * 38;
      if (nearHit) sc -= 220;
      else if (midHit) sc -= 72;
      else if (farHit) sc -= 18;
      else sc += 14;
      // Smooth turn continuity so bots glide consistently around corners
      if (Math.abs(off) > 0.1 && Math.sign(off) === prefSign) sc += 6.5;
      if (sc > bestScore) {
        bestScore = sc;
        bestDX = cx; bestDZ = cz;
        bestOff = off;
      }
    }
    if (Math.abs(bestOff) > 0.25) bot.lastTurnSign = Math.sign(bestOff);
    else if (bestScore > 25) bot.lastTurnSign = 0;
    return { x: bestDX, z: bestDZ, blockedFront: bestOff !== 0 };
  }

  function astarCellBlocked(gx, gz, refY, activeCols) {
    const wx = gx * ASTAR_CELL;
    const wz = gz * ASTAR_CELL;
    // Out of playable island bounds
    if (Math.abs(wx) > 92 || Math.abs(wz) > 92) return { blocked: true, cost: 999, door: null };

    // Check if cell sits on/inside a door doorway — ALWAYS walkable (bot will open it!)
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (Math.abs(wx - d.x) < 3.4 && Math.abs(wz - d.z) < 3.4 && Math.abs(refY - d.y) < 4.5) {
        return { blocked: false, cost: d.open ? 1.0 : 1.8, door: d };
      }
    }

    // Check solid colliders: tall walls block; low steps/stairs (<= 2.4m above refY) are walkable!
    let highestStep = -999;
    let wallHit = false;
    for (let i = 0; i < activeCols.length; i++) {
      const c = activeCols[i];
      if (c.disabled || c.minY < -0.5) continue; // skip base terrain slab
      if (wx >= c.minX - 0.65 && wx <= c.maxX + 0.65 && wz >= c.minZ - 0.65 && wz <= c.maxZ + 0.65) {
        // Ignore roofs high above head
        if (c.minY > refY + 2.8) continue;
        // Ignore floors already at or below feet
        if (c.maxY <= refY + 0.45) continue;
        // Step/stair climbable!
        if (c.maxY <= refY + 2.55) {
          if (c.maxY > highestStep) highestStep = c.maxY;
        } else {
          // Tall wall blocking horizontal path
          wallHit = true;
          break;
        }
      }
    }
    if (wallHit) return { blocked: true, cost: 999, door: null };
    return { blocked: false, cost: highestStep > refY + 0.6 ? 1.35 : 1.0, door: null };
  }

  function findPathAStar(startX, startY, startZ, goalX, goalZ, isLobby = false) {
    const activeCols = isLobby ? lobbyColliders : colliders;
    const sx = Math.max(-ASTAR_HALF, Math.min(ASTAR_HALF, Math.round(startX / ASTAR_CELL)));
    const sz = Math.max(-ASTAR_HALF, Math.min(ASTAR_HALF, Math.round(startZ / ASTAR_CELL)));
    const tx = Math.max(-ASTAR_HALF, Math.min(ASTAR_HALF, Math.round(goalX / ASTAR_CELL)));
    const tz = Math.max(-ASTAR_HALF, Math.min(ASTAR_HALF, Math.round(goalZ / ASTAR_CELL)));
    if (sx === tx && sz === tz) return [{ x: goalX, z: goalZ }];

    const key = (x, z) => (x + 64) * 256 + (z + 64);
    const open = [{ x: sx, z: sz, g: 0, f: Math.hypot(tx - sx, tz - sz) }];
    const gScore = new Map();
    const cameFrom = new Map();
    const closed = new Set();
    const doorMap = new Map();
    gScore.set(key(sx, sz), 0);

    const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[-1,1,1.414],[1,-1,1.414],[-1,-1,1.414]];
    let bestNode = open[0];
    let bestH = Math.hypot(tx - sx, tz - sz);
    let iterations = 0;
    const MAX_ITER = isLobby ? 42 : 120;

    while (open.length > 0 && iterations++ < MAX_ITER) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
      const cur = open.splice(bi, 1)[0];
      const ck = key(cur.x, cur.z);
      if (closed.has(ck)) continue;
      closed.add(ck);

      const hCur = Math.hypot(tx - cur.x, tz - cur.z);
      if (hCur < bestH) { bestH = hCur; bestNode = cur; }
      if (cur.x === tx && cur.z === tz) { bestNode = cur; break; }

      for (let d = 0; d < dirs.length; d++) {
        const nx = cur.x + dirs[d][0];
        const nz = cur.z + dirs[d][1];
        if (Math.abs(nx) > ASTAR_HALF || Math.abs(nz) > ASTAR_HALF) continue;
        const nk = key(nx, nz);
        if (closed.has(nk)) continue;
        const info = astarCellBlocked(nx, nz, startY, activeCols);
        if (info.blocked && !(nx === tx && nz === tz)) continue;
        // Exact thin-wall segment & diagonal corner-cutting check (fixes bots walking into walls!)
        if (!(nx === tx && nz === tz) && lineBlockedByWall(cur.x * ASTAR_CELL, cur.z * ASTAR_CELL, nx * ASTAR_CELL, nz * ASTAR_CELL, startY, activeCols, 0.50)) continue;
        // Avoid temporarily blacklisted cells where this bot recently got stuck
        if (typeof window.__curAStarBot !== 'undefined' && window.__curAStarBot && window.__curAStarBot.badCells) {
          const exp = window.__curAStarBot.badCells.get(nk);
          if (exp && exp > performance.now()) continue;
        }
        let threatPenalty = 0;
        if (!isLobby && (d % 2 === 0)) {
          const twx = nx * ASTAR_CELL, twz = nz * ASTAR_CELL;
          if (currentDisaster && currentDisaster.id === 'fire') {
            for (let fi = 0; fi < destructibles.length; fi++) {
              const fb = destructibles[fi];
              if (fb.onFire && !fb.fallen && Math.hypot(twx - fb.mesh.position.x, twz - fb.mesh.position.z) < 6.0) { threatPenalty += 3.5; break; }
            }
          }
          if (currentDisaster && currentDisaster.id === 'tornado' && Math.hypot(twx - tornadoState.x, twz - tornadoState.z) < 16) threatPenalty += 5.0;
          if (currentDisaster && currentDisaster.id === 'blackhole' && Math.hypot(twx - bhState.x, twz - bhState.z) < 18) threatPenalty += 5.5;
        }
        const ng = cur.g + dirs[d][2] * (info.cost + threatPenalty);
        if (ng < (gScore.get(nk) ?? Infinity)) {
          gScore.set(nk, ng);
          cameFrom.set(nk, cur);
          if (info.door) doorMap.set(nk, info.door);
          open.push({ x: nx, z: nz, g: ng, f: ng + Math.hypot(tx - nx, tz - nz) });
        }
      }
    }

    // Reconstruct path waypoints
    const raw = [];
    let node = bestNode;
    let guard = 0;
    while (node && guard++ < 80) {
      const nk = key(node.x, node.z);
      raw.push({
        x: node.x * ASTAR_CELL,
        z: node.z * ASTAR_CELL,
        door: doorMap.get(nk) || null
      });
      if (node.x === sx && node.z === sz) break;
      node = cameFrom.get(nk);
    }
    raw.reverse();
    if (raw.length > 1) raw.shift();
    if (raw.length === 0) return [{ x: goalX, z: goalZ }];
    raw[raw.length - 1].x = goalX;
    raw[raw.length - 1].z = goalZ;
    // Line-of-sight string-pulling smoothing (keeps ALL doorway waypoints intact!)
    if (raw.length > 2) {
      const smooth = [raw[0]];
      for (let i = 1; i < raw.length - 1; i++) {
        if (raw[i].door) { smooth.push(raw[i]); continue; }
        const prev = smooth[smooth.length - 1];
        const next = raw[i + 1];
        const mx = (prev.x + next.x) * 0.5, mz = (prev.z + next.z) * 0.5;
        const mgx = Math.round(mx / ASTAR_CELL), mgz = Math.round(mz / ASTAR_CELL);
        if (astarCellBlocked(mgx, mgz, startY, activeCols).blocked) smooth.push(raw[i]);
      }
      smooth.push(raw[raw.length - 1]);
      return smooth;
    }
    return raw;
  }

  // === BOUNDED RECURSIVE LOOKAHEAD AI PLANNER (ANTI-CLUMP + MULTI-STEP SURVIVAL) ===
  function scorePositionImmediate(bot, x, z, simOffset = 0) {
    let score = 0;
    const clampedX = Math.max(-88, Math.min(88, x));
    const clampedZ = Math.max(-88, Math.min(88, z));
    // Edge penalty so bots stay on playable town land
    const edgeDist = Math.max(Math.abs(clampedX), Math.abs(clampedZ));
    if (edgeDist > 72) score -= (edgeDist - 72) * 3.5;

    // 1. Crowding / personal-space penalty (stops bots clumping into one spot!)
    let nearbyCount = 0;
    for (let i = 0; i < bots.length; i++) {
      const o = bots[i];
      if (o === bot || !o.alive || o.inLobby !== bot.inLobby) continue;
      const d = Math.hypot(o.x - clampedX, o.z - clampedZ);
      if (d < 4.5) { score -= 24 * (1 - d / 4.5); nearbyCount++; }
      else if (d < 8.5) { score -= 9 * (1 - d / 8.5); }
    }
    if (!bot.inLobby && !player.inLobby && player.alive && !bot.isAlly) {
      const pd = Math.hypot(player.x - clampedX, player.z - clampedZ);
      if (bot.boycott && pd < 16) score -= (16 - pd) * 3.8;
      else if (pd < 3.6) score -= 14;
    }

    // 2. Active hazard projection at t + simOffset
    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      const dd = Math.hypot(clampedX - m.tx, clampedZ - m.tz);
      if (dd < 11) score -= (11 - dd) * 14;
    }
    for (let i = 0; i < lightningTelegraphs.length; i++) {
      const t = lightningTelegraphs[i];
      const dd = Math.hypot(clampedX - t.x, clampedZ - t.z);
      if (dd < 10.5) score -= (10.5 - dd) * 13;
    }
    for (let i = 0; i < disasterBombs.length; i++) {
      const db = disasterBombs[i];
      const dd = Math.hypot(clampedX - db.x, clampedZ - db.z);
      if (dd < 12) score -= (12 - dd) * 14;
    }
    for (let i = 0; i < ufos.length; i++) {
      const u = ufos[i];
      const dd = Math.hypot(clampedX - u.x, clampedZ - u.z);
      if (dd < 11) score -= (11 - dd) * 15;
    }
    if (currentDisaster && phase !== 'intermission') {
      const did = currentDisaster.id;
      if (did === 'tornado') {
        const tx = tornadoState.x + Math.sign(tornadoState.targetX - tornadoState.x) * 4.5 * simOffset;
        const tz = tornadoState.z + Math.sign(tornadoState.targetZ - tornadoState.z) * 4.5 * simOffset;
        const td = Math.hypot(clampedX - tx, clampedZ - tz);
        score += Math.min(35, td * 1.1) - (td < 14 ? (14 - td) * 8 : 0);
      } else if (did === 'blackhole') {
        const bd = Math.hypot(clampedX - bhState.x, clampedZ - bhState.z);
        score += Math.min(36, bd * 1.0) - (bd < 18 ? (18 - bd) * 7 : 0);
      } else if (did === 'zombie') {
        for (let i = 0; i < zombies.length; i++) {
          const zmb = zombies[i];
          const zd = Math.hypot(clampedX - zmb.x, clampedZ - zmb.z);
          if (zd < 16) score -= (16 - zd) * 5.2;
        }
        if (quarantineZones.length > 0) {
          const q = quarantineZones[0];
          if (clampedX > q.minX && clampedX < q.maxX && clampedZ > q.minZ && clampedZ < q.maxZ) score += 26;
        }
      } else if (['acid', 'blizzard', 'thunder'].includes(did)) {
        if (isUnderShelter(clampedX, Math.max(0.5, bot.y), clampedZ)) score += 48;
        else score -= 34;
      } else if (did === 'tsunami' || did === 'lava') {
        // Favor higher-ground structures
        for (let i = 0; i < highRoutes.length; i++) {
          const r = highRoutes[i];
          const last = r[r.length - 1];
          const hd = Math.hypot(clampedX - last.x, clampedZ - last.z);
          if (hd < 18) score += (18 - hd) * 2.1;
        }
      }
    }

    // 3. Moderate travel preference (don't teleport mentally across map unless needed)
    const moveD = Math.hypot(clampedX - bot.x, clampedZ - bot.z);
    score -= moveD * 0.22;
    return { score, nearbyCount };
  }

  function evaluateSpotRecursive(bot, x, z, depth, maxDepth, simOffset, stats) {
    stats.nodes++;
    const imm = scorePositionImmediate(bot, x, z, simOffset);
    if (depth >= maxDepth) return { total: imm.score, nearbyCount: imm.nearbyCount, childBest: 0 };

    // Recursive branching: check 3 follow-up escape/reposition vectors from this future spot
    let bestChild = -Infinity;
    const step = 9.0;
    const baseAng = bot.spreadAngle + depth * 1.15;
    for (let k = 0; k < 3; k++) {
      const a = baseAng + k * (Math.PI * 2 / 3);
      const nx = Math.max(-84, Math.min(84, x + Math.cos(a) * step));
      const nz = Math.max(-84, Math.min(84, z + Math.sin(a) * step));
      const child = evaluateSpotRecursive(bot, nx, nz, depth + 1, maxDepth, simOffset + 0.9, stats);
      if (child.total > bestChild) bestChild = child.total;
    }
    return { total: imm.score + bestChild * 0.42, nearbyCount: imm.nearbyCount, childBest: bestChild };
  }

