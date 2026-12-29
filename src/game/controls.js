// ============================================================
// Unified Cross-Platform FPS Input Controller (V6.3 Mobile Pro)
// - PC: PointerLock + Keyboard/Mouse + Tactical Sprint/Slide
// - Mobile: Rock-solid Pointer-Captured Floating Virtual Joystick
//   (NEVER freezes/sticks on iOS Safari, Android Chrome, Zalo/FB WebView!),
//   Right-side Touch Aim Pad, AND Drag-to-Aim right on the Fire button!
// ============================================================

export class InputController {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    const isSmallScreen = shortSide <= 920;
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    this.isTouchDevice = isMobileUA || (isCoarse && isSmallScreen) || shortSide <= 540;

    this.mobileMode = this.isTouchDevice;
    this.sensitivity = 1.0;
    this.enabled = false;
    this.pointerLocked = false;

    // Movement & action states
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.firing = false;
    this.ads = false;
    this.jumpQueued = false;
    this.crouching = false;
    this.sprinting = false;
    this.slideQueued = false;
    this.interacting = false;
    this.scoreboardHeld = false;

    // Rock-solid Pointer ID trackers (works seamlessly across Touch, Stylus & Mouse!)
    this.joyPointerId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.joyVec = { x: 0, y: 0 };
    this.lookPointerId = null;
    this.lookLast = { x: 0, y: 0 };
    this.firePointerId = null;
    this.fireLast = { x: 0, y: 0 };
    this._joyKnob = null;
    this._joyRing = null;

