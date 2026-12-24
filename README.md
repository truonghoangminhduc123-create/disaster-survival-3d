# Natural Disaster Survival 3D

A PlayCanvas-based rebuild focused on the original Minecraft-style Natural Disaster Survival loop.

## Current implementation

- **12 contestants:** one player and eleven AI rivals. Rivals seek shelter and elevated ground during environmental events rather than hunting the player with guns.
- **14 arenas:** selectable from the briefing screen, with themed procedural layouts, landmarks, platforms and destructible structures.
- **Disaster system:** warning phases, impact markers, moving hazards and environmental damage.
- **Original five field tools:** Bat, Bomb, Freeze, Magnet and Banana. Each has one use per round and is selected through the five-slot hotbar.
- **Minecraft-style characters:** block-shaped head, torso, arms and legs with walk animation. The renderer requests skin PNGs from the Minecraft Heads CDN using the player's configured Minecraft username and known public bot usernames.
- **Movement:** third-person camera, sprinting, jumping, pointer lock and touch joystick/look controls.
- **World:** structures, elevated platforms, stairs, themed landmarks, cover and destructible pieces.
- **UI:** survival briefing, arena selector, Minecraft username field, five-tool hotbar, live disaster HUD and match results.

## Controls

- WASD: move
- Mouse: look
- Left mouse / USE: activate selected field tool
- Space: jump
- Shift: sprint
- 1–5: select field tool
- Escape: release cursor

On touch devices, use the virtual joystick, drag the world to look, and tap USE / Jump.

## Source layout

- `index.html`, `css/game.css`: briefing, Minecraft profile input, survival hotbar, HUD and responsive UI.
- `src/engine.js`: shared PlayCanvas loader with CDN fallback.
- `src/main.js`: application setup, survival game state, input, tool interactions and match loop.
- `src/game/world.js`: procedural arenas, structures, collision, platforms and landmarks.
- `src/game/actors.js`: block-style Minecraft character construction, skin CDN loading, movement and animation.
- `src/game/combat.js`: environmental damage and transient item effects only; no firearm system.
- `src/game/disasters.js`: disaster warnings, hazard entities and event-specific effects.
- `src/game/config.js`: arena, disaster and round configuration.

## Validation

The repository changes are source-level updates. A full browser playtest is still required to verify CDN CORS behavior, PlayCanvas material compatibility, mobile layout, disaster balance and performance on target devices.


## Playability fixes (December 2026)
- Corrected horizontal and vertical camera drag direction for mouse and touch.
- Third-person camera now shortens its follow distance when geometry blocks the view.
- Added a visible terrain surface (previously the main island floor was effectively invisible).
- Corrected Minecraft avatar proportions and added grounded-state tracking.
- Implemented half-block step-up support so the exterior staircases can be climbed without jumping every step.
- Moved bot spawn positions away from the landmark buildings and removed repeated expensive full-grid path searches from their short decision loop.
- Flood, tsunami and lava fronts now respect elevated shelter height.
- Reduced the frame delta cap to keep movement and collision stable during frame hitches.

## Controls
- W / A / S / D: move relative to camera
- Mouse drag: orbit camera (horizontal and vertical directions are corrected)
- Shift: sprint
- Space: jump once per key press
- Left mouse / USE: activate selected tool
- 1–5: choose Bat, Bomb, Freeze, Magnet or Banana
- Escape: release mouse capture
