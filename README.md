# Natural Disaster Survival 3D

A from-scratch rebuild using **PlayCanvas Engine** for every 3D scene, actor, camera, light, material and renderable. No Three.js code remains.

## Game loop
- 1 player + 11 AI rivals (12 contestants total).
- 14 procedural arenas, each with three multi-level structures, interior floors, roof platforms, cover and destructible pieces.
- 19 standard disasters + 3 special events.
- Four weapons: pulse blaster, breach shotgun, rocket launcher and survival blade.
- Third-person movement, jumping, sprinting, pointer-lock camera, bot combat and survival scoring.
- Responsive desktop and touch HUD.

## Run
Open the repository through GitHub Pages or a local static server. The PlayCanvas ES module is loaded from jsDelivr; no build step is required.

## Controls
- WASD: move
- Mouse: look / aim
- Left mouse: fire
- Space: jump
- Shift: sprint
- 1–4: select weapon
- Escape: release mouse

## Architecture
- `src/main.js`: PlayCanvas application, input, HUD, match state and update loop.
- `src/game/world.js`: procedural map generation, structures, shelter and collision data.
- `src/game/actors.js`: player and rival character entities.
- `src/game/combat.js`: weapons, hitscan, projectiles and damage.
- `src/game/disasters.js`: 22 event types, warning phase, hazards and environmental damage.
- `src/game/config.js`: map, disaster and weapon definitions.

All 3D objects are PlayCanvas entities. Gameplay systems are purpose-built JavaScript systems running on the PlayCanvas application update loop.


> Engine migration: the legacy Three.js/Tailwind implementation was replaced on `main` by the PlayCanvas-native rebuild. The previous game files are no longer part of the main branch tree.

The engine loader retries through a secondary CDN if the primary PlayCanvas module host is unreachable, and startup failures are surfaced in the loading screen.
