  // ==================== DYNAMIC SUPER-WIDE ARENA MAPS (110x110!) ====================
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);
  let colliders = [];
  let shelters = [];
  let destructibles = [];
  let shelterPoints = [];
  let highRoutes = [];
  let pickupSpots = [];
  let currentMapKey = 'tropical';

  let doors = [];
  let elevators = [];
  let quarantineZones = [];
  let zombies = [];
  let ufos = [];
  let supportCheckTimer = 0;

  function clearWorld() {
    while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);
    colliders = []; shelters = []; destructibles = [];
    shelterPoints = []; highRoutes = []; pickupSpots = [];
    doors = []; elevators = []; quarantineZones = [];
  }

  function addInteractiveDoor(x, y, z, w = 4.0, h = 3.8, d = 0.45, color = 0x92400e, label = 'Door') {
    const pivot = new THREE.Group();
    pivot.position.set(x - w / 2, y, z);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.15 })
    );
    mesh.position.set(w / 2, h / 2, 0);
    mesh.castShadow = true; mesh.receiveShadow = true;
    pivot.add(mesh);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
    );
    knob.position.set(w - 0.55, h * 0.48, d * 0.7);
    pivot.add(knob);
    worldGroup.add(pivot);

    const col = { minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2, mesh, destructible: false, disabled: false };
    colliders.push(col);
    const door = { pivot, mesh, col, x, y, z, w, h, label, open: false, angle: 0, targetAngle: 0 };
    doors.push(door);
    return door;
  }

  // === GIANT ENTERABLE HOLLOW BUILDING (WALK INSIDE, DOORWAY, INTERIOR PILLARS & SHELVES) ===
  function addEnterableHall(cx, cz, w, d, h, wallCol, roofCol, accentCol, label = 'Grand Hall') {
    const doorW = 6.2, doorH = 4.6;
    // Solid floor slab
    addBox(w, 0.45, d, cx, 0.22, cz, 0xcbd5e1, { staticBase: true });
    // Back, left, right solid walls
    addBox(w, h, 0.75, cx, h / 2 + 0.2, cz - d / 2, wallCol);
    addBox(0.75, h, d, cx - w / 2, h / 2 + 0.2, cz, wallCol);
    addBox(0.75, h, d, cx + w / 2, h / 2 + 0.2, cz, wallCol);
    // Front wall with wide OPEN doorway cutout + interactive hinged door!
    const sideW = (w - doorW) / 2;
    addBox(sideW, h, 0.75, cx - doorW / 2 - sideW / 2, h / 2 + 0.2, cz + d / 2, wallCol);
    addBox(sideW, h, 0.75, cx + doorW / 2 + sideW / 2, h / 2 + 0.2, cz + d / 2, wallCol);
    addBox(doorW, h - doorH, 0.75, cx, doorH + (h - doorH) / 2 + 0.2, cz + d / 2, accentCol);
    addInteractiveDoor(cx, 0.35, cz + d / 2, Math.min(doorW - 0.3, 5.2), Math.min(doorH - 0.2, 4.2), 0.45, 0x92400e, `${label} Door`);
    // Interior colonnade pillars & crates/counters for rich walkable depth
    [-w * 0.28, w * 0.28].forEach(ox => {
      addBox(1.1, h - 0.2, 1.1, cx + ox, h / 2 + 0.2, cz - d * 0.16, accentCol);
      addBox(1.1, h - 0.2, 1.1, cx + ox, h / 2 + 0.2, cz + d * 0.16, accentCol);
    });
    addBox(5.5, 1.4, 2.2, cx - w * 0.3, 1.15, cz - d * 0.3, 0x78350f);
    addBox(5.5, 1.4, 2.2, cx + w * 0.3, 1.15, cz - d * 0.3, 0x78350f);
    // Heavy roof with parapet trim & skylight strip
    addBox(w + 1.2, 0.85, d + 1.2, cx, h + 0.65, cz, roofCol);
    addBox(w * 0.55, 0.35, 3.2, cx, h + 1.2, cz, 0x38bdf8, { collide: false, emissive: 0x0284c7, emissiveIntensity: 0.28 });
    addInteriorFurniture(cx, cz, 0.45, w - 1.6, d - 1.6, 'hall');
    addShelter(cx, 0, h, cz, w - 1.2, d - 1.2);
    shelterPoints.push({ x: cx, z: cz });
  }

  // === ICONIC ROBLOX NDS MEGA LANDMARKS (SKY TOWER, FACTORY FRENZY, MANIC MANSION) ===
  function addSkyTower(cx, cz) {
    // Classic 3-tiered stepped Glass Skyscraper (~34m tall!) with enterable lobby!
    addEnterableHall(cx, cz, 26, 26, 10.5, 0x38bdf8, 0x0284c7, 0xe0f2fe, 'Sky Tower');
    // Middle Glass Tier
    addBox(18, 10.5, 18, cx, 16.2, cz, 0x7dd3fc, { roughness: 0.25 });
    addBox(18.8, 0.7, 18.8, cx, 21.8, cz, 0x0369a1);
    // Upper Crown Tier + Spire
    addBox(12, 9.5, 12, cx, 26.8, cz, 0xbae6fd, { roughness: 0.22 });
    addBox(12.8, 0.8, 12.8, cx, 31.8, cz, 0x0f172a);
    addBox(0.8, 8.5, 0.8, cx, 36.2, cz, 0x334155);
    addBox(1.5, 1.5, 1.5, cx, 40.5, cz, 0xef4444, { collide: false, emissive: 0xef4444, emissiveIntensity: 0.75 });
    highRoutes.push([{ x: cx, z: cz + 16 }, { x: cx, z: cz }]);
    pickupSpots.push([cx, 1.5, cz]);
  }

  function addFactoryFrenzy(cx, cz) {
    // Massive industrial Factory Frenzy hall with twin soaring 26m smokestacks!
    addEnterableHall(cx, cz, 36, 24, 9.0, 0xd6d3d1, 0x44403c, 0xf97316, 'Factory Frenzy');
    // Twin colossal climbable smokestacks
    [-11, 11].forEach(ox => {
      addBox(4.2, 26.0, 4.2, cx + ox, 13.0, cz - 14.5, 0x57534e);
      addBox(4.8, 1.1, 4.8, cx + ox, 26.2, cz - 14.5, 0xef4444);
    });
    pickupSpots.push([cx, 1.5, cz]);
  }

  function addManicMansion(cx, cz) {
    // Colossal Manic Mansion manor with grand portico, twin wings & tall slate roof!
    addEnterableHall(cx, cz, 34, 22, 9.2, 0xfef3c7, 0x451a03, 0x92400e, 'Manic Mansion');
    addBox(36, 2.2, 24, cx, 10.6, cz, 0x292524);
    addBox(24, 3.0, 14, cx, 13.0, cz, 0x1c1917);
    // Grand front portico columns
    [-5.5, 5.5].forEach(ox => addBox(1.2, 8.8, 1.2, cx + ox, 4.4, cz + 13.5, 0xf8fafc));
    addBox(13.5, 0.9, 5.0, cx, 9.0, cz + 13.5, 0x451a03);
    pickupSpots.push([cx, 1.5, cz]);
  }

  // === STRICT 3D ARCHITECTURAL STAIRCASE (SOLID TREADS + NOSING + SLOPED STRINGERS + HANDRAILS) ===
  function addStaircaseFlight(x, z, yStart, yEnd, dir = 'z', width = 3.2, color = 0x94a3b8, runLength = null) {
    const height = yEnd - yStart;
    const absH = Math.abs(height);
    const steps = Math.max(6, Math.ceil(absH / 0.42)); // <= 0.42m per step for effortless auto-step!
    const stepH = height / steps;
    const runTotal = runLength || Math.max(4.4, absH * 1.48);
    const stepRun = runTotal / steps;
    const nosingCol = 0x1e293b;
    const railCol = 0x334155;
    const railMat = new THREE.MeshStandardMaterial({ color: railCol, metalness: 0.55, roughness: 0.35 });
    const stringerLen = Math.hypot(runTotal, absH);
    const reverse = dir.endsWith('-reverse');
    const axis = dir.startsWith('z') ? 'z' : 'x';
    const signedSlope = Math.atan2(height, runTotal) * (reverse ? -1 : 1);

    for (let i = 0; i < steps; i++) {
      const stepTop = yStart + stepH * (i + 1);
      const stepThick = Math.max(0.32, Math.abs(stepH) + 0.08);
      const sy = stepTop - stepThick * 0.5;
      const offset = (reverse ? 1 : -1) * (runTotal / 2 - stepRun * (i + 0.5));
      if (axis === 'z') {
        addBox(width, stepThick, stepRun + 0.12, x, sy, z + offset, color, { stairStep: true });
        // Crisp dark front nosing strip so every stair edge reads unmistakably!
        addBox(width + 0.04, 0.07, 0.10, x, stepTop - 0.02, z + offset + (reverse ? 1 : -1) * stepRun * 0.46, nosingCol, { collide: false });
      } else {
        addBox(stepRun + 0.12, stepThick, width, x + offset, sy, z, color, { stairStep: true });
        addBox(0.10, 0.07, width + 0.04, x + offset + (reverse ? 1 : -1) * stepRun * 0.46, stepTop - 0.02, z, nosingCol, { collide: false });
      }
      // Vertical balusters every 2 steps on both sides
      if (i % 2 === 0 || i === steps - 1) {
        [-width / 2 + 0.08, width / 2 - 0.08].forEach(side => {
          if (axis === 'z') addBox(0.10, 1.0, 0.10, x + side, stepTop + 0.5, z + offset, railCol, { collide: false });
          else addBox(0.10, 1.0, 0.10, x + offset, stepTop + 0.5, z + side, railCol, { collide: false });
        });
      }
    }
    // Twin sloped structural stringers + twin raised handrails aligned mathematically to slope!
    [-width / 2 + 0.08, width / 2 - 0.08].forEach(side => {
      const sGeo = (axis === 'z')
        ? new THREE.BoxGeometry(0.18, 0.28, stringerLen)
        : new THREE.BoxGeometry(stringerLen, 0.28, 0.18);
      const sMesh = new THREE.Mesh(sGeo, railMat);
      const hGeo = (axis === 'z')
        ? new THREE.BoxGeometry(0.11, 0.11, stringerLen + 0.2)
        : new THREE.BoxGeometry(stringerLen + 0.2, 0.11, 0.11);
      const hMesh = new THREE.Mesh(hGeo, railMat);
      if (axis === 'z') {
        sMesh.position.set(x + side, (yStart + yEnd) * 0.5 - 0.12, z);
        sMesh.rotation.x = -signedSlope;
        hMesh.position.set(x + side, (yStart + yEnd) * 0.5 + 1.0, z);
        hMesh.rotation.x = -signedSlope;
      } else {
        sMesh.position.set(x, (yStart + yEnd) * 0.5 - 0.12, z + side);
        sMesh.rotation.z = signedSlope;
        hMesh.position.set(x, (yStart + yEnd) * 0.5 + 1.0, z + side);
        hMesh.rotation.z = signedSlope;
      }
      worldGroup.add(sMesh, hMesh);
    });
  }


  // U-return staircase with clear, non-overlapping flight/landing geometry.
  // The flights stop at the INNER edges of the landings: no landing slab covers
  // the first or last treads, which would otherwise create a blocking step.
  function addSwitchbackStaircase(x, z, yStart, yEnd, axis = 'z', width = 3.2, color = 0x94a3b8, runLength = 4.0) {
    const midY = (yStart + yEnd) * 0.5;
    const laneOffset = (width + 0.4) * 0.5;
    const landingSpan = width * 2 + 0.4;
    const landingDepth = 0.82;
    const flightRun = Math.max(1.2, runLength - landingDepth * 2);
    const landingEnd = runLength * 0.5 - landingDepth * 0.5;
    const addLanding = (y, along) => {
      if (axis === 'z') addBox(landingSpan, 0.18, landingDepth, x, y - 0.09, z + along, color, { staticBase: true });
      else addBox(landingDepth, 0.18, landingSpan, x + along, y - 0.09, z, color, { staticBase: true });
    };

    // Both floor landings occupy the near end; the shared mid-landing is far end.
    addLanding(yStart, -landingEnd);
    addLanding(yEnd, -landingEnd);
    addLanding(midY, landingEnd);

    // Each flight begins/ends exactly at the clear edge of its landing.
    if (axis === 'z') {
      addStaircaseFlight(x - laneOffset, z, yStart, midY, 'z', width, color, flightRun);
      addStaircaseFlight(x + laneOffset, z, midY, yEnd, 'z-reverse', width, color, flightRun);
    } else {
      addStaircaseFlight(x, z - laneOffset, yStart, midY, 'x', width, color, flightRun);
      addStaircaseFlight(x, z + laneOffset, midY, yEnd, 'x-reverse', width, color, flightRun);
    }
  }

  // === RICH INTERIOR FURNITURE ENGINE (ALL PROPS GROUNDED STRICTLY AT floorY!) ===
  function addInteriorFurniture(cx, cz, floorY, w, d, style = 'hall') {
    const p = (bw, bh, bd, ox, oz, col, opts = {}) => addBox(bw, bh, bd, cx + ox, floorY + bh * 0.5, cz + oz, col, opts);
    // Overhead ceiling light strip
    addBox(Math.min(w * 0.5, 6.0), 0.18, 0.9, cx, floorY + 3.85, cz, 0xfef08a, { collide: false, emissive: 0xfde047, emissiveIntensity: 0.55 });
    // Entry floor mat inside doorway (strictly keeps doorway path open!)
    addBox(3.4, 0.06, 2.0, cx, floorY + 0.03, cz + d * 0.34, 0x334155, { collide: false });

    if (style === 'bank') {
      p(w - 3.6, 1.1, 1.1, 0, -d * 0.16, 0x78350f); // Teller counter
      p(w - 3.6, 1.0, 0.15, 0, -d * 0.16, 0x38bdf8, { collide: false, roughness: 0.15 }); // Glass divider
      p(3.2, 2.6, 0.8, -w * 0.25, -d * 0.4, 0x475569); // Vault door
      p(1.6, 0.7, 1.2, w * 0.26, -d * 0.34, 0xfbbf24); // Gold stack!
      p(2.4, 0.55, 0.9, -w * 0.28, d * 0.12, 0x1e3a8a); // Customer bench
    } else if (style === 'firestation') {
      // Parked red voxel Fire Truck inside bay!
      p(2.8, 1.5, 5.4, -w * 0.18, -d * 0.05, 0xdc2626);
      p(2.6, 0.9, 1.8, -w * 0.18, -d * 0.05 + 1.8, 0xe2e8f0);
      p(1.2, 2.2, 4.2, w * 0.34, -d * 0.15, 0x475569); // Gear lockers
      p(2.4, 0.8, 1.2, w * 0.26, d * 0.18, 0x78350f); // Dispatch desk
    } else if (style === 'library') {
      [-w * 0.32, w * 0.32].forEach(ox => {
        p(1.0, 2.8, 4.2, ox, -d * 0.18, 0x78350f); // Tall bookshelves
        p(0.85, 2.2, 3.6, ox, -d * 0.18, 0xdc2626, { collide: false });
      });
      p(2.8, 0.78, 1.4, -w * 0.12, d * 0.05, 0x92400e); // Reading table
      p(0.55, 0.48, 0.55, -w * 0.12, d * 0.16, 0x334155);
      p(2.6, 1.0, 1.1, w * 0.18, d * 0.18, 0x451a03); // Checkout desk
    } else if (style === 'cafe' || style === 'bistro') {
      p(w * 0.58, 1.0, 1.3, 0, -d * 0.28, 0x78350f); // Espresso/bistro counter
      p(1.4, 0.65, 0.9, -w * 0.18, -d * 0.28, 0x334155); // Coffee machine
      [-w * 0.28, w * 0.28].forEach(ox => {
        p(2.0, 0.75, 1.2, ox, d * 0.08, 0xd97706); // Dining tables
        p(0.55, 0.45, 0.55, ox, d * 0.20, 0x92400e);
      });
    } else if (style === 'gym') {
      p(w * 0.38, 0.16, d * 0.38, -w * 0.22, -d * 0.12, 0x2563eb, { collide: false }); // Exercise mat
      [-w * 0.28, -w * 0.08].forEach(ox => p(1.0, 0.9, 2.2, ox, -d * 0.25, 0x1e293b)); // Treadmills
      p(2.2, 0.55, 0.75, w * 0.26, -d * 0.18, 0x334155); // Weight bench
      p(0.6, 1.4, 0.6, w * 0.34, d * 0.15, 0x0f172a); // Dumbbell rack
    } else if (style === 'lab' || style === 'observatory') {
      p(3.2, 1.6, 1.0, -w * 0.24, -d * 0.32, 0x0ea5e9, { roughness: 0.12 }); // Glass tank / console
      p(2.8, 0.85, 1.2, w * 0.22, -d * 0.24, 0x475569); // Lab bench
      p(1.2, 2.1, 0.9, w * 0.35, d * 0.12, 0x0f172a); // Server rack
      p(0.9, 0.5, 0.15, w * 0.35, d * 0.12, 0x22c55e, { collide: false, emissive: 0x22c55e, emissiveIntensity: 0.6 });
    } else if (style === 'clinic') {
      [-w * 0.28, w * 0.28].forEach(ox => {
        p(1.6, 0.65, 2.6, ox, -d * 0.20, 0xf8fafc); // Hospital bed
        p(1.4, 0.35, 0.7, ox, -d * 0.30, 0x38bdf8); // Pillow/blanket
      });
      p(2.4, 0.95, 1.0, 0, -d * 0.32, 0x10b981); // Medicine counter
    } else if (style === 'cinema') {
      p(w - 3.0, 2.8, 0.3, 0, -d * 0.40, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.45 }); // Giant screen
      [-w * 0.24, 0, w * 0.24].forEach(ox => {
        p(1.8, 0.7, 0.9, ox, -d * 0.06, 0xdc2626); // Red seat rows
        p(1.8, 0.7, 0.9, ox, d * 0.14, 0x991b1b);
      });
    } else if (style === 'arcade') {
      [-w * 0.34, -w * 0.18, w * 0.18, w * 0.34].forEach((ox, idx) => {
        p(0.95, 1.9, 0.95, ox, -d * 0.30, idx % 2 === 0 ? 0x7c3aed : 0xec4899); // Arcade cabinets
        p(0.7, 0.6, 0.15, ox, -d * 0.22, 0x38bdf8, { collide: false, emissive: 0x38bdf8, emissiveIntensity: 0.65 });
      });
      p(2.8, 0.8, 1.5, 0, d * 0.04, 0x0ea5e9); // Air hockey table
    } else if (style === 'museum') {
      [-w * 0.24, w * 0.24].forEach(ox => {
        p(1.3, 1.0, 1.3, ox, -d * 0.14, 0xf8fafc); // Marble plinth
        p(0.75, 0.75, 0.75, ox, -d * 0.14, 0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.4 }); // Relic!
      });
      p(2.4, 0.55, 0.9, 0, d * 0.12, 0x7c2d12);
    } else if (style === 'police') {
      p(3.6, 2.4, 0.25, -w * 0.26, -d * 0.30, 0x334155); // Holding cell bars
      p(2.8, 0.88, 1.2, w * 0.22, -d * 0.18, 0x1e3a8a); // Dispatch desk
      p(1.4, 2.0, 0.8, w * 0.34, d * 0.14, 0x64748b); // Evidence shelf
    } else if (style === 'bakery') {
      p(2.8, 1.9, 1.6, -w * 0.25, -d * 0.32, 0xb45309); // Stone oven
      p(1.4, 0.7, 0.2, -w * 0.25, -d * 0.21, 0xf97316, { collide: false, emissive: 0xf97316, emissiveIntensity: 0.7 });
      p(3.2, 0.95, 1.1, w * 0.20, -d * 0.12, 0xd97706); // Bread counter
      p(1.1, 0.75, 1.1, -w * 0.30, d * 0.16, 0xfef3c7); // Flour sack
    } else if (style === 'school') {
      p(w - 4.0, 1.8, 0.2, 0, -d * 0.40, 0x0f766e); // Chalkboard
      [-w * 0.24, w * 0.24].forEach(ox => {
        p(1.9, 0.72, 1.0, ox, -d * 0.08, 0xb45309); // Student desks
        p(1.9, 0.72, 1.0, ox, d * 0.14, 0xb45309);
      });
    } else if (style === 'chapel') {
      p(2.4, 1.0, 1.2, 0, -d * 0.32, 0xfef3c7); // Altar
      [-w * 0.26, w * 0.26].forEach(ox => {
        p(2.4, 0.65, 0.85, ox, -d * 0.04, 0x78350f); // Pew rows
        p(2.4, 0.65, 0.85, ox, d * 0.16, 0x78350f);
      });
    } else if (style === 'lodge') {
      p(2.4, 2.4, 1.2, 0, -d * 0.36, 0x57534e); // Stone fireplace
      p(1.0, 0.7, 0.2, 0, -d * 0.26, 0xf97316, { collide: false, emissive: 0xf97316, emissiveIntensity: 0.75 });
      p(2.8, 0.68, 1.1, -w * 0.24, d * 0.05, 0x991b1b); // Cozy sofa
      p(2.2, 0.75, 1.2, w * 0.24, d * 0.05, 0x78350f); // Timber table
    } else {
      // Rich default hall / lobby / surf / spice / coastguard furniture
      p(3.8, 1.0, 1.3, 0, -d * 0.28, 0x78350f); // Reception / service counter
      p(2.4, 0.65, 1.0, -w * 0.28, d * 0.06, 0x334155); // Seating sofa
      p(2.0, 0.78, 1.1, w * 0.28, d * 0.06, 0x92400e); // Display table
      p(1.0, 1.4, 1.0, -w * 0.34, -d * 0.30, 0x16a34a); // Potted planter
    }
  }

  // === AIRTIGHT DETAILED ENTERABLE BUILDING (FOUNDATION + WALLS + DOOR + ROOF + FULL INTERIOR!) ===
  function addDetailedBuilding(cx, cz, w, d, h, wallCol, roofCol, accentCol, style = 'hall', label = 'Building') {
    const floorY = 0.45;
    const doorW = Math.min(5.4, w * 0.42);
    const doorH = 3.8;
    // 1. Solid foundation strictly flush on y=0
    addBox(w + 0.6, floorY, d + 0.6, cx, floorY * 0.5, cz, 0x94a3b8, { staticBase: true });
    // 2. Back, Left, Right walls strictly seated on foundation (y = floorY .. floorY + h)
    addBox(w, h, 0.65, cx, floorY + h * 0.5, cz - d / 2, wallCol);
    addBox(0.65, h, d, cx - w / 2, floorY + h * 0.5, cz, wallCol);
    addBox(0.65, h, d, cx + w / 2, floorY + h * 0.5, cz, wallCol);
    // 3. Front wall framed cleanly around hinged interactive door
    const sideW = (w - doorW) / 2;
    addBox(sideW, h, 0.65, cx - doorW / 2 - sideW / 2, floorY + h * 0.5, cz + d / 2, wallCol);
    addBox(sideW, h, 0.65, cx + doorW / 2 + sideW / 2, floorY + h * 0.5, cz + d / 2, wallCol);
    addBox(doorW, Math.max(0.5, h - doorH), 0.65, cx, floorY + doorH + (h - doorH) * 0.5, cz + d / 2, accentCol);
    // Glowing entrance header sign
    addBox(doorW + 1.2, 0.45, 0.35, cx, floorY + doorH + 0.55, cz + d / 2 + 0.38, accentCol, { collide: false, emissive: accentCol, emissiveIntensity: 0.38 });
    addInteractiveDoor(cx, floorY, cz + d / 2, doorW - 0.25, doorH - 0.1, 0.42, 0x78350f, `${label} Door`);
    // 3b. Exterior window grid + trim (visual depth, non-colliding glass panes)
    const winW = Math.max(1.1, Math.min(2.0, w / 7));
    const winH = Math.max(1.0, Math.min(1.6, h / 4.5));
    const winStepX = Math.max(2.6, w / 4.2);
    const winStepZ = Math.max(2.6, d / 3.2);
    const glassCol = 0x93c5fd;
    // Back wall windows
    for (let gx = -w / 2 + winStepX * 0.6; gx <= w / 2 - winStepX * 0.6; gx += winStepX) {
      for (let gy = floorY + winH * 0.9; gy <= floorY + h - winH * 0.9; gy += winH * 2.0) {
        addBox(winW, winH, 0.12, cx + gx, gy + winH * 0.5, cz - d / 2 - 0.05, glassCol, { collide: false, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.35 });
        addBox(winW + 0.28, winH + 0.22, 0.08, cx + gx, gy + winH * 0.5, cz - d / 2 - 0.12, 0x1e293b, { collide: false });
      }
    }
    // Side wall windows
    for (let gz = -d / 2 + winStepZ * 0.6; gz <= d / 2 - winStepZ * 0.6; gz += winStepZ) {
      for (let gy = floorY + winH * 0.9; gy <= floorY + h - winH * 0.9; gy += winH * 2.0) {
        addBox(0.12, winH, winW, cx - w / 2 - 0.05, gy + winH * 0.5, cz + gz, glassCol, { collide: false, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.35 });
        addBox(0.08, winH + 0.22, winW + 0.28, cx - w / 2 - 0.12, gy + winH * 0.5, cz + gz, 0x1e293b, { collide: false });
        addBox(0.12, winH, winW, cx + w / 2 + 0.05, gy + winH * 0.5, cz + gz, glassCol, { collide: false, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.35 });
        addBox(0.08, winH + 0.22, winW + 0.28, cx + w / 2 + 0.12, gy + winH * 0.5, cz + gz, 0x1e293b, { collide: false });
      }
    }
    // Front wall windows (above door lintel only)
    for (let gx = -w / 2 + winStepX * 0.6; gx <= w / 2 - winStepX * 0.6; gx += winStepX) {
      for (let gy = floorY + doorH + 0.4; gy <= floorY + h - winH * 0.9; gy += winH * 2.0) {
        if (Math.abs(gx) < doorW / 2 + 0.6) continue;
        addBox(winW, winH, 0.12, cx + gx, gy + winH * 0.5, cz + d / 2 + 0.05, glassCol, { collide: false, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.35 });
        addBox(winW + 0.28, winH + 0.22, 0.08, cx + gx, gy + winH * 0.5, cz + d / 2 + 0.12, 0x1e293b, { collide: false });
      }
    }
    // Corner exterior trim columns
    [[-w/2, -d/2], [w/2, -d/2], [-w/2, d/2], [w/2, d/2]].forEach(([ox, oz]) => {
      addBox(0.55, h + 0.15, 0.55, cx + ox, floorY + (h + 0.15) * 0.5, cz + oz, 0x1e293b, { collide: false });
    });
    // 4. Roof slab seated strictly flush on top of all 4 walls + parapet lip
    addBox(w + 1.0, 0.72, d + 1.0, cx, floorY + h + 0.36, cz, roofCol);
    // 5. Thematic rooftop landmark crown (zero floating!)
    if (style === 'chapel' || style === 'clinic') {
      addBox(2.4, 2.2, 2.4, cx, floorY + h + 1.82, cz, wallCol);
      addBox(0.55, 2.2, 0.55, cx, floorY + h + 3.8, cz, 0xef4444, { collide: false });
      addBox(1.6, 0.45, 0.45, cx, floorY + h + 4.1, cz, 0xef4444, { collide: false });
    } else if (style === 'observatory' || style === 'coastguard') {
      addBox(4.0, 2.6, 4.0, cx, floorY + h + 2.02, cz, 0xe2e8f0);
      addBox(0.45, 4.8, 0.45, cx, floorY + h + 5.7, cz, 0x334155);
    } else {
      addBox(Math.min(w * 0.4, 4.2), 1.0, 2.6, cx - w * 0.18, floorY + h + 1.22, cz - d * 0.15, 0x475569);
    }
    // 6. Full grounded interior furniture!
    addInteriorFurniture(cx, cz, floorY, w - 1.2, d - 1.2, style);
    // 7. Shelter registration for player & bots
    addShelter(cx, floorY, floorY + h, cz, w - 1.0, d - 1.0);
    shelterPoints.push({ x: cx, z: cz });
  }

  // === COLOSSAL 15-STORY ROBLOXIA HQ SKYSCRAPER (~63m TALL!) WITH STAIRS + 15-FLOOR ELEVATOR ===
  function addRobloxiaHQ(cx, cz) {
    const w = 32, d = 22, floors = 15, fh = 4.2;
    const totalH = floors * fh; // 63 meters tall!
    // Ground floor enterable grand lobby; leave the elevator shaft open from the very first floor.
    const elevX = cx - w / 2 + 3.0, elevZ = cz;
    const stairX = cx + 8.5;
    // Put the stair entrance beyond the ground-floor bank counter; keep the shaft clear on every level.
    const stairZ = cz + 3.0;
    const hqOpenings = [{ x: elevX, z: elevZ, w: 5.8, d: 5.8 }, { x: stairX, z: stairZ, w: 7.4, d: 5.2 }];
    addFloorWithOpenings(w, 0.5, d, cx, 0.25, cz, hqOpenings, 0xcbd5e1);
    addBox(w, fh, 0.85, cx, fh / 2 + 0.2, cz - d / 2, 0x1e293b);
    addBox(0.85, fh, d, cx - w / 2, fh / 2 + 0.2, cz, 0x1e293b);
    addBox(0.85, fh, d, cx + w / 2, fh / 2 + 0.2, cz, 0x1e293b);
    // Wide front lobby entrance + hinged glass door
    const doorW = 6.2;
    const sideW = (w - doorW) / 2;
    addBox(sideW, fh, 0.85, cx - doorW / 2 - sideW / 2, fh / 2 + 0.2, cz + d / 2, 0x334155);
    addBox(sideW, fh, 0.85, cx + doorW / 2 + sideW / 2, fh / 2 + 0.2, cz + d / 2, 0x334155);
    addInteractiveDoor(cx, 0.35, cz + d / 2, 5.2, 3.8, 0.45, 0x0ea5e9, 'Robloxia HQ');
    addInteriorFurniture(cx + 3.0, cz, 0.5, w - 9.0, d - 4.0, 'bank');

    // Upper 14 floors with alternating slate/blue-glass curtain bands & real interior stairs!
    for (let f = 1; f < floors; f++) {
      const fy = f * fh;
      // Full structural floor with aligned elevator and stairwell apertures on every level.
      addFloorWithOpenings(w, 0.55, d, cx, fy + 0.25, cz, hqOpenings, (f % 3 === 0) ? 0x0f172a : 0x334155);
      // Exterior glass curtain bands around the skyscraper
      const glassCol = (f % 2 === 0) ? 0x38bdf8 : 0x0284c7;
      addBox(w + 0.4, 2.4, 0.45, cx, fy + 2.1, cz - d / 2, glassCol, { collide: false });
      addBox(w + 0.4, 2.4, 0.45, cx, fy + 2.1, cz + d / 2, glassCol, { collide: false });
      addBox(0.45, 2.4, d + 0.4, cx - w / 2, fy + 2.1, cz, glassCol, { collide: false });
      addBox(0.45, 2.4, d + 0.4, cx + w / 2, fy + 2.1, cz, glassCol, { collide: false });
      // Corner steel mega-columns
      [[-w/2+0.6,-d/2+0.6],[w/2-0.6,-d/2+0.6],[-w/2+0.6,d/2-0.6],[w/2-0.6,d/2-0.6]].forEach(([ox,oz]) => {
        addBox(1.5, fh, 1.5, cx + ox, fy + fh / 2, cz + oz, 0x0f172a);
      });
      // Continuous switchback stairs: each landing meets the next flight at the same end.
      addSwitchbackStaircase(stairX, stairZ, (f - 1) * fh + 0.525, fy + 0.525, 'z', 3.2, 0x94a3b8, 4.0);
    }
    // Final flight connects the highest occupied floor to the rooftop landing.
    addSwitchbackStaircase(stairX, stairZ, (floors - 1) * fh + 0.525, totalH + 0.52, 'z', 3.2, 0x94a3b8, 4.0);
    // Rooftop crown, helipad ring & glowing red aviation beacon (~69m high!)
    // Rooftop helipad remains walkable around the lift and stairwell exits.
    addFloorWithOpenings(w + 1.4, 0.55, d + 1.4, cx, totalH + 0.245, cz, hqOpenings, 0x0f172a);
    addBox(10.0, 0.25, 10.0, cx + 4, totalH + 1.15, cz, 0xfbbf24, { collide: false });
    addBox(1.2, 7.5, 1.2, cx, totalH + 4.8, cz, 0x475569);
    addBox(2.0, 2.0, 2.0, cx, totalH + 8.8, cz, 0xef4444, { collide: false, emissive: 0xef4444, emissiveIntensity: 0.9 });

    // High-speed 15-floor interior glass elevator!
    addElevator(elevX, elevZ, floors, fh, 0x38bdf8, 'Robloxia HQ Elev');
    addShelter(cx, 0, fh, cz, w - 1.4, d - 1.4);
    shelterPoints.push({ x: cx, z: cz });
    highRoutes.push([{ x: cx, z: cz + d / 2 + 4 }, { x: cx, z: cz }]);
    pickupSpots.push([cx, 1.5, cz], [cx, fh * 5 + 1.2, cz], [cx, totalH + 2.0, cz]);
  }

  function addElevator(x, z, floors = 4, fh = 4.2, color = 0x0ea5e9, label = 'Elevator') {
    const w = 4.6, d = 4.6;
    [[-w/2 - 0.1, -d/2 - 0.1], [w/2 + 0.1, -d/2 - 0.1], [-w/2 - 0.1, d/2 + 0.1], [w/2 + 0.1, d/2 + 0.1]].forEach(([ox, oz]) => {
      addBox(0.22, floors * fh + 4.1, 0.22, x + ox, (floors * fh + 4.1) / 2, z + oz, 0x334155, { staticBase: true, collide: false });
    });

    const cabin = new THREE.Group();
    cabin.position.set(x, 0.28, z);

    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.48, d),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
    );
    cabin.add(floorMesh);

    const wallMat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.36, roughness: 0.15, metalness: 0.35 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, 3.5, 0.16), wallMat);
    backWall.position.set(0, 1.97, -d/2 + 0.08); cabin.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.5, d), wallMat);
    leftWall.position.set(-w/2 + 0.08, 1.97, 0); cabin.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.5, d), wallMat);
    rightWall.position.set(w/2 - 0.08, 1.97, 0); cabin.add(rightWall);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.22, d + 0.1), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 }));
    roof.position.set(0, 3.76, 0); cabin.add(roof);
    const lightBulb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lightBulb.position.set(0, 3.63, 0); cabin.add(lightBulb);

    const doorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.25 });
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.04, 3.45, 0.16), doorMat);
    doorL.position.set(-w / 4, 1.95, d / 2 - 0.08); cabin.add(doorL);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.04, 3.45, 0.16), doorMat);
    doorR.position.set(w / 4, 1.95, d / 2 - 0.08); cabin.add(doorR);

    worldGroup.add(cabin);

    const col = { minX: x - w/2, maxX: x + w/2, minY: 0.04, maxY: 0.52, minZ: z - d/2, maxZ: z + d/2, mesh: floorMesh, destructible: false, disabled: false };
    // Solid colliders for all 3 glass/steel cabin walls, roof, and sliding front doors
    const backCol  = { minX: x - w/2, maxX: x + w/2, minY: 0.79, maxY: 4.29, minZ: z - d/2, maxZ: z - d/2 + 0.22, mesh: backWall, destructible: false, disabled: false };
    const leftCol  = { minX: x - w/2, maxX: x - w/2 + 0.22, minY: 0.79, maxY: 4.29, minZ: z - d/2, maxZ: z + d/2, mesh: leftWall, destructible: false, disabled: false };
    const rightCol = { minX: x + w/2 - 0.22, maxX: x + w/2, minY: 0.79, maxY: 4.29, minZ: z - d/2, maxZ: z + d/2, mesh: rightWall, destructible: false, disabled: false };
    const roofCol  = { minX: x - w/2, maxX: x + w/2, minY: 4.19, maxY: 4.42, minZ: z - d/2, maxZ: z + d/2, mesh: roof, destructible: false, disabled: false };
    const doorCol  = { minX: x - w/2, maxX: x + w/2, minY: 0.79, maxY: 4.24, minZ: z + d/2 - 0.22, maxZ: z + d/2 + 0.05, mesh: doorL, destructible: false, disabled: true };
    colliders.push(col, backCol, leftCol, rightCol, roofCol, doorCol);
    const el = { cabin, mesh: floorMesh, doorL, doorR, col, backCol, leftCol, rightCol, roofCol, doorCol, x, z, w, d, fh, floors, currentFloor: 0, targetFloor: 0, y: 0.28, label, doorOpen: true, doorSlide: 1.0 };
    elevators.push(el);
    // The complete moving cabin (floor, walls, roof and doors) is one damageable assembly.
    const cabinHp = 260 + floors * 18;
    destructibles.push({ mesh: cabin, w: w, h: 4.2, d: d, color, origPos: cabin.position.clone(), origRot: cabin.rotation.clone(), vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, fallen: false, bounces: 0, hp: cabinHp, maxHp: cabinHp, colliderRef: col, colliderRefs: [col, backCol, leftCol, rightCol, roofCol, doorCol], elevatorRef: el, isElevatorCabin: true });
    return el;
  }

  function addQuarantineZone(cx, cz) {
    const qw = 18, qd = 14, qh = 4.6;
    const doorW = 4.2;
    addBox(qw, 0.35, qd, cx, 0.17, cz, 0xe2e8f0, { staticBase: true });
    addBox(qw + 1.0, 0.2, qd + 1.0, cx, 0.1, cz, 0xeab308, { staticBase: true, collide: false });
    [[-qw/2+0.4,-qd/2+0.4],[qw/2-0.4,-qd/2+0.4],[-qw/2+0.4,qd/2-0.4],[qw/2-0.4,qd/2-0.4]].forEach(([ox,oz]) => {
      addBox(0.8, qh, 0.8, cx+ox, qh/2+0.2, cz+oz, 0x0f172a, { staticBase: true });
    });
    addBox(qw, qh, 0.55, cx, qh/2+0.2, cz - qd/2, 0x10b981, { staticBase: true, roughness: 0.25 });
    addBox(0.55, qh, qd, cx - qw/2, qh/2+0.2, cz, 0x10b981, { staticBase: true, roughness: 0.25 });
    addBox(0.55, qh, qd, cx + qw/2, qh/2+0.2, cz, 0x10b981, { staticBase: true, roughness: 0.25 });
    const sideW = (qw - doorW) / 2;
    addBox(sideW, qh, 0.55, cx - doorW/2 - sideW/2, qh/2+0.2, cz + qd/2, 0x0f766e, { staticBase: true });
    addBox(sideW, qh, 0.55, cx + doorW/2 + sideW/2, qh/2+0.2, cz + qd/2, 0x0f766e, { staticBase: true });
    addBox(doorW, qh - 3.6, 0.55, cx, 3.6 + (qh - 3.6)/2 + 0.2, cz + qd/2, 0x0f766e, { staticBase: true });
    addBox(qw + 0.8, 0.65, qd + 0.8, cx, qh + 0.5, cz, 0x0f172a, { staticBase: true });
    addBox(3.8, 0.25, 1.1, cx, qh + 0.92, cz, 0xef4444, { collide: false, emissive: 0xef4444, emissiveIntensity: 0.7 });
    addBox(1.1, 0.25, 3.8, cx, qh + 0.92, cz, 0xef4444, { collide: false, emissive: 0xef4444, emissiveIntensity: 0.7 });
    addBox(3.6, 0.7, 1.8, cx - 5.2, 0.7, cz - 3.5, 0xf8fafc, { staticBase: true });
    addBox(3.6, 0.7, 1.8, cx + 5.2, 0.7, cz - 3.5, 0xf8fafc, { staticBase: true });
    addShelter(cx, 0.2, qh, cz, qw - 1.2, qd - 1.2);
    const door = addInteractiveDoor(cx, 0.35, cz + qd/2, doorW, 3.6, 0.45, 0x059669, 'Quarantine Door');
    quarantineZones.push({ minX: cx - qw/2, maxX: cx + qw/2, minZ: cz - qd/2, maxZ: cz + qd/2, door });
  }


  // Procedural Canvas Textures for sharp, rich, detailed 3D architecture (works offline, zero CORS!)
  const TEX_CACHE = {};
  function makeCanvasTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
    if (TEX_CACHE[key]) return TEX_CACHE[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.NearestFilter !== undefined) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
    }
    if (tex.generateMipmaps !== undefined) tex.generateMipmaps = false;
    if (tex.wrapS !== undefined) tex.wrapS = THREE.RepeatWrapping || 1000;
    if (tex.wrapT !== undefined) tex.wrapT = THREE.RepeatWrapping || 1000;
    if (tex.repeat && tex.repeat.set) tex.repeat.set(repeatX, repeatY);
    TEX_CACHE[key] = tex;
    return tex;
  }



  function getArchitecturalTexture(w, h, d, color) {
    if (w >= 150 && d >= 150) {
      // Terrain ground texture with subtle grid/grain variation
      return makeCanvasTex('terrain_' + color, 256, 256, (ctx, cw, ch) => {
        ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ctx.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 420; i++) {
          const alpha = (i % 2 === 0 ? 0.06 : 0.045);
          ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
          ctx.fillRect((i * 73) % cw, (i * 41) % ch, 8, 8);
        }
        // Crisp 100% voxel block grid bevels (32px tile grid)
        for (let gx = 0; gx < cw; gx += 32) {
          for (let gy = 0; gy < ch; gy += 32) {
            ctx.strokeStyle = 'rgba(255,255,255,0.06)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(gx, gy + 32); ctx.lineTo(gx, gy); ctx.lineTo(gx + 32, gy); ctx.stroke();
            ctx.strokeStyle = 'rgba(0,0,0,0.14)';
            ctx.beginPath(); ctx.moveTo(gx + 32, gy); ctx.lineTo(gx + 32, gy + 32); ctx.lineTo(gx, gy + 32); ctx.stroke();
          }
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.10)';
        ctx.lineWidth = 2;
        for (let g = 0; g < cw; g += 32) {
          ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, ch); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(cw, g); ctx.stroke();
        }
      }, 12, 12);
    }
    if (h >= 2.8 && (w >= 4 || d >= 4)) {
      // Building concrete / panel texture with subtle architectural seams
      return makeCanvasTex('wall_' + color, 128, 128, (ctx, cw, ch) => {
        ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 2;
        for (let y = 0; y < ch; y += 32) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke();
        }
        for (let x = 0; x < cw; x += 32) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        ctx.fillRect(0, 0, cw, 6);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, ch - 6, cw, 6);
      }, Math.max(1, Math.round(Math.max(w, d) / 6)), Math.max(1, Math.round(h / 4)));
    }
    return null;
  }
