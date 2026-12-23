  function updateBots(dt) {
    // Spread expensive A* rebuilds across frames to prevent synchronized CPU spikes.
    let pathJobsThisFrame = 0;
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

      if (phase === 'intermission' && b.playerTrust < 0) b.playerTrust += dt * 1.2;

      if (b.frozenTime > 0) { b.vx = 0; b.vz = 0; resolveEntityPhysics(b, dt, b.inLobby ? lobbyColliders : colliders); b.visual.group.position.set(b.x, b.y, b.z); return; }
      if (b.slipTime > 0 || b.trollStun > 0) {
        b.visual.group.rotation.y += dt * 14; resolveEntityPhysics(b, dt); b.visual.group.position.set(b.x, b.y, b.z); return;
      }

      if (!b.toolsLeft) b.toolsLeft = { bat: 1, bomb: 1, freeze: 1, magnet: 1, banana: 1 };
      if (!b.grudgeMap) b.grudgeMap = {};
      b.swingAnim = Math.max(0, (b.swingAnim || 0) - dt * 4);
      b.toolCooldown = (b.toolCooldown || 4) - dt;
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
        b.toolCooldown = (b.personality.id === 'troll' || hasRivalNear) ? (4.2 + trueRandom() * 4.5) : (8.5 + trueRandom() * 6);
        const candidates = bots.filter(o => o !== b && o.alive && !o.inLobby && Math.hypot(o.x - b.x, o.z - b.z) < 19);
        if (player.alive && !player.inLobby && Math.hypot(player.x - b.x, player.z - b.z) < 19) candidates.push(player);
        if (candidates.length) {
          candidates.sort((a, c) => (b.grudgeMap[c.name] || 0) - (b.grudgeMap[a.name] || 0));
          const target = ((b.grudgeMap[candidates[0].name] || 0) >= 20) ? candidates[0] : candidates[Math.floor(trueRandom() * candidates.length)];
          const dist = Math.hypot(target.x - b.x, target.z - b.z);
          const dx = target.x - b.x, dz = target.z - b.z, mag = Math.max(0.5, Math.hypot(dx, dz));
          if (dist < 4.8 && b.toolsLeft.bat > 0) {
            b.toolsLeft.bat = 0; b.swingAnim = 1.0;
            target.vx = (dx / mag) * 16; target.vz = (dz / mag) * 16; target.vy = 11.5; target.trollStun = 0.55;
            spawnBurst(target.x, target.y + 1.3, target.z, 0xfbbf24, 9, 6, 0.24);
            if (target === player) showToast(`🏏 ${b.name} smacked you!`, 'text-amber-300');
            else { target.grudgeMap = target.grudgeMap || {}; target.grudgeMap[b.name] = (target.grudgeMap[b.name] || 0) + 34; pushFeed(`🏏 ${b.name} smacked ${target.name}!`, 'text-amber-300'); }
          } else if (dist >= 4.5 && dist < 18 && b.toolsLeft.freeze > 0 && trueRandom() < 0.45) {
            b.toolsLeft.freeze = 0;
            const iceBall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }));
            iceBall.position.set(b.x, b.y + 1.9, b.z); scene.add(iceBall);
            projectiles.push({ type: 'ice', mesh: iceBall, vx: (dx / mag) * 19, vy: 2.2, vz: (dz / mag) * 19, life: 1.5, ownerBot: b });
          } else if (dist >= 5 && dist < 18 && b.toolsLeft.bomb > 0 && trueRandom() < 0.55) {
            b.toolsLeft.bomb = 0;
            const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xef4444, emissiveIntensity: 0.5 }));
            m.position.set(b.x, b.y + 1.8, b.z); scene.add(m);
            projectiles.push({ type: 'bomb', mesh: m, vx: (dx / mag) * 14, vy: 8, vz: (dz / mag) * 14, life: 1.4, ownerBot: b });
          } else if (dist >= 4 && dist < 15 && b.toolsLeft.magnet > 0 && trueRandom() < 0.4) {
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

      if (b.chatTimer <= 0) {
        b.chatTimer = 6.5 + trueRandom() * 8;
        if (b.boycott) botSay(b, 'boycott', 'angry', 3.2);
        else if (b.isAlly && !player.inLobby) botSay(b, 'ally', 'team', 3.0);
        else if (phase === 'active' && currentDisaster) {
          if (['acid','thunder','blizzard'].includes(currentDisaster.id) && isUnderShelter(b.x, b.y, b.z)) botSay(b, 'shelter', 'team', 2.8);
          else botSay(b, 'disaster', 'panic', 2.8);
        } else if (phase === 'survived') botSay(b, 'survived', 'team', 3.0);
      }

      b.thinkTimer -= dt;
      b.planRefreshTimer = Math.max(0, (b.planRefreshTimer || 0) - dt);
      if (b.thinkTimer <= 0) {
        // Tactical hazard scans remain frequent; the expensive recursive
        // long-horizon planner is cached separately and refreshed once per second.
        b.thinkTimer = 0.095 + trueRandom() * 0.115;
        let dodging = false;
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
        if (!dodging && currentDisaster && currentDisaster.id === 'zombie' && zombies.length > 0) {
          let nearZ = null, bestZD = 15;
          for (const z of zombies) {
            const dd = Math.hypot(b.x - z.x, b.z - z.z);
            if (dd < bestZD) { bestZD = dd; nearZ = z; }
          }
          if (nearZ) {
            if (quarantineZones.length > 0 && trueRandom() < 0.55) {
              const q = quarantineZones[0];
              b.targetX = (q.minX + q.maxX) / 2; b.targetZ = (q.minZ + q.maxZ) / 2;
            } else {
              b.targetX = b.x + ((b.x - nearZ.x) / Math.max(0.5, bestZD)) * 18;
              b.targetZ = b.z + ((b.z - nearZ.z) / Math.max(0.5, bestZD)) * 18;
            }
            b.mood = 'panic'; dodging = true;
          }
        }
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
        if (!dodging) {
          if (b.boycott && !player.inLobby && player.alive && Math.hypot(player.x - b.x, player.z - b.z) < 18) {
            const ax = b.x - player.x, az = b.z - player.z, mag = Math.max(0.5, Math.hypot(ax, az));
            b.targetX = Math.max(-78, Math.min(78, b.x + (ax / mag) * 18));
            b.targetZ = Math.max(-78, Math.min(78, b.z + (az / mag) * 18));
            b.mood = 'angry';
          } else if (!currentDisaster && b.isAlly && !player.inLobby && player.alive && Math.hypot(player.x - b.x, player.z - b.z) > 8.5) {
            b.targetX = player.x + Math.cos(b.spreadAngle) * 7.5;
            b.targetZ = player.z + Math.sin(b.spreadAngle) * 7.5;
            b.mood = 'team';
          } else {
            if (!b.cachedStrategicPlan || b.planRefreshTimer <= 0) {
              b.cachedStrategicPlan = planBotTargetRecursive(b);
              b.planRefreshTimer = 1.0;
            }
            const plan = b.cachedStrategicPlan;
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

      if (!b.inLobby && b.alive && b.interactCd <= 0) {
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
        const riseDisasters = ['flashflood', 'flood', 'tsunami', 'lava', 'avalanche'];
        const isRiseHazard = Boolean(currentDisaster && riseDisasters.includes(currentDisaster.id));
        const highDanger = Boolean(currentDisaster && (isRiseHazard || ['acid', 'blizzard', 'zombie', 'superstorm'].includes(currentDisaster.id)));

        if (!b.inLobby && isRiseHazard && elevators.length > 0) {
          let bestEl = null, bestElScore = Infinity;
          for (let ei = 0; ei < elevators.length; ei++) {
            const el = elevators[ei];
            const distEl = Math.hypot(b.x - el.x, b.z - el.z);
            const scoreEl = distEl - el.floors * 2.4;
            if (scoreEl < bestElScore) { bestElScore = scoreEl; bestEl = el; }
          }
          if (bestEl && b.y < bestEl.floors * bestEl.fh - 2.0) {
            const inBestCab = Math.abs(b.x - bestEl.x) < bestEl.w / 2 - 0.15 && Math.abs(b.z - bestEl.z) < bestEl.d / 2 - 0.15 && Math.abs(b.y - bestEl.y) < 2.0;
            const elMoving = Math.abs((0.28 + bestEl.targetFloor * bestEl.fh) - bestEl.y) > 0.25;
            const botFloor = Math.max(0, Math.min(bestEl.floors, Math.round(b.y / bestEl.fh)));
            if (inBestCab) {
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
                  b.targetX = bestEl.x; b.targetZ = bestEl.z;
                } else {
                  b.targetX = bestEl.x; b.targetZ = bestEl.z + bestEl.d / 2 + 1.9;
                  if (Math.abs(bestEl.targetFloor - botFloor) > 0 && b.interactCd <= 0) {
                    bestEl.targetFloor = botFloor;
                    bestEl.doorOpen = false;
                    b.interactAnim = 0.35;
                    b.interactCd = 2.0;
                  }
                }
              } else {
                b.targetX = bestEl.x; b.targetZ = bestEl.z + bestEl.d / 2 + 2.1;
                b.mood = 'panic';
              }
            }
          }
        }

        for (let ei = 0; ei < elevators.length; ei++) {
          const el = elevators[ei];
          const inCab = Math.abs(b.x - el.x) < el.w / 2 - 0.15 && Math.abs(b.z - el.z) < el.d / 2 - 0.15 && Math.abs(b.y - el.y) < 1.8;
          const moving = Math.abs((0.28 + el.targetFloor * el.fh) - el.y) > 0.25;
          if (inCab) {
            b.targetX = el.x; b.targetZ = el.z;
            if (!moving && el.doorOpen && b.interactCd <= 0) {
              if (highDanger || (b.personality && (b.personality.id === 'parkour' || b.personality.id === 'coward'))) {
                const wantFloor = isRiseHazard
                  ? el.floors
                  : (el.currentFloor < el.floors ? el.currentFloor + 1 : 0);
                if (wantFloor !== el.currentFloor) {
                  el.targetFloor = wantFloor;
                  el.doorOpen = false;
                  b.interactAnim = 0.35;
                  b.interactCd = 2.4;
                }
              }
            }
            break;
          } else if (!isRiseHazard && !moving && Math.hypot(b.x - el.x, b.z - el.z) < 6.5 && Math.abs(b.y - el.y) < 2.2) {
            const wantRide = highDanger || (b.personality && b.personality.id === 'parkour');
            if (wantRide && el.doorOpen) {
              b.targetX = el.x; b.targetZ = el.z;
            }
          }
        }
      }

      b.pathCd = Math.max(0, (b.pathCd || 0) - dt);
      const goalMoved = Math.hypot(b.targetX - (b.lastGoalX || 0), b.targetZ - (b.lastGoalZ || 0)) > 5.0;
      const needPath = !b.path || b.path.length === 0 || b.pathIdx >= b.path.length || (goalMoved && b.pathCd <= 0);
      if (needPath && b.pathCd <= 0 && pathJobsThisFrame < 1) {
        pathJobsThisFrame++;
        window.__curAStarBot = b;
        b.path = findPathAStar(b.x, b.y, b.z, b.targetX, b.targetZ, b.inLobby);
        window.__curAStarBot = null;
        b.pathIdx = 0;
        b.lastGoalX = b.targetX; b.lastGoalZ = b.targetZ;
        b.pathCd = b.inLobby ? 1.4 : 0.85 + trueRandom() * 0.30;
      } else if (needPath && b.pathCd <= 0) {
        b.pathCd = 0.06;
      }
      if (!b.inLobby && b.alive) {
        for (let di = 0; di < doors.length; di++) {
          const dr = doors[di];
          if (!dr.open && Math.hypot(b.x - dr.x, b.z - dr.z) < 5.2 && Math.abs(b.y - dr.y) < 3.4) {
            dr.open = true; dr.targetAngle = -Math.PI * 0.56; dr.col.disabled = true; break;
          }
        }
      }

      let wpX = b.targetX, wpZ = b.targetZ;
      if (b.path && b.pathIdx < b.path.length) {
        const activeColsNow = b.inLobby ? lobbyColliders : colliders;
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
        if (!b.inLobby && destructibles.length > 0) {
          const __debrisGrid = window.__fallenSpatialGrid;
          let __debrisDangerFound = false;
          const __avoidFallen = fd => {
            if (!fd.fallen || (fd.vy || 0) >= -3.5) return false;
            const mp = fd.mesh.position;
            if (mp.y <= b.y + 1.5 || mp.y >= b.y + 22) return false;
            const fdx = b.x - mp.x, fdz = b.z - mp.z;
            const fdistSq = fdx * fdx + fdz * fdz;
            const safeRadius = Math.max(3.8, (fd.w || 2) * 0.65);
            if (fdistSq >= safeRadius * safeRadius) return false;
            const fm = Math.max(0.2, Math.sqrt(fdistSq));
            dirX += (fdx / fm) * 1.45;
            dirZ += (fdz / fm) * 1.45;
            const nm = Math.max(0.1, Math.hypot(dirX, dirZ));
            dirX /= nm; dirZ /= nm;
            b.mood = 'panic';
            return true;
          };

          if (__debrisGrid && window.__fallenSpatialGridDim) {
            const __dim = window.__fallenSpatialGridDim;
            const __size = window.__fallenSpatialGridSize || 8;
            const __half = window.__fallenSpatialGridHalf || 256;
            const __gx = Math.max(0, Math.min(__dim - 1, Math.floor((b.x + __half) / __size)));
            const __gz = Math.max(0, Math.min(__dim - 1, Math.floor((b.z + __half) / __size)));
            // Normal blocks influence at most 7.8m; a 5x5 neighborhood
            // covers that radius while checking only nearby fallen debris.
            for (let __oz = -2; __oz <= 2 && !__debrisDangerFound; __oz++) {
              const __cz = __gz + __oz;
              if (__cz < 0 || __cz >= __dim) continue;
              for (let __ox = -2; __ox <= 2 && !__debrisDangerFound; __ox++) {
                const __cx = __gx + __ox;
                if (__cx < 0 || __cx >= __dim) continue;
                const __bucket = __debrisGrid[__cz * __dim + __cx];
                for (let __fi = 0; __fi < __bucket.length; __fi++) {
                  const __fd = __bucket[__fi];
                  if (Math.max(__fd.w || 0, __fd.d || 0) <= 12 && __avoidFallen(__fd)) {
                    __debrisDangerFound = true;
                    break;
                  }
                }
              }
            }
            // Oversized structures are few, but can threaten bots from farther away.
            const __large = window.__largeFallenDebris || [];
            for (let __fi = 0; __fi < __large.length && !__debrisDangerFound; __fi++) {
              if (__avoidFallen(__large[__fi])) __debrisDangerFound = true;
            }
          } else {
            // Safe startup fallback before the first spatial grid is built.
            for (let fi = 0; fi < destructibles.length; fi++) {
              if (__avoidFallen(destructibles[fi])) break;
            }
          }
        }
        b.stuckTimer = (b.stuckTimer || 0) + dt;
        if (b.stuckTimer > 0.32) {
          const movedDist = Math.hypot(b.x - (b.lastStuckX || b.x), b.z - (b.lastStuckZ || b.z));
          if (movedDist < 0.55 && dist > 2.2) {
            b.stuckCount = (b.stuckCount || 0) + 1;
            const side = (b.lastTurnSign || ((b.stuckCount % 2 === 0) ? 1 : -1));
            b.lastTurnSign = side;
            if (!b.badCells) b.badCells = new Map();
            const bx = Math.round((b.x + dirX * 2.5) / ASTAR_CELL);
            const bz = Math.round((b.z + dirZ * 2.5) / ASTAR_CELL);
            b.badCells.set((bx + 64) * 256 + (bz + 64), performance.now() + 4000);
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
        if (currentDisaster && ['acid', 'blizzard', 'thunder'].includes(currentDisaster.id) && !isUnderShelter(b.x, b.y, b.z) && shelterPoints.length) {
          b.mood = 'panic';
        }
        // Wall probes scan many colliders; reuse the result for a short interval.
        b.wallAvoidTimer = (b.wallAvoidTimer || 0) - dt;
        if (b.wallAvoidTimer <= 0 || !Number.isFinite(b.wallAvoidX) || !Number.isFinite(b.wallAvoidZ)) {
          const steer = computeSmartWallAvoidance(b, dirX, dirZ);
          b.wallAvoidX = steer.x;
          b.wallAvoidZ = steer.z;
          b.wallAvoidTimer = 0.10;
        }
        dirX = b.wallAvoidX;
        dirZ = b.wallAvoidZ;
        let sepX = 0, sepZ = 0;
        for (let oi = 0; oi < bots.length; oi++) {
          const o = bots[oi];
          if (o === b || !o.alive || o.inLobby !== b.inLobby || Math.abs(o.y - b.y) > 2.6) continue;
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

        const accel = Math.min(1, dt * 8.5);
        b.vx += (dirX * speed - b.vx) * accel;
        b.vz += (dirZ * speed - b.vz) * accel;
        const desiredYaw = Math.atan2(b.vx, b.vz);
        let dYaw = desiredYaw - b.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        b.yaw += dYaw * Math.min(1, dt * 10);
        b.walkPhase += dt * (Math.hypot(b.vx, b.vz) * 1.28);

        b.hopTimer = (b.hopTimer || 3.5) - dt;
        const casualHop = b.hopTimer <= 0 && b.grounded;
        if (casualHop) b.hopTimer = b.mood === 'panic' ? (1.4 + trueRandom() * 2.2) : (3.2 + trueRandom() * 5.8);
        if (b.grounded && (hasObstacleAhead(b, dirX, dirZ) || casualHop || (b.personality.id === 'parkour' && trueRandom() < 0.03) || ((currentDisaster && (currentDisaster.id === 'tsunami' || currentDisaster.id === 'lava')) && trueRandom() < 0.06))) {
          b.vy = 13.8; b.grounded = false;
        }
      } else {
        b.vx *= Math.pow(0.12, dt * 6);
        b.vz *= Math.pow(0.12, dt * 6);
        b.glanceTimer = (b.glanceTimer || 2.5) - dt;
        if (b.glanceTimer <= 0) {
          b.glanceTimer = 1.6 + trueRandom() * 3.8;
          b.glanceYaw = (trueRandom() - 0.5) * 1.8;
        }
        b.yaw += (b.glanceYaw || 0) * dt * 0.65;
      }

      resolveEntityPhysics(b, dt, b.inLobby ? lobbyColliders : colliders);
      if (!b.inLobby && b.y < -14) {
        b.alive = false; b.inLobby = true;
        b.x = LOBBY_X + (trueRandom() - 0.5) * 14; b.y = LOBBY_Y + 0.6; b.z = LOBBY_Z + (trueRandom() - 0.5) * 10;
        b.vx = b.vy = b.vz = 0;
        pushFeed(`🌊 ${b.name} fell into the ocean!`, 'text-sky-300');
      }
      b.shieldTime = Math.max(0, (b.shieldTime || 0) - dt);
      b.speedTime = Math.max(0, (b.speedTime || 0) - dt);
      if (b.inLobby && !b.emote && trueRandom() < dt * 0.35 && Math.hypot(b.vx, b.vz) < 1.2) {
        b.emote = trueRandom() < 0.55 ? 'wave' : 'cheer';
        b.emoteTimer = 1.6 + trueRandom() * 1.4;
      }
      b.crouching = Boolean(!b.inLobby && b.grounded && currentDisaster && ['hail', 'thunder', 'tornado', 'meteor', 'volcano', 'laser'].includes(currentDisaster.id) && isUnderShelter(b.x, b.y, b.z) && Math.hypot(b.vx, b.vz) < 2.2);
      if (!b.inLobby && typeof waterMesh !== 'undefined' && waterMesh.visible && waterLevel > b.y + 0.3) {
        b.vy = Math.max(b.vy, 5.2 + Math.sin(performance.now() * 0.006 + (b.routePick || 0)) * 1.6);
      }
      animateCharacter(b, dt, Math.hypot(b.vx, b.vz), (b.swingAnim || 0) > 0.05);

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

