# Natural Disaster Survival 3D

A PlayCanvas Engine rebuild on the `main` branch. All game rendering and world entities use PlayCanvas; the legacy Three.js game is not used.

## Current build

- **12 contestants:** one human player and eleven AI rivals. Rivals can select and fight other living contestants, not only the player.
- **14 arenas:** selectable from the briefing screen, with map-specific landmarks and a procedural arena layout.
- **22 disaster types:** warning phase, impact markers, moving hazards, environmental damage and special events including infected enemies.
- **4 weapons:** pulse blaster, breach shotgun, rocket launcher and survival blade, with visible tracers and rocket explosions.
- **Movement:** third-person camera, sprinting, jumping, animated character limbs, pointer lock and touch joystick/look controls.
- **World:** three major structures per arena, interior areas, elevated platforms and stairs, themed landmarks, cover and destructible pieces.
- **UI:** new mission briefing, arena selector, equipment panel, live HUD and match results.

## Controls

- WASD: move
- Mouse: look / aim
- Left mouse: fire
- Space: jump
- Shift: sprint
- 1–4: select weapon
- Escape: release cursor

On touch devices, use the virtual joystick, drag the world to look, and use Fire / Jump.

## Source layout

- `index.html`, `css/game.css`: current briefing, HUD and responsive UI.
- `src/engine.js`: shared PlayCanvas loader with CDN fallback.
- `src/main.js`: application setup, game state, input and match loop.
- `src/game/world.js`: procedural arenas, structures, collision, platforms and landmarks.
- `src/game/actors.js`: player/rival construction, movement and animation.
- `src/game/combat.js`: weapons, hitscan, projectiles, tracers and explosions.
- `src/game/disasters.js`: disaster warnings, hazard entities and event-specific effects.
- `src/game/config.js`: arena, disaster, weapon and round configuration.

## Validation

GitHub Actions validates JavaScript syntax and checks that the rebuilt renderer uses PlayCanvas only. Passing CI does not replace a full browser playtest; gameplay balance and device-specific performance still require hands-on testing.
