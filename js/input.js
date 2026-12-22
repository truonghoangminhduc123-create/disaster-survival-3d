// Keyboard, mouse camera orbit, touch joystick and mobile action buttons.
import { clamp } from './config.js';

export class Input {
  constructor(canvas, game) {
    this.game = game;
    this.keys = {};
    this.joystick = { x: 0, y: 0, active: false };
    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDist = 10.5;
    this.sprintHeld = false;
    this.usePressed = false;
    this.jumpPressed = false;
    this._drag = null;
    this._joyId = null;
    this._bindKeyboard();
    this._bindMouse(canvas);
    this._bindJoystick();
    this._bindButtons();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys[e.code] = true;
      if (e.code === 'Space') { this.jumpPressed = true; e.preventDefault(); }
      if (e.code === 'KeyF') this.usePressed = true;
      if (this.game && this.game.onKey) this.game.onKey(e.code, e);
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; this.sprintHeld = false; });
  }

  _bindMouse(canvas) {
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        if (e.button === 2) {
          this._drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, use: false };
          canvas.setPointerCapture(e.pointerId);
        } else if (e.button === 0) {
          this._drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, use: true };
          canvas.setPointerCapture(e.pointerId);
        }
      } else if (e.pointerType === 'touch') {
        // touch drag on the canvas rotates the camera
        if (this._touchDrag === undefined || this._touchDrag === null) {
          this._touchDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this._drag && e.pointerId === this._drag.id) {
        const dx = e.clientX - this._drag.x, dy = e.clientY - this._drag.y;
        this._drag.x = e.clientX; this._drag.y = e.clientY;
        this._drag.moved += Math.abs(dx) + Math.abs(dy);
        this.camYaw -= dx * 0.0052;
        this.camPitch = clamp(this.camPitch + dy * 0.0042, 0.06, 1.28);
      } else if (this._touchDrag && e.pointerId === this._touchDrag.id) {
        const dx = e.clientX - this._touchDrag.x, dy = e.clientY - this._touchDrag.y;
        this._touchDrag.x = e.clientX; this._touchDrag.y = e.clientY;
        this.camYaw -= dx * 0.0065;
        this.camPitch = clamp(this.camPitch + dy * 0.005, 0.06, 1.28);
      }
    });
    const up = (e) => {
      if (this._drag && e.pointerId === this._drag.id) {
        if (this._drag.use && this._drag.moved < 6) this.usePressed = true;
        this._drag = null;
      }
      if (this._touchDrag && e.pointerId === this._touchDrag.id) this._touchDrag = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.camDist = clamp(this.camDist + Math.sign(e.deltaY) * 1.1, 5.5, 20);
    }, { passive: false });
  }

  _bindJoystick() {
    const base = document.getElementById('joystick-base');
    const knob = document.getElementById('joystick-knob');
    if (!base || !knob) return;
    const setFromEvent = (e) => {
      const r = base.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const max = r.width * 0.36;
      const len = Math.hypot(dx, dy);
      if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.joystick.x = clamp(dx / max, -1, 1);
      this.joystick.y = clamp(-dy / max, -1, 1);
    };
    base.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this._joyId = e.pointerId; this.joystick.active = true;
      base.setPointerCapture(e.pointerId);
      setFromEvent(e);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._joyId) return;
      e.preventDefault(); e.stopPropagation();
      setFromEvent(e);
    });
    const end = (e) => {
      if (e.pointerId !== this._joyId) return;
      this._joyId = null; this.joystick.x = 0; this.joystick.y = 0; this.joystick.active = false;
      knob.style.transform = 'translate(-50%, -50%)';
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }

  _bindButtons() {
    const jump = document.getElementById('btn-jump');
    const sprint = document.getElementById('btn-sprint');
    const use = document.getElementById('btn-use-tool');
    if (jump) jump.addEventListener('pointerdown', (e) => { e.preventDefault(); this.jumpPressed = true; });
    if (use) use.addEventListener('pointerdown', (e) => { e.preventDefault(); this.usePressed = true; });
    if (sprint) {
      sprint.addEventListener('pointerdown', (e) => { e.preventDefault(); this.sprintHeld = true; sprint.classList.add('held'); });
      const end = () => { this.sprintHeld = false; sprint.classList.remove('held'); };
      sprint.addEventListener('pointerup', end);
      sprint.addEventListener('pointercancel', end);
      sprint.addEventListener('pointerleave', end);
    }
    // Tool slots (desktop and mobile toolbars)
    document.querySelectorAll('.tool-slot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const idx = parseInt(btn.dataset.tool, 10);
        if (this.game && this.game.selectTool) this.game.selectTool(idx);
      });
    });
  }

  moveVector() {
    let x = 0, y = 0;
    if (this.keys.KeyW || this.keys.ArrowUp) y += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.joystick.active) { x += this.joystick.x; y += this.joystick.y; }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }
  isSprinting() { return !!(this.keys.ShiftLeft || this.keys.ShiftRight || this.sprintHeld); }
  consumeJump() { const v = this.jumpPressed; this.jumpPressed = false; return v; }
  consumeUse() { const v = this.usePressed; this.usePressed = false; return v; }
}
