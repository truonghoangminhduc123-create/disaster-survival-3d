  // ==================== CHARACTER FACTORY ====================
  // === EXACT 64x64 MINECRAFT / NAMEMC SKIN UV GENERATOR & OPTIONAL ONLINE LOADER ===
  const NAMEMC_POOL = [
    'Notch','jeb_','Dinnerbone','Steve','Grian','MumboJumbo','EthosLab',
    'CaptainSparklez','DanTDM','Technoblade','Dream','Philza','GeorgeNotFound',
    'Sapnap','TommyInnit','BadBoyHalo','Skeppy','Ranboo','Tubbo','WilburSoot',
    'Quackity','Fundy','Foolish_Gamers','Antfrost','Purpled','Punz','TapL',
    'Fruitberries','Illumina','SmallishBeans','LDShadowLady','GeminiTay',
    'GoodTimesWithScar','ImpulseSV','Docm77','Xisuma','Rendog','ZombieCleo',
    'TangoTek','Welsknight','Iskall85','BdoubleO100','Keralis','FalseSymmetry',
    'PearlescentMoon','Stressmonster','Smajor','Shubble','iJevin','MHF_Steve'
  ];
  let mcSkinCursor = Math.floor(Math.random() * NAMEMC_POOL.length);
  const MC_SKIN_PRESETS = [
    { hair: '#3b2416', skin: '#f3c6a5', shirt: '#2563eb', trim: '#1e40af', pants: '#1e293b', shoe: '#e2e8f0', eye: '#1d4ed8' }, // Classic Blue Hoodie
    { hair: '#18181b', skin: '#f6d1b6', shirt: '#16a34a', trim: '#14532d', pants: '#1f2937', shoe: '#09090b', eye: '#0f172a' }, // Creeper Hoodie
    { hair: '#d97706', skin: '#ffe0bd', shirt: '#f59e0b', trim: '#b45309', pants: '#334155', shoe: '#78350f', eye: '#0284c7' }, // Amber Skater
    { hair: '#4c1d95', skin: '#f1c27d', shirt: '#7c3aed', trim: '#4c1d95', pants: '#0f172a', shoe: '#a855f7', eye: '#c084fc' }, // Ender Mage
    { hair: '#991b1b', skin: '#e0ac69', shirt: '#dc2626', trim: '#7f1d1d', pants: '#18181b', shoe: '#f4f4f5', eye: '#451a03' }, // Red Jacket
    { hair: '#e2e8f0', skin: '#fcd5b5', shirt: '#0ea5e9', trim: '#0369a1', pants: '#1e3a8a', shoe: '#0f172a', eye: '#0284c7' }, // Diamond Armor
    { hair: '#111827', skin: '#c68642', shirt: '#1f2937', trim: '#ef4444', pants: '#09090b', shoe: '#dc2626', eye: '#ef4444' }, // Cyber Ninja
    { hair: '#713f12', skin: '#f5cba7', shirt: '#f8fafc', trim: '#f97316', pants: '#cbd5e1', shoe: '#334155', eye: '#0f172a' }, // Astronaut
    { hair: '#374151', skin: '#8d5524', shirt: '#14b8a6', trim: '#0f766e', pants: '#1e293b', shoe: '#f59e0b', eye: '#18181b' }, // Arctic Explorer
    { hair: '#be123c', skin: '#ffe0bd', shirt: '#ec4899', trim: '#9d174d', pants: '#374151', shoe: '#f472b6', eye: '#831843' }, // Sakura Street
    { hair: '#52525b', skin: '#f1c27d', shirt: '#eab308', trim: '#a16207', pants: '#27272a', shoe: '#fef08a', eye: '#18181b' }, // Builder Gold
    { hair: '#1e3a8a', skin: '#e0ac69', shirt: '#06b6d4', trim: '#155e75', pants: '#0f172a', shoe: '#67e8f9', eye: '#0e7490' }  // Ocean Diver
  ];

  function drawMinecraftSkin64(preset) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    ctx.clearRect(0, 0, 64, 64);

    const fill = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

    // === HEAD (base layer 0..32, 0..16) ===
    fill(8, 0, 8, 8, preset.hair);     // Top
    fill(16, 0, 8, 8, preset.skin);    // Bottom
    fill(0, 8, 8, 8, preset.skin);     // Right
    fill(16, 8, 8, 8, preset.skin);    // Left
    fill(24, 8, 8, 8, preset.hair);    // Back
    fill(8, 8, 8, 8, preset.skin);     // Front face
    // Hair fringe & sideburns
    fill(8, 8, 8, 2, preset.hair);
    fill(8, 10, 1, 2, preset.hair);
    fill(15, 10, 1, 2, preset.hair);
    fill(0, 8, 8, 3, preset.hair);
    fill(16, 8, 8, 3, preset.hair);
    // Crisp Minecraft Eyes & Smile
    fill(9, 12, 1, 2, '#ffffff'); fill(10, 12, 1, 2, preset.eye);
    fill(14, 12, 1, 2, '#ffffff'); fill(13, 12, 1, 2, preset.eye);
    fill(11, 14, 2, 1, '#9a6b4f');

    // === HEAD HAT OVERLAY (32..64, 0..16) ===
    fill(40, 0, 8, 8, preset.hair);
    fill(40, 8, 8, 1, preset.trim);    // Hat/headband accent line

    // === TORSO (16..40, 16..32) ===
    fill(20, 16, 8, 4, preset.shirt);  // Top
    fill(28, 16, 8, 4, preset.pants);  // Bottom
    fill(16, 20, 4, 12, preset.shirt); // Right side
    fill(28, 20, 4, 12, preset.shirt); // Left side
    fill(32, 20, 8, 12, preset.shirt); // Back
    fill(20, 20, 8, 12, preset.shirt); // Front
    // Hoodie / jacket center zipper, collar & hem pixel art
    fill(23, 20, 2, 10, preset.trim);
    fill(20, 30, 8, 2, preset.trim);
    fill(32, 30, 8, 2, preset.trim);
    fill(22, 20, 4, 1, preset.skin);   // Neck V
    fill(21, 25, 2, 3, 'rgba(0,0,0,0.16)');
    fill(25, 25, 2, 3, 'rgba(0,0,0,0.16)');

    // === RIGHT ARM (40..56, 16..32) & LEFT ARM (32..48, 48..64) ===
    const paintArm = (ox, oy) => {
      fill(ox + 4, oy, 4, 4, preset.shirt);
      fill(ox + 8, oy, 4, 4, preset.skin);
      fill(ox, oy + 4, 16, 7, preset.shirt);
      fill(ox, oy + 11, 16, 1, preset.trim);
      fill(ox, oy + 12, 16, 4, preset.skin);
    };
    paintArm(40, 16);
    paintArm(32, 48);

    // === RIGHT LEG (0..16, 16..32) & LEFT LEG (16..32, 48..64) ===
    const paintLeg = (ox, oy) => {
      fill(ox + 4, oy, 4, 4, preset.pants);
      fill(ox + 8, oy, 4, 4, preset.shoe);
      fill(ox, oy + 4, 16, 9, preset.pants);
      fill(ox, oy + 13, 16, 3, preset.shoe);
    };
    paintLeg(0, 16);
    paintLeg(16, 48);

    // === 2ND OUTER LAYERS (TRUE MINECRAFT 64x64 DEPTH!) ===
    // Hat extra hair bangs & crown rim (32..64, 0..16)
    fill(40, 8, 2, 2, preset.hair);
    fill(46, 8, 2, 2, preset.hair);
    fill(32, 8, 8, 2, preset.trim);
    fill(48, 8, 8, 2, preset.trim);
    fill(56, 8, 8, 3, preset.hair);
    // Torso Jacket outer layer (16..40, 32..48)
    fill(20, 36, 2, 11, preset.trim);
    fill(26, 36, 2, 11, preset.trim);
    fill(20, 45, 8, 2, preset.shirt);
    fill(32, 45, 8, 2, preset.trim);
    fill(22, 36, 4, 2, preset.trim); // Collar rim
    // Right Sleeve (40..56, 32..48) & Left Sleeve (48..64, 48..64)
    fill(40, 42, 16, 2, preset.trim);
    fill(48, 58, 16, 2, preset.trim);
    // Right Pants/Boot cuff (0..16, 32..48) & Left Pants/Boot cuff (0..16, 48..64)
    fill(0, 43, 16, 3, preset.trim);
    fill(0, 59, 16, 3, preset.trim);

    return c;
  }

  function applyMCFaceUV(u0, v0, u1, v1, texW = 64, texH = 64) {
    // Tiny inset prevents mobile WebGL NearestFilter pixel bleeding across adjacent skin islands
    const eps = 0.0008;
    const nu0 = u0 / texW + eps;
    const nu1 = u1 / texW - eps;
    const nvTop = 1 - v0 / texH - eps;
    const nvBot = 1 - v1 / texH + eps;
    return [nu0, nvBot, nu1, nvTop];
  }

  function makeMCBoxMesh(w, h, d, skinTex, uvMap, matExtra = {}) {
    const geom = new THREE.BoxGeometry(w, h, d);
    const uvAttr = geom.attributes && geom.attributes.uv;
    if (uvAttr && uvAttr.setXY) {
      // Three.js BoxGeometry face order for character facing +Z:
      // +X is character's LEFT side, -X is character's RIGHT side!
      const faces = [uvMap.left, uvMap.right, uvMap.top, uvMap.bottom, uvMap.front, uvMap.back];
      for (let f = 0; f < 6; f++) {
        const [u0, vBot, u1, vTop] = applyMCFaceUV(faces[f][0], faces[f][1], faces[f][2], faces[f][3]);
        const i = f * 4;
        if (f === 3) {
          // Bottom face V flipped to align with Minecraft bottom skin layout
          uvAttr.setXY(i + 0, u0, vBot);
          uvAttr.setXY(i + 1, u1, vBot);
          uvAttr.setXY(i + 2, u0, vTop);
          uvAttr.setXY(i + 3, u1, vTop);
        } else {
          // Standard Three.js quad: (0,1)=TL, (1,1)=TR, (0,0)=BL, (1,0)=BR
          uvAttr.setXY(i + 0, u0, vTop);
          uvAttr.setXY(i + 1, u1, vTop);
          uvAttr.setXY(i + 2, u0, vBot);
          uvAttr.setXY(i + 3, u1, vBot);
        }
      }
      uvAttr.needsUpdate = true;
    }
    const isOverlay = !!matExtra.transparent;
    const mat = new THREE.MeshStandardMaterial({
      map: skinTex,
      roughness: 0.82,
      metalness: 0.0,
      side: isOverlay ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: true,
      ...matExtra
    });
    const m = new THREE.Mesh(geom, mat);
    // Overlays MUST NOT cast shadows onto their own base limb (fixes half-black arms!)
    m.castShadow = !isOverlay;
    m.receiveShadow = !isOverlay;
    return m;
  }

  function createMinecraftSkinTexture(preset) {
    const canvas = drawMinecraftSkin64(preset);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;

    // Use real 64x64 Minecraft skins from public skin CDNs. The 3D model below
    // uses the vanilla Minecraft UV atlas, including the second-layer overlays.
    // A local pixel-art skin remains visible immediately while the CDN loads.
    if (typeof Image !== 'undefined' && typeof navigator !== 'undefined' && navigator.onLine) {
      const firstCandidate = mcSkinCursor++ % NAMEMC_POOL.length;
      const providers = [
        name => 'https://minotar.net/skin/' + encodeURIComponent(name),
        name => 'https://mc-heads.net/skin/' + encodeURIComponent(name)
      ];

      const applySkin = img => {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (width !== 64 || (height !== 64 && height !== 32)) return false;

        const source = document.createElement('canvas');
        source.width = 64;
        source.height = 64;
        const ctx = source.getContext('2d', { willReadFrequently: true });
        if (!ctx) return false;
        ctx.clearRect(0, 0, 64, 64);

        if (height === 32) {
          // Legacy 64x32 skins: mirror the right limbs into the left-limb atlas.
          ctx.drawImage(img, 0, 0, 64, 32);
          const mirrorCopy = (sx, sy, sw, sh, dx, dy) => {
            ctx.save();
            ctx.translate(dx + sw, dy);
            ctx.scale(-1, 1);
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
            ctx.restore();
          };
          mirrorCopy(40, 16, 16, 16, 32, 48);
          mirrorCopy(0, 16, 16, 16, 16, 48);
        } else {
          ctx.drawImage(img, 0, 0, 64, 64);
          const imageData = ctx.getImageData(0, 0, 64, 64);
          const pixels = imageData.data;
          // The current character rig is the classic 4px-wide Steve model.
          // Reject 3px Alex/slim skins instead of stretching and corrupting UVs.
          if (pixels[(24 * 64 + 54) * 4 + 3] < 200) return false;

          const clearIfBlackBlock = (x0, y0, w, h) => {
            let black = 0;
            const total = w * h;
            for (let y = y0; y < y0 + h; y++) {
              for (let x = x0; x < x0 + w; x++) {
                const i = (y * 64 + x) * 4;
                if (pixels[i + 3] > 200 && pixels[i] < 6 && pixels[i + 1] < 6 && pixels[i + 2] < 6) black++;
              }
            }
            if (black > total * 0.85) {
              for (let y = y0; y < y0 + h; y++) {
                for (let x = x0; x < x0 + w; x++) pixels[(y * 64 + x) * 4 + 3] = 0;
              }
            }
          };
          clearIfBlackBlock(40, 32, 16, 16);
          clearIfBlackBlock(48, 48, 16, 16);
          clearIfBlackBlock(16, 32, 24, 16);
          ctx.putImageData(imageData, 0, 0);
        }

        const target = canvas.getContext('2d');
        if (!target) return false;
        target.clearRect(0, 0, 64, 64);
        target.drawImage(source, 0, 0);
        tex.needsUpdate = true;
        return true;
      };

      const tryCandidate = (candidateOffset, providerIndex) => {
        if (candidateOffset >= 5) return;
        const username = NAMEMC_POOL[(firstCandidate + candidateOffset) % NAMEMC_POOL.length];
        const image = new Image();
        image.crossOrigin = 'anonymous';
        const retry = () => {
          if (providerIndex + 1 < providers.length) tryCandidate(candidateOffset, providerIndex + 1);
          else tryCandidate(candidateOffset + 1, 0);
        };
        image.onload = () => {
          try { if (!applySkin(image)) retry(); }
          catch (error) { retry(); }
        };
        image.onerror = retry;
        image.src = providers[providerIndex](username);
      };
      tryCandidate(0, 0);
    }
    return tex;
  }

  function createCharacter(shirtColor, pantsColor, skinColor = 0xfcd5b5, isPlayer = false) {
    const group = new THREE.Group();
    // Pick a crisp unique 64x64 Minecraft skin preset (with optional NameMC/Minotar live swap)
    const preset = isPlayer ? MC_SKIN_PRESETS[0] : MC_SKIN_PRESETS[Math.floor(Math.random() * MC_SKIN_PRESETS.length)];
    const skinTex = createMinecraftSkinTexture(preset);

    // Exact Minecraft UV-mapped Torso (8x12x4 proportions)
    const torso = makeMCBoxMesh(0.86, 1.05, 0.46, skinTex, {
      top: [20, 16, 28, 20], bottom: [28, 16, 36, 20],
      right: [16, 20, 20, 32], left: [28, 20, 32, 32],
      front: [20, 20, 28, 32], back: [32, 20, 40, 32]
    });
    torso.position.y = 1.32; group.add(torso);
    const jacketOverlay = makeMCBoxMesh(0.92, 1.11, 0.52, skinTex, {
      top: [20, 32, 28, 36], bottom: [28, 32, 36, 36],
      right: [16, 36, 20, 48], left: [28, 36, 32, 48],
      front: [20, 36, 28, 48], back: [32, 36, 40, 48]
    }, { transparent: true, alphaTest: 0.1 });
    jacketOverlay.position.set(0, 0, 0); torso.add(jacketOverlay);

    // Exact Minecraft UV-mapped Head (8x8x8) + Hat Overlay Layer
    const head = makeMCBoxMesh(0.76, 0.76, 0.76, skinTex, {
      top: [8, 0, 16, 8], bottom: [16, 0, 24, 8],
      right: [0, 8, 8, 16], left: [16, 8, 24, 16],
      front: [8, 8, 16, 16], back: [24, 8, 32, 16]
    });
    head.position.y = 2.22; group.add(head);
    const hatOverlay = makeMCBoxMesh(0.83, 0.83, 0.83, skinTex, {
      top: [40, 0, 48, 8], bottom: [48, 0, 56, 8],
      right: [32, 8, 40, 16], left: [48, 8, 56, 16],
      front: [40, 8, 48, 16], back: [56, 8, 64, 16]
    }, { transparent: true, alphaTest: 0.1 });
    hatOverlay.position.set(0, 0, 0); head.add(hatOverlay);

    // Exact Minecraft UV-mapped Arms (4x12x4) pivoted at shoulders
    const armL = new THREE.Group(); armL.position.set(-0.62, 1.78, 0);
    const armLMesh = makeMCBoxMesh(0.36, 0.98, 0.36, skinTex, {
      top: [36, 48, 40, 52], bottom: [40, 48, 44, 52],
      right: [32, 52, 36, 64], left: [40, 52, 44, 64],
      front: [36, 52, 40, 64], back: [44, 52, 48, 64]
    });
    armLMesh.position.y = -0.44; armL.add(armLMesh);
    const sleeveLOverlay = makeMCBoxMesh(0.41, 1.03, 0.41, skinTex, {
      top: [52, 48, 56, 52], bottom: [56, 48, 60, 52],
      right: [48, 52, 52, 64], left: [56, 52, 60, 64],
      front: [52, 52, 56, 64], back: [60, 52, 64, 64]
    }, { transparent: true, alphaTest: 0.1 });
    sleeveLOverlay.position.set(0, 0, 0); armLMesh.add(sleeveLOverlay);

    const armR = new THREE.Group(); armR.position.set(0.62, 1.78, 0);
    const armRMesh = makeMCBoxMesh(0.36, 0.98, 0.36, skinTex, {
      top: [44, 16, 48, 20], bottom: [48, 16, 52, 20],
      right: [40, 20, 44, 32], left: [48, 20, 52, 32],
      front: [44, 20, 48, 32], back: [52, 20, 56, 32]
    });
    armRMesh.position.y = -0.44; armR.add(armRMesh);
    const sleeveROverlay = makeMCBoxMesh(0.41, 1.03, 0.41, skinTex, {
      top: [44, 32, 48, 36], bottom: [48, 32, 52, 36],
      right: [40, 36, 44, 48], left: [48, 36, 52, 48],
      front: [44, 36, 48, 48], back: [52, 36, 56, 48]
    }, { transparent: true, alphaTest: 0.1 });
    sleeveROverlay.position.set(0, 0, 0); armRMesh.add(sleeveROverlay);
    group.add(armL, armR);

    // Hand-crafted 16x16 Pixel-Art Netherite Sword (100% offline, NearestFilter crisp, zero CDN!)
    const swordMesh = new THREE.Group();
    if (!window.__procNetheriteTex) {
      const sc = document.createElement('canvas');
      sc.width = 16; sc.height = 16;
      const sx = sc.getContext('2d');
      const PAL = {
        '.': null,
        'O': '#1d1721', // Deep obsidian outline
        'D': '#342c3b', // Dark forged netherite core
        'M': '#4c4254', // Mid netherite blade
        'L': '#6d6078', // Lit netherite facet
        'H': '#9c8fa8', // Razor specular edge highlight
        'G': '#d9a441', // Subtle gold collar inlay
        'W': '#4a3126', // Dark leather grip
        'w': '#6b4736', // Grip highlight
        'P': '#2a2230'  // Heavy pommel
      };
      // Authentic diagonal 16x16 sword pixel art (tip top-right -> pommel bottom-left)
      const grid = [
        '.............OOO',
        '............OHHO',
        '...........OHLMO',
        '..........OHLMDO',
        '.........OHLMDO.',
        '........OHLMDO..',
        '.......OHLMDO...',
        '..OO..OHLMDO....',
        '..OPOOHLMDO.....',
        '...OGOPMDO......',
        '...OWDGOO.......',
        '..OwWOOPO.......',
        '.OWWO.OO........',
        'OPWO............',
        'OWPO............',
        'OOO.............'
      ];
      for (let ry = 0; ry < 16; ry++) {
        for (let rx = 0; rx < 16; rx++) {
          const ch = grid[ry][rx];
          const col = PAL[ch];
          if (col) {
            sx.fillStyle = col;
            sx.fillRect(rx, ry, 1, 1);
          }
        }
      }
      const tex = new THREE.CanvasTexture(sc);
      if (THREE.NearestFilter !== undefined) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; }
      if (tex.generateMipmaps !== undefined) tex.generateMipmaps = false;
      tex.needsUpdate = true;
      window.__procNetheriteTex = tex;
    }
    const swMat = new THREE.MeshStandardMaterial({
      map: window.__procNetheriteTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      roughness: 0.36,
      metalness: 0.42
    });
    // 5 micro-offset thickness planes for crisp 3D extruded pixel-sword feel from every angle!
    [-0.036, -0.018, 0, 0.018, 0.036].forEach(ox => {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), swMat);
      plane.position.set(ox, 0.58, 0.36);
      plane.rotation.y = Math.PI * 0.5;
      plane.rotation.z = Math.PI * 0.25;
      plane.castShadow = true;
      swordMesh.add(plane);
    });
    swordMesh.position.set(0, -0.82, 0.14);
    swordMesh.rotation.x = Math.PI * 0.34;
    swordMesh.visible = isPlayer;
    armR.add(swordMesh);

    // Exact Minecraft UV-mapped Legs (4x12x4) pivoted at hips
    const legL = new THREE.Group(); legL.position.set(-0.22, 0.86, 0);
    const legLMesh = makeMCBoxMesh(0.38, 0.92, 0.38, skinTex, {
      top: [20, 48, 24, 52], bottom: [24, 48, 28, 52],
      right: [16, 52, 20, 64], left: [24, 52, 28, 64],
      front: [20, 52, 24, 64], back: [28, 52, 32, 64]
    });
    legLMesh.position.y = -0.44; legL.add(legLMesh);
    const pantsLOverlay = makeMCBoxMesh(0.43, 0.97, 0.43, skinTex, {
      top: [4, 48, 8, 52], bottom: [8, 48, 12, 52],
      right: [0, 52, 4, 64], left: [8, 52, 12, 64],
      front: [4, 52, 8, 64], back: [12, 52, 16, 64]
    }, { transparent: true, alphaTest: 0.1 });
    pantsLOverlay.position.set(0, 0, 0); legLMesh.add(pantsLOverlay);

    const legR = new THREE.Group(); legR.position.set(0.22, 0.86, 0);
    const legRMesh = makeMCBoxMesh(0.38, 0.92, 0.38, skinTex, {
      top: [4, 16, 8, 20], bottom: [8, 16, 12, 20],
      right: [0, 20, 4, 32], left: [8, 20, 12, 32],
      front: [4, 20, 8, 32], back: [12, 20, 16, 32]
    });
    legRMesh.position.y = -0.44; legR.add(legRMesh);
    const pantsROverlay = makeMCBoxMesh(0.43, 0.97, 0.43, skinTex, {
      top: [4, 32, 8, 36], bottom: [8, 32, 12, 36],
      right: [0, 36, 4, 48], left: [8, 36, 12, 48],
      front: [4, 36, 8, 48], back: [12, 36, 16, 48]
    }, { transparent: true, alphaTest: 0.1 });
    pantsROverlay.position.set(0, 0, 0); legRMesh.add(pantsROverlay);
    group.add(legL, legR);

    // Blue Ice Cube (ONLY activated when player uses Ice tool!)
    const iceBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.95, 1.75),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x3b82f6, emissiveIntensity: 0.38, transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.35 })
    );
    iceBlock.position.y = 1.42; iceBlock.visible = false; group.add(iceBlock);

    // Player and bots intentionally share the exact same character mesh & appearance
    const visualObj = { group, torso, head, armL, armR, legL, legR, iceBlock, swordMesh, squash: 1.0 };
    scene.add(group);
    return visualObj;
  }

