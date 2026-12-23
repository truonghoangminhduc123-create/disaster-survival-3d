  function addParkedCar(x, z, color = 0xef4444, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    worldGroup.add(g);
  }
  const _dmgTmpColor = new THREE.Color();
  function damageBlock(b, amount, tintHex = 0x1e293b, launchVel = null) {
    if (!b || b.fallen) return;
    b.hp = (b.hp !== undefined ? b.hp : 100) - amount;
  }
  function addBox(w, h, d, x, y, z, color, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    return mesh;
  }
  window.__w2done = 'yes';
