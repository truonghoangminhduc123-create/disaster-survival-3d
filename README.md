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
