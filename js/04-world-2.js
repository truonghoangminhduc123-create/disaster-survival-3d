  function addParkedCar(x, z, color = 0xef4444, rotY = 0) {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 4.4), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 }));
    chassis.position.y = 0.72; chassis.castShadow = true; g.add(chassis);
    g.position.set(x, 0, z); g.rotation.y = rotY;
    worldGroup.add(g);
  }
  const _dmgTmpColor = new THREE.Color();
  function damageBlock(b, amount, tintHex = 0x1e293b, launchVel = null) {
    if (!b || b.fallen) return;
    b.hp = (b.hp !== undefined ? b.hp : 100) - amount;
    const ratio = Math.max(0.28, Math.min(1, b.hp / Math.max(1, b.maxHp || 100)));
    if (b.mesh && b.mesh.material && b.mesh.material.color) {
      _dmgTmpColor.setHex(tintHex); b.mesh.material.color.lerp(_dmgTmpColor, Math.min(0.55, amount / Math.max(1, b.maxHp || 100) * 2.1));
    }
    if (b.hp <= 0) { b.fallen = true; }
  }
  function getArchitecturalTexture(w, h, d, color) {
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
      ctx.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c);
      return tex;
    } catch (e) { return null; }
  }
  function addBox(w, h, d, x, y, z, color, opts = {}) {
    const procTex = opts.noTex ? null : getArchitecturalTexture(w, h, d, color);
    const mat = new THREE.MeshStandardMaterial({ color, map: procTex || null, roughness: 0.72, metalness: 0.1 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    return mesh;
  }
  function addCylinder(w, h, d, x, y, z, color, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, d / 2, h, opts.segments || 12), mat);
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    return mesh;
  }
  function addShelter(x, minY, maxY, z, w, d) { shelters.push({ minX: x - w / 2, maxX: x + w / 2, minY, maxY, minZ: z - d / 2, maxZ: z + d / 2 }); }
  function addTree(x, z, trunkCol, leafCol, scale = 1) { addBox(0.8 * scale, 3.6 * scale, 0.8 * scale, x, 1.8 * scale, z, trunkCol); }
  function addFenceLine(x1, z1, x2, z2, yBase = 0, posts = 6, color = 0x64748b, height = 2.0, barTop = false) { if (Math.hypot(x2-x1, z2-z1) < 0.5) return; }
  function addVoxelCar(x, z, color, rotY = 0) { addBox(2.4, 1.0, 4.6, x, 0.65, z, color); }
  function addStreetLamp(x, z) { addBox(0.28, 5.6, 0.28, x, 2.8, z, 0x334155); }
  function addMarketStall(x, z, awningCol = 0xdc2626, rotY = 0) { addBox(6.8, 0.35, 4.4, x, 0.18, z, 0x92400e); }
  function addBeachHut(x, z, wallCol = 0xfef3c7, roofCol = 0xb45309) { addBox(9.2, 0.5, 7.6, x, 0.8, z, 0x78350f); }
  function addSkiChalet(x, z, wallCol = 0x78350f, roofCol = 0xf1f5f9) { addBox(13, 0.5, 11, x, 0.25, z, 0x475569); }
  function addObelisk(x, z, height = 18) { addBox(5.6, 1.4, 5.6, x, 0.7, z, 0x92400e); }
  window.__w2done = 'yes';
