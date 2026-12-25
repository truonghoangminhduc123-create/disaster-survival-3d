  function updateBots(dt) {
    bots.forEach(b => {
      if (!b.alive && !b.inLobby) {
        if (b.labelEl) b.labelEl.style.display = 'none';
        return;
      }
      b.hurtCooldown = Math.max(0, b.hurtCooldown - dt);
      b.frozenTime = Math.max(0, b.frozenTime - dt);
      b.slipTime = Math.max(0, b.slipTime - dt);
      b.trollStun = Math.max(0, b.trollStun - dt);
      b.pushCooldown = Math.max(0, b.pushCooldown - dt);
      b.interactCd = Math.max(0, (b.interactCd || 0) - dt);
      b.speechTimer = Math.max(0, b.speechTimer - dt);
      b.chatTimer -= dt;
      b.visual.iceBlock.visible = b.frozenTime > 0;

      // Trust recovery slowly if player behaves nicely
      if (phase === 'intermission' && b.playerTrust < 0) b.playerTrust += dt * 1.2;

      if (b.frozenTime > 0) { b.vx = 0; b.vz = 0; resolveEntityPhysics(b, dt, b.inLobby ? lobbyColliders : colliders); b.visual.group.position.set(b.x, b.y, b.z); return; }
      if (b.slipTime > 0 || b.trollStun > 0) {
        b.visual.group.rotation.y += dt * 14; resolveEntityPhysics(b, dt); b.visual.group.position.set(b.x, b.y, b.z); return;
      }

      // Full player-parity 5-tool loadout (1 use per round each) + real bot-vs-bot/player grudges!
      if (!b.toolsLeft) b.toolsLeft = { bat: 1, bomb: 1, freeze: 1, magnet: 1, banana: 1 };
      if (!b.grudgeMap) b.grudgeMap = {};
      b.swingAnim = Math.max(0, (b.swingAnim || 0) - dt * 4);
      b.toolCooldown = (b.toolCooldown || 4) - dt;
      // Pick up nearby medkit/shield/speed pickups EXACTLY like the player!
      if (!b.inLobby && b.alive) {
        for (let pi = pickups.length - 1; pi >= 0; pi--) {
          const pk = pickups[pi];
          if (Math.hypot(b.x - pk.x, b.z - pk.z) < 2.0 && Math.abs(b.y - pk.y) < 2.4) {
            if (pk.type === 'medkit') b.hp = Math.min(b.maxHp, b.hp + 35);
            else if (pk.type === 'shield') b.shieldTime = 7;
            else b.speedTime = 8;
            spawnBurst(pk.x, pk.y + 0.6, pk.z, pk.type === 'medkit' ? 0x10b981 : pk.type === 'shield' ? 0xf59e0b : 0x06b6d4, 8, 5, 0.25);
            scene.remove(pk.mesh); pickups.splice(pi, 1);
            pushFeed(`✨ ${b.name} grabbed a ${pk.type}!`, 'text-emerald-300');
          }
        }
      }
      const hasRivalNear = Object.values(b.grudgeMap).some(v => v >= 20);
      if (!b.inLobby && b.toolCooldown <= 0 && (b.personality.id === 'troll' || b.boycott || hasRivalNear || b.hp < 55)) {
        b.toolCooldown = (b.personality.id === 'troll' || hasRivalNear) ? (4.2 + Math.random() * 4.5) : (8.5 + Math.random() * 6);
        const candidates = bots.filter(o => o !== b && o.alive && !o.inLobby && Math.hypot(o.x - b.x, o.z - b.z) < 19);
        if (player.alive && !player.inLobby && Math.hypot(player.x - b.x, player.z - b.z) < 19) candidates.push(player);
        if (candidates.length) {
          // Prioritize the rival this bot holds the BIGGEST grudge against!
          candidates.sort((a, c) => (b.grudgeMap[c.name] || 0) - (b.grudgeMap[a.name] || 0));
          const target = ((b.grudgeMap[candidates[0].name] || 0) >= 20) ? candidates[0] : candidates[Math.floor(Math.random() * candidates.length)];
          const dist = Math.hypot(target.x - b.x, target.z - b.z);
          const dx = target.x - b.x, dz = target.z - b.z, mag = Math.max(0.5, Math.hypot(dx, dz));
          if (dist < 4.8 && b.toolsLeft.bat > 0) {
            b.toolsLeft.bat = 0; b.swingAnim = 1.0;
            target.vx = (dx / mag) * 16; target.vz = (dz / mag) * 16; target.vy = 11.5; target.trollStun = 0.55;
            spawnBurst(target.x, target.y + 1.3, target.z, 0xfbbf24, 9, 6, 0.24);
            if (target === player) showToast(`🏏 ${b.name} smacked you!`, 'text-amber-300');
            else { target.grudgeMap = target.grudgeMap || {}; target.grudgeMap[b.name] = (target.grudgeMap[b.name] || 0) + 34; pushFeed(`🏏 ${b.name} smacked ${target.name}!`, 'text-amber-300'); }
          } else if (dist >= 4.5 && dist < 18 && b.toolsLeft.freeze > 0 && Math.random() < 0.45) {
            b.toolsLeft.freeze = 0;
            const iceBall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }));
            iceBall.position.set(b.x, b.y + 1.9, b.z); scene.add(iceBall);
            projectiles.push({ type: 'ice', mesh: iceBall, vx: (dx / mag) * 19, vy: 2.2, vz: (dz / mag) * 19, life: 1.5, ownerBot: b });
          } else if (dist >= 5 && dist < 18 && b.toolsLeft.bomb > 0 && Math.random() < 0.55) {
            b.toolsLeft.bomb = 0;
            const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xef4444, emissiveIntensity: 0.5 }));
            m.position.set(b.x, b.y + 1.8, b.z); scene.add(m);
            projectiles.push({ type: 'bomb', mesh: m, vx: (dx / mag) * 14, vy: 8, vz: (dz / mag) * 14, life: 1.4, ownerBot: b });
          } else if (dist >= 4 && dist < 15 && b.toolsLeft.magnet > 0 && Math.random() < 0.4) {
            b.toolsLeft.magnet = 0;
            target.vx -= (dx / mag) * 15; target.vz -= (dz / mag) * 15; target.vy = Math.max(target.vy, 7.5);
            spawnBurst(target.x, target.y + 1.2, target.z, 0xc084fc, 8, 5, 0.25);
            if (target === player) showToast(`🧲 ${b.name} pulled you with Magnet!`, 'text-purple-300');
            else { target.grudgeMap = target.grudgeMap || {}; target.grudgeMap[b.name] = (target.grudgeMap[b.name] || 0) + 28; pushFeed(`🧲 ${b.name} magnet-pulled ${target.name}!`, 'text-purple-300'); }
          } else if (b.toolsLeft.banana > 0) {
            b.toolsLeft.banana = 0;
            const peel = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.13, 6, 12, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
            peel.rotation.x = Math.PI / 2; peel.position.set(b.x, b.y + 0.18, b.z); scene.add(peel);
            bananas.push({ mesh: peel, x: b.x, y: b.y + 0.18, z: b.z, age: 0, ownerBot: b });
          }
        }
      }

      // Autonomous expressive bot chatter
      if (b.chatTimer <= 0) {
        b.chatTimer = 6.5 + Math.random() * 8;
        if (b.boycott) botSay(b, 'boycott', 'angry', 3.2);
        else if (b.isAlly && !player.inLobby) botSay(b, 'ally', 'team', 3.0);
        else if (phase === 'active' && currentDisaster) {
          if (['acid','thunder','blizzard'].includes(currentDisaster.id) && isUnderShelter(b.x, b.y, b.z)) botSay(b, 'shelter', 'team', 2.8);
          else botSay(b, 'disaster', 'panic', 2.8);
        } else if (phase === 'survived') botSay(b, 'survived', 'team', 3.0);
      }

      b.thinkTimer -= dt;
      if (b.thinkTimer <= 0) {
        b.thinkTimer = 0.30 + Math.random() * 0.20;
        let dodging = false;
        // 1. Dodge falling meteors & lightning strikes
        for (const m of meteors) {
          const dd = Math.hypot(b.x - m.tx, b.z - m.tz);
          if (dd < 8.5) {
            b.targetX = b.x + ((b.x - m.tx) / Math.max(0.5, dd)) * 15;
            b.targetZ = b.z + ((b.z - m.tz) / Math.max(0.5, dd)) * 15;
            b.mood = 'panic'; dodging = true; break;
          }
        }
        if (!dodging) {
          for (const t of lightningTelegraphs) {
            const dd = Math.hypot(b.x - t.x, b.z - t.z);
            if (dd < 8.5) {
              b.targetX = b.x + ((b.x - t.x) / Math.max(0.5, dd)) * 14;
              b.targetZ = b.z + ((b.z - t.z) / Math.max(0.5, dd)) * 14;
              b.mood = 'panic'; dodging = true; break;
            }
          }
        }
        // Dodge falling disaster bombs!
        if (!dodging) {
          for (const db of disasterBombs) {
            const dd = Math.hypot(b.x - db.x, b.z - db.z);
            if (dd < 9.5) {
              b.targetX = b.x + ((b.x - db.x) / Math.max(0.5, dd)) * 15;
              b.targetZ = b.z + ((b.z - db.z) / Math.max(0.5, dd)) * 15;
              b.mood = 'panic'; dodging = true; break;
            }
          }
        }
        // Flee approaching zombies & dash to Quarantine Zone!
        if (!dodging && currentDisaster && currentDisaster.id === 'zombie' && zombies.length > 0) {
          let nearZ = null, bestZD = 15;
          for (const z of zombies) {
            const dd = Math.hypot(b.x - z.x, b.z - z.z);
            if (dd < bestZD) { bestZD = dd; nearZ = z; }
          }
          if (nearZ) {
            if (quarantineZones.length > 0 && Math.random() < 0.55) {
              const q = quarantineZones[0];
              b.targetX = (q.minX + q.maxX) / 2; b.targetZ = (q.minZ + q.maxZ) / 2;
            } else {
              b.targetX = b.x + ((b.x - nearZ.x) / Math.max(0.5, bestZD)) * 18;
              b.targetZ = b.z + ((b.z - nearZ.z) / Math.max(0.5, bestZD)) * 18;
            }
            b.mood = 'panic'; dodging = true;
          }
        }
        // Evade UFO abduction beams!
        if (!dodging && ufos.length > 0) {
          for (const u of ufos) {
            const dd = Math.hypot(b.x - u.x, b.z - u.z);
            if (dd < 9.5) {
              b.targetX = b.x + ((b.x - u.x) / Math.max(0.5, dd)) * 16;
              b.targetZ = b.z + ((b.z - u.z) / Math.max(0.5, dd)) * 16;
              b.mood = 'panic'; dodging = true; break;
            }
          }
        }

        // 2. 10x GOAP Utility Goal Selection + Roof Integrity + Recursive Lookahead
        const activeGoal = selectBotGOAPGoal(b);
        if (!dodging && activeGoal === 'SCAVENGE_PICKUP' && pickups.length > 0 && !b.inLobby) {
          let bestPk = pickups[0], bestPd = Infinity;
          for (let pi = 0; pi < pickups.length; pi++) {
            const pd = Math.hypot(pickups[pi].x - b.x, pickups[pi].z - b.z);
            if (pd < bestPd) { bestPd = pd; bestPk = pickups[pi]; }
          }
          if (bestPk && bestPd < 34) { b.targetX = bestPk.x; b.targetZ = bestPk.z; b.mood = 'happy'; dodging = true; }
        }
        if (!dodging && activeGoal === 'SEEK_SHELTER' && shelterPoints.length > 0) {
          // Pick the shelter with the BEST COMBINED (Roof Integrity - Crowding - Distance - Hazard)!
          let bestSp = null, bestS = -Infinity;
          for (let si = 0; si < shelterPoints.length; si++) {
            const sp = shelterPoints[si];
            const integ = evaluateShelterIntegrity(sp, b);
            const thr = predictHazardThreat(b, sp.x, Math.max(0.5, b.y), sp.z, 0.9);
            const dist = Math.hypot(sp.x - b.x, sp.z - b.z);
            const sc = integ * 95 - thr * 0.65 - dist * 0.42;
            if (sc > bestS) { bestS = sc; bestSp = sp; b.lastShelterInteg = Math.round(integ * 100); }
          }
          if (bestSp) {
            const offA = b.spreadAngle;
            b.targetX = bestSp.x + Math.cos(offA) * (1.8 + (b.spreadDist % 4.0));
            b.targetZ = bestSp.z + Math.sin(offA) * (1.8 + (b.spreadDist % 4.0));
            b.mood = isUnderShelter(b.x, b.y, b.z) ? 'happy' : 'panic';
            dodging = true;
          }
        }
        if (!dodging && activeGoal === 'SOCIAL_DISTANCE' && typeof infectedSet !== 'undefined' && infectedSet.size > 0) {
          // Actively maximize distance from ALL infected players/bots!
          let awayX = 0, awayZ = 0;
          [player, ...bots].forEach(e => {
            if (!e || e === b || !e.alive || e.inLobby || !infectedSet.has(e.name)) return;
            const dx = b.x - e.x, dz = b.z - e.z, d = Math.max(0.5, Math.hypot(dx, dz));
            awayX += (dx / d) * (20 / d); awayZ += (dz / d) * (20 / d);
          });
          const m = Math.max(0.1, Math.hypot(awayX, awayZ));
          b.targetX = Math.max(-80, Math.min(80, b.x + (awayX / m) * 20));
          b.targetZ = Math.max(-80, Math.min(80, b.z + (awayZ / m) * 20));
          b.mood = 'panic'; dodging = true;
        }
        // Fallback to Recursive Lookahead planner
        if (!dodging) {
          if (b.boycott && !player.inLobby && player.alive && Math.hypot(player.x - b.x, player.z - b.z) < 18) {
            const ax = b.x - player.x, az = b.z - player.z, mag = Math.max(0.5, Math.hypot(ax, az));
            b.targetX = Math.max(-78, Math.min(78, b.x + (ax / mag) * 18));
            b.targetZ = Math.max(-78, Math.min(78, b.z + (az / mag) * 18));
            b.mood = 'angry';
          } else if (!currentDisaster && b.isAlly && !player.inLobby && player.alive && Math.hypot(player.x - b.x, player.z - b.z) > 8.5) {
            // Friendly ally keeps comfortable spacing (never hugs/clumps on player!)
            b.targetX = player.x + Math.cos(b.spreadAngle) * 7.5;
            b.targetZ = player.z + Math.sin(b.spreadAngle) * 7.5;
            b.mood = 'team';
          } else {
            const plan = planBotTargetRecursive(b);
            b.targetX = plan.x;
            b.targetZ = plan.z;
            if (currentDisaster && phase !== 'intermission') {
              b.mood = (['acid', 'thunder', 'blizzard'].includes(currentDisaster.id) && isUnderShelter(b.x, b.y, b.z))
                ? (b.boycott ? 'angry' : 'happy')
                : 'panic';
            } else {
              b.routeIdx = 0;
              b.mood = b.boycott ? 'angry' : 'happy';
            }
          }
        }
      }

      // Elevator call panels are only usable from the landing. Never redirect a cabin with riders aboard.
      const elevatorOccupiedByOther = (el, caller) => [player, ...bots].some(ent => ent && ent !== caller && ent.alive && !ent.inLobby &&
        Math.abs(ent.x - el.x) < el.w / 2 - 0.12 && Math.abs(ent.z - el.z) < el.d / 2 - 0.12 && Math.abs(ent.y - el.y) < 1.35);
      const botAtElevatorLanding = (el, bot) => {
        const panelX = el.x, panelZ = el.z + el.d / 2 + 0.85;
        const floorY = 0.28 + Math.round((bot.y - 0.28) / el.fh) * el.fh;
        return Math.hypot(bot.x - panelX, bot.z - panelZ) <= 2.8 && Math.abs(bot.y - floorY) <= 1.35;
      };
      // === BOT MAP INTERACTION (Doors, Quarantine Sealing & Elevators) ===
      if (!b.inLobby && b.alive && b.interactCd <= 0) {
        // 1. Open closed hinged doors when approaching them
        for (let di = 0; di < doors.length; di++) {
          const d = doors[di];
          if (!d.open && Math.hypot(b.x - d.x, b.z - d.z) < 4.8 && Math.abs(b.y - d.y) < 3.5) {
            d.open = true;
            d.targetAngle = -Math.PI * 0.56;
            d.col.disabled = true;
            b.interactAnim = 0.38;
            b.interactCd = 1.6;
            break;
          }
        }
        // 2. Seal Quarantine Zone door when inside during Zombie Virus
        if (currentDisaster && currentDisaster.id === 'zombie' && zombies.length > 0) {
          for (let qi = 0; qi < quarantineZones.length; qi++) {
            const q = quarantineZones[qi];
            const insideQ = b.x > q.minX + 1 && b.x < q.maxX - 1 && b.z > q.minZ + 1 && b.z < q.maxZ - 1;
            if (insideQ && q.door && q.door.open) {
              const zNear = zombies.some(z => Math.hypot(z.x - b.x, z.z - b.z) < 18);
              if (zNear) {
                q.door.open = false;
                q.door.targetAngle = 0;
                q.door.col.disabled = false;
                b.interactCd = 2.0;
                pushFeed(`🚪 ${b.name} sealed the Quarantine Door!`, 'text-emerald-300');
                break;
              }
            }
          }
        }
        // 3. SMART FLOOD/TSUNAMI/LAVA EVACUATION + FULL ELEVATOR CALL & RIDE AI!
        const riseDisasters = ['flashflood', 'flood', 'tsunami', 'lava', 'avalanche'];
        const isRiseHazard = Boolean(currentDisaster && riseDisasters.includes(currentDisaster.id));
        const highDanger = Boolean(currentDisaster && (isRiseHazard || ['acid', 'blizzard', 'zombie', 'superstorm'].includes(currentDisaster.id)));

        // If a rising hazard hits and bot is LOW, actively seek & pathfind across the map to the nearest ELEVATOR!
        if (!b.inLobby && isRiseHazard && elevators.length > 0) {
          let bestEl = null, bestElScore = Infinity;
          for (let ei = 0; ei < elevators.length; ei++) {
            const el = elevators[ei];
            if (el.broken) continue;
            const distEl = Math.hypot(b.x - el.x, b.z - el.z);
            const scoreEl = distEl - el.floors * 2.4; // Prefer taller towers like Robloxia HQ!
            if (scoreEl < bestElScore) { bestElScore = scoreEl; bestEl = el; }
          }
          if (bestEl && b.y < bestEl.floors * bestEl.fh - 2.0) {
            const inBestCab = Math.abs(b.x - bestEl.x) < bestEl.w / 2 - 0.15 && Math.abs(b.z - bestEl.z) < bestEl.d / 2 - 0.15 && Math.abs(b.y - bestEl.y) < 2.0;
            const elMoving = Math.abs((0.28 + bestEl.targetFloor * bestEl.fh) - bestEl.y) > 0.25;
            const botFloor = Math.max(0, Math.min(bestEl.floors, Math.round(b.y / bestEl.fh)));
            if (inBestCab) {
              // Inside cabin: stay centered & immediately send elevator straight to TOP safe floor!
              b.targetX = bestEl.x; b.targetZ = bestEl.z;
              b.mood = 'panic';
              if (bestEl.targetFloor < bestEl.floors && !elMoving) {
                bestEl.targetFloor = bestEl.floors;
                bestEl.doorOpen = false;
                b.interactAnim = 0.35;
                b.interactCd = 1.6;
              }
            } else {
              const distFront = Math.hypot(b.x - bestEl.x, b.z - (bestEl.z + bestEl.d / 2 + 1.8));
              if (distFront < 5.5) {
                if (!elMoving && bestEl.doorOpen && Math.abs(bestEl.y - b.y) < 2.2) {
                  // Doors open on our floor — step right inside!
                  if (b.elevatorBoarding !== bestEl) { b.path = []; b.pathIdx = 0; b.pathCd = 0; }
                  b.targetX = bestEl.x; b.targetZ = bestEl.z;
                  b.elevatorBoarding = bestEl;
                } else {
                  // Cabin is on another floor — PUSH THE CALL BUTTON & wait by doorway!
                  b.targetX = bestEl.x; b.targetZ = bestEl.z + bestEl.d / 2 + 1.9;
                  if (Math.abs(bestEl.targetFloor - botFloor) > 0 && b.interactCd <= 0 && botAtElevatorLanding(bestEl, b) && !elevatorOccupiedByOther(bestEl, b)) {
                    bestEl.targetFloor = botFloor;
                    bestEl.doorOpen = false;
                    b.interactAnim = 0.35;
                    b.interactCd = 2.0;
                  }
                }
              } else {
                // Pathfind straight to the elevator front doorway!
                b.targetX = bestEl.x; b.targetZ = bestEl.z + bestEl.d / 2 + 2.1;
                b.mood = 'panic';
              }
            }
          }
        }

        // General elevator usage for all other disasters / casual exploration
        for (let ei = 0; ei < elevators.length; ei++) {
          const el = elevators[ei];
          if (el.broken) continue;
          const inCab = Math.abs(b.x - el.x) < el.w / 2 - 0.15 && Math.abs(b.z - el.z) < el.d / 2 - 0.15 && Math.abs(b.y - el.y) < 1.8;
          const moving = Math.abs((0.28 + el.targetFloor * el.fh) - el.y) > 0.25;
          if (inCab) {
            b.elevatorBoarding = null;
            // Once the cabin reaches this bot's assigned destination, walk out through the open front doors.
            if (b.elevatorExiting === el || (b.elevatorRideTargetFloor != null && !moving && el.currentFloor === b.elevatorRideTargetFloor && el.doorOpen)) {
              b.elevatorExiting = el;
              b.targetX = el.x;
              b.targetZ = el.z + el.d / 2 + 2.8;
              if (Math.hypot(b.x - el.x, b.z - (el.z + el.d / 2 + 2.8)) < 1.8) {
                b.elevatorExiting = null;
                b.elevatorRideTargetFloor = null;
                b.elevatorQueueRegistered = null;
                b.elevatorCooldown = 2.8;
                b.path = []; b.pathIdx = 0; b.pathCd = 0;
              }
              break;
            }
            b.targetX = el.x; b.targetZ = el.z;
            // Register each newly boarded bot once. Every new arrival extends a short boarding window,
            // allowing nearby bots to enter before the cabin departs.
            if (el.doorOpen && !moving && b.elevatorQueueRegistered !== el) {
              b.elevatorQueueRegistered = el;
              el.botBoardingUntil = Math.max(el.botBoardingUntil || 0, performance.now() + 1800);
            }
            if (!moving && el.doorOpen && b.interactCd <= 0 && performance.now() >= (el.botBoardingUntil || 0)) {
              if (highDanger || (b.personality && (b.personality.id === 'parkour' || b.personality.id === 'coward'))) {
                const wantFloor = isRiseHazard
                  ? el.floors
                  : (el.currentFloor < el.floors ? el.currentFloor + 1 : 0);
                if (wantFloor !== el.currentFloor) {
                  // All riders share the same destination and leave together at the next landing.
                  [player, ...bots].forEach(rider => {
                    if (!rider || rider.inLobby || !rider.alive) return;
                    const inside = Math.abs(rider.x - el.x) < el.w / 2 - 0.15 && Math.abs(rider.z - el.z) < el.d / 2 - 0.15 && Math.abs(rider.y - el.y) < 2.0;
                    if (inside && rider !== player) rider.elevatorRideTargetFloor = wantFloor;
                  });
                  b.elevatorRideTargetFloor = wantFloor;
                  el.targetFloor = wantFloor;
                  el.doorOpen = false;
                  b.interactAnim = 0.35;
                  b.interactCd = 2.4;
                }
              }
            }
            break;
          } else if (!isRiseHazard && !moving && botAtElevatorLanding(el, b) && (b.elevatorCooldown || 0) <= 0) {
            // Use the elevator for high-risk evacuation and parkour exploration.
            const wantRide = highDanger || (b.personality && ['parkour', 'coward'].includes(b.personality.id));
            if (wantRide) {
              const botFloor = Math.max(0, Math.min(el.floors, Math.round((b.y - 0.28) / el.fh)));
              if (el.currentFloor !== botFloor) {
                if (!elevatorOccupiedByOther(el, b)) {
                  el.targetFloor = botFloor;
                  el.doorOpen = false;
                  b.interactCd = 1.0;
                }
              } else {
                // The cabin is at our floor: open the doors and board.
                el.doorOpen = true;
                if (b.elevatorBoarding !== el) { b.path = []; b.pathIdx = 0; b.pathCd = 0; }
                b.targetX = el.x;
                b.targetZ = el.z;
                b.elevatorBoarding = el;
              }
            }
          }
        }
      }

      // Real A* Pathfinding: recompute path when goal shifts, path finishes, or cooldown expires
      b.pathCd = Math.max(0, (b.pathCd || 0) - dt);
      const goalMoved = Math.hypot(b.targetX - (b.lastGoalX || 0), b.targetZ - (b.lastGoalZ || 0)) > 5.0;
      const needPath = !b.path || b.path.length === 0 || b.pathIdx >= b.path.length || (goalMoved && b.pathCd <= 0);
      if (needPath && b.pathCd <= 0) {
        window.__curAStarBot = b;
        b.path = findPathAStar(b.x, b.y, b.z, b.targetX, b.targetZ, b.inLobby);
        window.__curAStarBot = null;
        b.pathIdx = 0;
        b.lastGoalX = b.targetX; b.lastGoalZ = b.targetZ;
        b.pathCd = b.inLobby ? 1.0 : 0.50 + Math.random() * 0.25;
      }
      // Proactive door opening even when not strictly on a door waypoint
      if (!b.inLobby && b.alive) {
        for (let di = 0; di < doors.length; di++) {
          const dr = doors[di];
          if (!dr.open && Math.hypot(b.x - dr.x, b.z - dr.z) < 5.2 && Math.abs(b.y - dr.y) < 3.4) {
            dr.open = true; dr.targetAngle = -Math.PI * 0.56; dr.col.disabled = true; break;
          }
        }
      }

      // Follow current A* waypoint (with smooth LOS lookahead skipping!)
      let wpX = b.targetX, wpZ = b.targetZ;
      if (b.path && b.pathIdx < b.path.length) {
        const activeColsNow = b.inLobby ? lobbyColliders : colliders;
        // Skip ahead to next waypoint if line of sight is completely wall-free
        while (b.pathIdx < b.path.length - 1) {
          const nextWp = b.path[b.pathIdx + 1];
          if (Math.hypot(nextWp.x - b.x, nextWp.z - b.z) < 12.0 && !lineBlockedByWall(b.x, b.z, nextWp.x, nextWp.z, b.y, activeColsNow, 0.55)) {
            b.pathIdx++;
          } else break;
        }
        const wp = b.path[b.pathIdx];
        if (wp.door && !wp.door.open && Math.hypot(b.x - wp.door.x, b.z - wp.door.z) < 5.2) {
          wp.door.open = true;
          wp.door.targetAngle = -Math.PI * 0.56;
          wp.door.col.disabled = true;
        }
        if (Math.hypot(b.x - wp.x, b.z - wp.z) < 2.6 && b.pathIdx < b.path.length - 1) b.pathIdx++;
        wpX = b.path[b.pathIdx].x;
        wpZ = b.path[b.pathIdx].z;
      }

      const dx = wpX - b.x, dz = wpZ - b.z, dist = Math.hypot(dx, dz);
      // Real stamina system (exact parity with player sprinting!)
      const wantsSprint = (b.mood === 'panic' || b.hp < 45) && !b.inLobby;
      if (wantsSprint && (b.stamina || 0) > 10) {
        b.stamina = Math.max(0, (b.stamina ?? 100) - dt * 16);
      } else {
        b.stamina = Math.min(100, (b.stamina ?? 100) + dt * 14);
      }
      const sprintMult = (wantsSprint && b.stamina > 8) ? 1.24 : 1.0;
      const speedMult = (b.speedTime || 0) > 0 ? 1.32 : 1.0;
      const speed = (b.inLobby ? 5.2 : 8.4) * sprintMult * speedMult * (b.personality ? b.personality.speedMult : 1.0);
      if (dist > 0.9) {
        let dirX = dx / dist, dirZ = dz / dist;
        // Reactive sidestep away from overhead falling debris blocks!
        if (!b.inLobby && destructibles.length > 0) {
          for (let fi = 0; fi < destructibles.length; fi++) {
            const fd = destructibles[fi];
            if (!fd.fallen || (fd.vy || 0) >= -3.5) continue;
            const mp = fd.mesh.position;
            if (mp.y > b.y + 1.5 && mp.y < b.y + 22) {
              const fdx = b.x - mp.x, fdz = b.z - mp.z;
              const fdist = Math.hypot(fdx, fdz);
              if (fdist < Math.max(3.8, (fd.w || 2) * 0.65)) {
                const fm = Math.max(0.2, fdist);
                dirX += (fdx / fm) * 1.45;
                dirZ += (fdz / fm) * 1.45;
                const nm = Math.max(0.1, Math.hypot(dirX, dirZ));
                dirX /= nm; dirZ /= nm;
                b.mood = 'panic';
                break;
              }
            }
          }
        }
        // Multi-stage smart stuck detection & immediate A* blacklist replan!
        b.stuckTimer = (b.stuckTimer || 0) + dt;
        if (b.stuckTimer > 0.32) {
          const movedDist = Math.hypot(b.x - (b.lastStuckX || b.x), b.z - (b.lastStuckZ || b.z));
          if (movedDist < 0.55 && dist > 2.2) {
            b.stuckCount = (b.stuckCount || 0) + 1;
            const side = (b.lastTurnSign || ((b.stuckCount % 2 === 0) ? 1 : -1));
            b.lastTurnSign = side;
            // Blacklist the blocked 4m cell right in front of the bot for 4 seconds
            if (!b.badCells) b.badCells = new Map();
            const bx = Math.round((b.x + dirX * 2.5) / ASTAR_CELL);
            const bz = Math.round((b.z + dirZ * 2.5) / ASTAR_CELL);
            b.badCells.set((bx + 64) * 256 + (bz + 64), performance.now() + 4000);
            // Force IMMEDIATE A* replan around the obstacle instead of walking into old waypoint
            b.path = []; b.pathIdx = 0; b.pathCd = 0;
            if (b.stuckCount >= 2) {
              b.targetX = Math.max(-88, Math.min(88, b.x - dirZ * side * 16));
              b.targetZ = Math.max(-88, Math.min(88, b.z + dirX * side * 16));
              if (b.grounded && !pointHitsWall(b.x + dirX * 1.4, b.z + dirZ * 1.4, b.y + 1.8, b.inLobby ? lobbyColliders : colliders, 0.5)) {
                b.vy = 13.5; b.grounded = false;
              }
            }
          } else {
            b.stuckCount = 0;
          }
          b.lastStuckX = b.x; b.lastStuckZ = b.z;
          b.stuckTimer = 0;
        }
        // Smart Acid/Blizzard roof-melt check: flee immediately if shelter above broke!
        if (currentDisaster && ['acid', 'blizzard', 'thunder'].includes(currentDisaster.id) && !isUnderShelter(b.x, b.y, b.z) && shelterPoints.length) {
          b.mood = 'panic';
        }
        // 9-Ray Context Steering (glides smoothly around walls, doorways & building corners!)
        const lift = b.elevatorBoarding;
        const exitLift = b.elevatorExiting;
        const activeBoardingLift = Boolean(lift && !lift.broken && lift.doorOpen && Math.abs((0.28 + lift.targetFloor * lift.fh) - lift.y) <= 0.25);
        const activeExitLift = Boolean(exitLift && !exitLift.broken && exitLift.doorOpen && Math.abs((0.28 + exitLift.targetFloor * exitLift.fh) - exitLift.y) <= 0.25);
        if (lift && (!activeBoardingLift || Math.abs(b.x - lift.x) < lift.w / 2 - 0.15 && Math.abs(b.z - lift.z) < lift.d / 2 - 0.15 && Math.abs(b.y - lift.y) < 1.8)) b.elevatorBoarding = null;
        const steer = (activeBoardingLift || activeExitLift) ? { x: dirX, z: dirZ } : computeSmartWallAvoidance(b, dirX, dirZ);
        dirX = steer.x; dirZ = steer.z;
        // Boids personal-space separation force so bots fan out like real players!
        let sepX = 0, sepZ = 0;
        for (let oi = 0; oi < bots.length; oi++) {
          const o = bots[oi];
          if (o === b || !o.alive || o.inLobby !== b.inLobby || Math.abs(o.y - b.y) > 2.6 || (b.elevatorBoarding && o.elevatorBoarding === b.elevatorBoarding)) continue;
          const sdx = b.x - o.x, sdz = b.z - o.z;
          const sd = Math.hypot(sdx, sdz);
          if (sd > 0.05 && sd < 4.6) {
            const w = (1 - sd / 4.6) * (sd < 2.3 ? 1.45 : 0.72);
            sepX += (sdx / sd) * w;
            sepZ += (sdz / sd) * w;
          }
        }
        const combX = dirX + sepX * 0.82, combZ = dirZ + sepZ * 0.82;
        const combM = Math.max(0.1, Math.hypot(combX, combZ));
        dirX = combX / combM; dirZ = combZ / combM;

        // Smooth human-like acceleration & yaw rotation (no instant snapping!)
        const accel = Math.min(1, dt * 8.5);
        b.vx += (dirX * speed - b.vx) * accel;
        b.vz += (dirZ * speed - b.vz) * accel;
        const desiredYaw = Math.atan2(b.vx, b.vz);
        let dYaw = desiredYaw - b.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        b.yaw += dYaw * Math.min(1, dt * 10);
        b.walkPhase += dt * (Math.hypot(b.vx, b.vz) * 1.28);

        // Human-like casual jumping/hopping (Roblox player feel)
        b.hopTimer = (b.hopTimer || 3.5) - dt;
        const casualHop = b.hopTimer <= 0 && b.grounded;
        if (casualHop) b.hopTimer = b.mood === 'panic' ? (1.4 + Math.random() * 2.2) : (3.2 + Math.random() * 5.8);
        if (b.grounded && !activeBoardingLift && (hasObstacleAhead(b, dirX, dirZ) || casualHop || (b.personality.id === 'parkour' && Math.random() < 0.03) || ((currentDisaster && (currentDisaster.id === 'tsunami' || currentDisaster.id === 'lava')) && Math.random() < 0.06))) {
          b.vy = 13.8; b.grounded = false;
        }
      } else {
        b.vx *= Math.pow(0.12, dt * 6);
        b.vz *= Math.pow(0.12, dt * 6);
        // Natural idle glances while waiting/sheltering
        b.glanceTimer = (b.glanceTimer || 2.5) - dt;
        if (b.glanceTimer <= 0) {
          b.glanceTimer = 1.6 + Math.random() * 3.8;
          b.glanceYaw = (Math.random() - 0.5) * 1.8;
        }
        b.yaw += (b.glanceYaw || 0) * dt * 0.65;
      }

      resolveEntityPhysics(b, dt, b.inLobby ? lobbyColliders : colliders);
      if (!b.inLobby && b.y < -14) {
        b.alive = false; b.inLobby = true;
        b.x = LOBBY_X + (Math.random() - 0.5) * 14; b.y = LOBBY_Y + 0.6; b.z = LOBBY_Z + (Math.random() - 0.5) * 10;
        b.vx = b.vy = b.vz = 0;
        pushFeed(`🌊 ${b.name} fell into the ocean!`, 'text-sky-300');
      }
      b.shieldTime = Math.max(0, (b.shieldTime || 0) - dt);
      b.speedTime = Math.max(0, (b.speedTime || 0) - dt);
      // Full Gesture Parity: Lobby wave/cheer, shelter duck/brace & swimming buoyancy in floods!
      if (b.inLobby && !b.emote && Math.random() < dt * 0.35 && Math.hypot(b.vx, b.vz) < 1.2) {
        b.emote = Math.random() < 0.55 ? 'wave' : 'cheer';
        b.emoteTimer = 1.6 + Math.random() * 1.4;
      }
      b.crouching = Boolean(!b.inLobby && b.grounded && currentDisaster && ['hail', 'thunder', 'tornado', 'meteor', 'volcano', 'laser'].includes(currentDisaster.id) && isUnderShelter(b.x, b.y, b.z) && Math.hypot(b.vx, b.vz) < 2.2);
      // Swimming upward kick so bots stay afloat in flood/tsunami/flashflood instead of drowning helplessly!
      if (!b.inLobby && typeof waterMesh !== 'undefined' && waterMesh.visible && waterLevel > b.y + 0.3) {
        b.vy = Math.max(b.vy, 5.2 + Math.sin(performance.now() * 0.006 + (b.routePick || 0)) * 1.6);
      }
      animateCharacter(b, dt, Math.hypot(b.vx, b.vz), (b.swingAnim || 0) > 0.05);

      // Clean realistic nameplate: plain username only (identical to real online players)
      if (b.nameEl) {
        b.nameEl.textContent = b.name;
        b.nameEl.className = 'bot-nameplate';
      }
    });
  }

  const projVec = new THREE.Vector3();
  const elInteractPrompt = document.getElementById('interact-prompt');
  const elInteractIcon = document.getElementById('interact-icon');
  const elInteractText = document.getElementById('interact-text');
  const elBtnInteractMain = document.getElementById('btn-interact-main');
  const elElevPanel = document.getElementById('elevator-panel');
  const elElevDisplay = document.getElementById('elev-floor-display');
  const elElevButtons = document.getElementById('elev-buttons');
  const elBtnElevDoor = document.getElementById('btn-elev-door');
  let nearbyDoor = null;
  let nearbyElevator = null;
  let lastPanelElev = null;

  function triggerDoor(door) {
    if (!door) return;
    door.open = !door.open;
    door.targetAngle = door.open ? -Math.PI * 0.56 : 0;
    door.col.disabled = door.open;
    showToast(door.open ? `🚪 Opened ${door.label}` : `🚪 Closed ${door.label}`, 'text-amber-200');
  }

