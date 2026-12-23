  function addApartmentBuilding(cx, cz, floors, w, d, wallCol, accentCol, roofCol) {
    const fh = 4.4;
    const H = floors * fh;
    // Base slab
    addBox(w + 2.0, 0.6, d + 2.0, cx, 0.3, cz, 0x64748b);
    // Floors / walls
    for (let f = 0; f < floors; f++) {
      const y = f * fh + fh / 2 + 0.6;
      // floor slab
      addBox(w, 0.35, d, cx, f * fh + 0.6 + 0.18, cz, 0x94a3b8, { noTex: true });
      // walls (4 sides) as boxes
      addBox(w, fh - 0.35, 0.6, cx, y, cz - d / 2 + 0.3, wallCol);
      addBox(w, fh - 0.35, 0.6, cx, y, cz + d / 2 - 0.3, wallCol);
      addBox(0.6, fh - 0.35, d, cx - w / 2 + 0.3, y, cz, wallCol);
      addBox(0.6, fh - 0.35, d, cx + w / 2 - 0.3, y, cz, wallCol);
      // accent stripe
      addBox(w + 0.1, 0.35, 0.7, cx, f * fh + 0.6 + fh * 0.6, cz + d / 2 - 0.1, accentCol, { noTex: true, collide: false });
      // windows
      for (let wx = -w / 2 + 2; wx <= w / 2 - 2; wx += 4) {
        addBox(1.6, 1.6, 0.15, cx + wx, y, cz + d / 2 - 0.2, 0x93c5fd, { noTex: true, collide: false, emissive: 0x93c5fd, emissiveIntensity: 0.15 });
      }
    }
    // Roof
    addBox(w + 1.6, 0.7, d + 1.6, cx, H + 0.6 + 0.35, cz, roofCol);
    // Roof accent / parapet
    addBox(w + 2.0, 0.4, 0.6, cx, H + 1.0, cz + d / 2 + 0.5, roofCol);
    addBox(w + 2.0, 0.4, 0.6, cx, H + 1.0, cz - d / 2 - 0.5, roofCol);
    addBox(0.6, 0.4, d + 2.0, cx + w / 2 + 0.5, H + 1.0, cz, roofCol);
    addBox(0.6, 0.4, d + 2.0, cx - w / 2 - 0.5, H + 1.0, cz, roofCol);
    // shelter (interior accessible)
    try { addShelter(cx, 0.6, H, cz, w - 1.5, d - 1.5); } catch (e) {}
    return H + 0.6;
  }

  function addPrisonComplex(cx, cz, wallCol, roofCol) {
    const W = 56, D = 44;
    // Outer walls
    addBox(W, 6.0, 1.2, cx, 3.0, cz - D / 2, wallCol);
    addBox(W, 6.0, 1.2, cx, 3.0, cz + D / 2, wallCol);
    addBox(1.2, 6.0, D, cx - W / 2, 3.0, cz, wallCol);
    addBox(1.2, 6.0, D, cx + W / 2, 3.0, cz, wallCol);
    // Base slab
    addBox(W + 2, 0.6, D + 2, cx, -0.3, cz, 0x475569);
    // Watchtowers at corners
    const tw = [[-W/2+2, -D/2+2], [W/2-2, -D/2+2], [-W/2+2, D/2-2], [W/2-2, D/2-2]];
    tw.forEach(([ox, oz]) => {
      addBox(3.2, 9.0, 3.2, cx + ox, 4.5, cz + oz, wallCol);
      addBox(5.0, 1.0, 5.0, cx + ox, 9.5, cz + oz, roofCol);
      addBox(0.4, 2.4, 0.4, cx + ox, 11.0, cz + oz, roofCol);
    });
    // Inner yard buildings
    addBox(18, 4.0, 12, cx - 14, 2.0, cz - 8, 0x64748b);
    addBox(18, 4.0, 12, cx + 14, 2.0, cz - 8, 0x64748b);
    addBox(18, 4.0, 12, cx - 14, 2.0, cz + 8, 0x64748b);
    addBox(18, 4.0, 12, cx + 14, 2.0, cz + 8, 0x64748b);
    // Gate (front)
    addBox(10, 5.0, 1.4, cx, 2.5, cz - D / 2 - 0.2, 0x1e293b);
    addBox(1.2, 5.0, 1.2, cx - 5.5, 2.5, cz - D / 2 - 0.2, 0x334155);
    addBox(1.2, 5.0, 1.2, cx + 5.5, 2.5, cz - D / 2 - 0.2, 0x334155);
    // Roof over gate
    addBox(12, 0.6, 3.0, cx, 5.3, cz - D / 2 - 0.2, roofCol);
    // Shelter for yard
    try { addShelter(cx, 0, 6, cz, W - 4, D - 4); } catch (e) {}
  }
