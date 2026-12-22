// World: maps, geometry, lighting, sky, water, clouds and collision queries.
import { ARENA, MAPS, STEP_UP, rand, distXZ } from './config.js';

export class World {
  constructor(scene) {
    const T = window.THREE;
    this.T = T;
    this.scene = scene;
    this.group = new T.Group();
    scene.add(this.group);

    this.boxGeo = new T.BoxGeometry(1, 1, 1);
    this.coneGeo = new T.ConeGeometry(1, 1, 6);
    this.cylGeo = new T.CylinderGeometry(1, 1, 1, 10);
    this.sphereGeo = new T.SphereGeometry(1, 10, 8);
    this.mats = new Map();

    this.colliders = []; this.shelters = []; this.highGround = []; this.heatPoints = [];
    this.spawnPoints = []; this.pickupSpots = [];
    this.waterY = ARENA.waterBase;
    this.mapKey = 'metropolis';
    this.cfg = MAPS.metropolis;

    // ----- sky dome -----
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(MAPS.metropolis.skyTop) }, bottom: { value: new T.Color(MAPS.metropolis.skyBottom) } },
      vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vPos; void main(){ float h = normalize(vPos).y; float t = clamp(pow(max(h, 0.0), 0.55) + (h < 0.0 ? h * 0.4 : 0.0), 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, t), 1.0); }',
    });
    const skyMesh = new T.Mesh(new T.SphereGeometry(430, 24, 12), skyMat);
    skyMesh.frustumCulled = false;
    scene.add(skyMesh);
    this.skyMat = skyMat;

    scene.fog = new T.FogExp2(MAPS.metropolis.fogColor, MAPS.metropolis.fogDensity);

    // ----- lights -----
    this.hemi = new T.HemisphereLight(0xdbeafe, 0x4b5563, 0.62);
    scene.add(this.hemi);
    this.sun = new T.DirectionalLight(0xfff2d9, 1.2);
    this.sun.position.set(70, 110, 45);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.near = 10; sc.far = 380; sc.left = -118; sc.right = 118; sc.top = 118; sc.bottom = -118;
    this.sun.shadow.bias = -0.0007;
    scene.add(this.sun); scene.add(this.sun.target);

    // ----- ocean -----
    const wGeo = new T.PlaneGeometry(760, 760, 36, 36);
    wGeo.rotateX(-Math.PI / 2);
    this.waterMat = new T.MeshStandardMaterial({ color: 0x2563a8, roughness: 0.22, metalness: 0.12, transparent: true, opacity: 0.84, flatShading: true });
    this.water = new T.Mesh(wGeo, this.waterMat);
    this.water.position.y = this.waterY;
    this.water.receiveShadow = true;
    scene.add(this.water);
    this._waterBase = wGeo.attributes.position.array.slice();

    // ----- clouds -----
    this.clouds = [];
    this.cloudMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    for (let i = 0; i < 16; i++) {
      const g = new T.Group();
      const n = 2 + Math.floor(Math.random() * 3);
      for (let p = 0; p < n; p++) {
        const m = new T.Mesh(this.boxGeo, this.cloudMat);
        m.scale.set(rand(7, 14), rand(2.2, 4.2), rand(4, 9));
        m.position.set((p - n / 2) * 5.5, rand(-0.5, 0.8), rand(-2, 2));
        g.add(m);
      }
      const ang = Math.random() * Math.PI * 2, rad = 30 + Math.random() * 140;
      g.position.set(Math.cos(ang) * rad, rand(58, 82), Math.sin(ang) * rad);
      g.userData.speed = rand(1.6, 4.0);
      scene.add(g);
      this.clouds.push(g);
    }

    // environment targets
    const mk = () => ({ skyTop: new T.Color(), skyBottom: new T.Color(), fog: new T.Color(), fogDensity: 0.002, sun: new T.Color(), sunI: 1 });
    this._env = mk(); this._envT = mk();
    this._envInited = false;
    this._t = 0;
  }

  // ================= MATERIALS & PRIMITIVES =================
  getMat(color, opts = {}) {
    const key = `${color}|${opts.emissive || 0}|${opts.ei ?? ''}|${opts.rough ?? 0.78}|${opts.metal ?? 0.08}|${opts.opacity ?? 1}`;
    if (this.mats.has(key)) return this.mats.get(key);
    const T = this.T;
    const m = new T.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.78, metalness: opts.metal ?? 0.08, flatShading: !!opts.flat });
    if (opts.emissive) { m.emissive.setHex(opts.emissive); m.emissiveIntensity = opts.ei ?? 0.6; }
    if (opts.opacity !== undefined && opts.opacity < 1) { m.transparent = true; m.opacity = opts.opacity; }
    this.mats.set(key, m);
    return m;
  }

  addBox(w, h, d, x, y, z, color, opts = {}) {
    const m = new this.T.Mesh(this.boxGeo, this.getMat(color, opts));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    m.castShadow = opts.shadow !== false && h >= 0.7;
    m.receiveShadow = true;
    this.group.add(m);
    if (opts.collide !== false) {
      this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2, roof: !!opts.roof });
    }
    return m;
  }

  addMesh(geo, color, x, y, z, sx, sy, sz, opts = {}) {
    const m = new this.T.Mesh(geo, this.getMat(color, { flat: opts.flat !== false, ...opts }));
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotX) m.rotation.x = opts.rotX;
    m.castShadow = opts.shadow !== false;
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  // ================= BUILDING BLOCKS =================
  _windows(cx, cz, w, d, h, baseY, color = 0xfde68a, em = 0xf59e0b) {
    const rows = Math.max(1, Math.floor((h - 5) / 4));
    for (let r = 0; r < rows; r++) {
      const y = baseY + 4.2 + r * 4;
      const ww = w * 0.7, dd = d * 0.7;
      this.addBox(ww, 1.15, 0.14, cx, y, cz + d / 2 + 0.05, color, { collide: false, emissive: em, ei: 0.55, shadow: false });
      this.addBox(ww, 1.15, 0.14, cx, y, cz - d / 2 - 0.05, color, { collide: false, emissive: em, ei: 0.55, shadow: false });
      this.addBox(0.14, 1.15, dd, cx + w / 2 + 0.05, y, cz, color, { collide: false, emissive: em, ei: 0.55, shadow: false });
      this.addBox(0.14, 1.15, dd, cx - w / 2 - 0.05, y, cz, color, { collide: false, emissive: em, ei: 0.55, shadow: false });
    }
  }

  addBuilding(cx, cz, w, d, h, color, opts = {}) {
    this.addBox(w, h, d, cx, h / 2, cz, color, { rough: 0.72, metal: 0.14 });
    this.addBox(w + 1.4, 0.6, d + 1.4, cx, h + 0.3, cz, opts.roofColor ?? 0x334155);
    if (opts.windows !== false) this._windows(cx, cz, w, d, h, 0, opts.win ?? 0xfde68a, opts.winEm ?? 0xf59e0b);
    if (opts.roofProp) {
      this.addBox(3.2, 1.5, 2.6, cx - w * 0.2, h + 1.35, cz, 0x475569);
      this.addBox(0.4, 5.5, 0.4, cx + w * 0.24, h + 3.35, cz, 0x334155, { collide: false });
      this.addBox(0.8, 0.8, 0.8, cx + w * 0.24, h + 6.3, cz, 0xef4444, { collide: false, emissive: 0xef4444, ei: 0.8 });
    }
    return h;
  }

  addPavilion(cx, cz, w, d, h, roofColor, pillarColor = 0xd6dde6, floorColor = 0x8f9aa8) {
    this.addBox(w, 0.3, d, cx, 0.15, cz, floorColor, { shadow: false, rough: 0.9 });
    const px = w / 2 - 0.5, pz = d / 2 - 0.5;
    [[-px, -pz], [px, -pz], [-px, pz], [px, pz]].forEach(([ox, oz]) => {
      this.addBox(0.5, h, 0.5, cx + ox, 0.3 + h / 2, cz + oz, pillarColor);
    });
    this.addBox(w + 1.4, 0.5, d + 1.4, cx, 0.3 + h + 0.25, cz, roofColor, { roof: true, rough: 0.6 });
    this.addBox(w + 1.8, 0.22, d + 1.8, cx, 0.3 + h + 0.6, cz, roofColor, { collide: false, emissive: roofColor, ei: 0.22 });
    this.addBox(w * 0.46, 0.18, 0.55, cx, 0.3 + h + 0.78, cz, 0x34d399, { collide: false, emissive: 0x10b981, ei: 0.9 });
    this.shelters.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, roofY: 0.3 + h + 0.9, cx, cz, w, d });
  }

  // Stepped climbable ziggurat hill = high ground for the flood. Steps are 0.6m so actors can walk up.
  addHill(cx, cz, base = 13, tiers = 5, tierH = 0.6, colors = [0x64748b, 0x94a3b8]) {
    for (let i = 0; i < tiers; i++) {
      const size = base * (1 - i * 0.16);
      this.addBox(size, tierH, size, cx, (i + 0.5) * tierH, cz, colors[i % 2], { rough: 0.9 });
    }
    const top = tiers * tierH;
    this.addBox(2.4, 0.14, 2.4, cx, top + 0.07, cz, 0x34d399, { collide: false, emissive: 0x10b981, ei: 0.95 });
    this.highGround.push({ x: cx, z: cz, r: base * (1 - (tiers - 1) * 0.16) / 2 + 2.4, h: top });
  }

  addTree(x, z, kind = 'palm', s = 1) {
    const T = this.T;
    if (kind === 'pine') {
      this.addBox(0.42 * s, 2.2 * s, 0.42 * s, x, 1.1 * s, z, 0x5b3a1e, { collide: false });
      this.addMesh(this.coneGeo, 0x1f6b3a, x, 3.5 * s, z, 1.6 * s, 2.8 * s, 1.6 * s);
      this.addMesh(this.coneGeo, 0x2a7d46, x, 5.4 * s, z, 1.15 * s, 2.4 * s, 1.15 * s);
    } else {
      this.addBox(0.36 * s, 4.4 * s, 0.36 * s, x, 2.2 * s, z, 0x8a5a2b, { collide: false });
      const leafGeo = this.boxGeo;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + 0.3;
        const leaf = new T.Mesh(leafGeo, this.getMat(i % 2 ? 0x16a34a : 0x22c55e));
        leaf.scale.set(2.5 * s, 0.14 * s, 0.72 * s);
        leaf.position.set(x + Math.cos(a) * 1.15 * s, 4.45 * s, z + Math.sin(a) * 1.15 * s);
        leaf.rotation.set(0, -a, -0.32);
        leaf.castShadow = true;
        this.group.add(leaf);
      }
    }
  }

  addBonfire(x, z) {
    this.addBox(3.0, 0.22, 3.0, x, 0.11, z, 0x57534e, { collide: false });
    this.addBox(2.0, 0.35, 0.35, x, 0.36, z, 0x78350f, { collide: false, rotY: 0.5 });
    this.addBox(0.35, 0.35, 2.0, x, 0.4, z, 0x78350f, { collide: false, rotY: 0.5 });
    this.addMesh(this.coneGeo, 0xf97316, x, 1.15, z, 0.78, 1.7, 0.78, { emissive: 0xf97316, ei: 0.95 });
    this.addMesh(this.coneGeo, 0xfde047, x, 0.95, z, 0.42, 1.2, 0.42, { emissive: 0xfde047, ei: 1.0 });
    const l = new this.T.PointLight(0xffa64d, 1.0, 16);
    l.position.set(x, 1.8, z);
    this.group.add(l);
    this.heatPoints.push({ x, z, r: 6.5 });
  }

  addCrate(x, z, s = 1.1, color = 0xb45309) {
    this.addBox(s, s, s, x, s / 2, z, color, { rough: 0.85 });
    this.addBox(s * 1.04, 0.1, s * 1.04, x, s, z, 0xfbbf24, { collide: false, emissive: 0xf59e0b, ei: 0.15 });
  }

  addLamp(x, z) {
    this.addBox(0.24, 5.2, 0.24, x, 2.6, z, 0x1f2937);
    this.addBox(0.9, 0.28, 0.9, x, 5.35, z, 0xfef3c7, { collide: false, emissive: 0xfacc15, ei: 0.95 });
  }

  addCar(x, z, color, rotY = 0) {
    const T = this.T;
    const g = new T.Group();
    const body = new T.Mesh(this.boxGeo, this.getMat(color, { rough: 0.5, metal: 0.35 }));
    body.scale.set(4.4, 1.0, 2.0); body.position.y = 0.85; body.castShadow = true; g.add(body);
    const cab = new T.Mesh(this.boxGeo, this.getMat(0x0f172a, { rough: 0.3, metal: 0.4 }));
    cab.scale.set(2.3, 0.8, 1.75); cab.position.set(-0.2, 1.7, 0); cab.castShadow = true; g.add(cab);
    const wheelMat = this.getMat(0x111827, { rough: 0.9 });
    [[-1.4, 1.0], [1.4, 1.0], [-1.4, -1.0], [1.4, -1.0]].forEach(([wx, wz]) => {
      const w = new T.Mesh(this.boxGeo, wheelMat);
      w.scale.set(0.85, 0.85, 0.35); w.position.set(wx, 0.42, wz); g.add(w);
    });
    g.position.set(x, 0, z); g.rotation.y = rotY;
    this.group.add(g);
    // collider in world space (axis aligned bounding box generous)
    const cos = Math.abs(Math.cos(rotY)), sin = Math.abs(Math.sin(rotY));
    const hx = (4.4 * cos + 2.0 * sin) / 2, hz = (4.4 * sin + 2.0 * cos) / 2;
    this.colliders.push({ minX: x - hx, maxX: x + hx, minY: 0, maxY: 1.8, minZ: z - hz, maxZ: z + hz, roof: false });
  }

  _obelisk(x, z, h = 16) {
    this.addBox(3.6, 1.2, 3.6, x, 0.6, z, 0x92400e);
    this.addBox(2.2, h, 2.2, x, 1.2 + h / 2, z, 0xd97706, { rough: 0.6 });
    this.addBox(1.5, 1.8, 1.5, x, 1.2 + h + 0.9, z, 0xfde68a, { collide: false, emissive: 0xf59e0b, ei: 0.8 });
  }

  // ================= MAPS =================
  build(mapKey) {
    this.clear();
    const cfg = MAPS[mapKey] || MAPS.metropolis;
    this.mapKey = mapKey;
    this.cfg = cfg;
    this.hemi.color.setHex(cfg.hemiSky); this.hemi.groundColor.setHex(cfg.hemiGround); this.hemi.intensity = cfg.hemiIntensity;
    this.sun.position.set(...cfg.sunPos);
    this.waterMat.color.setHex(cfg.waterColor);
    this.setWaterLevel(ARENA.waterBase);
    this.applyEnv({ skyTop: cfg.skyTop, skyBottom: cfg.skyBottom, fog: cfg.fogColor, fogDensity: cfg.fogDensity, sun: cfg.sunColor, sunI: cfg.sunIntensity }, true);
    if (mapKey === 'tropical') this._tropical();
    else if (mapKey === 'desert') this._desert();
    else if (mapKey === 'frozen') this._frozen();
    else this._metropolis();
    this._scatterPoints();
  }

  clear() {
    while (this.group.children.length) {
      const c = this.group.children.pop();
      this.group.remove(c);
    }
    this.colliders = []; this.shelters = []; this.highGround = []; this.heatPoints = [];
    this.spawnPoints = []; this.pickupSpots = [];
  }

  _metropolis() {
    // base plate + roads
    this.addBox(210, 2, 210, 0, -1.02, 0, 0x2b303a, { collide: false, shadow: false, rough: 0.95 });
    this.addBox(198, 0.1, 14, 0, 0.02, 0, 0x18181b, { collide: false, shadow: false });
    this.addBox(14, 0.1, 198, 0, 0.025, 0, 0x18181b, { collide: false, shadow: false });
    for (let t = -84; t <= 84; t += 14) {
      this.addBox(5.5, 0.06, 0.4, 0, 0.08, t, 0xfbbf24, { collide: false, shadow: false, emissive: 0xf59e0b, ei: 0.2 });
      this.addBox(0.4, 0.06, 5.5, t, 0.085, 0, 0xfbbf24, { collide: false, shadow: false, emissive: 0xf59e0b, ei: 0.2 });
    }
    // sidewalk ring around plaza
    this.addBox(30, 0.12, 30, 0, 0.03, -22, 0x4b5563, { collide: false, shadow: false });
    // buildings
    const B = [
      [-46, -46, 26, 22, 28, 0x5b6676, true],
      [46, -46, 28, 22, 36, 0x485263, true],
      [-54, 44, 24, 24, 22, 0x64748b, false],
      [50, 46, 28, 20, 26, 0x525d6e, true],
      [-26, -74, 22, 14, 18, 0x6b7280, false],
      [26, -74, 22, 14, 20, 0x5f6b7c, true],
      [0, 60, 30, 16, 16, 0x4b5563, false],
      [-74, 4, 14, 26, 16, 0x64748b, false],
      [76, 2, 14, 26, 18, 0x556070, true],
    ];
    for (const [x, z, w, d, h, c, prop] of B) this.addBuilding(x, z, w, d, h, c, { roofProp: prop, win: 0xfde68a, winEm: 0xf59e0b });
    // glass sky tower in the centre-north
    this.addBox(18, 46, 18, 0, 23, -40, 0x7dd3fc, { rough: 0.22, metal: 0.4 });
    this.addBox(19.4, 1.2, 19.4, 0, 44.5, -40, 0x0369a1);
    this.addBox(12, 10, 12, 0, 50, -40, 0xbae6fd, { rough: 0.2, metal: 0.35 });
    this.addBox(0.7, 9, 0.7, 0, 59, -40, 0x334155, { collide: false });
    this.addBox(1.1, 1.1, 1.1, 0, 63.8, -40, 0xef4444, { collide: false, emissive: 0xef4444, ei: 0.9 });
    this._windows(0, -40, 18, 18, 46, 0, 0xe0f2fe, 0x38bdf8);
    // sleeping pavilions (shelters) at four plaza corners
    this.addPavilion(-22, 22, 12, 10, 4.2, 0x0284c7, 0xcbd5e1, 0x64748b);
    this.addPavilion(22, 22, 12, 10, 4.2, 0x0e7490, 0xcbd5e1, 0x64748b);
    this.addPavilion(-22, -22, 12, 10, 4.2, 0x0369a1, 0xcbd5e1, 0x64748b);
    this.addPavilion(22, -22, 12, 10, 4.2, 0x0284c7, 0xcbd5e1, 0x64748b);
    // flood ziggurats
    this.addHill(-70, 70, 13, 5, 0.6, [0x475569, 0x64748b]);
    this.addHill(72, 68, 13, 5, 0.6, [0x475569, 0x64748b]);
    this.addHill(72, -68, 13, 5, 0.6, [0x475569, 0x64748b]);
    // props
    [[-10, 22], [10, 22], [-10, -22], [10, -22], [-34, 0], [34, 0], [0, 30], [0, -10]].forEach(([x, z]) => this.addLamp(x, z));
    this.addCar(6.2, 30, 0xdc2626, Math.PI / 2);
    this.addCar(-6.2, -34, 0x2563eb, -Math.PI / 2);
    this.addCar(-32, -6.2, 0xeab308, 0);
    this.addCar(36, 6.2, 0xf4f4f5, Math.PI);
    [[-36, 24], [38, 24], [36, -26], [-38, -26], [-36, 62], [40, 60], [0, 44], [-64, -70], [66, -74], [-66, 32], [64, 32]].forEach(([x, z], i) => {
      this.addCrate(x, z, i % 3 === 0 ? 1.5 : 1.1, i % 3 === 0 ? 0x475569 : 0xb45309);
      if (i % 4 === 0) this.addCrate(x + 1.7, z + 0.4, 0.9, 0x475569);
    });
  }

  _tropical() {
    this.addBox(188, 2, 188, 0, -1.02, 0, this.cfg.groundColor, { collide: false, shadow: false, rough: 0.95 });
    this.addBox(200, 1.6, 200, 0, -1.8, 0, 0xfde68a, { collide: false, shadow: false, rough: 0.95 });
    // beach strips
    [[0, 86, 170, 12], [0, -86, 170, 12], [86, 0, 12, 170], [-86, 0, 12, 170]].forEach(([x, z, w, d]) => this.addBox(w, 0.16, d, x, 0.02, z, 0xfde68a, { collide: false, shadow: false }));
    // lagoon pool in the middle-east
    this.addBox(24, 0.12, 18, 30, 0.03, 26, 0x06b6d4, { collide: false, shadow: false, emissive: 0x0891b2, ei: 0.35 });
    this.addBox(26, 0.3, 20, 30, 0.05, 26, 0xe2e8f0, { collide: false, shadow: false });
    // tiki pavilions
    this.addPavilion(-48, -42, 13, 11, 4.4, 0xb45309, 0x78350f, 0x92400e);
    this.addPavilion(48, -44, 13, 11, 4.4, 0x92400e, 0x78350f, 0x92400e);
    this.addPavilion(-50, 44, 13, 11, 4.4, 0xb45309, 0x78350f, 0x92400e);
    this.addPavilion(48, 58, 11, 9, 4.2, 0x92400e, 0x78350f, 0x92400e);
    // resort tower
    this.addBuilding(0, -66, 28, 16, 22, 0xfef3c7, { roofColor: 0x0ea5e9, win: 0xbae6fd, winEm: 0x38bdf8, roofProp: true });
    // volcano
    const vx = 64, vz = -64;
    [[32, 4, 0x57534e], [24, 6, 0x44403c], [16, 8, 0x57534e], [8, 10, 0x3f3f46]].forEach(([s, y, c]) => this.addBox(s, 4, s, vx, y - 2, vz, c, { rough: 0.95 }));
    this.addBox(5, 0.4, 5, vx, 13.1, vz, 0xf97316, { collide: false, emissive: 0xf97316, ei: 1 });
    // pier
    this.addBox(6, 0.3, 44, 0, 0.15, 62, 0x92400e, { collide: true });
    for (let z = 42; z <= 82; z += 4) { this.addBox(0.24, 1.0, 0.24, -2.8, 0.8, z, 0x78350f); this.addBox(0.24, 1.0, 0.24, 2.8, 0.8, z, 0x78350f); }
    // ziggurat dunes
    this.addHill(-70, 68, 13, 5, 0.6, [0xca8a04, 0xfacc15]);
    this.addHill(68, 68, 13, 5, 0.6, [0xca8a04, 0xfacc15]);
    this.addHill(-2, 6, 12, 5, 0.6, [0x3f6212, 0x65a30d]);
    // palms
    [[-78, -70], [-84, -14], [-80, 30], [82, 24], [78, -28], [26, -84], [-34, -84], [34, 80], [-26, 78], [-26, 32], [26, 44], [-62, 4], [60, 6], [-18, -36], [20, -38], [78, 76], [-78, 50], [6, 78]].forEach(([x, z], i) => this.addTree(x, z, 'palm', 0.95 + (i % 3) * 0.15));
    [[-36, 14], [38, -18], [-36, -18], [38, 8], [-12, 52], [14, 52]].forEach(([x, z]) => this.addCrate(x, z, 1.1, 0x92400e));
    [[-10, 34], [10, 34], [-26, 0], [26, 0], [-12, -46], [12, -46]].forEach(([x, z]) => this.addLamp(x, z));
  }

  _desert() {
    this.addBox(210, 2, 210, 0, -1.02, 0, this.cfg.groundColor, { collide: false, shadow: false, rough: 0.97 });
    this.addBox(216, 1.6, 216, 0, -1.8, 0, 0xca8a04, { collide: false, shadow: false, rough: 0.97 });
    // ceremonial promenade
    this.addBox(14, 0.1, 150, 0, 0.04, 10, 0xd97706, { collide: false, shadow: false });
    // great stepped pyramids (decor, solid)
    const pyr = (cx, cz, base, tiers, th, c1, c2) => {
      for (let i = 0; i < tiers; i++) {
        const s = base * (1 - i / (tiers + 1.2));
        this.addBox(s, th, s, cx, (i + 0.5) * th, cz, i % 2 ? c1 : c2, { rough: 0.9 });
      }
      const topY = tiers * th;
      this.addBox(base * 0.2, th * 1.4, base * 0.2, cx, topY + th * 0.7, cz, 0xfde68a, { emissive: 0xf59e0b, ei: 0.55 });
    };
    pyr(-62, -60, 36, 7, 2.0, 0xb45309, 0xd97706);
    pyr(62, -60, 36, 7, 2.0, 0xb45309, 0xd97706);
    // obelisks
    this._obelisk(-16, 12, 15); this._obelisk(16, 12, 15);
    this._obelisk(-16, 56, 13); this._obelisk(16, 56, 13);
    // bazaar pavilions (shelters)
    this.addPavilion(-34, -18, 13, 11, 4.4, 0xdc2626, 0xfde68a, 0xcbd5e1);
    this.addPavilion(34, -18, 13, 11, 4.4, 0x0d9488, 0xfde68a, 0xcbd5e1);
    this.addPavilion(-36, 30, 13, 11, 4.4, 0xf97316, 0xfde68a, 0xcbd5e1);
    this.addPavilion(36, 30, 13, 11, 4.4, 0x9333ea, 0xfde68a, 0xcbd5e1);
    // oasis
    this.addBox(22, 0.14, 18, -66, 0.03, 6, 0x0d9488, { collide: false, shadow: false, emissive: 0x0f766e, ei: 0.35 });
    this.addBox(24, 0.28, 20, -66, 0.05, 6, 0xca8a04, { collide: false, shadow: false });
    // ziggurat high ground
    this.addHill(-70, 70, 13, 5, 0.6, [0x92400e, 0xd97706]);
    this.addHill(70, 70, 13, 5, 0.6, [0x92400e, 0xd97706]);
    this.addHill(4, -14, 12, 5, 0.6, [0x78716c, 0xa8a29e]);
    // ruins walls
    [[-10, -44, 18, 3.2, 1.2], [22, -48, 14, 2.6, 1.2], [-52, 58, 12, 3.8, 1.2], [52, 58, 12, 3.8, 1.2], [-70, -24, 1.2, 3.4, 16], [70, -24, 1.2, 3.4, 16]].forEach(([x, z, w, h, d]) => {
      this.addBox(w, h, d, x, h / 2, z, 0xc2a06a, { rough: 0.95 });
      this.addBox(w + 0.3, 0.3, d + 0.3, x, h + 0.15, z, 0xa16207, { collide: false });
    });
    // palms by oasis
    [[-78, 12], [-56, 14], [-74, -2], [-58, -2], [-66, 18]].forEach(([x, z], i) => this.addTree(x, z, 'palm', 0.95 + (i % 2) * 0.2));
    [[-42, 56], [44, 56], [-20, -60], [20, -60], [44, -42], [-44, -42], [0, 70], [-72, 44], [74, 44]].forEach(([x, z], i) => this.addCrate(x, z, i % 3 === 0 ? 1.4 : 1.1, i % 3 === 0 ? 0x92400e : 0xb45309));
    [[-8, 30], [8, 30], [-8, -34], [8, -34], [-44, 4], [44, 4]].forEach(([x, z]) => this.addLamp(x, z));
  }

  _frozen() {
    this.addBox(210, 2, 210, 0, -1.02, 0, this.cfg.groundColor, { collide: false, shadow: false, rough: 0.9 });
    this.addBox(216, 1.6, 216, 0, -1.8, 0, 0xa5c4dc, { collide: false, shadow: false });
    // frozen lake
    this.addBox(34, 0.14, 26, -56, 0.04, 40, 0x7dd3fc, { collide: false, shadow: false, emissive: 0x38bdf8, ei: 0.25, rough: 0.15, metal: 0.3 });
    // lodges (shelters) with warm roofs
    this.addPavilion(-50, -46, 13, 11, 4.4, 0x991b1b, 0x78350f, 0x94a3b8);
    this.addPavilion(50, -46, 13, 11, 4.4, 0x991b1b, 0x78350f, 0x94a3b8);
    this.addPavilion(0, -70, 14, 11, 4.6, 0x7f1d1d, 0x78350f, 0x94a3b8);
    this.addPavilion(52, 48, 13, 11, 4.4, 0x991b1b, 0x78350f, 0x94a3b8);
    // ice towers
    this.addBox(16, 12, 16, 0, 6, -62 + 0, 0xbae6fd, { rough: 0.2, metal: 0.25, opacity: 0.92 });
    this.addBox(10, 20, 10, -70, 10, -64, 0x93c5fd, { rough: 0.2, metal: 0.25, opacity: 0.9 });
    this.addBox(10, 16, 10, 70, 8, -68, 0x93c5fd, { rough: 0.2, metal: 0.25, opacity: 0.9 });
    // bonfires (warm zones)
    this.addBonfire(-24, -18);
    this.addBonfire(26, -16);
    this.addBonfire(-22, 28);
    this.addBonfire(26, 32);
    // snow mounds (high ground)
    this.addHill(-68, 68, 13, 5, 0.6, [0xcbd5e1, 0xf1f5f9]);
    this.addHill(68, 68, 13, 5, 0.6, [0xcbd5e1, 0xf1f5f9]);
    this.addHill(0, 12, 12, 5, 0.6, [0xbfdbfe, 0xe2e8f0]);
    // pines
    [[-80, -70], [-82, -12], [-80, 26], [82, 20], [78, -28], [26, -84], [-34, -84], [34, 80], [-26, 78], [-32, 38], [34, 40], [-66, 2], [62, 8], [-18, -38], [20, -40], [78, 78], [-80, 50], [8, 78], [-40, -70], [40, -72]].forEach(([x, z], i) => this.addTree(x, z, 'pine', 0.95 + (i % 3) * 0.18));
    // ice blocks / crates
    [[-38, 14], [40, -18], [-38, -16], [40, 8], [-12, 52], [14, 52], [0, -34]].forEach(([x, z], i) => {
      if (i % 2 === 0) this.addBox(2.6, 2.2, 2.6, x, 1.1, z, 0x7dd3fc, { rough: 0.15, metal: 0.25, opacity: 0.9 });
      else this.addCrate(x, z, 1.1, 0x92400e);
    });
    [[-10, 34], [10, 34], [-26, 0], [26, 0], [-12, -52], [12, -52]].forEach(([x, z]) => this.addLamp(x, z));
  }

  _scatterPoints() {
    const tryAdd = (list, x, z, minDist) => {
      if (Math.abs(x) > ARENA.half - 6 || Math.abs(z) > ARENA.half - 6) return false;
      if (this.blockedAt(x, z, 0, 0.85, 1.8)) return false;
      if (this.floorAt(x, z, 0, 0.85) > 0.4) return false;
      for (const p of list) if (distXZ(p.x, p.z, x, z) < minDist) return false;
      list.push({ x, z });
      return true;
    };
    let guard = 0;
    while (this.spawnPoints.length < 14 && guard++ < 1200) {
      const a = Math.random() * Math.PI * 2, r = 34 + Math.random() * 44;
      tryAdd(this.spawnPoints, Math.cos(a) * r, Math.sin(a) * r, 9);
    }
    guard = 0;
    while (this.pickupSpots.length < 18 && guard++ < 1200) {
      const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 72;
      tryAdd(this.pickupSpots, Math.cos(a) * r, Math.sin(a) * r, 10);
    }
  }

  // ================= ENVIRONMENT =================
  applyEnv(env, instant = false) {
    const T = this.T, t = this._envT;
    t.skyTop.setHex(env.skyTop); t.skyBottom.setHex(env.skyBottom);
    t.fog.setHex(env.fog); t.fogDensity = env.fogDensity;
    t.sun.setHex(env.sun); t.sunI = env.sunI;
    if (instant || !this._envInited) {
      this._envInited = true;
      const e = this._env;
      e.skyTop.copy(t.skyTop); e.skyBottom.copy(t.skyBottom); e.fog.copy(t.fog);
      e.fogDensity = t.fogDensity; e.sun.copy(t.sun); e.sunI = t.sunI;
      this._applyEnv();
    }
  }
  _applyEnv() {
    const T = this.T, e = this._env;
    this.skyMat.uniforms.top.value.copy(e.skyTop);
    this.skyMat.uniforms.bottom.value.copy(e.skyBottom);
    this.scene.fog.color.copy(e.fog);
    this.scene.fog.density = e.fogDensity;
    this.sun.color.copy(e.sun);
    this.sun.intensity = e.sunI;
    const k = Math.max(0, Math.min(1, (e.sunI - 0.6) / 0.65));
    this.cloudMat.color.setRGB(0.62 + 0.38 * k, 0.65 + 0.35 * k, 0.7 + 0.3 * k);
  }

  setWaterLevel(y) {
    this.waterY = y;
    this.water.position.y = y;
  }

  update(dt) {
    this._t += dt;
    const t = this._t;
    // environment lerp
    const e = this._env, tg = this._envT, k = 1 - Math.exp(-dt * 2.2);
    e.skyTop.lerp(tg.skyTop, k); e.skyBottom.lerp(tg.skyBottom, k); e.fog.lerp(tg.fog, k);
    e.sun.lerp(tg.sun, k);
    e.fogDensity += (tg.fogDensity - e.fogDensity) * k;
    e.sunI += (tg.sunI - e.sunI) * k;
    this._applyEnv();
    // clouds
    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 190) c.position.x = -190;
    }
    // water waves
    const pos = this.water.geometry.attributes.position;
    const arr = pos.array, base = this._waterBase;
    for (let i = 0; i < arr.length; i += 3) {
      const x = base[i], z = base[i + 2];
      arr[i + 1] = Math.sin(x * 0.075 + t * 1.25) * 0.12 + Math.cos(z * 0.065 + t * 1.6) * 0.12;
    }
    pos.needsUpdate = true;
  }

  // ================= QUERIES =================
  isSheltered(x, y, z) {
    for (let i = 0; i < this.shelters.length; i++) {
      const s = this.shelters[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ && y <= s.roofY + 0.4) return s;
    }
    return null;
  }
  isNearHeat(x, z) {
    for (let i = 0; i < this.heatPoints.length; i++) {
      const h = this.heatPoints[i];
      if (distXZ(x, z, h.x, h.z) <= h.r) return h;
    }
    return null;
  }
  nearestSafe(kind, x, z) {
    let list;
    if (kind === 'shelter') list = this.shelters.map(s => ({ x: s.cx, z: s.cz, name: 'Shelter', r: 0 }));
    else if (kind === 'high') list = this.highGround.map(h => ({ x: h.x, z: h.z, name: 'High ground', r: 0 }));
    else if (kind === 'heat') list = this.heatPoints.map(h => ({ x: h.x, z: h.z, name: 'Bonfire', r: 0 }));
    else return null;
    let best = null, bd = Infinity;
    for (const p of list) {
      const d = distXZ(x, z, p.x, p.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best && list.length) {
      // keep the actual kind that was requested even if map has no heat points
      if (!best) return null;
    }
    return best;
  }
  blockedAt(x, z, feetY, r, height) {
    const lim = ARENA.half + 3;
    if (Math.abs(x) > lim || Math.abs(z) > lim) return true;
    const head = feetY + height;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
      if (c.maxY <= feetY + STEP_UP + 0.02) continue;
      if (c.minY >= head) continue;
      return true;
    }
    return false;
  }
  moveActor(a, dx, dz) {
    const feet = a.pos.y, r = a.radius * 0.85, h = a.height;
    if (dx !== 0) {
      a.pos.x += dx;
      if (this.blockedAt(a.pos.x, a.pos.z, feet, r, h)) a.pos.x -= dx;
    }
    if (dz !== 0) {
      a.pos.z += dz;
      if (this.blockedAt(a.pos.x, a.pos.z, feet, r, h)) a.pos.z -= dz;
    }
    const lim = ARENA.half;
    a.pos.x = Math.max(-lim, Math.min(lim, a.pos.x));
    a.pos.z = Math.max(-lim, Math.min(lim, a.pos.z));
  }
  floorAt(x, z, prevFeetY, r) {
    let floor = 0;
    const maxTop = prevFeetY + STEP_UP + 0.02;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.maxY > maxTop || c.maxY <= floor) continue;
      if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
      floor = c.maxY;
    }
    return floor;
  }
}
