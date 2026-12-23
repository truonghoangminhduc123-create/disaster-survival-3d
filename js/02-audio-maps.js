  // ==================== MAPS & DISASTERS ====================
  const MAPS = {
    tropical: { id: 'tropical', name: 'Tropical Island', icon: '🏝️', sky: 0x60b6f5, fog: 0x87cefa, sun: 0xfff5db, water: 0x0ea5e9 },
    city:     { id: 'city',     name: 'Ruined City', icon: '🏙️', sky: 0x64748b, fog: 0x94a3b8, sun: 0xe2e8f0, water: 0x1e40af },
    desert:   { id: 'desert',   name: 'Desert Oasis', icon: '🏜️', sky: 0xf59e0b, fog: 0xfde68a, sun: 0xfffbeb, water: 0x0284c7 },
    snow:     { id: 'snow',     name: 'Ice Peak', icon: '❄️', sky: 0x93c5fd, fog: 0xe0f2fe, sun: 0xffffff, water: 0x0369a1 },
    megacity: { id: 'megacity', name: 'Neon Megacity', icon: '🌃', sky: 0x111827, fog: 0x334155, sun: 0x93c5fd, water: 0x1e3a8a },
    airport: { id: 'airport', name: 'International Airport', icon: '✈️', sky: 0x64748b, fog: 0xcbd5e1, sun: 0xf8fafc, water: 0x0f766e },
    canyon: { id: 'canyon', name: 'Redstone Canyon', icon: '🏜️', sky: 0xb45309, fog: 0xfcd34d, sun: 0xffedd5, water: 0x0c4a6e },
    harbor: { id: 'harbor', name: 'Grand Harbor', icon: '⚓', sky: 0x64748b, fog: 0x94a3b8, sun: 0xe0f2fe, water: 0x0369a1 },
    jungle: { id: 'jungle', name: 'Emerald Rainforest', icon: '🌴', sky: 0x166534, fog: 0x4d7c0f, sun: 0xd9f99d, water: 0x0f766e },
    volcano: { id: 'volcano', name: 'Volcanic Caldera', icon: '🌋', sky: 0x431407, fog: 0x7c2d12, sun: 0xf97316, water: 0x7f1d1d },
    industrial: { id: 'industrial', name: 'Industrial Complex', icon: '🏭', sky: 0x334155, fog: 0x64748b, sun: 0xe2e8f0, water: 0x1e293b },
    castle: { id: 'castle', name: 'Highland Citadel', icon: '🏰', sky: 0x475569, fog: 0x94a3b8, sun: 0xfef3c7, water: 0x1d4ed8 },
    stadium: { id: 'stadium', name: 'Olympic District', icon: '🏟️', sky: 0x0f766e, fog: 0x99f6e4, sun: 0xffffff, water: 0x0284c7 },
    spaceport: { id: 'spaceport', name: 'Orbital Spaceport', icon: '🚀', sky: 0x09090b, fog: 0x27272a, sun: 0xc4b5fd, water: 0x312e81 }
  };
  const MAP_KEYS = Object.keys(MAPS);

  const DISASTERS = {
    tsunami:   { id: 'tsunami',   name: 'TSUNAMI',      icon: '🌊', tip: 'Climb high or take the elevator to the roof!', skyColor: 0x2c4c63, fogColor: 0x2c4c63, fogDensity: 0.0055, sunColor: 0x93c5fd, sunIntensity: 0.72, duration: 48, cause: 'Swept away by the Tsunami!' },
    tornado:   { id: 'tornado',   name: 'TORNADO',       icon: '🌪️', tip: 'Stay away from the giant tornado funnel!', skyColor: 0x3b4252, fogColor: 0x475569, fogDensity: 0.006,  sunColor: 0xcbd5e1, sunIntensity: 0.62, duration: 48, cause: 'Flung by the Tornado!' },
    meteor:    { id: 'meteor',    name: 'METEOR SHOWER',    icon: '☄️', tip: 'Dodge red warning rings before impact!', skyColor: 0x3b1d2a, fogColor: 0x4c1d24, fogDensity: 0.005,  sunColor: 0xfb923c, sunIntensity: 0.85, duration: 48, cause: 'Hit by a falling Meteor!' },
    earthquake:{ id: 'earthquake',name: 'EARTHQUAKE',       icon: '🌋', tip: 'Watch out for collapsing walls & roofs!', skyColor: 0x5c4738, fogColor: 0x6b5344, fogDensity: 0.006,  sunColor: 0xfde68a, sunIntensity: 0.82, duration: 48, cause: 'Crushed by Earthquake debris!' },
    thunder:   { id: 'thunder',   name: 'THUNDERSTORM',        icon: '⚡', tip: 'Stay indoors or inside an elevator!', skyColor: 0x1e293b, fogColor: 0x1f2937, fogDensity: 0.0065, sunColor: 0x94a3b8, sunIntensity: 0.52, duration: 48, cause: 'Struck by Lightning!' },
    acid:      { id: 'acid',      name: 'ACID RAIN',       icon: '☣️', tip: 'Take shelter inside a room, Quarantine or elevator!', skyColor: 0x2d3f22, fogColor: 0x365314, fogDensity: 0.006,  sunColor: 0xbef264, sunIntensity: 0.68, duration: 48, cause: 'Dissolved by Acid Rain!' },
    lava:      { id: 'lava',      name: 'RISING LAVA', icon: '🔥', tip: 'Lava is rising — climb stairs or ride the elevator!', skyColor: 0x451a03, fogColor: 0x7c2d12, fogDensity: 0.0055, sunColor: 0xf97316, sunIntensity: 0.92, duration: 48, cause: 'Fell into molten Lava!' },
    blizzard:  { id: 'blizzard',  name: 'BLIZZARD',      icon: '❄️', tip: 'Stay warm indoors, in Quarantine or an elevator!', skyColor: 0x64748b, fogColor: 0xe2e8f0, fogDensity: 0.0085, sunColor: 0xe0f2fe, sunIntensity: 0.86, duration: 48, cause: 'Froze in the Blizzard!' },
    blackhole: { id: 'blackhole', name: 'BLACK HOLE',  icon: '🕳️', tip: 'Run away from the Black Hole pull!', skyColor: 0x170b2b, fogColor: 0x2e1065, fogDensity: 0.0065, sunColor: 0xc084fc, sunIntensity: 0.72, duration: 46, cause: 'Swallowed by the Black Hole!' },
    bombrain:  { id: 'bombrain',  name: 'BOMB RAIN',        icon: '💣', tip: 'Watch falling bombs and get under cover!', skyColor: 0x332b24, fogColor: 0x44403c, fogDensity: 0.0055, sunColor: 0xfbbf24, sunIntensity: 0.80, duration: 46, cause: 'Blown up in Bomb Rain!' },
    volcano:   { id: 'volcano',   name: 'VOLCANO ERUPTION', icon: '🌋', tip: 'Fast magma meteors lead right ahead of your path!', skyColor: 0x3f120b, fogColor: 0x5c1a0e, fogDensity: 0.0072, sunColor: 0xf97316, sunIntensity: 0.90, duration: 48, cause: 'Incinerated by Volcano Eruption!' },
    sandstorm: { id: 'sandstorm', name: 'TOXIC SANDSTORM',  icon: '🏜️', tip: 'Severe crosswinds & toxic dust — get indoors!', skyColor: 0x854d0e, fogColor: 0xa16207, fogDensity: 0.0115, sunColor: 0xfde047, sunIntensity: 0.78, duration: 46, cause: 'Suffocated in the Toxic Sandstorm!' },
    sinkhole:  { id: 'sinkhole',  name: 'MEGA SINKHOLE',    icon: '🕳️', tip: 'Keep moving — ground blasts collapse right under you!', skyColor: 0x292524, fogColor: 0x1c1917, fogDensity: 0.0068, sunColor: 0xf59e0b, sunIntensity: 0.65, duration: 46, cause: 'Swallowed by a collapsing Sinkhole!' },
    laser:     { id: 'laser',     name: 'SOLAR LASER STORM',icon: '☄️', tip: 'Orbital beams strike ahead of moving players!', skyColor: 0x1e1b4b, fogColor: 0x312e81, fogDensity: 0.0062, sunColor: 0x38bdf8, sunIntensity: 0.85, duration: 46, cause: 'Vaporized by a Solar Laser!' },
    hail:      { id: 'hail',      name: 'GIANT HAILSTORM',  icon: '🧊', tip: 'Heavy ice boulders smash roofs — stay sheltered!', skyColor: 0x334155, fogColor: 0x64748b, fogDensity: 0.0082, sunColor: 0xbae6fd, sunIntensity: 0.75, duration: 46, cause: 'Crushed by Giant Hail!' },
    avalanche: { id: 'avalanche', name: 'AVALANCHE',        icon: '🏔️', tip: 'Avoid the sliding snow boulders rushing across the map!', skyColor: 0x94a3b8, fogColor: 0xcbd5e1, fogDensity: 0.0058, sunColor: 0xf8fafc, sunIntensity: 0.90, duration: 48, cause: 'Swept away by the Avalanche!' },
    fire:      { id: 'fire',      name: 'FIRE',             icon: '🔥', tip: 'Move away from burning structures — fire spreads fast!', skyColor: 0x451a03, fogColor: 0x7c2d12, fogDensity: 0.0052, sunColor: 0xfb923c, sunIntensity: 0.88, duration: 48, cause: 'Burned by spreading Fire!' },
    flashflood:{ id: 'flashflood',name: 'FLASH FLOOD',      icon: '🌊', tip: 'Water levels are rising fast — seek higher ground!', skyColor: 0x334155, fogColor: 0x475569, fogDensity: 0.0062, sunColor: 0x93c5fd, sunIntensity: 0.70, duration: 48, cause: 'Drowned in the Flash Flood!' },
    deadlyvirus:{id: 'deadlyvirus',name:'DEADLY VIRUS',     icon: '🦠', tip: 'Avoid crowds! Infected players spread the virus nearby!', skyColor: 0x1e293b, fogColor: 0x14532d, fogDensity: 0.0055, sunColor: 0x86efac, sunIntensity: 0.72, duration: 48, cause: 'Infected by the Deadly Virus!' }
  };
  const DISASTER_KEYS = Object.keys(DISASTERS);

  const SPECIAL_DISASTERS = {
    zombie:     { id: 'zombie',     special: true, name: 'ZOMBIE OUTBREAK',  icon: '🧟', tip: 'Enter Quarantine Zone and CLOSE the door to block Zombies!', skyColor: 0x1a2e1a, fogColor: 0x142614, fogDensity: 0.0055, sunColor: 0x86efac, sunIntensity: 0.62, duration: 55, cause: 'Infected by Zombie Virus!' },
    alien:      { id: 'alien',      special: true, name: 'ALIEN INVASION',   icon: '🛸', tip: 'Avoid the green alien UFO beams!', skyColor: 0x0f172a, fogColor: 0x1e1b4b, fogDensity: 0.0055, sunColor: 0x67e8f9, sunIntensity: 0.68, duration: 55, cause: 'Abducted and dropped by a UFO!' },
    superstorm: { id: 'superstorm', special: true, name: 'SUPERSTORM',  icon: '🌋', tip: 'Tornado + Lightning + Meteors combined!', skyColor: 0x2e1015, fogColor: 0x3b0764, fogDensity: 0.006,  sunColor: 0xfb7185, sunIntensity: 0.78, duration: 55, cause: 'Overwhelmed by the Superstorm!' }
  };
  const SPECIAL_DISASTER_KEYS = Object.keys(SPECIAL_DISASTERS);

  const TOOLS = [
    { id: 'bat', icon: '🗡️', name: 'Netherite Sword', cooldown: 5.0 },
    { id: 'bomb', icon: '💣', name: 'Bounce Bomb', cooldown: 1.2 },
    { id: 'freeze', icon: '🧊', name: 'Freeze Ray', cooldown: 0.85 },
    { id: 'magnet', icon: '🧲', name: 'Magnet', cooldown: 1.3 },
    { id: 'banana', icon: '🍌', name: 'Banana Peel', cooldown: 10.0 }
  ];

