  function planBotTargetRecursive(bot) {
    const candidates = [];
    if (bot.inLobby) {
      // Spread out naturally across the entire Lobby Tower!
      for (let i = 0; i < 6; i++) {
        const a = bot.spreadAngle + i * (Math.PI / 3);
        const r = 4 + (i % 3) * 3.8;
        candidates.push({
          x: LOBBY_X + Math.cos(a) * r,
          z: LOBBY_Z + Math.sin(a) * r * 0.72,
          reason: 'Lobby spread'
        });
      }
    } else if (currentDisaster && phase !== 'intermission') {
      const did = currentDisaster.id;
      if (['acid', 'blizzard', 'thunder'].includes(did) && shelterPoints.length > 0) {
        // Sample up to 6 distinct shelters with personalized spread offsets (NO single-corner clumping!)
        const count = Math.min(6, shelterPoints.length);
        for (let i = 0; i < count; i++) {
          const sp = shelterPoints[(bot.shelterPref + i * 2) % shelterPoints.length];
          const offA = bot.spreadAngle + i * 1.4;
          const offR = 2.0 + (bot.spreadDist % 5.0);
          candidates.push({
            x: sp.x + Math.cos(offA) * offR,
            z: sp.z + Math.sin(offA) * offR,
            reason: `Shelter #${((bot.shelterPref + i * 2) % shelterPoints.length) + 1}`
          });
        }
      } else if (did === 'tsunami' || did === 'lava') {
        const route = highRoutes[bot.routePick % highRoutes.length] || [{ x: 0, z: 0 }];
        const wp = route[Math.min(bot.routeIdx, route.length - 1)];
        if (Math.hypot(bot.x - wp.x, bot.z - wp.z) < 3.5 && bot.routeIdx < route.length - 1) bot.routeIdx++;
        const nextWp = route[Math.min(bot.routeIdx, route.length - 1)];
        for (let i = 0; i < 4; i++) {
          const a = bot.spreadAngle + i * (Math.PI / 2);
          candidates.push({ x: nextWp.x + Math.cos(a) * 2.8, z: nextWp.z + Math.sin(a) * 2.8, reason: 'High ground' });
        }
      }
      // Always include 4 radial escape/reposition vectors
      for (let i = 0; i < 4; i++) {
        const a = bot.spreadAngle + i * (Math.PI / 2) + 0.35;
        candidates.push({
          x: Math.max(-82, Math.min(82, bot.x + Math.cos(a) * 16)),
          z: Math.max(-82, Math.min(82, bot.z + Math.sin(a) * 16)),
          reason: 'Evade / Reposition'
        });
      }
    } else {
      // Intermission / calm: wander naturally across different town landmarks!
      for (let i = 0; i < 5; i++) {
        const a = bot.spreadAngle + i * 1.25 + (Math.random() - 0.5) * 0.4;
        const r = 14 + Math.random() * 42;
        candidates.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, reason: 'Explore town' });
      }
    }

    let best = candidates[0] || { x: bot.x, z: bot.z, reason: 'Hold' };
    let bestScore = -Infinity;
    const stats = { nodes: 0 };
    const evaluated = [];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const res = evaluateSpotRecursive(bot, c.x, c.z, 0, 6, 0.15, stats);
      evaluated.push({ reason: c.reason, score: Math.round(res.total), crowd: res.nearbyCount });
      if (res.total > bestScore) {
        bestScore = res.total;
        best = c;
      }
    }
    evaluated.sort((a, b) => b.score - a.score);
    bot.lastRecPlan = {
      bestScore: Math.round(bestScore),
      depth: 6,
      nodes: stats.nodes,
      reason: best.reason,
      top3: evaluated.slice(0, 3)
    };
    return best;
  }

