  // ==================== UPGRADE PACK (bonus features added on top of the original game) ====================
  // Original gameplay, models and maps are untouched. This pack only adds:
  //   1) FPS meter + COMBO streak badge (fast score gains give a small combo bonus)
  //   2) Low-HP heartbeat vignette
  //   3) Soft ambient synth music (button bottom-right or key M)
  (() => {
    'use strict';
    const style = document.createElement('style');
    style.textContent = `
      #bonus-perf { position: fixed; left: 10px; bottom: 10px; z-index: 60; display: flex; gap: 8px; align-items: center; pointer-events: none; font: 700 12px/1 Inter, system-ui, sans-serif; color: #e2e8f0; }
      #bonus-chip { background: rgba(15,23,42,.72); border: 1px solid rgba(148,163,184,.35); border-radius: 999px; padding: 5px 10px; letter-spacing: .03em; }
      #bonus-combo { background: linear-gradient(90deg,#f97316,#facc15); color: #1e293b; border-radius: 999px; padding: 5px 10px; opacity: 0; transition: opacity .25s, transform .25s; transform: scale(.9); }
      #bonus-combo.on { opacity: 1; transform: scale(1); }
      #bonus-heartbeat { position: fixed; inset: 0; z-index: 45; pointer-events: none; opacity: 0; transition: opacity .3s; background: radial-gradient(circle at center, transparent 45%, rgba(220,38,38,.55) 100%); }
      #bonus-heartbeat.on { animation: bonusBeat 1s infinite; opacity: 1; }
      @keyframes bonusBeat { 0%,100% { opacity: .2; } 45% { opacity: .8; } }
      #bonus-music-btn { position: fixed; right: 10px; bottom: 10px; z-index: 60; cursor: pointer; border: 1px solid rgba(148,163,184,.35); background: rgba(15,23,42,.72); color: #e2e8f0; border-radius: 999px; padding: 6px 12px; font: 700 12px/1 Inter, system-ui, sans-serif; }
      #bonus-music-btn.on { background: rgba(14,165,233,.85); color: #fff; }
    `;
    document.head.appendChild(style);

    const bar = document.createElement('div');
    bar.id = 'bonus-perf';
    bar.innerHTML = '<span id="bonus-chip">FPS --</span><span id="bonus-combo">COMBO x2</span>';
    document.body.appendChild(bar);
    const chip = bar.querySelector('#bonus-chip');
    const comboEl = bar.querySelector('#bonus-combo');

    const beat = document.createElement('div');
    beat.id = 'bonus-heartbeat';
    document.body.appendChild(beat);

    // --- Ambient music (WebAudio, no external files) ---
    const musicBtn = document.createElement('button');
    musicBtn.id = 'bonus-music-btn';
    musicBtn.type = 'button';
    musicBtn.textContent = '♪ Music: OFF';
    document.body.appendChild(musicBtn);
    let musicGain = null, musicOn = false;
    function startMusic() {
      if (!sfx.ctx) { try { sfx.init(); } catch (e) {} }
      const ctx = sfx.ctx;
      if (!ctx) return false;
      if (!musicGain) {
        musicGain = ctx.createGain();
        musicGain.gain.value = 0;
        musicGain.connect(ctx.destination);
        [110, 164.81, 220, 329.63, 440].forEach((f, i) => {
          const osc = ctx.createOscillator();
          osc.type = i % 2 ? 'triangle' : 'sine';
          osc.frequency.value = f;
          const g = ctx.createGain();
          g.gain.value = 0.12 / (1 + i * 0.6);
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 0.05 + i * 0.013;
          const lg = ctx.createGain();
          lg.gain.value = 0.05;
          lfo.connect(lg); lg.connect(g.gain);
          osc.connect(g); g.connect(musicGain);
          osc.start(); lfo.start();
        });
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
      musicOn = true;
      return true;
    }
    function stopMusic() {
      const ctx = sfx.ctx;
      if (ctx && musicGain) {
        musicGain.gain.cancelScheduledValues(ctx.currentTime);
        musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      }
      musicOn = false;
    }
    function toggleMusic() {
      if (musicOn) stopMusic(); else if (!startMusic()) return;
      musicBtn.classList.toggle('on', musicOn);
      musicBtn.textContent = musicOn ? '♪ Music: ON' : '♪ Music: OFF';
    }
    musicBtn.addEventListener('click', toggleMusic);
    window.addEventListener('keydown', e => { if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleMusic(); } });

    // --- FPS meter, combo streak, low-HP heartbeat ---
    let frames = 0, lastFpsT = performance.now(), lastScore = score, combo = 0, comboT = 0, prevNow = performance.now();
    function bonusLoop(now) {
      frames++;
      const dt = Math.min(0.1, (now - prevNow) / 1000); prevNow = now;
      if (now - lastFpsT >= 500) {
        chip.textContent = 'FPS ' + Math.round(frames * 1000 / (now - lastFpsT));
        frames = 0; lastFpsT = now;
      }
      const diff = score - lastScore; lastScore = score;
      const inGame = gameState === 'playing' && !player.inLobby && player.alive;
      if (inGame && diff >= 10) {
        combo += 1; comboT = 8;
        if (combo >= 2) { score += Math.min(40, combo * 5); lastScore = score; }
      } else if (!inGame) {
        combo = 0; comboT = 0;
      }
      if (comboT > 0) {
        comboT -= dt;
        if (comboT <= 0) combo = 0;
      }
      comboEl.classList.toggle('on', inGame && combo >= 2);
      if (combo >= 2) comboEl.textContent = '🔥 COMBO x' + combo;
      beat.classList.toggle('on', inGame && player.hp > 0 && player.hp <= 30);
      requestAnimationFrame(bonusLoop);
    }
    requestAnimationFrame(bonusLoop);
  })();
