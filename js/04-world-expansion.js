// Ten handcrafted expansion arenas. Each map uses shared collision-aware
// architectural primitives so doors, shelters, pickups and bot navigation work.
(function () {
  const EXPANSION_MAPS = {
    megacity: { ground: 0x334155, trim: 0x0f172a, wall: 0x1e293b, roof: 0x111827, accent: 0x22d3ee, style: 'bank', label: 'Aether Financial Spire' },
    airport: { ground: 0x64748b, trim: 0x1e293b, wall: 0xe2e8f0, roof: 0x334155, accent: 0x38bdf8, style: 'observatory', label: 'International Terminal' },
    canyon: { ground: 0xb45309, trim: 0x78350f, wall: 0xd6d3d1, roof: 0x57534e, accent: 0xfbbf24, style: 'museum', label: 'Redstone Hydro Dam' },
    harbor: { ground: 0x475569, trim: 0x1e293b, wall: 0xcbd5e1, roof: 0x0f172a, accent: 0x0ea5e9, style: 'coastguard', label: 'Admiralty Exchange' },
    jungle: { ground: 0x166534, trim: 0x422006, wall: 0xfef3c7, roof: 0x365314, accent: 0x4ade80, style: 'lab', label: 'Canopy Research Citadel' },
    volcano: { ground: 0x292524, trim: 0x450a0a, wall: 0x57534e, roof: 0x1c1917, accent: 0xf97316, style: 'firestation', label: 'Caldera Geothermal Core' },
    industrial: { ground: 0x475569, trim: 0x0f172a, wall: 0x94a3b8, roof: 0x1e293b, accent: 0xf59e0b, style: 'factory', label: 'Titan Refinery' },
    castle: { ground: 0x64748b, trim: 0x1e293b, wall: 0xd6d3d1, roof: 0x334155, accent: 0xc4b5fd, style: 'chapel', label: 'Highland Crown Keep' },
    stadium: { ground: 0x0f766e, trim: 0x134e4a, wall: 0xe2e8f0, roof: 0x0f172a, accent: 0x2dd4bf, style: 'gym', label: 'Olympic Grand Arena' },
    spaceport: { ground: 0x18181b, trim: 0x09090b, wall: 0x64748b, roof: 0x0f172a, accent: 0xa78bfa, style: 'observatory', label: 'Orion Launch Complex' }
  };

  function addExpansionLandmark(key, cx, cz, p) {
    // A real walk-in ground-floor landmark, with a framed entrance, interior
    // furnishing, collision walls, a roof shelter and a readable silhouette.
    const h = key === 'castle' || key === 'spaceport' ? 14 : 11;
    const w = key === 'stadium' || key === 'airport' ? 46 : 38;
    const d = key === 'stadium' || key === 'airport' ? 32 : 28;
    addDetailedBuilding(cx, cz, w, d, h, p.wall, p.roof, p.accent, p.style, p.label);

    if (key === 'megacity') {
      addApartmentBuilding(cx - 30, cz - 5, 12, 18, 18, 0x334155, 0x22d3ee, 0x09090b);
      addApartmentBuilding(cx + 30, cz - 5, 12, 18, 18, 0x334155, 0xa78bfa, 0x09090b);
      addBox(62, 0.8, 5, cx, 24, cz - 5, 0x64748b);
      addFenceLine(cx - 31, cz - 7.5, cx + 31, cz - 7.5, 24.4, 12, p.accent, 1.2);
    } else if (key === 'airport') {
      addBox(112, 0.18, 18, cx, 0.09, cz + 56, 0x27272a, { collide: false, noTex: true });
      for (let i = -4; i <= 4; i++) addBox(1.1, 0.08, 5.5, cx + i * 12, 0.2, cz + 56, 0xf8fafc, { collide: false, noTex: true });
      addApartmentBuilding(cx + 58, cz - 12, 7, 12, 12, 0xe2e8f0, p.accent, 0x0f172a);
      addBox(1.0, 28, 1.0, cx + 58, 18, cz - 12, 0x334155);
    } else if (key === 'canyon') {
      addBox(70, 18, 8, cx, 9, cz - 28, 0x78716c);
      addBox(58, 5, 5, cx, 17, cz - 28, 0x57534e);
      addBox(12, 0.35, 24, cx, 0.2, cz + 34, 0x0ea5e9, { collide: false, emissive: 0x0284c7, emissiveIntensity: 0.2 });
      for (let i = -2; i <= 2; i++) addBox(3.2, 7, 3.2, cx + i * 12, 3.5, cz - 28, 0x92400e);
    } else if (key === 'harbor') {
      addBox(76, 0.6, 12, cx, 0.3, cz + 40, 0x78350f);
      for (let i = -2; i <= 2; i++) {
        addBox(1.2, 16, 1.2, cx + i * 14, 8, cz + 40, 0x334155);
        addBox(12, 0.8, 1.2, cx + i * 14 + 5, 15, cz + 40, 0x64748b);
      }
      addBox(22, 4, 8, cx, 2.4, cz + 58, 0x1e293b);
    } else if (key === 'jungle') {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        addTree(cx + Math.cos(a) * 82, cz + Math.sin(a) * 82, 0x78350f, 0x15803d, 2.2);
      }
      addBox(48, 0.8, 4, cx, 8, cz + 24, 0x92400e);
      addFenceLine(cx - 22, cz + 22, cx + 22, cz + 22, 8.4, 10, 0x78350f, 1.2);
    } else if (key === 'volcano') {
      for (let i = 0; i < 3; i++) {
        const x = cx + (i - 1) * 17;
        addBox(7, 24 + i * 3, 7, x, 12 + i * 1.5, cz - 32, 0x57534e);
        addBox(8, 1.4, 8, x, 25 + i * 3, cz - 32, 0x7f1d1d, { emissive: 0xea580c, emissiveIntensity: 0.35 });
      }
      addBox(50, 0.25, 8, cx, 0.15, cz + 36, 0x7f1d1d, { collide: false, emissive: 0xea580c, emissiveIntensity: 0.25 });
    } else if (key === 'industrial') {
      for (let i = 0; i < 4; i++) {
        const x = cx - 25 + i * 17;
        addCylinder(8, 22 + (i % 2) * 7, 8, x, 11 + (i % 2) * 3.5, cz - 34, 0x94a3b8, { hp: 220 });
        addBox(9, 0.8, 9, x, 22 + (i % 2) * 7, cz - 34, p.accent);
      }
      addBox(78, 0.8, 6, cx, 7, cz + 34, 0x334155);
    } else if (key === 'castle') {
      for (const ox of [-25, 25]) for (const oz of [-18, 18]) {
        addBox(8, 24, 8, cx + ox, 12, cz + oz, 0x64748b);
        addBox(10, 2, 10, cx + ox, 24.5, cz + oz, 0x1e293b);
        addBox(1.2, 7, 1.2, cx + ox, 29, cz + oz, p.accent, { collide: false });
      }
      addBox(54, 1, 5, cx, 15, cz + 23, 0x475569);
    } else if (key === 'stadium') {
      for (let tier = 0; tier < 5; tier++) {
        const width = 58 - tier * 5;
        addBox(width, 1.0, 5, cx, 1.2 + tier * 1.35, cz + 27 - tier * 2.0, tier % 2 ? 0x0f766e : 0x134e4a);
        addBox(width, 1.0, 5, cx, 1.2 + tier * 1.35, cz - 27 + tier * 2.0, tier % 2 ? 0x0f766e : 0x134e4a);
      }
      addBox(52, 0.4, 30, cx, 0.25, cz, 0x16a34a, { collide: false });
      addBox(1, 12, 1, cx - 30, 6, cz, 0x334155);
      addBox(1, 12, 1, cx + 30, 6, cz, 0x334155);
    } else if (key === 'spaceport') {
      addBox(58, 1.2, 58, cx + 54, 0.6, cz - 35, 0x334155);
      addCylinder(9, 34, 9, cx + 54, 17, cz - 35, 0xe2e8f0, { hp: 260 });
      addCylinder(12, 5, 12, cx + 54, 32, cz - 35, p.accent, { hp: 180 });
      addBox(3, 12, 3, cx + 54, 41, cz - 35, 0xe2e8f0);
      for (let i = 0; i < 4; i++) addBox(2, 8, 2, cx + 54 + (i - 1.5) * 4, 5, cz - 35, 0x64748b);
      addBox(80, 0.6, 8, cx, 0.3, cz + 42, 0x334155);
    }
  }

  function buildExpansionMap(mapKey) {
    const p = EXPANSION_MAPS[mapKey];
    if (!p) return false;
    const cfg = MAPS[mapKey];
    waterMat.color.setHex(cfg.water);
    addBox(200, 3.2, 200, 0, -1.6, 0, p.ground, { staticBase: true, roughness: 0.92 });
    addBox(220, 1.8, 220, 0, -2.3, 0, p.trim, { staticBase: true, roughness: 0.95 });

    // Four broad boulevards create a legible circulation loop and keep the
    // landmark approaches open; all walkable surfaces are flush with y=0.
    addBox(14, 0.12, 184, 0, 0.06, 0, 0x27272a, { collide: false, noTex: true });
    addBox(184, 0.12, 14, 0, 0.06, 0, 0x27272a, { collide: false, noTex: true });
    for (let t = -84; t <= 84; t += 14) {
      addBox(0.28, 0.08, 4.5, 0, 0.14, t, p.accent, { collide: false, noTex: true });
      addBox(4.5, 0.08, 0.28, t, 0.14, 0, p.accent, { collide: false, noTex: true });
    }

    // Landmark precinct at the north edge; the plaza in front remains clear.
    addExpansionLandmark(mapKey, 0, -48, p);

    // Four secondary enterable buildings with separate footprints and doors.
    addDetailedBuilding(-62, -48, 20, 16, 6.2, p.wall, p.trim, p.accent, p.style, 'Northwest Annex');
    addDetailedBuilding(62, -48, 20, 16, 6.2, p.wall, p.trim, p.accent, p.style, 'Northeast Annex');
    addDetailedBuilding(-58, 54, 18, 14, 5.8, p.wall, p.trim, p.accent, p.style, 'Southwest Services');
    addDetailedBuilding(58, 54, 18, 14, 5.8, p.wall, p.trim, p.accent, p.style, 'Southeast Services');

    // Street furniture is visual-only; avoid cluttering collider navigation.
    for (let i = -3; i <= 3; i++) {
      const x = i * 22;
      addBox(0.35, 5.5, 0.35, x, 2.75, 16, p.trim, { collide: false });
      addBox(1.5, 0.28, 0.8, x + 0.35, 5.3, 16, p.accent, { collide: false, emissive: p.accent, emissiveIntensity: 0.45 });
    }
    addFenceLine(-88, -4, -28, -4, 0, 10, p.trim, 1.25);
    addFenceLine(28, -4, 88, -4, 0, 10, p.trim, 1.25);

    addQuarantineZone(76, 72);
    shelterPoints = [{ x: 0, z: -48 }, { x: -62, z: -48 }, { x: 62, z: -48 }, { x: -58, z: 54 }, { x: 58, z: 54 }];
    highRoutes = [[{ x: 0, z: -20 }, { x: 0, z: -48 }]];
    pickupSpots = [[0, 1.5, -18], [-62, 1.5, -48], [62, 1.5, -48], [-58, 1.5, 54], [58, 1.5, 54]];
    return true;
  }

  window.buildExpansionMap = buildExpansionMap;
})();