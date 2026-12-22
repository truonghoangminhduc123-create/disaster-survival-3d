# Disaster Survival 3D — Remastered

A 3D battle-royale survival game that runs in the browser. Every round loads a random map and a random disaster. You and 11 AI survivors fight each other and the disaster. Be the last one standing, or simply survive until the timer reaches zero.

Play online with GitHub Pages: **https://truonghoangminhduc123-create.github.io/disaster-survival-3d/**

## What is in the game

- **4 maps** — Metropolis, Tropical Island, Desert Ruins, Frozen Outpost. Each map is built procedurally from code, with buildings, shelters, high ground, props and clear cover from disaster effects.
- **8 disasters** — Meteor Shower, Tornado, Wildfire, Flash Flood, Blizzard, Acid Rain, Lightning Storm, Earthquake. Each disaster has its own weather, sky, fog, hazards and counterplay.
- **5 tools** — Blade (wide melee strike with knockback), Bomb (arcing blast with area damage), Freeze Ray (freezes targets ahead), Magnet (pulls loot and enemies), Banana Peel (slippery trap).
- **Loot** — Medkits (+35 HP), Shield cells (+45 shield), Bomb packs (+2 bombs).
- **11 AI bots** — Bots read the current disaster, run to shelters or high ground, dodge hazards, hunt loot, fight rivals in melee and sometimes throw bombs.
- **AI Decision Inspector** — Press `I` (or the 🧠 button) to watch the live decision tree of every bot.
- **Minimap** — Shows shelters, high ground, bonfires, fire cells, hazard warning rings, the tornado, loot and survivors.
- **Score and rounds** — Survive to earn points. Kills, loot and surviving the round add bonuses. Best score and best round are saved in your browser.

## Controls

### Desktop

| Key | Action |
| --- | --- |
| `W A S D` / arrows | Move |
| `Space` | Jump |
| `Shift` | Sprint (uses stamina) |
| `1` – `5` | Select tool |
| `F` / left click | Use tool |
| Right-drag / left-drag | Rotate camera |
| Mouse wheel | Zoom camera |
| `I` | AI Decision Inspector |
| `M` | Mute |
| `Esc` / `P` | Pause |

### Mobile

- Left joystick: move
- Drag anywhere on the screen: look around
- Buttons: `USE`, `RUN` (hold), `JUMP`
- Tap the tool bar to switch tools

## How to survive

| Disaster | What to do |
| --- | --- |
| ☄️ Meteor Shower | Stand under a roof. Shelters block meteor damage. |
| 🌪️ Tornado | Keep far away from the funnel. It pulls you in and throws you. |
| 🔥 Wildfire | Move off glowing ground. Fire spreads from tile to tile. |
| 🌊 Flash Flood | Climb a green ziggurat platform before the water rises. |
| ❄️ Blizzard | Stand under a roof or beside a bonfire to stay warm. |
| ☣️ Acid Rain | Hide under any roof. |
| ⚡ Lightning Storm | A roof keeps you safe. Watch the yellow warning rings. |
| 💥 Earthquake | Keep moving and step out of the amber rings. |

On the minimap, green rectangles are shelters, green dots are high-ground platforms and orange dots are bonfires.

## Project structure

```
index.html          Page markup: HUD, menus, overlays
css/style.css       All styles (desktop + mobile)
js/config.js        Maps, disasters, tools, helpers
js/audio.js         WebAudio sound engine (no audio files needed)
js/input.js         Keyboard, mouse camera, joystick, mobile buttons
js/world.js         Map builders, sky, water, clouds, collision and shelter queries
js/entities.js      Actors, pickups, bombs, banana peels
js/disasters.js     All 8 disaster simulations and hazard warnings
js/ui.js            HUD, minimap, kill feed, winners, AI inspector
js/game.js          Game loop, rounds, scoring, tools, bot AI, camera
```

The game loads Three.js r128 from a CDN. There is no build step and no dependency install.

## Run locally

The page uses ES modules, so open it through a local web server:

```bash
python3 -m http.server 3000
# then open http://localhost:3000
```

## Credits

Remastered, split into modules and expanded from the original single-file "Disaster Survival 3D" game.
