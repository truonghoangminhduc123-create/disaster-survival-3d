// Disaster Survival 3D — Remastered: shared constants and helpers
export const ARENA = { half: 92, waterBase: -2.2 };
export const STEP_UP = 0.55;
export const GRAVITY = 26;

export const TOOLS = [
  { id: 'sword',  name: 'Blade',  icon: '⚔️', key: '1', cooldown: 0.46, desc: 'Wide melee strike. Big knockback.' },
  { id: 'bomb',   name: 'Bomb',   icon: '💣', key: '2', cooldown: 0.85, desc: 'Arcing blast. 3 charges, they recharge.' },
  { id: 'freeze', name: 'Freeze', icon: '❄️', key: '3', cooldown: 0.85, desc: 'Freezes every target ahead of you.' },
  { id: 'magnet', name: 'Magnet', icon: '🧲', key: '4', cooldown: 1.20, desc: 'Pulls loot and enemies toward you.' },
  { id: 'banana', name: 'Peel',   icon: '🍌', key: '5', cooldown: 0.60, desc: 'Drops a trap. Victims slip and stun.' },
];

export const MAPS = {
  metropolis: {
    name: 'Metropolis', icon: '🏙️',
    skyTop: 0x2f6fb0, skyBottom: 0xc7e2f6, fogColor: 0xb9d4e8, fogDensity: 0.0019,
    sunColor: 0xfff2d9, sunIntensity: 1.2, hemiSky: 0xdbeafe, hemiGround: 0x4b5563, hemiIntensity: 0.62,
    sunPos: [70, 110, 45], groundColor: 0x3b414d, waterColor: 0x2563a8,
  },
  tropical: {
    name: 'Tropical Island', icon: '🏝️',
    skyTop: 0x0e8bc4, skyBottom: 0xcffafe, fogColor: 0xbae6fd, fogDensity: 0.0016,
    sunColor: 0xfff7e0, sunIntensity: 1.3, hemiSky: 0xe0f2fe, hemiGround: 0x3f6212, hemiIntensity: 0.7,
    sunPos: [55, 120, 30], groundColor: 0x3f8f33, waterColor: 0x0ea5e9,
  },
  desert: {
    name: 'Desert Ruins', icon: '🏜️',
    skyTop: 0xc2670f, skyBottom: 0xfde68a, fogColor: 0xf3c98b, fogDensity: 0.0020,
    sunColor: 0xfff0c2, sunIntensity: 1.35, hemiSky: 0xfef3c7, hemiGround: 0x92400e, hemiIntensity: 0.66,
    sunPos: [80, 115, -30], groundColor: 0xe0a83a, waterColor: 0x0d9488,
  },
  frozen: {
    name: 'Frozen Outpost', icon: '🏔️',
    skyTop: 0x5b7fa6, skyBottom: 0xe2edf7, fogColor: 0xdbe6f0, fogDensity: 0.0023,
    sunColor: 0xeef6ff, sunIntensity: 1.05, hemiSky: 0xe0f2fe, hemiGround: 0x64748b, hemiIntensity: 0.72,
    sunPos: [50, 100, 60], groundColor: 0xdbe7f0, waterColor: 0x7dd3fc,
  },
};

