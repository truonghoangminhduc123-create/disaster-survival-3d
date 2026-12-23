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