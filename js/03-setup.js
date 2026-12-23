  // ==================== MOBILE RENDER DOWNGRADE (visual only, no logic cut) ====================
  if (window.IS_MOBILE) {
    // Swap PBR materials for cheap vertex-lit Lambert on mobile (huge GPU win)
    const _Lambert = THREE.MeshLambertMaterial;
    THREE.MeshStandardMaterial = function (params) {
      try {
        const p = Object.assign({}, params || {});
        p.emissiveIntensity = 0;
        return new _Lambert(p);
      } catch (e) { return new THREE.MeshBasicMaterial(params || {}); }
    };
    THREE.MeshStandardMaterial.prototype = _Lambert.prototype;

    // Reduce geometry segment counts on mobile (fewer vertices)
    const _Sphere = THREE.SphereGeometry;
    THREE.SphereGeometry = function (r, wSeg, hSeg, ...rest) {
      return new _Sphere(r, Math.max(6, Math.floor((wSeg || 8) * 0.6)), Math.max(4, Math.floor((hSeg || 6) * 0.6)), ...rest);
    };
    THREE.SphereGeometry.prototype = _Sphere.prototype;
    const _Cyl = THREE.CylinderGeometry;
    THREE.CylinderGeometry = function (rT, rB, h, seg, ...rest) {
      return new _Cyl(rT, rB, h, Math.max(6, Math.floor((seg || 8) * 0.6)), ...rest);
    };
    THREE.CylinderGeometry.prototype = _Cyl.prototype;
    const _Torus = THREE.TorusGeometry;
    THREE.TorusGeometry = function (r, tube, rSeg, tSeg, ...rest) {
      return new _Torus(r, tube, Math.max(4, Math.floor((rSeg || 8) * 0.6)), Math.max(6, Math.floor((tSeg || 12) * 0.6)), ...rest);
    };
    THREE.TorusGeometry.prototype = _Torus.prototype;
  }

  // ==================== STORAGE ====================
  let bestScore = 0;
  try { bestScore = parseInt(localStorage.getItem('nds3d_best') || '0', 10) || 0; } catch (e) { bestScore = 0; }
  function saveBest(val) {
    if (val > bestScore) { bestScore = val; try { localStorage.setItem('nds3d_best', String(bestScore)); } catch (e) {} }
  }

  // ==================== THREE.JS SETUP ====================
  const container = document.getElementById('game-container');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(MAPS.tropical.sky);
  if (IS_MOBILE) scene.fog = null; else scene.fog = new THREE.FogExp2(MAPS.tropical.fog, 0.0022);

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.2, IS_MOBILE ? 200 : 700);
  const _RendererCtor = (typeof THREE.WebGPURenderer === 'function') ? THREE.WebGPURenderer : THREE.WebGLRenderer;
  const renderer = new _RendererCtor({ antialias: !IS_MOBILE, powerPreference: 'high-performance' });
  // High-end filmic response without paying for excessive 2x/3x device pixels.
  renderer.setPixelRatio(IS_MOBILE ? 0.7 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !IS_MOBILE;
  if (!IS_MOBILE) renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5db, 1.15);
  sunLight.position.set(70, 110, 55);
  sunLight.castShadow = !IS_MOBILE;
  if (!IS_MOBILE) { sunLight.shadow.mapSize.width = 1024; sunLight.shadow.mapSize.height = 1024; }
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 360;
  const sd = 128;
  sunLight.shadow.camera.left = -sd; sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd; sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // ==================== MASSIVE OCEAN ====================
  const waterGeo = new THREE.PlaneGeometry(860, 860, IS_MOBILE ? 16 : 48, IS_MOBILE ? 16 : 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9, emissive: 0x000000, emissiveIntensity: 0,
    roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.85, flatShading: true
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -2.2;
  waterMesh.receiveShadow = false;
  scene.add(waterMesh);
  const waterBasePos = waterGeo.attributes.position.array.slice();
  let waterLevel = -2.2;
  let targetWaterLevel = -2.2;

  // Clouds
  const clouds = [];
  const cloudGroup = new THREE.Group();
  scene.add(cloudGroup);
  for (let i = 0; i < (IS_MOBILE ? 4 : 24); i++) {
    const cg = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    for (let p = 0; p < 4; p++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(6 + trueRandom() * 6, 2.5 + trueRandom() * 2, 4 + trueRandom() * 4), mat);
      m.position.set((p - 1.5) * 4, trueRandom() * 1.2, (trueRandom() - 0.5) * 2.5);
      cg.add(m);
    }
    const ang = trueRandom() * Math.PI * 2, rad = 35 + trueRandom() * 125;
    cg.position.set(Math.cos(ang) * rad, 52 + trueRandom() * 18, Math.sin(ang) * rad);
    cg.userData = { speed: 2.0 + trueRandom() * 2.5, mat };
    cloudGroup.add(cg); clouds.push(cg);
  }

  // ==================== PERMANENT 3D LOBBY TOWER (SAFE ZONE OVERLOOKING THE ARENA!) ====================
  const LOBBY_X = 0, LOBBY_Y = 26, LOBBY_Z = 148;
  const lobbyColliders = [];
  const lobbyGroup = new THREE.Group();
  scene.add(lobbyGroup);

  function addLobbyBox(w, h, d, x, y, z, color, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.25,
      emissive: opts.emissive || 0x000000, emissiveIntensity: opts.emissiveIntensity || 0
    });
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    lobbyGroup.add(mesh);
    if (opts.collide !== false) {
      lobbyColliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2, destructible: false, disabled: false });
    }
    return mesh;
  }

  // Build towering pillar base rising from deep ocean up to Y = 22
  addLobbyBox(12, 30, 12, LOBBY_X, 6.5, LOBBY_Z, 0x1e293b);
  addLobbyBox(15, 2, 15, LOBBY_X, 14, LOBBY_Z, 0x334155);
  addLobbyBox(18, 1.5, 18, LOBBY_X, 18, LOBBY_Z, 0x475569);
  // Main Lobby Observation Deck (28 x 24)
  addLobbyBox(28, 1.2, 24, LOBBY_X, LOBBY_Y - 0.6, LOBBY_Z, 0xe2e8f0, { roughness: 0.35 });
  // Glowing neon edge trim facing the arena!
  addLobbyBox(28.4, 0.45, 0.6, LOBBY_X, LOBBY_Y + 0.05, LOBBY_Z - 12.1, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.9, collide: false });
  addLobbyBox(28.4, 0.45, 0.6, LOBBY_X, LOBBY_Y + 0.05, LOBBY_Z + 12.1, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.9, collide: false });
  // Glass-like safety railings around deck so you can look right down at the disaster island!
  addLobbyBox(28, 1.6, 0.5, LOBBY_X, LOBBY_Y + 0.8, LOBBY_Z - 11.75, 0x94a3b8, { roughness: 0.25 });
  addLobbyBox(28, 1.6, 0.5, LOBBY_X, LOBBY_Y + 0.8, LOBBY_Z + 11.75, 0x94a3b8, { roughness: 0.25 });
  addLobbyBox(0.5, 1.6, 24, LOBBY_X - 13.75, LOBBY_Y + 0.8, LOBBY_Z, 0x94a3b8, { roughness: 0.25 });
  addLobbyBox(0.5, 1.6, 24, LOBBY_X + 13.75, LOBBY_Y + 0.8, LOBBY_Z, 0x94a3b8, { roughness: 0.25 });
  // 4 Steel Tower Pillars holding roof canopy
  [[-11,-9],[11,-9],[-11,9],[11,9]].forEach(([ox, oz]) => {
    addLobbyBox(1.4, 9.5, 1.4, LOBBY_X + ox, LOBBY_Y + 4.75, LOBBY_Z + oz, 0x0f172a);
  });
  // Glowing Canopy Roof
  addLobbyBox(26, 0.9, 22, LOBBY_X, LOBBY_Y + 9.8, LOBBY_Z, 0x1e293b);
  addLobbyBox(14, 1.2, 12, LOBBY_X, LOBBY_Y + 10.7, LOBBY_Z, 0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.45 });
  // Lobby Benches & Center Pad
  addLobbyBox(6, 0.8, 1.8, LOBBY_X - 7, LOBBY_Y + 0.4, LOBBY_Z + 4, 0x78350f);
  addLobbyBox(6, 0.8, 1.8, LOBBY_X + 7, LOBBY_Y + 0.4, LOBBY_Z + 4, 0x78350f);
  addLobbyBox(6.5, 0.2, 6.5, LOBBY_X, LOBBY_Y + 0.1, LOBBY_Z - 3, 0x2563eb, { emissive: 0x1d4ed8, emissiveIntensity: 0.55, collide: false });

