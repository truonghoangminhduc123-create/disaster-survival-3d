// HUD, menus, minimap, kill feed, winners overlay and AI inspector.
import { TOOLS, DISASTERS, MAPS, ARENA, clamp } from './config.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class UI {
  constructor(game) {
    this.game = game;
    const q = (id) => document.getElementById(id);
    this.els = {
      title: q('title-screen'), pause: q('pause-screen'), winners: q('winners-overlay'), inspector: q('inspector-modal'),
      hudD: q('hud-desktop'), hudM: q('hud-mobile'),
      toast: q('toast'), toastText: q('toast-text'),
      feed: q('kill-feed'),
      minimap: q('minimap'),
      inspList: q('insp-list'), inspTree: q('insp-tree'), inspTitle: q('insp-title'),
      winnersList: q('winners-list'), winnersTitle: q('winners-title'), winnersSub: q('winners-subtitle'),
      winnersTimer: q('winners-timer'), winnersProg: q('winners-progress'),
      best: q('best-score-title'),
      vg: { damage: q('vg-damage'), water: q('vg-water'), acid: q('vg-acid'), fire: q('vg-fire'), ice: q('vg-ice'), flash: q('vg-flash') },
    };
    this._banner = { icon: '', title: '', timer: '', tip: '' };
    this._toastTimer = null;
    this.slotEls = TOOLS.map(() => ({ btns: [], cds: [], badges: [] }));
    this._buildToolbars();
    this._bind();
    this.setPlatform(UI.detectPlatform());
  }

  static detectPlatform() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const narrow = window.innerWidth <= 820;
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return (coarse && touch) || narrow ? 'mobile' : 'desktop';
  }

  _buildToolbars() {
    for (const id of ['toolbar-desktop', 'toolbar-mobile']) {
      const bar = document.getElementById(id);
      if (!bar) continue;
      TOOLS.forEach((t, i) => {
        const btn = document.createElement('button');
        btn.className = 'tool-slot';
        btn.dataset.tool = String(i);
        btn.title = `${t.name}: ${t.desc}`;
        btn.innerHTML = `<span class="t-key">${t.key}</span><span class="t-icon">${t.icon}</span><span class="t-name">${t.name}</span><span class="t-cd"></span><span class="t-badge"></span>`;
        bar.appendChild(btn);
        this.slotEls[i].btns.push(btn);
        this.slotEls[i].cds.push(btn.querySelector('.t-cd'));
        this.slotEls[i].badges.push(btn.querySelector('.t-badge'));
      });
    }
  }

  _bind() {
    const g = this.game;
    document.querySelectorAll('.plat-btn').forEach((b) => b.addEventListener('click', () => g.setPlatform(b.dataset.platform)));
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener('click', fn); };
    on('btn-start', () => g.startGame());
    on('btn-resume', () => g.togglePause(false));
    on('btn-menu-pause', () => g.backToMenu());
    document.querySelectorAll('.js-btn-pause').forEach((b) => b.addEventListener('click', () => g.togglePause()));
    document.querySelectorAll('.js-btn-mute').forEach((b) => b.addEventListener('click', () => g.toggleMute()));
    document.querySelectorAll('.js-btn-inspector').forEach((b) => b.addEventListener('click', () => g.toggleInspector()));
    on('insp-close', () => g.toggleInspector(false));
    on('insp-nearest', () => g.inspectorNearest());
    if (this.els.inspList) {
      this.els.inspList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-name]');
        if (btn) g.inspectorSelect(btn.dataset.name);
      });
    }
  }

  setPlatform(plat) {
    this._platform = plat;
    document.body.classList.remove('platform-desktop', 'platform-mobile');
    document.body.classList.add(`platform-${plat}`);
    document.querySelectorAll('.plat-btn').forEach((b) => b.classList.toggle('active', b.dataset.platform === plat));
  }

  show(id, on) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.toggle('hidden', !on);
  }
  setHudVisible(on) {
    if (this.els.hudD) this.els.hudD.classList.toggle('hud-visible', on);
    if (this.els.hudM) this.els.hudM.classList.toggle('hud-visible', on);
  }

  toast(text) {
    if (!this.els.toastText) return;
    this.els.toastText.textContent = text;
    this.els.toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.els.toast.classList.remove('show'), 2100);
  }

  feed(html, tone = '') {
    if (!this.els.feed) return;
    const d = document.createElement('div');
    d.className = 'feed-item ' + tone;
    d.innerHTML = html;
    this.els.feed.prepend(d);
    while (this.els.feed.children.length > 5) this.els.feed.lastChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 450); }, 4800);
  }

  setBanner(icon, title, timer, tip) {
    const b = this._banner;
    if (b.icon === icon && b.title === title && b.timer === timer && b.tip === tip) return;
    b.icon = icon; b.title = title; b.timer = timer; b.tip = tip;
    document.querySelectorAll('.js-banner-icon').forEach((e) => (e.textContent = icon));
    document.querySelectorAll('.js-banner-title').forEach((e) => (e.textContent = title));
    document.querySelectorAll('.js-banner-timer').forEach((e) => (e.textContent = timer));
    document.querySelectorAll('.js-banner-tip').forEach((e) => (e.textContent = tip));
  }

  setVignettes(t) {
    for (const k of Object.keys(t)) {
      const el = this.els.vg[k];
      if (el) el.style.opacity = clamp(t[k], 0, 1).toFixed(2);
    }
  }
  setFlash(v) {
    if (this.els.vg.flash) this.els.vg.flash.style.opacity = clamp(v, 0, 1).toFixed(2);
  }

  updateHud() {
    const g = this.game, p = g.player;
    const qa = (sel) => document.querySelectorAll(sel);
    const hpPct = clamp((p.hp / p.maxHp) * 100, 0, 100);
    qa('.js-hp-bar').forEach((e) => (e.style.width = hpPct + '%'));
    qa('.js-hp-text').forEach((e) => (e.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`));
    qa('.js-shield-bar').forEach((e) => (e.style.width = clamp((p.shield / p.maxShield) * 100, 0, 100) + '%'));
    qa('.js-shield-text').forEach((e) => (e.textContent = `${Math.ceil(p.shield)}`));
    qa('.js-stamina-bar').forEach((e) => (e.style.width = clamp(p.stamina, 0, 100) + '%'));
    qa('.js-stamina-text').forEach((e) => (e.textContent = Math.round(p.stamina) + '%'));
    let status = '', cls = '';
    if (!p.alive) { status = '☠ ELIMINATED'; cls = 'pill-dead'; }
    else if (p.frozen > 0) { status = '🧊 FROZEN'; cls = 'pill-ice'; }
    else if (p.stun > 0) { status = '🍌 SLIPPED'; cls = 'pill-yellow'; }
    qa('.js-status-pill').forEach((e) => {
      if (status) { e.textContent = status; e.className = `js-status-pill ${cls}`; }
      else e.className = 'js-status-pill hidden';
    });
    qa('.js-score-text').forEach((e) => (e.textContent = `🏆 ${Math.floor(p.score)}`));
    qa('.js-round-text').forEach((e) => (e.textContent = `Round ${g.round}`));
    if (g.currentMap) qa('.js-map-badge').forEach((e) => (e.textContent = `${MAPS[g.currentMap].icon} ${MAPS[g.currentMap].name}`));
    qa('.js-alive-text').forEach((e) => (e.textContent = `👥 ${g.aliveCount()}/${g.actors.length}`));

    if (g.state === 'playing' && g.dm.key) {
      const d = DISASTERS[g.dm.key];
      let tip = d.tip;
      if (!p.alive) tip = `☠ Eliminated — spectating ${g.spectate ? g.spectate.name : '...'}`;
      this.setBanner(d.icon, d.name, Math.max(0, Math.ceil(g.roundTime)) + 's', tip);
    }
    this.refreshTools();
  }

  refreshTools() {
    const g = this.game, p = g.player;
    for (let i = 0; i < TOOLS.length; i++) {
      const t = TOOLS[i], s = this.slotEls[i];
      const cd = clamp(p.cooldowns[i] / t.cooldown, 0, 1);
      const active = g.selectedTool === i;
      for (let k = 0; k < s.btns.length; k++) {
        const btn = s.btns[k];
        btn.classList.toggle('active', active);
        btn.classList.toggle('empty', t.id === 'bomb' && p.bombs <= 0);
        s.cds[k].style.height = (cd * 100) + '%';
        let badge = '';
        if (t.id === 'bomb') badge = `×${p.bombs}`;
        if (t.id === 'freeze') badge = p.frozen > 0 ? '' : '';
        s.badges[k].textContent = badge;
      }
    }
  }

  drawMinimap() {
    const cv = this.els.minimap;
    if (!cv) return;
    const g = this.game, ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const pad = 8, scale = (W - pad * 2) / (ARENA.half * 2);
    const mx = (x) => W / 2 + x * scale, mz = (z) => H / 2 + z * scale;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(6,8,12,0.92)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(46,55,70,0.9)';
    ctx.fillRect(mx(-ARENA.half), mz(-ARENA.half), ARENA.half * 2 * scale, ARENA.half * 2 * scale);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx(-ARENA.half), mz(-ARENA.half), ARENA.half * 2 * scale, ARENA.half * 2 * scale);

    ctx.fillStyle = 'rgba(52,211,153,0.35)';
    for (const s of g.world.shelters) ctx.fillRect(mx(s.minX), mz(s.minZ), (s.maxX - s.minX) * scale, (s.maxZ - s.minZ) * scale);
    ctx.fillStyle = 'rgba(52,211,153,0.85)';
    for (const h of g.world.highGround) { ctx.beginPath(); ctx.arc(mx(h.x), mz(h.z), 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(251,146,60,0.95)';
    for (const h of g.world.heatPoints) { ctx.beginPath(); ctx.arc(mx(h.x), mz(h.z), 2.6, 0, 7); ctx.fill(); }

    if (g.dm.key === 'wildfire') {
      ctx.fillStyle = 'rgba(249,115,22,0.6)';
      for (const c of g.dm.fireCells.values()) ctx.fillRect(mx(c.x - 3.5), mz(c.z - 3.5), 7 * scale, 7 * scale);
    }
    for (const h of g.dm.hazards) {
      if (h.struck) continue;
      ctx.strokeStyle = h.type === 'lightning' ? 'rgba(253,224,71,0.95)' : 'rgba(248,113,113,0.95)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(mx(h.x), mz(h.z), Math.max(2, h.r * scale), 0, 7); ctx.stroke();
    }
    const tn = g.dm.tornado;
    if (tn) {
      ctx.strokeStyle = 'rgba(165,180,252,0.5)';
      ctx.beginPath(); ctx.arc(mx(tn.x), mz(tn.z), 22 * scale, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(165,180,252,0.95)';
      ctx.beginPath(); ctx.arc(mx(tn.x), mz(tn.z), 4.5, 0, 7); ctx.fill();
    }
    for (const pk of g.pickups) {
      ctx.fillStyle = pk.type === 'medkit' ? '#22c55e' : pk.type === 'shield' ? '#38bdf8' : '#f59e0b';
      ctx.fillRect(mx(pk.x) - 1.6, mz(pk.z) - 1.6, 3.2, 3.2);
    }
    for (const a of g.actors) {
      if (!a.alive) continue;
      ctx.fillStyle = a.isPlayer ? '#f59e0b' : '#22d3ee';
      ctx.beginPath(); ctx.arc(mx(a.pos.x), mz(a.pos.z), a.isPlayer ? 3.4 : 2.1, 0, 7); ctx.fill();
    }
  }

  showWinners(list, total, disasterKey, playerSurvived) {
    const d = DISASTERS[disasterKey];
    this.els.winnersTitle.textContent = playerSurvived ? '🏆 YOU SURVIVED' : '☠ ROUND OVER';
    this.els.winnersSub.textContent = `${list.length} / ${total} players survived · ${d.icon} ${d.name}`;
    if (!list.length) {
      this.els.winnersList.innerHTML = '<div class="winner-row empty">Nobody made it out this round.</div>';
    } else {
      const medals = ['🥇', '🥈', '🥉'];
      this.els.winnersList.innerHTML = list.map((a, i) => `
        <div class="winner-row ${a.isPlayer ? 'is-you' : ''}">
          <span class="w-rank">${medals[i] || '#' + (i + 1)}</span>
          <span class="w-dot" style="background:#${a.color.toString(16).padStart(6, '0')}"></span>
          <span class="w-name">${esc(a.name)}${a.isPlayer ? ' (You)' : ''}</span>
          <span class="w-hp">${Math.max(0, Math.round(a.hp))} HP</span>
          <span class="w-score">${Math.floor(a.score)} pts</span>
        </div>`).join('');
    }
  }
  updateWinnersTimer(t, total = 6.5) {
    if (this.els.winnersTimer) this.els.winnersTimer.textContent = Math.max(0, Math.ceil(t)) + 's';
    if (this.els.winnersProg) this.els.winnersProg.style.width = clamp((t / total) * 100, 0, 100) + '%';
  }

  showBest(best, bestRound) {
    if (this.els.best) this.els.best.textContent = best > 0 ? `🏆 Best score: ${best} · Best round: ${bestRound}` : 'No score yet — be the last one standing!';
  }

  renderInspector(game) {
    const g = game;
    let html = '';
    for (const a of g.actors) {
      const sel = g.inspectorSel === a.name;
      const cls = 'insp-item' + (sel ? ' selected' : '') + (a.alive ? '' : ' dead');
      const state = !a.alive ? '☠ down' : a.frozen > 0 ? '🧊 frozen' : a.stun > 0 ? '🍌 slipped' : (a.brain ? a.brain.label : 'You');
      html += `<button class="${cls}" data-name="${esc(a.name)}">
        <span class="ii-dot" style="background:#${a.color.toString(16).padStart(6, '0')}"></span>
        <span class="ii-name">${esc(a.name)}${a.isPlayer ? ' (You)' : ''}</span>
        <span class="ii-hp">${Math.max(0, Math.round(a.hp))}❤</span>
        <span class="ii-state">${state}</span>
      </button>`;
    }
    this.els.inspList.innerHTML = html;
    const actor = g.actors.find((a) => a.name === g.inspectorSel) || g.player;
    this.els.inspTitle.textContent = `AI DECISION TREE — ${actor.name.toUpperCase()}`;
    const tree = actor.isPlayer ? g.playerTree() : (actor.brain && actor.brain.tree);
    this.els.inspTree.innerHTML = tree ? this._nodeHtml(tree) : '<div class="insp-empty">Waiting for the first decision…</div>';
  }
  _nodeHtml(node) {
    const kids = (node.children || []).map((c) => this._nodeHtml(c)).join('');
    return `<div class="rec-node ${node.chosen ? 'chosen' : ''}">
      <div class="rec-card ${node.chosen ? 'chosen' : ''}">
        <div class="rec-top">
          <span class="rec-label">${esc(node.label)}</span>
          <span class="rec-score">${Math.round(clamp(node.score, 0, 1) * 100)}</span>
          <span class="rec-badge">${node.chosen ? 'PICKED' : 'EVAL'}</span>
        </div>
        <div class="rec-meta">${esc(node.meta || '')}</div>
      </div>${kids}
    </div>`;
  }
}
