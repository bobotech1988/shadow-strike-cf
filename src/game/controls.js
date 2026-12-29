// ============================================================
// Unified Cross-Platform FPS Input Controller
// Supports PC (PointerLock + Keyboard/Mouse) & Mobile (Multi-Touch)
// ============================================================

export class InputController {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) <= 920;
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    this.isTouchDevice = isMobileUA || (isCoarse && isSmallScreen);

    this.mobileMode = this.isTouchDevice;
    this.sensitivity = 1.0;
    this.enabled = false;
    this.pointerLocked = false;

    // Movement & action states
    this.keys = new Set();
    this.moveX = 0; // -1..1 (right positive)
    this.moveY = 0; // -1..1 (forward positive)
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.firing = false;
    this.ads = false;
    this.jumpQueued = false;
    this.crouching = false;
    this.sprinting = false;
    this.slideQueued = false;
    this.interacting = false; // Hold E or C4 button
    this.scoreboardHeld = false;

    // Multi-touch trackers
    this.joyTouchId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.joyVec = { x: 0, y: 0 };
    this.lookTouchId = null;
    this.lookLast = { x: 0, y: 0 };

    this._bindEvents();
  }

  setMobileMode(mode) {
    if (mode === 'auto') this.mobileMode = this.isTouchDevice;
    else this.mobileMode = mode === 'on';
  }

  setSensitivity(v) {
    this.sensitivity = Math.max(0.25, Math.min(3.0, v));
  }

  requestPointerLock() {
    if (this.mobileMode) return;
    if (this.canvas && this.canvas.requestPointerLock) {
      try {
        const res = this.canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // ignore
      }
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (!this.enabled) return;
      // Ignore if typing in chat input
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'Tab') {
        e.preventDefault();
        this.scoreboardHeld = true;
        if (this.cb.onScoreboard) this.cb.onScoreboard(true);
        return;
      }
      if (e.code === 'KeyT') {
        e.preventDefault();
        if (this.cb.onOpenChat) this.cb.onOpenChat();
        return;
      }

      this.keys.add(e.code);
      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'KeyR' && this.cb.onReload) this.cb.onReload();
      if (e.code === 'Digit1' && this.cb.onSlot) this.cb.onSlot(1);
      if (e.code === 'Digit2' && this.cb.onSlot) this.cb.onSlot(2);
      if (e.code === 'Digit3' && this.cb.onSlot) this.cb.onSlot(3);
      if (e.code === 'Digit4' && this.cb.onSlot) this.cb.onSlot(4);
      if (e.code === 'KeyQ' && this.cb.onQuickSwitch) this.cb.onQuickSwitch();
      if (e.code === 'KeyG' && this.cb.onQuickGrenade) this.cb.onQuickGrenade();
      if (e.code === 'KeyF' && this.cb.onMorph) this.cb.onMorph();
      if (e.code === 'KeyH' && this.cb.onElixir) this.cb.onElixir();
      if (e.code === 'KeyZ' && this.cb.onUav) this.cb.onUav();
      if (e.code === 'KeyX' && this.cb.onAirstrike) this.cb.onAirstrike();
      if (e.code === 'KeyE') this.interacting = true;
      if (e.code === 'KeyC' || e.code === 'ControlLeft') {
        if (this.sprinting && !this.crouching) this.slideQueued = true;
        this.crouching = true;
      }
      if (e.code === 'ShiftLeft') this.sprinting = true;
    };

    this._onKeyUp = (e) => {
      if (e.code === 'Tab') {
        this.scoreboardHeld = false;
        if (this.cb.onScoreboard) this.cb.onScoreboard(false);
        return;
      }
      this.keys.delete(e.code);
      if (e.code === 'KeyE') this.interacting = false;
      if (e.code === 'KeyC' || e.code === 'ControlLeft') this.crouching = false;
      if (e.code === 'ShiftLeft') this.sprinting = false;
    };

    this._onMouseMove = (e) => {
      if (!this.enabled || !this.pointerLocked) return;
      const scale = 0.0022 * this.sensitivity;
      this.lookDeltaX += e.movementX * scale;
      this.lookDeltaY += e.movementY * scale;
    };

    this._onMouseDown = (e) => {
      if (!this.enabled || this.mobileMode) return;
      if (!this.pointerLocked) {
        if (e.target === this.canvas) {
          this.requestPointerLock();
        }
        return;
      }
      if (e.button === 0) this.firing = true;
      if (e.button === 2) {
        this.ads = !this.ads; // Sniper toggle or hold handled nicely; allow hold via mouseup for rifles
        this._rightMouseHeld = true;
      }
    };

    this._onMouseUp = (e) => {
      if (e.button === 0) this.firing = false;
      if (e.button === 2) {
        this._rightMouseHeld = false;
        if (this.cb.shouldHoldAds && this.cb.shouldHoldAds()) {
          this.ads = false;
        }
      }
    };

    this._onContextMenu = (e) => {
      if (this.enabled) e.preventDefault();
    };

    this._onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (!this.pointerLocked) {
        this.firing = false;
        this.keys.clear();
      }
      if (this.cb.onPointerLockChange) {
        this.cb.onPointerLockChange(this.pointerLocked);
      }
    };

    this._onWheel = (e) => {
      if (!this.enabled || !this.pointerLocked) return;
      if (this.cb.onWheelSlot) {
        this.cb.onWheelSlot(e.deltaY > 0 ? 1 : -1);
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
  }

  // Bind Mobile HUD Touch Zones once rendered in DOM
  bindTouchZones({ joyZone, joyKnob, lookZone }) {
    if (joyZone) {
      const maxR = 48;
      joyZone.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this.joyTouchId = t.identifier;
        const rect = joyZone.getBoundingClientRect();
        this.joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        this._updateJoy(t.clientX, t.clientY, maxR, joyKnob);
      }, { passive: false });

      joyZone.addEventListener('touchmove', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyTouchId) {
            this._updateJoy(t.clientX, t.clientY, maxR, joyKnob);
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyTouchId) {
            this.joyTouchId = null;
            this.joyVec = { x: 0, y: 0 };
            if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      };
      joyZone.addEventListener('touchend', endJoy);
      joyZone.addEventListener('touchcancel', endJoy);
    }

    if (lookZone) {
      lookZone.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (this.lookTouchId === null) {
            this.lookTouchId = t.identifier;
            this.lookLast = { x: t.clientX, y: t.clientY };
          }
        }
      }, { passive: false });

      lookZone.addEventListener('touchmove', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lookLast.x;
            const dy = t.clientY - this.lookLast.y;
            // Smooth COD Mobile touch acceleration curve: precise small aims, fast 180° swipes!
            const accelX = 0.0038 + Math.min(0.0032, Math.abs(dx) * 0.00009);
            const accelY = 0.0032 + Math.min(0.0024, Math.abs(dy) * 0.00007);
            this.lookDeltaX += dx * accelX * this.sensitivity;
            this.lookDeltaY += dy * accelY * this.sensitivity;
            this.lookLast = { x: t.clientX, y: t.clientY };
          }
        }
      }, { passive: false });

      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            this.lookTouchId = null;
          }
        }
      };
      lookZone.addEventListener('touchend', endLook);
      lookZone.addEventListener('touchcancel', endLook);
    }
  }

  _updateJoy(cx, cy, maxR, knob) {
    let dx = cx - this.joyOrigin.x;
    let dy = cy - this.joyOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    this.joyVec.x = dx / maxR;
    this.joyVec.y = -dy / maxR;
    if (knob) {
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  }

  sample() {
    // Combine Keyboard + Virtual Joystick
    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my -= 1;

    if (Math.abs(this.joyVec.x) > 0.08 || Math.abs(this.joyVec.y) > 0.08) {
      mx = this.joyVec.x;
      my = this.joyVec.y;
    }

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    const lookX = this.lookDeltaX;
    const lookY = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    const jump = this.jumpQueued;
    this.jumpQueued = false;
    const slide = this.slideQueued;
    this.slideQueued = false;
    // Auto-sprint on Mobile when pushing virtual joystick fully forward!
    const mobileSprint = this.joyVec.y > 0.88 && !this.firing && !this.ads;

    return {
      moveX: mx,
      moveY: my,
      lookX,
      lookY,
      firing: this.firing,
      ads: this.ads,
      jump,
      slide,
      crouching: this.crouching,
      sprinting: (this.sprinting || mobileSprint) && my > 0.25 && !this.ads && !this.firing,
      interacting: this.interacting
    };
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('wheel', this._onWheel);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
  }
}
