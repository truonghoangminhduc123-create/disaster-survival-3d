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

  const _dmgTmpColor = new THREE.Color();
  function damageBlock(b, amount, tintHex = 0x1e293b, launchVel = null) {
    if (!b || b.fallen) return;
    b.hp = (b.hp !== undefined ? b.hp : 100) - amount;
    const ratio = Math.max(0.28, Math.min(1, b.hp / Math.max(1, b.maxHp || 100)));
    if (b.mesh) {
      b.mesh.traverse(o => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => { if (m && m.color) { _dmgTmpColor.setHex(tintHex); m.color.lerp(_dmgTmpColor, 1 - ratio); } });
        }
      });
    }
    if (b.hp <= 0 && !b.fallen) {
      b.fallen = true;
      b.vx = launchVel ? launchVel.x : (Math.random() - 0.5) * 6;
      b.vy = launchVel ? launchVel.y : 4 + Math.random() * 3;
      b.vz = launchVel ? launchVel.z : (Math.random() - 0.5) * 6;
      b.rx = (Math.random() - 0.5) * 8; b.ry = (Math.random() - 0.5) * 8; b.rz = (Math.random() - 0.5) * 8;
      b.airTime = 0; b.bounces = 0;
    }
  }

  function addBox(w, h, d, x, y, z, color, opts = {}) {
    const procTex = opts.noTex ? null : getArchitecturalTexture(w, h, d, color);
    const mat = new THREE.MeshStandardMaterial({
      color, map: procTex || null,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.72,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.06,
      transparent: !!opts.transparent, opacity: opts.opacity !== undefined ? opts.opacity : 1,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    if (opts.rotY) mesh.rotation.y = opts.rotY;
    mesh.castShadow = true; mesh.receiveShadow = true;
    if (opts.emissive) { mat.emissive = new THREE.Color(opts.emissive); mat.emissiveIntensity = opts.emissiveIntensity || 0.4; }
    if (opts.noShadow) { mesh.castShadow = false; mesh.receiveShadow = false; }
    worldGroup.add(mesh);
    const entry = { mesh, w, h, d, x, y, z, color, fallen: false, hp: opts.hp || 100, maxHp: opts.hp || 100, colliderRef: null };
    colliders.push(entry);
    destructibles.push(entry);
    return entry;
  }

  function addCylinder(w, h, d, x, y, z, color, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, d / 2, h, opts.segments || 12), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    worldGroup.add(mesh);
    const entry = { mesh, w, h, d, x, y, z, color, fallen: false, hp: opts.hp || 80, maxHp: opts.hp || 80, colliderRef: null };
    colliders.push(entry);
    destructibles.push(entry);
    return entry;
  }

  function getArchitecturalTexture(w, h, d, color) {
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
      for (let i = 0; i < 64; i += 8) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke(); }
      const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
      return tex;
    } catch (e) { return null; }
  }