export const DISASTERS = {
  meteor: {
    name: 'METEOR SHOWER', icon: '☄️', duration: 52, accent: '#fb923c', cause: 'Crushed by a meteor',
    tip: 'Meteors cannot reach under a roof. Take cover inside any shelter.',
    skyTop: 0x3b1c1c, skyBottom: 0xc2410c, fogColor: 0x7c2d12, fogDensity: 0.0048, sunColor: 0xfb923c, sunIntensity: 0.92,
  },
  tornado: {
    name: 'TORNADO', icon: '🌪️', duration: 52, accent: '#a5b4fc', cause: 'Flung by the tornado',
    tip: 'Stay far from the funnel. It drags you in, lifts you and throws you.',
    skyTop: 0x1f2937, skyBottom: 0x64748b, fogColor: 0x475569, fogDensity: 0.0060, sunColor: 0xcbd5e1, sunIntensity: 0.78,
  },
  wildfire: {
    name: 'WILDFIRE', icon: '🔥', duration: 52, accent: '#f97316', cause: 'Burned by the wildfire',
    tip: 'Fire spreads from tile to tile. Never stand on glowing ground.',
    skyTop: 0x451a03, skyBottom: 0xb45309, fogColor: 0x9a3412, fogDensity: 0.0050, sunColor: 0xfb923c, sunIntensity: 0.88,
  },
  flood: {
    name: 'FLASH FLOOD', icon: '🌊', duration: 54, accent: '#38bdf8', cause: 'Drowned in the flood',
    tip: 'Water rises fast. Climb the green ziggurat platforms to stay dry.',
    skyTop: 0x334155, skyBottom: 0x64748b, fogColor: 0x64748b, fogDensity: 0.0058, sunColor: 0x93c5fd, sunIntensity: 0.72,
  },
  blizzard: {
    name: 'BLIZZARD', icon: '❄️', duration: 52, accent: '#bae6fd', cause: 'Froze in the blizzard',
    tip: 'Cold drains health. Shelter under a roof or stand beside a bonfire.',
    skyTop: 0x94a3b8, skyBottom: 0xf1f5f9, fogColor: 0xcbd5e1, fogDensity: 0.0095, sunColor: 0xbfdbfe, sunIntensity: 0.7,
  },
  acid: {
    name: 'ACID RAIN', icon: '☣️', duration: 52, accent: '#a3e635', cause: 'Dissolved by acid rain',
    tip: 'Acid burns anyone in the open. Hide under any roof.',
    skyTop: 0x1e293b, skyBottom: 0x4d7c0f, fogColor: 0x3f6212, fogDensity: 0.0062, sunColor: 0x86efac, sunIntensity: 0.74,
  },
  lightning: {
    name: 'LIGHTNING STORM', icon: '⚡', duration: 52, accent: '#fde047', cause: 'Struck by lightning',
    tip: 'Bolts hunt exposed players. A roof keeps you safe.',
    skyTop: 0x0f172a, skyBottom: 0x3730a3, fogColor: 0x1e1b4b, fogDensity: 0.0058, sunColor: 0xa5b4fc, sunIntensity: 0.66,
  },
  quake: {
    name: 'EARTHQUAKE', icon: '💥', duration: 52, accent: '#fbbf24', cause: 'Crushed by falling debris',
    tip: 'The ground shakes and debris rains down. Dodge the warning rings.',
    skyTop: 0x57534e, skyBottom: 0xa8a29e, fogColor: 0x78716c, fogDensity: 0.0052, sunColor: 0xfde68a, sunIntensity: 0.86,
  },
};

export const DISASTER_KEYS = Object.keys(DISASTERS);
export const MAP_KEYS = Object.keys(MAPS);

export const BOT_NAMES = ['Nova', 'Rex', 'Mika', 'Zed', 'Kira', 'Bolt', 'Luna', 'Onyx', 'Pip', 'Juno', 'Vex', 'Ash', 'Sky', 'Fizz', 'Rook', 'Tia'];
export const BOT_COLORS = [0x22d3ee, 0xa78bfa, 0x34d399, 0xf472b6, 0x60a5fa, 0xfacc15, 0xfb7185, 0x2dd4bf, 0xc084fc, 0x4ade80, 0xf97316, 0x38bdf8, 0xe879f9, 0x84cc16];
export const PICKUPS = {
  medkit: { heal: 35, color: 0x22c55e, icon: '✚' },
  shield: { shield: 45, color: 0x38bdf8, icon: '◆' },
  ammo:   { bombs: 2, color: 0xf59e0b, icon: '●' },
};

// ---------- small math helpers ----------
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const distXZ = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
export const fmtVec = (v, n = 1) => `(${v.x.toFixed(n)}, ${v.z.toFixed(n)})`;

// Floating name label sprite for bots (canvas texture)
export function makeLabelSprite(name, colorHex) {
  const T = window.THREE;
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 72;
  const ctx = cv.getContext('2d');
  ctx.font = '900 34px Inter, Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(4,6,10,0.9)';
  ctx.strokeText(name, 128, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, 128, 28);
  ctx.fillStyle = col;
  ctx.fillRect(78, 52, 100, 8);
  const tex = new T.CanvasTexture(cv);
  tex.minFilter = T.LinearFilter;
  const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new T.Sprite(mat);
  sp.scale.set(2.4, 0.675, 1);
  return sp;
}
