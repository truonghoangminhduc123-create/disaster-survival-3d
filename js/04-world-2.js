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

  // Reuse immutable box geometry across map pieces with identical dimensions.
  // Materials remain per-object because damageBlock tints individual destructibles.
  const _boxGeometryCache = new Map();
  function getCachedBoxGeometry(w, h, d) {
    const key = [w, h, d].map(v => Math.round(v * 1000) / 1000).join('|');
    let geo = _boxGeometryCache.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(w, h, d);
      _boxGeometryCache.set(key, geo);
    }
    return geo;
  }
  window.clearWorldGeometryCache = function () {
    // Geometry is disposed while traversing the outgoing map scene.
    _boxGeometryCache.clear();
  };

  const _dmgTmpColor = new THREE.Color();
  function damageBlock(b, amount, tintHex = 0x1e293b, launchVel = null) {
    if (!b || b.fallen) return;
    b.hp = (b.hp !== undefined ? b.hp : 100) - amount;
    const ratio = Math.max(0.28, Math.min(1, b.hp / Math.max(1, b.maxHp || 100)));
    if (b.mesh && b.mesh.material && b.mesh.material.color) {
      _dmgTmpColor.setHex(tintHex); b.mesh.material.color.lerp(_dmgTmpColor, Math.min(0.55, amount / Math.max(1, b.maxHp || 100) * 2.1));
    }
    if (tintHex === 0x4d7c0f && b.mesh && b.mesh.scale) {
      b.mesh.scale.y = Math.max(0.35, ratio);
      if (b.colliderRef && !b.fallen) {
        const hh = b.h * 0.5 * b.mesh.scale.y;
        b.colliderRef.minY = b.mesh.position.y - hh;
        b.colliderRef.maxY = b.mesh.position.y + hh;
      }
      if (trueRandom() < 0.16) spawnBurst(b.mesh.position.x + (trueRandom()-0.5)*b.w*0.5, b.mesh.position.y + b.h*0.3, b.mesh.position.z + (trueRandom()-0.5)*b.d*0.5, 0x84cc16, 1, 2.0, 0.34);
    }
    if (b.hp <= 0) {
      b.fallen = true;
      b.airTime = 0;
      if (b.colliderRef) b.colliderRef.disabled = true;
      b.vx = launchVel ? launchVel.vx : (trueRandom() - 0.5) * 6;
      b.vy = launchVel ? launchVel.vy : (3 + trueRandom() * 5);
      b.vz = launchVel ? launchVel.vz : (trueRandom() - 0.5) * 6;
      b.rx = (trueRandom() - 0.5) * 6;
      b.ry = (trueRandom() - 0.5) * 6;
      b.rz = (trueRandom() - 0.5) * 4;
      spawnBurst(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, tintHex, 6, 5, 0.25);
    }
  }

  function addBox(w, h, d, x, y, z, color, opts = {}) {
    const procTex = opts.noTex ? null : getArchitecturalTexture(w, h, d, color);
    const mat = new THREE.MeshStandardMaterial({
      color, map: procTex || null,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.72,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.1
    });
    const mesh = new THREE.Mesh(getCachedBoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    worldGroup.add(mesh);
    const isTerrainBase = (w >= 150 && d >= 150 && y < 0);
    const isDynamicBlock = !isTerrainBase && opts.collide !== false;
    const baseHp = (w > 12 || d > 12) ? 160 : (h > 4 ? 130 : 95);
    let colliderEntry = null;
    if (opts.collide !== false) {
      colliderEntry = { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2, mesh, destructible: isDynamicBlock, disabled: false };
      colliders.push(colliderEntry);
    }
    if (isDynamicBlock) {
      const block = {
        mesh, w, h, d, color, origPos: mesh.position.clone(), origRot: mesh.rotation.clone(),
        vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, fallen: false, bounces: 0,
        hp: baseHp, maxHp: baseHp,
        colliderRef: colliderEntry
      };
      if (colliderEntry) colliderEntry.destructibleRef = block;
      destructibles.push(block);
    }
    return mesh;
  }

  function addCylinder(w, h, d, x, y, z, color, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, d / 2, h, opts.segments || 12), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    worldGroup.add(mesh);
    // Cylinders use a conservative axis-aligned broadphase bound; narrow visual
    // shape is retained, but players and bots can no longer walk through silos.
    const entry = {
      mesh, w, h, d, x, y, z, color, fallen: false,
      hp: opts.hp || 80, maxHp: opts.hp || 80, disabled: false,
      minX: x - w / 2, maxX: x + w / 2,
      minY: y - h / 2, maxY: y + h / 2,
      minZ: z - d / 2, maxZ: z + d / 2,
      destructible: true, colliderRef: null
    };
    entry.colliderRef = entry;
    entry.destructibleRef = entry;
    colliders.push(entry);
    destructibles.push(entry);
    return entry;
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
    addBox(2.6, 1.8, 0.68, x - 2.8, 3.2, z - 5.0, 0xfef08a, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
    addBox(2.6, 1.8, 0.68, x + 2.8, 3.2, z - 5.0, 0xfef08a, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
    addBox(14.2, 0.9, 12.2, x, 6.1, z, 0x334155);
    addBox(11.6, 1.1, 12.2, x, 7.1, z, roofCol);
    addBox(8.2, 1.1, 12.2, x, 8.2, z, roofCol);
    addBox(4.4, 1.1, 12.2, x, 9.3, z, roofCol);
    addBox(1.8, 4.8, 1.8, x + 3.8, 8.2, z - 2.2, 0x64748b);
    addShelter(x, 0.5, 5.6, z, 11.2, 9.6);
  }

  function addObelisk(x, z, height = 18) {
    addBox(5.6, 1.4, 5.6, x, 0.7, z, 0x92400e);
    addBox(3.6, height, 3.6, x, 1.4 + height / 2, z, 0xd97706);
    addBox(2.4, 2.2, 2.4, x, 1.4 + height + 1.1, z, 0xfbbf24, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
  }

  // ==================== SPATIAL GRID FOR COLLIDERS (mobile CPU optimization) ====================
  const COLLIDER_GRID_CELL = 8;
  let colliderGrid = {};
  let __gridToken = 1;
  function rebuildColliderGrid() {
    colliderGrid = {};
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const minCX = Math.floor(c.minX / COLLIDER_GRID_CELL);
      const maxCX = Math.floor(c.maxX / COLLIDER_GRID_CELL);
      const minCZ = Math.floor(c.minZ / COLLIDER_GRID_CELL);
      const maxCZ = Math.floor(c.maxZ / COLLIDER_GRID_CELL);
      for (let cx = minCX; cx <= maxCX; cx++) {
        for (let cz = minCZ; cz <= maxCZ; cz++) {
          const key = cx + ',' + cz;
          if (!colliderGrid[key]) colliderGrid[key] = [];
          colliderGrid[key].push(c);
        }
      }
    }
    window.colliderGrid = colliderGrid;
  }
  function queryColliderGrid(x, z, margin) {
    const token = __gridToken++;
    const m = margin || 2;
    const minCX = Math.floor((x - m) / COLLIDER_GRID_CELL);
    const maxCX = Math.floor((x + m) / COLLIDER_GRID_CELL);
    const minCZ = Math.floor((z - m) / COLLIDER_GRID_CELL);
    const maxCZ = Math.floor((z + m) / COLLIDER_GRID_CELL);
    const out = [];
    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cz = minCZ; cz <= maxCZ; cz++) {
        const arr = colliderGrid[cx + ',' + cz];
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const c = arr[i];
          if (c.__gv === token) continue;
          c.__gv = token;
          out.push(c);
        }
      }
    }
    return out;
  }
  window.rebuildColliderGrid = rebuildColliderGrid;
  window.queryColliderGrid = queryColliderGrid;
  function addApartmentBuilding(cx, cz, floors, w, d, wallCol, accentCol, roofCol) {
    const fh = 4.4;
    const H = floors * fh;
    addBox(w + 2.0, 0.6, d + 2.0, cx, 0.3, cz, 0x64748b);
    for (let f = 0; f < floors; f++) {
      const y = f * fh + fh / 2 + 0.6;
      addBox(w, 0.35, d, cx, f * fh + 0.6 + 0.18, cz, 0x94a3b8, { noTex: true });
      addBox(w, fh - 0.35, 0.6, cx, y, cz - d / 2 + 0.3, wallCol);
      addBox(w, fh - 0.35, 0.6, cx, y, cz + d / 2 - 0.3, wallCol);
      addBox(0.6, fh - 0.35, d, cx - w / 2 + 0.3, y, cz, wallCol);
      addBox(0.6, fh - 0.35, d, cx + w / 2 - 0.3, y, cz, wallCol);
      addBox(w + 0.1, 0.35, 0.7, cx, f * fh + 0.6 + fh * 0.6, cz + d / 2 - 0.1, accentCol, { noTex: true, collide: false });
      for (let wx = -w / 2 + 2; wx <= w / 2 - 2; wx += 4) {
        addBox(1.6, 1.6, 0.15, cx + wx, y, cz + d / 2 - 0.2, 0x93c5fd, { noTex: true, collide: false, emissive: 0x93c5fd, emissiveIntensity: 0.15 });
      }
    }
    addBox(w + 1.6, 0.7, d + 1.6, cx, H + 0.6 + 0.35, cz, roofCol);
    addBox(w + 2.0, 0.4, 0.6, cx, H + 1.0, cz + d / 2 + 0.5, roofCol);
    addBox(w + 2.0, 0.4, 0.6, cx, H + 1.0, cz - d / 2 - 0.5, roofCol);
    addBox(0.6, 0.4, d + 2.0, cx + w / 2 + 0.5, H + 1.0, cz, roofCol);
    addBox(0.6, 0.4, d + 2.0, cx - w / 2 - 0.5, H + 1.0, cz, roofCol);
    try { addShelter(cx, 0.6, H, cz, w - 1.5, d - 1.5); } catch (e) {}
    return H + 0.6;
  }

  function addPrisonComplex(cx, cz, wallCol, roofCol) {
    const W = 56, D = 44;
    addBox(W, 6.0, 1.2, cx, 3.0, cz - D / 2, wallCol);
    addBox(W, 6.0, 1.2, cx, 3.0, cz + D / 2, wallCol);
    addBox(1.2, 6.0, D, cx - W / 2, 3.0, cz, wallCol);
    addBox(1.2, 6.0, D, cx + W / 2, 3.0, cz, wallCol);
    addBox(W + 2, 0.6, D + 2, cx, -0.3, cz, 0x475569);
    const tw = [[-W/2+2, -D/2+2], [W/2-2, -D/2+2], [-W/2+2, D/2-2], [W/2-2, D/2-2]];
    tw.forEach(([ox, oz]) => {
      addBox(3.2, 9.0, 3.2, cx + ox, 4.5, cz + oz, wallCol);
      addBox(5.0, 1.0, 5.0, cx + ox, 9.5, cz + oz, roofCol);
      addBox(0.4, 2.4, 0.4, cx + ox, 11.0, cz + oz, roofCol);
    });
    addBox(18, 4.0, 12, cx - 14, 2.0, cz - 8, 0x64748b);
    addBox(18, 4.0, 12, cx + 14, 2.0, cz - 8, 0x64748b);
    addBox(18, 4.0, 12, cx - 14, 2.0, cz + 8, 0x64748b);
    addBox(18, 4.0, 12, cx + 14, 2.0, cz + 8, 0x64748b);
    addBox(10, 5.0, 1.4, cx, 2.5, cz - D / 2 - 0.2, 0x1e293b);
    addBox(1.2, 5.0, 1.2, cx - 5.5, 2.5, cz - D / 2 - 0.2, 0x334155);
    addBox(1.2, 5.0, 1.2, cx + 5.5, 2.5, cz - D / 2 - 0.2, 0x334155);
    addBox(12, 0.6, 3.0, cx, 5.3, cz - D / 2 - 0.2, roofCol);
    try { addShelter(cx, 0, 6, cz, W - 4, D - 4); } catch (e) {}
  }
