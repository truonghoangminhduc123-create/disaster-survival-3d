  const GAME_KEYS = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Digit1','Digit2','Digit3','Digit4','Digit5','KeyF','KeyG','KeyV','KeyB','KeyM','Escape']);
  function _keyCode(e) { return e.code || ('Key' + String(e.key || '').toUpperCase()); }
  window.addEventListener('keydown', e => {
    const code = _keyCode(e);
    if (code) keys[code] = true;
    if (e.key && e.key.length === 1) keys['Key' + e.key.toUpperCase()] = true;
    if (GAME_KEYS.has(e.code) || GAME_KEYS.has(code)) e.preventDefault();
    if ((e.code === 'Escape' || code === 'Escape') && (gameState === 'playing' || gameState === 'paused')) togglePause();
    if ((e.code === 'KeyV' || code === 'KeyV') && gameState === 'playing') cycleCameraMode();
    if ((e.code === 'KeyB' || code === 'KeyB') && gameState !== 'title') toggleRecursiveModal();
    if ((e.code === 'KeyG' || code === 'KeyG') && gameState === 'playing') { if (nearbyElevator) triggerElevator(nearbyElevator, nearbyElevator.targetFloor < nearbyElevator.floors ? 1 : -1); else if (nearbyDoor) triggerDoor(nearbyDoor); }
    if ((e.code === 'KeyF' || code === 'KeyF') && gameState === 'playing') useActiveTool();
    if (e.code === 'Digit1' || code === 'Digit1') selectTool(0);
    if (e.code === 'Digit2' || code === 'Digit2') selectTool(1);
    if (e.code === 'Digit3' || code === 'Digit3') selectTool(2);
    if (e.code === 'Digit4' || code === 'Digit4') selectTool(3);
    if (e.code === 'Digit5' || code === 'Digit5') selectTool(4);
  });
  window.addEventListener('keyup', e => {
    const code = _keyCode(e);
    if (code) keys[code] = false;
    if (e.key && e.key.length === 1) keys['Key' + e.key.toUpperCase()] = false;
  });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in keys) keys[k] = false; });