  function addParkedCar(x, z, color = 0xef4444, rotY = 0) {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 4.4), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 }));
    chassis.position.y = 0.72; chassis.castShadow = true; g.add(chassis);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.72, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 }));
    cabin.position.set(0, 1.48, -0.18); cabin.castShadow = true; g.add(cabin);
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8 });
    [-0.72, 0.72].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.12), lightMat);
      hl.position.set(lx, 0.72, 2.21); g.add(hl);
    });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.7 });
    [-0.72, 0.72].forEach(lx => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.12), tailMat);
      tl.position.set(lx, 0.72, -2.21); g.add(tl);
    });
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });
    [[-1.12, 1.3], [1.12, 1.3], [-1.12, -1.3], [1.12, -1.3]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.42, wz); g.add(w);
    });
    g.position.set(x, 0, z); g.rotation.y = rotY;
    worldGroup.add(g);
  }

  function addBox(w, h, d, x, y, z, color, opts = {}) {
    const procTex = opts.noTex ? null : getArchitecturalTexture(w, h, d, color);
    const mat = new THREE.MeshStandardMaterial({
      color, map: procTex || null,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.72,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.1
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    worldGroup.add(mesh);

    // NOTHING is indestructible except the giant 200x200 base terrain slab itself!
    const isTerrainBase = (w >= 150 && d >= 150 && y < 0);
    const isDynamicBlock = !isTerrainBase && opts.collide !== false;
    const baseHp = (w > 12 || d > 12) ? 160 : (h > 4 ? 130 : 95);
    if (opts.collide !== false) {
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2, mesh, destructible: isDynamicBlock, stairStep: opts.stairStep === true, disabled: false });
    }
    if (isDynamicBlock) {
      destructibles.push({
        mesh, w, h, d, color, origPos: mesh.position.clone(), origRot: mesh.rotation.clone(),
        vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, fallen: false, bounces: 0,
        hp: baseHp, maxHp: baseHp,
        colliderRef: colliders[colliders.length - 1]
      });
    }
    return mesh;
  }




  // Build a real floor slab around a clear elevator shaft instead of hiding a full collider under the lift.
  function addFloorWithOpening(w, h, d, x, y, z, holeX, holeZ, holeW = 5.8, holeD = 5.8, color = 0x94a3b8) {
    const left = x - w / 2, right = x + w / 2, back = z - d / 2, front = z + d / 2;
    const hx0 = Math.max(left, holeX - holeW / 2), hx1 = Math.min(right, holeX + holeW / 2);
    const hz0 = Math.max(back, holeZ - holeD / 2), hz1 = Math.min(front, holeZ + holeD / 2);
    const addPart = (x0, x1, z0, z1) => {
      const pw = x1 - x0, pd = z1 - z0;
      if (pw > 0.12 && pd > 0.12) addBox(pw, h, pd, (x0 + x1) / 2, y, (z0 + z1) / 2, color, { staticBase: true });
    };
    addPart(left, hx0, back, front);
    addPart(hx1, right, back, front);
    addPart(hx0, hx1, back, hz0);
    addPart(hx0, hx1, hz1, front);
  }

  // Build one floor slab with multiple real openings (elevator shaft + stairwell).
  function addFloorWithOpenings(w, h, d, x, y, z, openings, color = 0x94a3b8) {
    const left = x - w / 2, right = x + w / 2, back = z - d / 2, front = z + d / 2;
    const xs = [left, right], zs = [back, front];
    for (const o of openings) {
      xs.push(Math.max(left, Math.min(right, o.x - o.w / 2)), Math.max(left, Math.min(right, o.x + o.w / 2)));
      zs.push(Math.max(back, Math.min(front, o.z - o.d / 2)), Math.max(back, Math.min(front, o.z + o.d / 2)));
    }
    const ux = [...new Set(xs)].sort((a, b) => a - b), uz = [...new Set(zs)].sort((a, b) => a - b);
    for (let ix = 0; ix < ux.length - 1; ix++) for (let iz = 0; iz < uz.length - 1; iz++) {
      const x0 = ux[ix], x1 = ux[ix + 1], z0 = uz[iz], z1 = uz[iz + 1];
      if (x1 - x0 < 0.12 || z1 - z0 < 0.12) continue;
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      if (openings.some(o => mx > o.x - o.w / 2 && mx < o.x + o.w / 2 && mz > o.z - o.d / 2 && mz < o.z + o.d / 2)) continue;
      addBox(x1 - x0, h, z1 - z0, mx, y, mz, color, { staticBase: true });
    }
  }

  // Damage & visibly corrode/scorch any block until it shatters & falls!
  function damageBlock(b, amount, tintHex = 0x1e293b, launchVel = null) {
    if (!b || b.fallen) return;
    b.hp = (b.hp !== undefined ? b.hp : 100) - amount;
    const ratio = Math.max(0.28, Math.min(1, b.hp / Math.max(1, b.maxHp || 100)));
    if (b.mesh && b.mesh.material && b.mesh.material.color) {
      b.mesh.material.color.lerp(new THREE.Color(tintHex), Math.min(0.55, amount / Math.max(1, b.maxHp || 100) * 2.1));
    }
    // Physically thin/melt corroded blocks in real time so players SEE acid eating the roof!
    if (tintHex === 0x4d7c0f && b.mesh && b.mesh.scale) {
      b.mesh.scale.y = Math.max(0.35, ratio);
      if (b.colliderRef && !b.fallen) {
        const hh = b.h * 0.5 * b.mesh.scale.y;
        b.colliderRef.minY = b.mesh.position.y - hh;
        b.colliderRef.maxY = b.mesh.position.y + hh;
      }
      if (Math.random() < 0.16) spawnBurst(b.mesh.position.x + (Math.random()-0.5)*b.w*0.5, b.mesh.position.y + b.h*0.3, b.mesh.position.z + (Math.random()-0.5)*b.d*0.5, 0x84cc16, 1, 2.0, 0.34);
    }
    if (b.hp <= 0) {
      b.fallen = true;
      b.airTime = 0;
      if (b.colliderRefs) b.colliderRefs.forEach(c => { if (c) c.disabled = true; });
      if (b.colliderRef) b.colliderRef.disabled = true;
      if (b.elevatorRef) {
        b.elevatorRef.broken = true; b.elevatorRef.doorOpen = false;
        pushFeed(`🛗 ${b.elevatorRef.label} has been destroyed!`, 'text-rose-300');
        spawnBurst(b.mesh.position.x, b.mesh.position.y + 1.8, b.mesh.position.z, 0x38bdf8, 18, 8, 0.42);
      }
      b.vx = launchVel ? launchVel.vx : (Math.random() - 0.5) * 6;
      b.vy = launchVel ? launchVel.vy : (3 + Math.random() * 5);
      b.vz = launchVel ? launchVel.vz : (Math.random() - 0.5) * 6;
      b.rx = (Math.random() - 0.5) * 6;
      b.ry = (Math.random() - 0.5) * 6;
      b.rz = (Math.random() - 0.5) * 4;
      spawnBurst(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, tintHex, 6, 5, 0.25);
    }
  }

  function addShelter(x, minY, maxY, z, w, d) {
    shelters.push({ minX: x - w / 2, maxX: x + w / 2, minY, maxY, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  function addTree(x, z, trunkCol, leafCol, scale = 1) {
    addBox(0.8 * scale, 3.6 * scale, 0.8 * scale, x, 1.8 * scale, z, trunkCol);
    addBox(3.4 * scale, 2.5 * scale, 3.4 * scale, x, 4.4 * scale, z, leafCol, { collide: false });
    addBox(2.4 * scale, 1.8 * scale, 2.4 * scale, x, 6.0 * scale, z, leafCol, { collide: false });
  }

  function addFenceLine(x1, z1, x2, z2, yBase = 0, posts = 6, color = 0x64748b, height = 2.0, barTop = false) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;
    const count = Math.max(2, posts);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      addBox(0.32, height, 0.32, x1 + dx * t, yBase + height / 2, z1 + dz * t, color, { staticBase: true });
    }
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const ang = Math.atan2(dx, dz);
    const railLow = addBox(0.18, 0.22, len, mx, yBase + height * 0.4, mz, color, { staticBase: true, collide: false });
    railLow.rotation.y = ang;
    const railHigh = addBox(0.18, 0.22, len, mx, yBase + height * 0.88, mz, color, { staticBase: true, collide: false });
    railHigh.rotation.y = ang;
    if (barTop) {
      const wire = addBox(0.14, 0.35, len, mx, yBase + height + 0.18, mz, 0x94a3b8, { staticBase: true, collide: false });
      wire.rotation.y = ang;
    }
  }

  function addVoxelCar(x, z, color, rotY = 0) {
    const body = addBox(2.4, 1.0, 4.6, x, 0.65, z, color, { destructible: true });
    const cabin = addBox(2.0, 0.85, 2.3, x, 1.5, z - 0.2, 0xbae6fd, { destructible: true, collide: false });
    body.rotation.y = rotY;
    cabin.rotation.y = rotY;
  }

  function addStreetLamp(x, z) {
    addBox(0.28, 5.6, 0.28, x, 2.8, z, 0x334155, { staticBase: true });
    addBox(1.1, 0.26, 0.6, x + 0.35, 5.6, z, 0xfef08a, { collide: false, emissive: 0xfacc15, emissiveIntensity: 0.7 });
  }

  // MEGA Apartment Building with INTERIOR Elevator Shaft (cutout slabs!), INTERIOR Switchback Stairs, Rooms & Flush Door!
  function addApartmentBuilding(cx, cz, floors = 4, w = 24, d = 16, wallCol = 0xe2e8f0, accentCol = 0x3b82f6, roofCol = 0x334155) {
    const fh = 4.4;
    const elevW = 4.6, elevD = 4.6;
    const elevX = cx - w / 2 + elevW / 2 + 0.8;
    const elevZ = cz - d / 2 + elevD / 2 + 0.8;
    const stairBayX = cx + w / 2 - 4.5;

    // Ground foundation flush at y=0
    const aptOpenings = [{ x: elevX, z: elevZ, w: elevW + 1.2, d: elevD + 1.2 }, { x: stairBayX, z: cz, w: 4.8, d: 7.8 }];
    addFloorWithOpenings(w + 2.0, 0.4, d + 2.0, cx, 0.2, cz, aptOpenings, 0x64748b);

    // Heavy structural corner pillars from ground to roof
    [[-w/2+0.6, -d/2+0.6], [w/2-0.6, -d/2+0.6], [-w/2+0.6, d/2-0.6], [w/2-0.6, d/2-0.6]].forEach(([ox, oz]) => {
      addBox(1.2, floors * fh + 0.6, 1.2, cx + ox, 0.4 + (floors * fh + 0.6) / 2, cz + oz, roofCol);
    });

    for (let f = 0; f < floors; f++) {
      const yBase = 0.4 + f * fh;
      const yMid = yBase + fh / 2;

      // Each storey has matching elevator and stairwell voids, including the uppermost storey.
      addFloorWithOpenings(w, 0.36, d, cx, yBase + 0.18, cz, aptOpenings, 0x94a3b8);

      // Exterior back, left & right walls flush on slab
      addBox(w, fh, 0.55, cx, yMid, cz - d / 2 + 0.275, wallCol);
      addBox(0.55, fh, d, cx - w / 2 + 0.275, yMid, cz, wallCol);
      addBox(0.55, fh, d, cx + w / 2 - 0.275, yMid, cz, wallCol);
      // Glowing window strips on back & front upper floors
      addBox(w - 4.0, 1.35, 0.68, cx, yMid + 0.35, cz - d / 2 + 0.28, 0x38bdf8, { collide: false, emissive: 0x0ea5e9, emissiveIntensity: 0.25 });

      // Front wall: Ground floor framed FLUSH around the exact hinged door; upper floors have windows & open balconies!
      if (f === 0) {
        const doorW = 4.4, doorH = 3.6, sideW = (w - doorW) / 2;
        addBox(sideW, fh, 0.55, cx - doorW/2 - sideW/2, yMid, cz + d/2 - 0.275, wallCol);
        addBox(sideW, fh, 0.55, cx + doorW/2 + sideW/2, yMid, cz + d/2 - 0.275, wallCol);
        addBox(doorW, fh - doorH, 0.55, cx, yBase + doorH + (fh - doorH)/2, cz + d/2 - 0.275, wallCol);
        addInteractiveDoor(cx, yBase, cz + d/2 - 0.275, doorW, doorH, 0.45, 0x7c2d12, 'Building Door');
      } else {
        addBox(w, 1.1, 0.5, cx, yBase + 0.55, cz + d/2 - 0.25, wallCol);
        addBox(w - 3.0, 1.4, 0.2, cx, yMid + 0.4, cz + d/2 - 0.12, 0x38bdf8, { collide: false, emissive: 0x0ea5e9, emissiveIntensity: 0.2 });
        // Front balcony slab strictly attached to front wall
        addBox(w - 1.2, 0.34, 1.8, cx, yBase + 0.17, cz + d/2 + 0.9, accentCol);
        addFenceLine(cx - w/2 + 0.8, cz + d/2 + 1.7, cx + w/2 - 0.8, cz + d/2 + 1.7, yBase + 0.34, 6, 0x1e293b, 1.1);
      }

      // Interior divider walls retain a real doorway aligned with the stair corridor.
      addBox(0.38, fh - 0.4, d * 0.48, cx - 1.2, yMid, cz - d * 0.22, wallCol);
      const stairDoorZ = cz + 1.7;
      const dividerEndZ = cz + d * 0.2 + d * 0.48 / 2;
      const dividerStartZ = cz + d * 0.2 - d * 0.48 / 2;
      if (dividerEndZ > stairDoorZ) {
        const segmentLength = dividerEndZ - stairDoorZ;
        addBox(0.38, fh - 0.4, segmentLength, cx + 4.4, yMid, stairDoorZ + segmentLength / 2, wallCol);
      }
      // Same-facing flights with a clear, level transfer landing between floors.
      addSwitchbackStaircase(stairBayX, cz, yBase + 0.36, yBase + fh + (f === floors - 1 ? 0.12 : 0.36), 'x', 3.2, 0xf59e0b, 3.4);

      addShelter(cx, yBase, yBase + fh - 0.2, cz, w - 1.2, d - 1.2);
    }

    // Roof slab with parapet fence, water tank, AC unit & antenna
    const roofY = 0.4 + floors * fh;
    // Roof landing keeps both vertical circulation shafts open to the roof.
    addFloorWithOpenings(w + 0.6, 0.36, d + 0.6, cx, roofY - 0.06, cz, aptOpenings, roofCol);
    addFenceLine(cx - w/2, cz - d/2, cx + w/2, cz - d/2, roofY + 0.65, 6, 0x475569, 1.25);
    addFenceLine(cx - w/2, cz + d/2, cx + w/2, cz + d/2, roofY + 0.65, 6, 0x475569, 1.25);
    addFenceLine(cx - w/2, cz - d/2, cx - w/2, cz + d/2, roofY + 0.65, 5, 0x475569, 1.25);
    addFenceLine(cx + w/2, cz - d/2, cx + w/2, cz + d/2, roofY + 0.65, 5, 0x475569, 1.25);
    addBox(4.0, 2.8, 4.0, cx - 2.0, roofY + 2.05, cz - 2.0, 0x64748b);
    addBox(2.2, 1.6, 2.2, cx + 4.5, roofY + 1.45, cz - 2.5, 0x94a3b8);
    addBox(0.32, 7.0, 0.32, cx + 2.0, roofY + 4.15, cz, 0x94a3b8, { collide: false });
    addBox(0.95, 0.95, 0.95, cx + 2.0, roofY + 7.7, cz, 0xef4444, { collide: false, emissive: 0xef4444, emissiveIntensity: 0.75 });

    // INTERNAL Glass Elevator Shaft INSIDE the building footprint (zero protrusion outside!)
    addElevator(elevX, elevZ, floors, fh, accentCol, 'Building Elevator');
    return roofY + 0.65;
  }

  // COLOSSAL Prison Complex (56x44) with perimeter walls, fences, 4 watchtowers, 2-story barred cellblocks, mess hall & interior stairs!
  function addPrisonComplex(cx, cz, wallCol = 0x64748b, accentCol = 0x334155) {
    const pw = 56, pd = 44;
    addBox(pw, 0.36, pd, cx, 0.18, cz, 0x475569, { staticBase: true });
    // Solid perimeter walls + top barbed wire fences
    addBox(pw, 5.2, 1.4, cx, 2.6, cz - pd/2, wallCol, { staticBase: true });
    addBox(1.4, 5.2, pd, cx - pw/2, 2.6, cz, wallCol, { staticBase: true });
    addBox(1.4, 5.2, pd, cx + pw/2, 2.6, cz, wallCol, { staticBase: true });
    const pGateW = 5.6, pSideW = (pw - pGateW) / 2;
    addBox(pSideW, 5.2, 1.4, cx - pGateW/2 - pSideW/2, 2.6, cz + pd/2, wallCol, { staticBase: true });
    addBox(pSideW, 5.2, 1.4, cx + pGateW/2 + pSideW/2, 2.6, cz + pd/2, wallCol, { staticBase: true });
    addBox(pGateW + 1.2, 1.4, 1.8, cx, 5.6, cz + pd/2, accentCol, { staticBase: true });
    addFenceLine(cx - pw/2, cz - pd/2, cx + pw/2, cz - pd/2, 5.2, 12, 0x94a3b8, 1.8, true);
    addFenceLine(cx - pw/2, cz - pd/2, cx - pw/2, cz + pd/2, 5.2, 10, 0x94a3b8, 1.8, true);
    addFenceLine(cx + pw/2, cz - pd/2, cx + pw/2, cz + pd/2, 5.2, 10, 0x94a3b8, 1.8, true);
    addInteractiveDoor(cx, 0.36, cz + pd/2, pGateW, 4.6, 0.5, 0x1e293b, 'Prison Gate');

    // Guard Office booth right inside main gate
    addBox(6.4, 3.8, 5.2, cx - 10, 2.26, cz + pd/2 - 4.2, 0x334155);
    addBox(6.8, 0.45, 5.6, cx - 10, 4.3, cz + pd/2 - 4.2, 0x1e293b);
    addShelter(cx - 10, 0.36, 4.1, cz + pd/2 - 4.2, 6, 5);

    // 4 Tall Corner Guard Watchtowers
    [[-pw/2, -pd/2], [pw/2, -pd/2], [-pw/2, pd/2], [pw/2, pd/2]].forEach(([ox, oz]) => {
      const tx = cx + ox, tz = cz + oz;
      addBox(6.2, 12.2, 6.2, tx, 6.1, tz, accentCol);
      addBox(7.8, 0.55, 7.8, tx, 12.4, tz, 0x1e293b);
      addBox(7.4, 0.45, 7.4, tx, 15.8, tz, 0x0f172a);
      addFenceLine(tx - 3.6, tz - 3.6, tx + 3.6, tz - 3.6, 12.65, 3, 0x94a3b8, 1.3);
      addBox(1.1, 1.1, 1.1, tx, 14.3, tz, 0xfef08a, { collide: false, emissive: 0xfacc15, emissiveIntensity: 0.78 });
    });

    // Main 2-Story Cellblock (38x14) with 6 individual barred jail cells per floor & INTERNAL stairwell!
    const bx = cx, bz = cz - 9.5;
    const bw = 38, bd = 14, fh = 4.4;
    addBox(bw, 0.4, bd, bx, 0.38, bz, 0x334155, { staticBase: true });
    addBox(bw, fh * 2 + 0.6, 0.85, bx, fh + 0.58, bz - bd/2, wallCol);
    addBox(0.85, fh * 2 + 0.6, bd, bx - bw/2, fh + 0.58, bz, wallCol);
    addBox(0.85, fh * 2 + 0.6, bd, bx + bw/2, fh + 0.58, bz, wallCol);
    const prisonStairX = bx + bw / 2 - 3.8, prisonStairZ = bz + 0.5;
    addFloorWithOpening(bw, 0.5, bd + 2.2, bx, fh + 0.4, bz + 1.1, prisonStairX, prisonStairZ, 5.2, 8.5, 0x475569);
    addBox(bw + 1.0, 0.7, bd + 2.2, bx, fh * 2 + 0.9, bz + 0.5, 0x1e293b);
    addFenceLine(bx - bw/2, bz + bd/2 + 2.0, bx + bw/2, bz + bd/2 + 2.0, fh + 0.65, 10, 0x94a3b8, 1.3);
    addShelter(bx, 0.38, fh, bz, bw - 1.5, bd - 1.2);
    addShelter(bx, fh + 0.5, fh * 2 + 0.4, bz, bw - 1.5, bd - 1.2);

    // 6 barred cells per floor + cot inside each cell
    for (let f = 0; f < 2; f++) {
      const yBase = 0.4 + f * fh;
      for (let c = 0; c < 6; c++) {
        const cellX = bx - 15 + c * 6;
        if (c > 0 && c < 5) addBox(0.45, fh - 0.5, bd - 1.2, cellX - 3, yBase + fh/2, bz, 0x475569);
        // The final cell divider has a person-sized doorway aligned to the stair bay.
        if (c === 5) {
          const gapStart = prisonStairZ - 1.2, gapEnd = prisonStairZ + 1.2;
          const wallStart = bz - (bd - 1.2) / 2, wallEnd = bz + (bd - 1.2) / 2;
          if (gapStart > wallStart) {
            const len = gapStart - wallStart;
            addBox(0.45, fh - 0.5, len, cellX - 3, yBase + fh/2, wallStart + len/2, 0x475569);
          }
          if (wallEnd > gapEnd) {
            const len = wallEnd - gapEnd;
            addBox(0.45, fh - 0.5, len, cellX - 3, yBase + fh/2, gapEnd + len/2, 0x475569);
          }
        }
        // Prison cot inside cell
        addBox(2.2, 0.55, 1.0, cellX, yBase + 0.3, bz - bd/2 + 1.8, 0x94a3b8);
        // Iron vertical bars across cell front
        for (let b = 0; b < 5; b++) {
          const barX = cellX - 2.2 + b * 1.1;
          addBox(0.14, fh - 0.55, 0.14, barX, yBase + fh/2, bz + bd/2 - 0.5, 0x0f172a, { collide: false });
        }
      }
    }
    // Real internal stair flight connecting the ground cellblock to its upper landing.
    addSwitchbackStaircase(prisonStairX, prisonStairZ, 0.58, fh + 0.65, 'x', 3.2, 0xf59e0b, 3.8);

    // Mess Hall / Cafeteria Building in the SW corner of the Prison Yard
    const mx = cx - 14, mz = cz + 6.5;
    addBox(14, 0.35, 10, mx, 0.35, mz, 0x64748b, { staticBase: true });
    addBox(14, 4.4, 0.6, mx, 2.55, mz - 4.7, wallCol);
    addBox(14.8, 0.6, 10.8, mx, 4.95, mz, accentCol);
    addShelter(mx, 0.35, 4.6, mz, 13, 9);
    addBox(5.5, 0.75, 1.6, mx - 2.5, 0.75, mz, 0x78350f);
    addBox(5.5, 0.75, 1.6, mx + 3.0, 0.75, mz, 0x78350f);

    // Exercise yard benches & security divider fence
    addBox(6.5, 0.75, 1.3, cx + 10, 0.55, cz + 8.5, 0x78350f);
    addBox(6.5, 0.75, 1.3, cx + 10, 0.55, cz + 12.5, 0x78350f);
    addFenceLine(cx - 2, cz + 2.5, cx + 24, cz + 2.5, 0.36, 8, 0x94a3b8, 2.0);
  }

  // Unique town-scale prop builders for distinct map identities!
  function addMarketStall(x, z, awningCol = 0xdc2626, rotY = 0) {
    const dx = Math.sin(rotY), dz = Math.cos(rotY);
    addBox(6.8, 0.35, 4.4, x, 0.18, z, 0x92400e);
    [[-3.0, -1.8], [3.0, -1.8], [-3.0, 1.8], [3.0, 1.8]].forEach(([ox, oz]) => {
      addBox(0.32, 3.6, 0.32, x + ox, 1.98, z + oz, 0x78350f);
    });
    addBox(7.4, 0.45, 5.0, x, 3.9, z, awningCol);
    addBox(5.6, 0.9, 1.2, x + dx * 0.4, 0.8, z + dz * 0.4, 0xb45309);
    addShelter(x, 0.2, 3.7, z, 6.6, 4.2);
  }

  function addBeachHut(x, z, wallCol = 0xfef3c7, roofCol = 0xb45309) {
    addBox(9.2, 0.5, 7.6, x, 0.8, z, 0x78350f);
    [[-4.0, -3.2], [4.0, -3.2], [-4.0, 3.2], [4.0, 3.2]].forEach(([ox, oz]) => {
      addBox(0.55, 1.0, 0.55, x + ox, 0.3, z + oz, 0x451a03);
    });
    addBox(8.6, 3.8, 0.45, x, 2.95, z - 3.4, wallCol);
    addBox(0.45, 3.8, 7.0, x - 4.1, 2.95, z, wallCol);
    addBox(0.45, 3.8, 7.0, x + 4.1, 2.95, z, wallCol);
    addBox(10.2, 0.7, 8.8, x, 5.1, z, roofCol);
    addBox(7.4, 0.9, 6.2, x, 5.9, z, roofCol);
    addBox(4.0, 0.8, 3.8, x, 6.75, z, roofCol);
    addShelter(x, 1.0, 4.8, z, 8.0, 6.6);
  }

  function addSkiChalet(x, z, wallCol = 0x78350f, roofCol = 0xf1f5f9) {
    addBox(13, 0.5, 11, x, 0.25, z, 0x475569);
    addBox(12.2, 5.2, 0.55, x, 3.1, z - 5.0, wallCol);
    addBox(0.55, 5.2, 10.4, x - 5.8, 3.1, z, wallCol);
    addBox(0.55, 5.2, 10.4, x + 5.8, 3.1, z, wallCol);
    // Warm glowing cabin windows
    addBox(2.6, 1.8, 0.68, x - 2.8, 3.2, z - 5.0, 0xfef08a, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
    addBox(2.6, 1.8, 0.68, x + 2.8, 3.2, z - 5.0, 0xfef08a, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
    // Steep snow-capped gable roof
    addBox(14.2, 0.9, 12.2, x, 6.1, z, 0x334155);
    addBox(11.6, 1.1, 12.2, x, 7.1, z, roofCol);
    addBox(8.2, 1.1, 12.2, x, 8.2, z, roofCol);
    addBox(4.4, 1.1, 12.2, x, 9.3, z, roofCol);
    // Stone chimney
    addBox(1.8, 4.8, 1.8, x + 3.8, 8.2, z - 2.2, 0x64748b);
    addShelter(x, 0.5, 5.6, z, 11.2, 9.6);
  }

  function addObelisk(x, z, height = 18) {
    addBox(5.6, 1.4, 5.6, x, 0.7, z, 0x92400e);
    addBox(3.6, height, 3.6, x, 1.4 + height / 2, z, 0xd97706);
    addBox(2.4, 2.2, 2.4, x, 1.4 + height + 1.1, z, 0xfbbf24, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
  }