    this._bindEvents();
  }

  setMobileMode(mode) {
    if (mode === 'auto') this.mobileMode = this.isTouchDevice;
    else this.mobileMode = mode === 'on';
  }

  setSensitivity(v) {
    this.sensitivity = Math.max(0.25, Math.min(3.0, v));
  }

  resetTouchState() {
    this.joyPointerId = null;
    this.lookPointerId = null;
    this.firePointerId = null;
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    this.firing = false;
    this.interacting = false;
    if (this._joyKnob) this._joyKnob.style.transform = 'translate3d(0px, 0px, 0)';
    if (this._joyRing) {
      this._joyRing.classList.remove('active', 'sprinting');
      this._joyRing.style.left = '';
      this._joyRing.style.top = '';
      this._joyRing.style.bottom = '';
    }
  }

  requestPointerLock() {
    if (this.mobileMode) return;
    if (this.canvas && this.canvas.requestPointerLock) {
      try {
        const res = this.canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') res.catch(() => {});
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
        if (e.target === this.canvas) this.requestPointerLock();
        return;
      }
      if (e.button === 0) this.firing = true;
      if (e.button === 2) {
        this.ads = !this.ads;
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
      if (this.cb.onWheelSlot) this.cb.onWheelSlot(e.deltaY > 0 ? 1 : -1);
    };

    // Safety reset if OS steals focus (phone notification, swipe home, screen rotate)
    this._onWindowBlur = () => {
      this.keys.clear();
      this.resetTouchState();
    };

    // Auto-enable mobile HUD if a real touch ever occurs while in auto mode
    this._onFirstTouch = () => {
      this.isTouchDevice = true;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('blur', this._onWindowBlur);
    window.addEventListener('orientationchange', this._onWindowBlur);
    window.addEventListener('touchstart', this._onFirstTouch, { passive: true, once: true });
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
  }

  _isForceLandscape() {
    return document.documentElement.classList.contains('force-landscape');
  }

  _toStagePoint(clientX, clientY) {
    if (this._isForceLandscape()) {
      // #app is rotated 90deg CW around (0,0) and translated right by window.innerWidth
      const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
      return { x: clientY, y: vw - clientX };
    }
    return { x: clientX, y: clientY };
  }

  _applyTouchLookDelta(dx, dy) {
    // Smooth COD Mobile acceleration curve: micro-aim accurate, fast 180° swipe effortless
    const accelX = 0.0042 + Math.min(0.0034, Math.abs(dx) * 0.0001);
    const accelY = 0.0034 + Math.min(0.0026, Math.abs(dy) * 0.00008);
    this.lookDeltaX += dx * accelX * this.sensitivity;
    this.lookDeltaY += dy * accelY * this.sensitivity;
  }

  // Bind Bulletproof Pointer-Captured Mobile Zones (Floating Joystick + Look Pad + Fire-Drag)
  // Fully remaps pointer coordinates in CSS Auto-Landscape mode!
  bindTouchZones({ moveArea, joyRing, joyKnob, lookZone, fireBtn }) {
    this._joyRing = joyRing;
    this._joyKnob = joyKnob;
    const maxR = 46;

    // 1. FLOATING VIRTUAL JOYSTICK (Entire left 46% of screen — snaps right under left thumb!)
    if (moveArea && joyRing && joyKnob) {
      moveArea.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        if (this.joyPointerId !== null) return;
        e.preventDefault();
        try { moveArea.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        this.joyPointerId = e.pointerId;

        const pt = this._toStagePoint(e.clientX, e.clientY);
        const areaLeft = moveArea.offsetLeft;
        const areaTop = moveArea.offsetTop;
        const areaW = moveArea.offsetWidth || 300;
        const areaH = moveArea.offsetHeight || 260;
        const ringHalf = (joyRing.offsetWidth || 112) / 2;
        const cx = Math.max(areaLeft + ringHalf + 6, Math.min(areaLeft + areaW - ringHalf - 6, pt.x));
        const cy = Math.max(areaTop + ringHalf + 6, Math.min(areaTop + areaH - ringHalf - 6, pt.y));

        this.joyOrigin = { x: cx, y: cy };
        joyRing.style.left = `${cx - areaLeft - ringHalf}px`;
        joyRing.style.top = `${cy - areaTop - ringHalf}px`;
        joyRing.style.bottom = 'auto';
        joyRing.classList.add('active');
        this._updateJoy(pt.x, pt.y, maxR, joyKnob, joyRing);
      }, { passive: false });

      moveArea.addEventListener('pointermove', (e) => {
        if (!this.enabled || e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        const pt = this._toStagePoint(e.clientX, e.clientY);
        this._updateJoy(pt.x, pt.y, maxR, joyKnob, joyRing);
      }, { passive: false });

      const releaseJoy = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        try { moveArea.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
        this.joyPointerId = null;
        this.joyVec.x = 0;
        this.joyVec.y = 0;
        joyKnob.style.transform = 'translate3d(0px, 0px, 0)';
        joyRing.classList.remove('active', 'sprinting');
        joyRing.style.left = '';
        joyRing.style.top = '';
        joyRing.style.bottom = '';
      };
      moveArea.addEventListener('pointerup', releaseJoy);
      moveArea.addEventListener('pointercancel', releaseJoy);
      moveArea.addEventListener('lostpointercapture', releaseJoy);
    }

    // 2. RIGHT-SIDE AIM DRAG PAD (Multi-touch independent!)
    if (lookZone) {
      lookZone.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        if (this.lookPointerId !== null) return;
        e.preventDefault();
        try { lookZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        this.lookPointerId = e.pointerId;
        this.lookLast = this._toStagePoint(e.clientX, e.clientY);
      }, { passive: false });

      lookZone.addEventListener('pointermove', (e) => {
        if (!this.enabled || e.pointerId !== this.lookPointerId) return;
        e.preventDefault();
        const pt = this._toStagePoint(e.clientX, e.clientY);
        this._applyTouchLookDelta(pt.x - this.lookLast.x, pt.y - this.lookLast.y);
        this.lookLast = pt;
      }, { passive: false });

      const releaseLook = (e) => {
        if (e.pointerId !== this.lookPointerId) return;
        try { lookZone.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
        this.lookPointerId = null;
      };
      lookZone.addEventListener('pointerup', releaseLook);
      lookZone.addEventListener('pointercancel', releaseLook);
      lookZone.addEventListener('lostpointercapture', releaseLook);
    }

    // 3. RIGHT FIRE BUTTON WITH DRAG-TO-AIM (COD Mobile signature: hold Fire & drag thumb to track enemies!)
    if (fireBtn) {
      fireBtn.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        try { fireBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        this.firePointerId = e.pointerId;
        this.fireLast = this._toStagePoint(e.clientX, e.clientY);
        this.firing = true;
        fireBtn.classList.add('pressed');
      }, { passive: false });

      fireBtn.addEventListener('pointermove', (e) => {
        if (!this.enabled || e.pointerId !== this.firePointerId) return;
        e.preventDefault();
        const pt = this._toStagePoint(e.clientX, e.clientY);
        this._applyTouchLookDelta(pt.x - this.fireLast.x, pt.y - this.fireLast.y);
        this.fireLast = pt;
      }, { passive: false });

      const releaseFire = (e) => {
        if (e.pointerId !== this.firePointerId) return;
        try { fireBtn.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
        this.firePointerId = null;
        this.firing = false;
        fireBtn.classList.remove('pressed');
      };
      fireBtn.addEventListener('pointerup', releaseFire);
      fireBtn.addEventListener('pointercancel', releaseFire);
      fireBtn.addEventListener('lostpointercapture', releaseFire);
    }
  }

  _updateJoy(cx, cy, maxR, knob, ring) {
    let dx = cx - this.joyOrigin.x;
    let dy = cy - this.joyOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    // Small deadzone (6%) for crisp zero stop, smooth linear ramp outside
    const normX = dx / maxR;
    const normY = -dy / maxR;
    this.joyVec.x = Math.abs(normX) < 0.06 ? 0 : normX;
    this.joyVec.y = Math.abs(normY) < 0.06 ? 0 : normY;

    knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    if (ring) {
      ring.classList.toggle('sprinting', this.joyVec.y > 0.85);
    }
  }

  sample() {
    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my -= 1;

    if (Math.abs(this.joyVec.x) > 0.04 || Math.abs(this.joyVec.y) > 0.04) {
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

    const mobileSprint = this.joyVec.y > 0.85 && !this.firing && !this.ads;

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
    window.removeEventListener('blur', this._onWindowBlur);
    window.removeEventListener('orientationchange', this._onWindowBlur);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
  }
}
