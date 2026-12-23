  function buildMap(mapKey) {
    clearWorld();
    currentMapKey = mapKey;
    const cfg = MAPS[mapKey] || MAPS.tropical;
    waterMat.color.setHex(cfg.water);

    if (mapKey === 'city') {
      // ===== MAP 1: DOWNTOWN METROPOLIS (Avenues, Twin Towers + Skywalk, State Prison, Subway & Plaza) =====
      addBox(200, 3.2, 200, 0, -1.6, 0, 0x334155, { staticBase: true, roughness: 0.95 });
      addBox(214, 1.8, 214, 0, -2.3, 0, 0x1e293b, { staticBase: true });
      // Wide crossroads asphalt avenues with dashed yellow lane markings & crosswalks
      addBox(16, 0.08, 198, 0, 0.04, 0, 0x18181b, { collide: false, staticBase: true, noTex: true });
      for (let z = -88; z <= 88; z += 14) addBox(0.35, 0.1, 6, 0, 0.06, z, 0xfbbf24, { collide: false, staticBase: true, noTex: true });
      for (let x = -5.5; x <= 5.5; x += 2.2) addBox(1.1, 0.1, 4.2, x, 0.06, 12, 0xf4f4f5, { collide: false, staticBase: true, noTex: true });
      addBox(198, 0.08, 16, 0, 0.04, 0, 0x18181b, { collide: false, staticBase: true, noTex: true });
      for (let x = -88; x <= 88; x += 14) addBox(6, 0.1, 0.35, x, 0.06, 0, 0xfbbf24, { collide: false, staticBase: true, noTex: true });
      addParkedCar(-4.8, 34, 0xdc2626, 0); addParkedCar(4.8, -28, 0x2563eb, Math.PI);
      addParkedCar(-34, 4.8, 0xeab308, Math.PI / 2); addParkedCar(26, -4.8, 0xf4f4f5, -Math.PI / 2);

      // Twin 5-story Downtown Skyscrapers linked by a high ELEVATED SKYWALK BRIDGE (clear of Robloxia HQ!)
      const hA = addApartmentBuilding(-56, -54, 5, 28, 18, 0xe2e8f0, 0x2563eb, 0x1e293b);
      const hB = addApartmentBuilding(56, -54, 5, 28, 18, 0xf1f5f9, 0x10b981, 0x0f172a);
      // Voxel rooftop water tower, AC units & antenna mast on Twin Towers
      addBox(5.5, 4.2, 5.5, -62, hA + 3.2, -57, 0x78350f);
      addBox(6.2, 0.7, 6.2, -62, hA + 5.5, -57, 0x451a03);
      addBox(3.4, 1.8, 2.8, 61, hB + 1.4, -56, 0x64748b);
      addBox(0.5, 9.0, 0.5, 52, hB + 4.8, -54, 0x334155);
      addBox(1.1, 1.1, 1.1, 52, hB + 9.4, -54, 0xef4444, { collide: false, emissive: 0xef4444, emissiveIntensity: 0.7 });
      // Elevated Voxel Skywalk Bridge (raised to y=11.2, z=-52 so Robloxia HQ entrance underneath is 100% open!)
      addBox(84, 0.7, 5.8, 0, 11.2, -52, 0x94a3b8);
      addFenceLine(-42, -54.8, 42, -54.8, 11.55, 16, 0x38bdf8, 1.35);
      addFenceLine(-42, -49.2, 42, -49.2, 11.55, 16, 0x38bdf8, 1.35);

      // HUGE 5-STORY VOXEL MEGA APARTMENT BLOCK (East Downtown District)
      const hMega = addApartmentBuilding(58, -8, 5, 30, 20, 0xd6d3d1, 0xf59e0b, 0x292524);
      // Protruding 3D voxel balconies on front floor
      for (let f = 1; f < 5; f++) {
        const by = f * 4.2 + 0.2;
        addBox(9.0, 0.4, 2.6, 52, by, 3.2, 0xa8a29e);
        addBox(9.0, 1.1, 0.35, 52, by + 0.65, 4.35, 0x57534e);
        addBox(9.0, 0.4, 2.6, 64, by, 3.2, 0xa8a29e);
        addBox(9.0, 1.1, 0.35, 64, by + 0.65, 4.35, 0x57534e);
      }
      addBox(4.2, 2.0, 3.6, 54, hMega + 1.4, -10, 0x475569);

      // EXCLUSIVE: Colossal 56x44 State Prison Complex (South Center)
      addPrisonComplex(0, 48, 0x64748b, 0x1e293b);
      addQuarantineZone(-62, 68);

      // East Subway Station Pavilion (South-East)
      addBox(28, 0.4, 20, 58, 0.2, 34, 0x64748b);
      addBox(29, 0.75, 21, 58, 5.6, 34, 0x0d9488);
      [[-12,-8],[12,-8],[-12,8],[12,8]].forEach(([ox,oz]) => addBox(1.1, 5.4, 1.1, 58+ox, 2.9, 34+oz, 0x334155));
      addShelter(58, 0, 5.2, 34, 26, 18);

      // GIANT ENTERABLE CENTRAL MALL HALL (South-West, completely clear!)
      addEnterableHall(-58, 34, 34, 22, 7.6, 0xe2e8f0, 0x1e293b, 0x0ea5e9, 'Central Mall');

      // ICONIC ROBLOX NDS MEGA LANDMARK: 3-Tiered Sky Tower (West Downtown, ~40m tall!)
      addSkyTower(-58, -8);

      // COLOSSAL 15-STORY ROBLOXIA HQ (~63m tall!) with unobstructed plaza, stairs & 15-floor elevator!
      addRobloxiaHQ(0, -68);

      // 5 NEW DETAILED ENTERABLE CITY BUILDINGS (WITH FULL INTERIORS!)
      addDetailedBuilding(-28, -28, 16, 14, 6.0, 0xe2e8f0, 0x1e293b, 0xfbbf24, 'bank', 'Central Bank');
      addDetailedBuilding(28, -28, 16, 14, 6.2, 0xdc2626, 0x1e293b, 0xf8fafc, 'firestation', 'Fire Station');
      addDetailedBuilding(-28, 12, 16, 14, 6.0, 0xfef3c7, 0x78350f, 0xd97706, 'library', 'Public Library');
      addDetailedBuilding(28, 12, 16, 14, 5.4, 0xfde68a, 0x92400e, 0xf97316, 'cafe', 'City Diner Cafe');
      addDetailedBuilding(58, 66, 18, 14, 5.8, 0xcbd5e1, 0x0f172a, 0x2563eb, 'gym', 'Apex Fitness Gym');

      // Central Plaza Fountain
      addBox(12, 0.7, 12, 0, 0.35, -18, 0x94a3b8);
      addBox(9.2, 0.55, 9.2, 0, 0.6, -18, 0x38bdf8, { collide: false, emissive: 0x0284c7, emissiveIntensity: 0.25 });
      addBox(1.8, 3.2, 1.8, 0, 2.0, -18, 0xcbd5e1);

      [[-10,-24],[10,-24],[-10,16],[10,16],[-44,-10],[44,-10]].forEach(([x,z]) => addStreetLamp(x,z));
      addVoxelCar(-28, 3, 0xef4444, Math.PI / 2);
      addVoxelCar(32, -3, 0x3b82f6, Math.PI / 2);
      addFenceLine(-88, 12, -20, 12, 0, 12, 0x64748b, 1.5);
      addFenceLine(20, 12, 88, 12, 0, 12, 0x64748b, 1.5);

      addDetailedBuilding(-78, -78, 16, 14, 6.0, 0xd6d3d1, 0x1e293b, 0xf59e0b, 'museum', 'Metro Museum');
      addDetailedBuilding(78, 78, 18, 14, 6.4, 0xcbd5e1, 0x0f172a, 0x2563eb, 'gym', 'Eastside Gym');
      addDetailedBuilding(0, 84, 16, 14, 5.8, 0xfef3c7, 0x78350f, 0xd97706, 'library', 'Grand Library');
      shelterPoints = [{x:-48,z:-50},{x:48,z:-50},{x:0,z:40},{x:-64,z:46},{x:60,z:42}];
      highRoutes = [[{x:-48,z:-36},{x:-48,z:-50}],[{x:48,z:-36},{x:48,z:-50}],[{x:0,z:70},{x:0,z:40}]];
      pickupSpots = [[0,1.5,0],[-48,hA+1.2,-50],[48,hB+1.2,-50],[0,10.2,40],[60,1.5,42]];
    }
    else if (mapKey === 'tropical') {
      // ===== MAP 2: COASTAL RESORT TOWN & HARBOR (NO Prison! Completely unique island resort!) =====
      addBox(200, 3.2, 200, 0, -1.6, 0, 0x3f8f33, { staticBase: true, roughness: 0.9 });
      addBox(220, 1.8, 220, 0, -2.3, 0, 0xfde68a, { staticBase: true, roughness: 0.95 });

      // Grand Beachfront Luxury Resort Hotel + Turquoise Infinity Pool
      const hR = addApartmentBuilding(0, -54, 3, 30, 18, 0xfef3c7, 0x0ea5e9, 0xdc2626);
      addBox(34, 0.35, 22, 0, 0.18, -18, 0xe2e8f0);
      addBox(26, 0.25, 14, 0, 0.25, -18, 0x06b6d4, { collide: false, emissive: 0x0284c7, emissiveIntensity: 0.25 });

      // GIANT ENTERABLE HARBOR WAREHOUSE (West mid, completely clear!)
      addEnterableHall(-56, -8, 28, 18, 6.6, 0xfef3c7, 0x92400e, 0x0d9488, 'Harbor Hall');

      // ICONIC ROBLOX NDS MEGA LANDMARK: Manic Mansion (North-West, clear!)
      addManicMansion(-56, -54);

      // GIANT 10-STORY COASTAL GLASS OFFICE TOWER (East mid, far clear of Volcano Cliff!)
      addApartmentBuilding(56, -12, 10, 24, 18, 0xe0f2fe, 0x0284c7, 0x0f172a);

      // Grand Coastal Boardwalk & 46m Harbor Pier extending over the sea
      addBox(120, 0.45, 10, 0, 0.22, 46, 0x92400e);
      addBox(14, 0.55, 50, 0, 0.28, 72, 0x78350f);
      addFenceLine(-6.6, 48, -6.6, 96, 0.55, 10, 0x92400e, 1.3);
      addFenceLine(6.6, 48, 6.6, 96, 0.55, 10, 0x92400e, 1.3);

      // Village of 5 Stilted Beachfront Tiki Huts (neatly spaced with clear paths!)
      addBeachHut(-56, 22, 0xfef3c7, 0xb45309);
      addBeachHut(-30, 22, 0xfde68a, 0x92400e);
      addBeachHut(30, 22, 0xfef3c7, 0xb45309);
      addBeachHut(58, 22, 0xfde68a, 0x92400e);
      addBeachHut(-56, 66, 0xfef3c7, 0xb45309);

      // Volcanic Cliff Mountain + 28m Red-White Coastal Lighthouse (North-East corner, 16m clear!)
      addBox(42, 4.2, 42, 62, 2.1, -58, 0x57534e);
      addBox(30, 4.4, 30, 62, 6.4, -58, 0x44403c);
      addBox(18, 4.4, 18, 62, 10.8, -58, 0x65a30d);
      for (let i = 0; i < 8; i++) addBox(5.5, 0.7, 2.2, 38 + i * 1.6, 0.5 + i * 1.3, -58, 0x78716c);
      addBox(8.2, 16.0, 8.2, 62, 21.0, -58, 0xf8fafc);
      addBox(8.4, 3.0, 8.4, 62, 17.5, -58, 0xdc2626);
      addBox(8.4, 3.0, 8.4, 62, 24.5, -58, 0xdc2626);
      addBox(9.8, 1.1, 9.8, 62, 29.5, -58, 0x0f172a);
      addBox(4.0, 3.2, 4.0, 62, 31.6, -58, 0xfef08a, { collide: false, emissive: 0xfacc15, emissiveIntensity: 0.9 });

      // 5 NEW DETAILED ENTERABLE TROPICAL BUILDINGS (WITH FULL INTERIORS!)
      addDetailedBuilding(-30, -30, 14, 12, 5.2, 0xfef3c7, 0x0ea5e9, 0xf97316, 'hall', 'Coral Surf Shop');
      addDetailedBuilding(30, -30, 14, 12, 5.4, 0xfde68a, 0x92400e, 0x0d9488, 'bistro', 'Seafood Bistro');
      addDetailedBuilding(-28, 68, 16, 14, 5.8, 0xe0f2fe, 0x0369a1, 0x06b6d4, 'lab', 'Marine Lab');
      addDetailedBuilding(28, 68, 16, 14, 6.0, 0xf8fafc, 0xdc2626, 0x0284c7, 'coastguard', 'Coast Guard HQ');
      addDetailedBuilding(-82, 22, 16, 14, 6.2, 0xfef3c7, 0x78350f, 0xfbbf24, 'chapel', 'Beach Chapel');

      addQuarantineZone(58, 66);

      [[-80,-70,1.5],[-82,-12,1.3],[-78,76,1.4],[84,18,1.3],[24,-82,1.3],[-34,-82,1.2],[32,78,1.3],[-26,34,1.2],[26,34,1.2]]
        .forEach(([x,z,s]) => addTree(x,z,0x78350f,0x16a34a,s));

      addDetailedBuilding(-78, -68, 16, 14, 5.8, 0xfef3c7, 0x0ea5e9, 0xf97316, 'hall', 'Coral Pavilion');
      addDetailedBuilding(78, 68, 16, 14, 6.0, 0xf8fafc, 0xdc2626, 0x0284c7, 'coastguard', 'Harbor Watch');
      addDetailedBuilding(-78, 68, 16, 14, 5.6, 0xe0f2fe, 0x0369a1, 0x06b6d4, 'lab', 'Tide Lab');
      shelterPoints = [{x:0,z:-48},{x:-52,z:22},{x:-52,z:-8},{x:52,z:22},{x:58,z:56}];
      highRoutes = [[{x:0,z:-34},{x:0,z:-48}],[{x:34,z:-48},{x:58,z:-48}]];
      pickupSpots = [[0,1.5,14],[0,hR+1.2,-48],[58,13.8,-48],[58,1.5,56],[-52,1.8,22]];
    }
    else if (mapKey === 'desert') {
      // ===== MAP 3: ANCIENT PHARAOH CITADEL & GRAND BAZAAR (NO Prison, NO Apartment!) =====
      addBox(200, 3.2, 200, 0, -1.6, 0, 0xeab308, { staticBase: true, roughness: 0.95 });
      addBox(218, 1.8, 218, 0, -2.3, 0, 0xca8a04, { staticBase: true, roughness: 0.95 });

      // Stone ceremonial promenade
      addBox(18, 0.16, 150, 0, 0.08, 12, 0xd97706, { collide: false });

      // COLOSSAL 12-Tier Great Pyramid (64x64 base, 25m tall!)
      for (let tier = 0; tier < 12; tier++) {
        const size = 64 - tier * 4.5;
        addBox(size, 2.0, size, 0, 1.0 + tier * 2.0, -54, tier % 2 === 0 ? 0xd97706 : 0xb45309);
      }
      addBox(7.2, 3.6, 7.2, 0, 26.2, -54, 0xfef08a, { collide: false, emissive: 0xf59e0b, emissiveIntensity: 0.45 });

      // 4 Towering Temple Obelisks framing the promenade!
      addObelisk(-22, -6, 18); addObelisk(22, -6, 18);
      addObelisk(-22, 30, 16); addObelisk(22, 30, 16);

      // GIANT ENTERABLE PHARAOH TEMPLE HALL (East mid, completely clear!)
      addEnterableHall(62, 12, 30, 22, 8.0, 0xd97706, 0x78350f, 0xfbbf24, 'Pharaoh Temple');

      // ICONIC ROBLOX NDS MEGA LANDMARK: Factory Frenzy (West mid, completely clear!)
      addFactoryFrenzy(-62, 12);

      // GIANT 9-STORY SANDSTONE CITADEL TOWER (North-East, clear of Quarantine!)
      addApartmentBuilding(64, -56, 9, 24, 18, 0xfef3c7, 0xd97706, 0x451a03);

      // Grand Bazaar Market Town (6 colorful stalls framing the southern plaza, ZERO overlap!)
      const stallColors = [0xdc2626, 0x0d9488, 0xd97706, 0x7c3aed];
      addMarketStall(-56, 46, stallColors[0]);
      addMarketStall(-36, 46, stallColors[1]);
      addMarketStall(-56, 64, stallColors[2]);
      addMarketStall(36, 46, stallColors[2]);
      addMarketStall(56, 46, stallColors[3]);
      addMarketStall(56, 64, stallColors[0]);

      // Colossal Sandstone Fortress Tower with interior elevator (North-West, clear!)
      const hF = addApartmentBuilding(-64, -56, 4, 22, 18, 0xfde68a, 0xd97706, 0x78350f);

      // Huge Oasis Lagoon + Wooden Dock + Palm Trees
      addBox(56, 0.2, 30, 0, 0.1, 66, 0x0ea5e9, { collide: false, emissive: 0x0369a1, emissiveIntensity: 0.15 });
      addBox(10, 0.45, 22, 0, 0.35, 58, 0x78350f);
      // 5 NEW DETAILED ENTERABLE DESERT BUILDINGS (WITH FULL INTERIORS!)
      addDetailedBuilding(-26, 22, 14, 12, 5.4, 0xfde68a, 0xb45309, 0xdc2626, 'hall', 'Spice Emporium');
      addDetailedBuilding(26, 22, 14, 12, 5.8, 0xfef3c7, 0x78350f, 0xfbbf24, 'museum', 'Pharaoh Museum');
      addDetailedBuilding(-66, -26, 16, 14, 5.6, 0xd6d3d1, 0x1e3a8a, 0x3b82f6, 'police', 'Police Post');
      addDetailedBuilding(-38, 66, 14, 12, 5.4, 0xfef3c7, 0x92400e, 0xf97316, 'bakery', 'Sun Bakery');
      addDetailedBuilding(38, 66, 14, 12, 5.6, 0xfde68a, 0x0f766e, 0x14b8a6, 'school', 'Sandstone Academy');

      addQuarantineZone(64, -26);

      [[-32,62],[32,62],[-18,84],[18,84],[78,-10],[-78,-10],[82,36],[-82,36]].forEach(([x,z]) => addTree(x,z,0x78350f,0x65a30d,1.3));

      addDetailedBuilding(-78, -78, 16, 14, 5.8, 0xfde68a, 0xb45309, 0xdc2626, 'hall', 'Spice Court');
      addDetailedBuilding(78, 78, 16, 14, 6.0, 0xfef3c7, 0x92400e, 0xf97316, 'bakery', 'Oasis Bakery');
      shelterPoints = [{x:-62,z:-54},{x:60,z:-52},{x:-48,z:6},{x:48,z:6},{x:-48,z:22}];
      highRoutes = [[{x:0,z:-12},{x:0,z:-50}],[{x:-62,z:-36},{x:-62,z:-54}]];
      pickupSpots = [[0,25.5,-50],[-62,hF+1.2,-54],[60,1.5,-52],[0,1.5,58]];
    }
    else if (mapKey === 'snow') {
      // ===== MAP 4: ARCTIC RESEARCH STATION & ALPINE SKI TOWN (NO Prison!) =====
      addBox(200, 3.2, 200, 0, -1.6, 0, 0xe0f2fe, { staticBase: true, roughness: 0.65 });
      addBox(218, 1.8, 218, 0, -2.3, 0, 0x7dd3fc, { staticBase: true, roughness: 0.4 });

      // Twin Giant Glacier Peaks linked by a 76m High Steel Suspension Sky-Bridge!
      [[-50, -56], [50, -56]].forEach(([mx, mz]) => {
        addBox(44, 4.4, 38, mx, 2.2, mz, 0xf8fafc);
        addBox(30, 4.4, 26, mx, 6.6, mz, 0xbae6fd);
        addBox(18, 4.4, 18, mx, 11.0, mz, 0x38bdf8);
      });
      for (let i = 0; i < 9; i++) addBox(4.4, 0.6, 1.8, -26 + i * 1.1, 0.5 + i * 0.65, -56, 0x94a3b8);
      for (let i = 0; i < 9; i++) addBox(4.4, 0.6, 1.8, 26 - i * 1.1, 0.5 + i * 0.65, -56, 0x94a3b8);
      addBox(78, 0.75, 6.0, 0, 13.0, -56, 0x7dd3fc);
      addFenceLine(-39, -58.8, 39, -58.8, 13.38, 14, 0x0284c7, 1.4);
      addFenceLine(-39, -53.2, 39, -53.2, 13.38, 14, 0x0284c7, 1.4);

      // 4-Story Arctic Research Command Center with dual radar domes on roof!
      const hS = addApartmentBuilding(-58, 32, 4, 26, 18, 0xe0f2fe, 0x0284c7, 0x0f172a);
      addBox(4.6, 3.8, 4.6, -64, hS + 2.0, 32, 0xf8fafc);
      addBox(4.6, 3.8, 4.6, -52, hS + 2.0, 32, 0x38bdf8);

      // Alpine Ski Chalet Village (4 steep-roofed glowing timber cabins!)
      addSkiChalet(48, 20);
      addSkiChalet(48, 46);
      addSkiChalet(20, 58);
      addSkiChalet(-16, 58);

      // Huge Frozen Ice Skating Rink in the center
      addBox(38, 0.25, 24, 0, 0.14, 18, 0x38bdf8, { collide: false, roughness: 0.08, metalness: 0.5, emissive: 0x0284c7, emissiveIntensity: 0.18 });
      addFenceLine(-19, 6, 19, 6, 0.25, 8, 0x1e293b, 1.2);
      addFenceLine(-19, 30, 19, 30, 0.25, 8, 0x1e293b, 1.2);

      // ICONIC ROBLOX NDS MEGA LANDMARK: Modest HQ 5-story Office Tower (14m clear of GlacierW!)
      addApartmentBuilding(-58, -14, 5, 30, 18, 0xe2e8f0, 0xdc2626, 0x0f172a);

      // GIANT 10-STORY ARCTIC COMMAND TOWER (14m clear of GlacierE!)
      addApartmentBuilding(56, -14, 10, 24, 18, 0xe2e8f0, 0x38bdf8, 0x0f172a);

      // 3 Arctic Fuel/Research Silos (East flank, clear of towers & chalets!)
      [[78, 18], [78, 28], [78, 38]].forEach(([sx, sz]) => {
        addBox(6.8, 11.5, 6.8, sx, 5.75, sz, 0xcbd5e1);
        addBox(7.2, 0.9, 7.2, sx, 11.9, sz, 0x0284c7);
      });

      // 5 NEW DETAILED ENTERABLE SNOW BUILDINGS (WITH FULL INTERIORS!)
      addDetailedBuilding(-28, -14, 16, 14, 5.8, 0x78350f, 0x451a03, 0xdc2626, 'lodge', 'Alpine Ski Lodge');
      addDetailedBuilding(28, -14, 16, 14, 5.8, 0xf8fafc, 0x0f766e, 0x10b981, 'clinic', 'Polar Clinic');
      addDetailedBuilding(-58, 64, 18, 14, 6.0, 0x1e293b, 0x0f172a, 0xdc2626, 'cinema', 'Frost Cinema');
      addDetailedBuilding(56, 70, 16, 14, 5.6, 0x312e81, 0x0f172a, 0xec4899, 'arcade', 'Arctic Arcade');
      addDetailedBuilding(0, -82, 18, 14, 6.2, 0xe0f2fe, 0x0284c7, 0x38bdf8, 'observatory', 'Weather Observatory');

      addQuarantineZone(0, -14);

      [[-84,14,1.3],[-84,-34,1.2],[84,28,1.3],[84,-34,1.2],[-42,82,1.2],[42,82,1.1],[0,-84,1.3]].forEach(([x,z,s]) => addTree(x,z,0x451a03,0x0f766e,s));

      addDetailedBuilding(-78, 78, 16, 14, 5.8, 0x78350f, 0x451a03, 0xdc2626, 'lodge', 'Frost Lodge');
      addDetailedBuilding(78, -78, 16, 14, 6.0, 0xf8fafc, 0x0f766e, 0x10b981, 'clinic', 'Ice Clinic');
      shelterPoints = [{x:-58,z:30},{x:0,z:-14},{x:48,z:16},{x:48,z:44},{x:20,z:56}];
      highRoutes = [[{x:-58,z:46},{x:-58,z:30}],[{x:-24,z:-54},{x:-48,z:-54}],[{x:24,z:-54},{x:48,z:-54}]];
      pickupSpots = [[0,14.2,-54],[-58,hS+1.2,30],[48,1.8,16],[0,1.5,-14]];
    } else if (window.buildExpansionMap) {
      window.buildExpansionMap(mapKey);
    }
    if (window.rebuildColliderGrid) window.rebuildColliderGrid();
  }
