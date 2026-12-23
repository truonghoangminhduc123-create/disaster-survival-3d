# PlayCanvas migration

This directory is an isolated migration target. The existing production game remains untouched until the full gameplay port is complete.

## Preview

Serve the repository root over HTTP and open `/playcanvas/`. The preview loads PlayCanvas Engine 2.25.0 as an ES module, prefers WebGPU and falls back to WebGL 2. It is a renderer/device smoke test, not yet the migrated game.

## Why this is a full port, not a renderer swap

The current game is tightly coupled to Three.js r128. The existing scripts share global Three.js objects and use its scene graph, geometries, materials, texture classes, vectors, quaternions, raycaster and renderer APIs. A source inventory found roughly 231 direct `THREE.*` references across the active game scripts. Replacing the CDN script alone would break map generation, character rigs, collision queries, pickups, disaster effects, camera controls and the main loop.

PlayCanvas uses an Entity/Component model and its own asset, render, animation, input and physics systems. The target architecture is:

- **Engine bootstrap:** PlayCanvas Application, WebGPU-first device creation with WebGL 2 fallback, resize and lifecycle.
- **World:** PlayCanvas entities grouped into map/sector roots; instanced or batched static environment meshes; spatial collider index retained as gameplay data.
- **Characters:** entity hierarchies for player and bot rigs, with animation state graphs and explicit attachment points for tools.
- **Gameplay simulation:** fixed-step simulation independent of rendering; preserve existing health, stamina, inventory, pickups, doors, elevators, scoring and round state.
- **Physics:** Ammo.js/Bullet-backed rigid bodies for appropriate dynamic bodies, with custom voxel/destruction logic where the current gameplay requires deterministic block damage and support.
- **AI and disasters:** retain GOAP/A* decisions and disaster rules while moving scene queries to PlayCanvas entity/collision queries and spatial data structures.
- **UI:** retain the current HTML/CSS HUD and overlays initially; migrate to PlayCanvas UI only if it provides a clear benefit. The UI is not the cause of the 3D renderer coupling.

## Port order

1. Renderer bootstrap and device fallback.
2. Shared math/material/asset helpers and world/entity factory.
3. Static maps, buildings, collision and destruction.
4. Player and bot character rigs, animation and camera.
5. Items, tools, interactions, doors and elevators.
6. Disaster simulation, particles and debris physics.
7. HUD bindings, round lifecycle, audio and AI inspector.
8. Mobile/desktop profiling and regression checks.

## Acceptance criteria before replacing the production entry point

- All original maps, landmark interiors, lobby tower, character skins, animations, tools, disasters and UI remain available.
- No production Three.js runtime dependency remains.
- No mobile-only material/geometry downgrade is introduced.
- WebGPU and WebGL 2 paths both start; WebGL 2 remains the compatibility baseline.
- Functional checks cover round start/end, death/respawn, pickups, tools, doors/elevators, destruction, bot navigation and every disaster family.
- Capture repeatable FPS/frame-time and memory measurements on desktop and mobile hardware. A new engine is not assumed to be faster without measurement.

## Current status

Only the isolated PlayCanvas bootstrap and renderer smoke-test scene exist here. The production game is still Three.js. Do not point the production GitHub Pages entry point at this preview until the gameplay port and regression checks are complete.
