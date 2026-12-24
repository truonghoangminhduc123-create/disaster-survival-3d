export const BOT_COUNT = 11;
export const ROUND_SECONDS = 150;
export const MAPS = [
  {id:'tropical',name:'Tropical Island',theme:'tropical',ground:0x397d54,accent:0x75c7a0,sky:0x6aaed6},
  {id:'city',name:'Ruined City',theme:'urban',ground:0x59616b,accent:0x9aa6b2,sky:0x758596},
  {id:'desert',name:'Desert Oasis',theme:'desert',ground:0xb78a4b,accent:0xe4c27a,sky:0xe8b86c},
  {id:'snow',name:'Ice Peak',theme:'snow',ground:0xc4d7e4,accent:0xf3fbff,sky:0xa8c9e3},
  {id:'megacity',name:'Neon Megacity',theme:'urban',ground:0x30394e,accent:0x50d8e8,sky:0x252c4c},
  {id:'airport',name:'International Airport',theme:'industrial',ground:0x65717c,accent:0xe5edf1,sky:0x8da2b3},
  {id:'canyon',name:'Redstone Canyon',theme:'desert',ground:0x9b563c,accent:0xe8a16c,sky:0xd28b58},
  {id:'harbor',name:'Grand Harbor',theme:'coastal',ground:0x667c82,accent:0x70c7d2,sky:0x779fae},
  {id:'jungle',name:'Emerald Rainforest',theme:'tropical',ground:0x315b3e,accent:0x91bd68,sky:0x4c936c},
  {id:'volcano',name:'Volcanic Caldera',theme:'volcanic',ground:0x443b38,accent:0xf4773f,sky:0x694a43},
  {id:'industrial',name:'Industrial Complex',theme:'industrial',ground:0x555c61,accent:0xe0a44d,sky:0x697a86},
  {id:'castle',name:'Highland Citadel',theme:'stone',ground:0x697b72,accent:0xd8d3bd,sky:0x93a3a8},
  {id:'stadium',name:'Olympic District',theme:'urban',ground:0x4c7771,accent:0xe8d16d,sky:0x77a8a7},
  {id:'spaceport',name:'Orbital Spaceport',theme:'sci-fi',ground:0x343c52,accent:0x72d9ed,sky:0x222c48}
];
export const DISASTERS = [
  ['tsunami','TSUNAMI','🌊','Climb high and stay above the wave.'],['tornado','TORNADO','🌪','Keep away from the funnel.'],['meteor','METEOR SHOWER','☄','Move when warning circles appear.'],['earthquake','EARTHQUAKE','🌋','Avoid damaged buildings.'],['thunder','THUNDERSTORM','⚡','Keep moving and avoid exposed ground.'],['acid','ACID RAIN','☣','Find a roof and stay under cover.'],['lava','RISING LAVA','🔥','Reach high ground.'],['blizzard','BLIZZARD','❄','Keep moving through the whiteout.'],['blackhole','BLACK HOLE','🕳','Run away from the gravity well.'],['bombrain','BOMB RAIN','💣','Watch for marked impact zones.'],['volcano','VOLCANO ERUPTION','🌋','Dodge the falling magma.'],['sandstorm','TOXIC SANDSTORM','🏜','Take shelter from the crosswind.'],['sinkhole','MEGA SINKHOLE','🕳','Avoid the collapsing ground.'],['laser','SOLAR LASER STORM','☄','Move away from laser markers.'],['hail','GIANT HAILSTORM','🧊','Avoid open areas.'],['avalanche','AVALANCHE','🏔','Escape the moving snow front.'],['fire','FIRE','🔥','Do not stay near burning structures.'],['flashflood','FLASH FLOOD','🌊','Reach elevated platforms.'],['deadlyvirus','DEADLY VIRUS','🦠','Keep distance from infected rivals.'],['zombie','ZOMBIE OUTBREAK','🧟','Keep moving and fight off the infected.'],['alien','ALIEN INVASION','🛸','Avoid the abduction beam.'],['superstorm','SUPERSTORM','⛈','Tornado, lightning and meteors together.']
].map(([id,name,icon,hint])=>({id,name,icon,hint}));
export const WEAPONS = [
 {id:'blaster',name:'PULSE BLASTER',damage:18,cooldown:.22,range:65,spread:.012,projectile:false},
 {id:'shotgun',name:'BREACH SHOTGUN',damage:11,cooldown:.78,range:28,spread:.09,pellets:7,projectile:false},
 {id:'rocket',name:'ROCKET LAUNCHER',damage:65,cooldown:1.35,range:70,spread:0,projectile:true},
 {id:'sword',name:'SURVIVAL BLADE',damage:42,cooldown:.55,range:4,spread:0,melee:true}
];
