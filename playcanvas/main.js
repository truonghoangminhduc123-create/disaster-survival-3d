import * as pc from 'https://cdn.jsdelivr.net/npm/playcanvas@2.25.0/build/playcanvas.mjs';

const canvas = document.querySelector('#application-canvas');
const statusEl = document.querySelector('#engine-status');
const fpsEl = document.querySelector('#fps');
const backendEl = document.querySelector('#backend');
const fatalEl = document.querySelector('#fatal');

function reportFatal(error) {
    console.error('[PlayCanvas]', error);
    fatalEl.hidden = false;
    fatalEl.textContent = 'PlayCanvas could not start.\n' + (error?.stack || error?.message || String(error));
    statusEl.textContent = 'Engine failed';
}

async function createDevice() {
    // Prefer WebGPU where implemented, but keep a real WebGL2 fallback for
    // browsers and mobile GPUs that do not expose WebGPU.
    try {
        return await pc.createGraphicsDevice(canvas, {
            deviceTypes: [pc.DEVICETYPE_WEBGPU, pc.DEVICETYPE_WEBGL2],
            antialias: true,
            powerPreference: 'high-performance',
            alpha: false,
            preserveDrawingBuffer: false
        });
    } catch (webgpuError) {
        console.warn('WebGPU initialization failed; retrying with WebGL2.', webgpuError);
        return pc.createGraphicsDevice(canvas, {
            deviceTypes: [pc.DEVICETYPE_WEBGL2],
            antialias: true,
            powerPreference: 'high-performance',
            alpha: false,
            preserveDrawingBuffer: false
        });
    }
}

function addBox(app, name, position, scale, color, materialOptions = {}) {
    const entity = new pc.Entity(name);
    entity.addComponent('render', { type: 'box' });
    entity.setLocalPosition(...position);
    entity.setLocalScale(...scale);
    const material = new pc.StandardMaterial();
    material.diffuse = new pc.Color(color[0], color[1], color[2]);
    material.metalness = materialOptions.metalness ?? 0.05;
    material.gloss = materialOptions.gloss ?? 0.35;
    material.update();
    entity.render.meshInstances[0].material = material;
    app.root.addChild(entity);
    return entity;
}

async function start() {
    const graphicsDevice = await createDevice();
    const app = new pc.Application(canvas, { graphicsDevice });
    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.scene.ambientLight = new pc.Color(0.48, 0.54, 0.66);
    app.scene.gammaCorrection = pc.GAMMA_SRGB;
    app.scene.toneMapping = pc.TONEMAP_ACES;
    app.scene.fog = 'exp2';
    app.scene.fogColor = new pc.Color(0.36, 0.49, 0.62);
    app.scene.fogDensity = 0.0018;

    const camera = new pc.Entity('Main Camera');
    camera.addComponent('camera', {
        clearColor: new pc.Color(0.30, 0.46, 0.63),
        fov: 64,
        nearClip: 0.2,
        farClip: 700
    });
    camera.setLocalPosition(0, 28, 58);
    camera.lookAt(0, 5, 0);
    app.root.addChild(camera);

    const sun = new pc.Entity('Sun');
    sun.addComponent('light', {
        type: 'directional',
        color: new pc.Color(1, 0.94, 0.80),
        intensity: 1.4,
        castShadows: true,
        shadowResolution: 1024,
        shadowDistance: 180,
        normalOffsetBias: 0.04
    });
    sun.setLocalEulerAngles(48, 32, 0);
    app.root.addChild(sun);

    // A small, deliberately isolated scene validates the renderer and material
    // path before the original procedural map/gameplay systems are ported.
    const ground = addBox(app, 'Arena Ground', [0, -1, 0], [150, 2, 150], [0.10, 0.27, 0.22], { gloss: 0.22 });
    ground.render.castShadows = false;
    addBox(app, 'Lobby Platform', [0, 2, 20], [18, 1, 14], [0.55, 0.62, 0.70], { metalness: 0.2, gloss: 0.55 });
    addBox(app, 'Lobby Core', [0, 8, 20], [5, 12, 5], [0.13, 0.22, 0.34], { metalness: 0.35, gloss: 0.7 });
    addBox(app, 'Central Landmark', [0, 5, -12], [8, 10, 8], [0.16, 0.42, 0.57], { metalness: 0.2, gloss: 0.5 });

    const markers = [];
    for (let i = 0; i < 12; i++) {
        const angle = i / 12 * Math.PI * 2;
        const marker = addBox(app, 'Test Landmark ' + i,
            [Math.cos(angle) * 28, 1.2, Math.sin(angle) * 28],
            [2.5, 2.4, 2.5], [0.82, 0.47, 0.17]);
        markers.push(marker);
    }

    app.on('update', (dt) => {
        const time = performance.now() * 0.00035;
        for (let i = 0; i < markers.length; i++) {
            markers[i].setLocalPosition(
                Math.cos(i / markers.length * Math.PI * 2 + time) * 28,
                1.2 + Math.sin(time * 2 + i) * 0.35,
                Math.sin(i / markers.length * Math.PI * 2 + time) * 28
            );
        }
    });

    let fpsFrames = 0;
    let fpsElapsed = 0;
    app.on('update', (dt) => {
        fpsFrames++;
        fpsElapsed += dt;
        if (fpsElapsed >= 0.5) {
            fpsEl.textContent = Math.round(fpsFrames / fpsElapsed) + ' FPS';
            fpsFrames = 0;
            fpsElapsed = 0;
        }
    });

    window.addEventListener('resize', () => app.resizeCanvas());
    app.start();
    const backend = graphicsDevice.isWebGPU ? 'WebGPU' : 'WebGL2';
    backendEl.textContent = backend;
    statusEl.textContent = 'PlayCanvas runtime online';
    document.querySelector('.status-dot').style.background = '#34d399';
    window.__PLAYCANVAS_APP__ = app;
}

start().catch(reportFatal);
