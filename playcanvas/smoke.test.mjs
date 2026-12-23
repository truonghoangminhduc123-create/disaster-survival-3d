import { chromium } from 'playwright';

const browser = await chromium.launch({
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader'
  ]
});

const failures = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') failures.push(message.text());
  });

  await page.goto('http://127.0.0.1:4173/playcanvas/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => {
    const status = document.querySelector('#engine-status')?.textContent || '';
    return status === 'PlayCanvas runtime online' || status === 'Engine failed';
  }, { timeout: 60000 });

  const state = await page.evaluate(() => ({
    status: document.querySelector('#engine-status')?.textContent,
    backend: document.querySelector('#backend')?.textContent,
    fps: document.querySelector('#fps')?.textContent,
    canvas: {
      width: document.querySelector('#application-canvas')?.width,
      height: document.querySelector('#application-canvas')?.height,
      rect: document.querySelector('#application-canvas')?.getBoundingClientRect().toJSON()
    },
    appStarted: Boolean(window.__PLAYCANVAS_APP__?.graphicsDevice),
    fatal: document.querySelector('#fatal')?.textContent || ''
  }));

  if (state.status !== 'PlayCanvas runtime online') throw new Error('Engine did not become ready: ' + JSON.stringify(state) + '\\nBrowser errors: ' + failures.join('\\n'));
  if (!state.appStarted) throw new Error('PlayCanvas Application was not exposed after startup.');
  if (!(state.canvas.rect.width > 0 && state.canvas.rect.height > 0)) throw new Error('Canvas has no visible area.');
  await page.waitForTimeout(1200);
  const fps = await page.locator('#fps').textContent();
  if (!/\d+ FPS/.test(fps || '')) throw new Error('FPS counter did not update: ' + fps);
  if (failures.length) throw new Error('Browser console/page errors: ' + failures.join('\n'));

  console.log(JSON.stringify({ result: 'PASS', backend: state.backend, fps, canvas: state.canvas }, null, 2));
} finally {
  await browser.close();
}
