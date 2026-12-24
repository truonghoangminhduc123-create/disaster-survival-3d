// One shared PlayCanvas module instance. If jsDelivr is unavailable, retry from unpkg.
let pc;
try {
  pc = await import('https://cdn.jsdelivr.net/npm/playcanvas@2.10.3/build/playcanvas.mjs');
} catch (primaryError) {
  console.warn('Primary PlayCanvas CDN failed; retrying through unpkg.', primaryError);
  pc = await import('https://unpkg.com/playcanvas@2.10.3/build/playcanvas.mjs');
}
export { pc };
