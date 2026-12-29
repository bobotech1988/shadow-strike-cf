// ============================================================
// Procedural Web Audio API Tactical Sound & Announcer Engine
// Zero external audio dependencies — instant, punchy FPS audio
// ============================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.75;
    this.noiseBuffer = null;
    this.lastStepTime = 0;
    this.musicEnabled = false;
    this._musicTimer = null;
    this._musicStep = 0;
    this.lastHeartbeatTime = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
  }

  _createNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 1.5, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _playNoise({ duration = 0.12, freq = 1400, q = 1.0, filterType = 'bandpass', gain = 0.4, decay = 0.1 }) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.value = q;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.02, decay));

    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(now);
    src.stop(now + duration);
  }

  _playTone({ type = 'sine', freqStart = 440, freqEnd = 220, duration = 0.15, gain = 0.25, delay = 0 }) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(env);
    env.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playGunshot(weaponId, distance = 0) {
    this.init();
    if (!this.ctx) return;
    const atten = distance > 0 ? Math.max(0.06, 1 / (1 + distance * 0.085)) : 1;

    if (weaponId === 'm4a1' || weaponId === 'm4a1_beast') {
      // Crisp suppressed tactical snap
      this._playNoise({ duration: 0.09, freq: 2400, q: 1.4, filterType: 'bandpass', gain: 0.34 * atten, decay: 0.075 });
      this._playTone({ type: 'triangle', freqStart: 320, freqEnd: 85, duration: 0.07, gain: 0.28 * atten });
    } else if (weaponId === 'awm' || weaponId === 'awm_dragon' || weaponId === 'barrett_m82a1' || weaponId === 'm200_cheytac') {
      // Thunderous sniper cannon boom + crisp bolt-action rack!
      this._playNoise({ duration: 0.44, freq: 860, q: 0.6, filterType: 'lowpass', gain: 0.88 * atten, decay: 0.4 });
      this._playNoise({ duration: 0.16, freq: 2800, q: 1.1, filterType: 'highpass', gain: 0.45 * atten, decay: 0.14 });
      this._playTone({ type: 'sawtooth', freqStart: 185, freqEnd: 32, duration: 0.28, gain: 0.54 * atten });
      if (distance === 0) {
        // Metallic bolt-action pull & lock
        this._playTone({ type: 'square', freqStart: 920, freqEnd: 540, duration: 0.05, gain: 0.14, delay: 0.34 });
        this._playTone({ type: 'square', freqStart: 620, freqEnd: 1120, duration: 0.055, gain: 0.16, delay: 0.48 });
      }
    } else if (weaponId === 'spas12' || weaponId === 'aa12_buster') {
      // Heavy booming shotgun blast + pump rack!
      this._playNoise({ duration: 0.32, freq: 740, q: 0.55, filterType: 'lowpass', gain: 0.85 * atten, decay: 0.28 });
      this._playTone({ type: 'sawtooth', freqStart: 165, freqEnd: 38, duration: 0.2, gain: 0.5 * atten });
      if (distance === 0 && weaponId === 'spas12') {
        this._playNoise({ duration: 0.09, freq: 2400, q: 1.8, filterType: 'bandpass', gain: 0.18, decay: 0.08 });
      }
    } else if (weaponId === 'ak47' || weaponId === 'ak47_inferno') {
      // Punchy heavy AK crack
      this._playNoise({ duration: 0.18, freq: 1500, q: 0.7, filterType: 'lowpass', gain: 0.62 * atten, decay: 0.16 });
      this._playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 55, duration: 0.12, gain: 0.4 * atten });
    } else if (weaponId === 'thompson') {
      // Rapid SMG bark
      this._playNoise({ duration: 0.1, freq: 1900, q: 1.0, filterType: 'bandpass', gain: 0.4 * atten, decay: 0.085 });
      this._playTone({ type: 'square', freqStart: 250, freqEnd: 90, duration: 0.06, gain: 0.22 * atten });
    } else if (weaponId === 'hero_railgun') {
      // Sci-fi electromagnetic railgun pulse
      this._playNoise({ duration: 0.18, freq: 3400, q: 1.2, filterType: 'bandpass', gain: 0.45 * atten, decay: 0.15 });
      this._playTone({ type: 'sawtooth', freqStart: 980, freqEnd: 140, duration: 0.16, gain: 0.35 * atten });
    } else if (weaponId === 'deagle' || weaponId === 'deagle_gold') {
      // Heavy hand-cannon crack
      this._playNoise({ duration: 0.22, freq: 1650, q: 0.8, filterType: 'bandpass', gain: 0.6 * atten, decay: 0.2 });
      this._playTone({ type: 'triangle', freqStart: 280, freqEnd: 60, duration: 0.14, gain: 0.44 * atten });
    } else if (weaponId === 'kukri' || weaponId === 'kukri_beast' || weaponId === 'mutant_claws') {
      // Metallic blade whoosh / claw slash
      this._playNoise({ duration: 0.16, freq: weaponId === 'mutant_claws' ? 950 : 3200, q: 2.2, filterType: 'bandpass', gain: 0.35 * atten, decay: 0.14 });
      this._playTone({ type: 'sine', freqStart: weaponId === 'mutant_claws' ? 280 : 1200, freqEnd: 180, duration: 0.12, gain: 0.16 * atten });
    }
  }

  playHitmarker(isHeadshot = false) {
    this.init();
    if (!this.ctx) return;
    if (isHeadshot) {
      // Iconic metallic helmet DING!
      this._playTone({ type: 'triangle', freqStart: 2150, freqEnd: 1750, duration: 0.14, gain: 0.38 });
      this._playTone({ type: 'sine', freqStart: 3200, freqEnd: 2900, duration: 0.18, gain: 0.28, delay: 0.02 });
    } else {
      this._playTone({ type: 'square', freqStart: 1300, freqEnd: 700, duration: 0.045, gain: 0.2 });
    }
  }

  playReload() {
    this.init();
    if (!this.ctx) return;
    // Magazine out click + in clack
    this._playTone({ type: 'square', freqStart: 500, freqEnd: 260, duration: 0.06, gain: 0.18 });
    this._playTone({ type: 'square', freqStart: 780, freqEnd: 1120, duration: 0.07, gain: 0.2, delay: 0.45 });
  }

  playEmptyClick() {
    this.init();
    if (!this.ctx) return;
    this._playTone({ type: 'square', freqStart: 950, freqEnd: 650, duration: 0.03, gain: 0.16 });
  }

  playExplosion(distance = 0) {
    this.init();
    if (!this.ctx) return;
    const atten = Math.max(0.15, 1 / (1 + distance * 0.045));
    this._playNoise({ duration: 0.9, freq: 420, q: 0.5, filterType: 'lowpass', gain: 0.95 * atten, decay: 0.85 });
    this._playTone({ type: 'sawtooth', freqStart: 120, freqEnd: 22, duration: 0.65, gain: 0.65 * atten });
  }

  playC4Beep(urgent = false) {
    this.init();
    if (!this.ctx) return;
    this._playTone({ type: 'sine', freqStart: urgent ? 2450 : 1980, freqEnd: urgent ? 2450 : 1980, duration: 0.08, gain: 0.26 });
  }

  playFootstep(running = true) {
    if (!this.ctx) return;
    const now = performance.now();
    const interval = running ? 320 : 470;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this._playNoise({ duration: 0.055, freq: 420 + Math.random() * 160, q: 1.2, filterType: 'lowpass', gain: running ? 0.09 : 0.045, decay: 0.045 });
  }

  playKillStreak(streakCount, isHeadshot) {
    this.init();
    if (!this.ctx) return;
    const base = 440 + Math.min(streakCount, 6) * 80;
    this._playTone({ type: 'sawtooth', freqStart: base, freqEnd: base * 1.25, duration: 0.14, gain: 0.22 });
    this._playTone({ type: 'triangle', freqStart: base * 1.5, freqEnd: base * 1.5, duration: 0.22, gain: 0.24, delay: 0.09 });

    // Optional crisp TTS callout for classic CrossFire feel
    if (isHeadshot) {
      this.announce('Headshot!');
    } else if (streakCount === 2) {
      this.announce('Double Kill!');
    } else if (streakCount === 3) {
      this.announce('Multi Kill!');
    } else if (streakCount === 4) {
      this.announce('Ultra Kill!');
    } else if (streakCount >= 5) {
      this.announce('Unbreakable!');
    }
  }

  playMutantRoar() {
    this.init();
    if (!this.ctx) return;
    this._playTone({ type: 'sawtooth', freqStart: 190, freqEnd: 52, duration: 0.7, gain: 0.45 });
    this._playNoise({ duration: 0.65, freq: 520, q: 2.0, filterType: 'bandpass', gain: 0.35, decay: 0.6 });
  }

  playUIClick() {
    this.init();
    if (!this.ctx) return;
    this._playTone({ type: 'sine', freqStart: 880, freqEnd: 1240, duration: 0.045, gain: 0.14 });
  }

  playGachaWin() {
    this.init();
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._playTone({ type: 'triangle', freqStart: f, freqEnd: f * 1.02, duration: 0.28, gain: 0.26, delay: i * 0.09 });
    });
  }

  playSlide() {
    this.init();
    if (!this.ctx) return;
    this._playNoise({ duration: 0.45, freq: 720, q: 0.9, filterType: 'bandpass', gain: 0.24, decay: 0.42 });
  }

  playUavPing() {
    this.init();
    if (!this.ctx) return;
    this._playTone({ type: 'sine', freqStart: 1320, freqEnd: 1760, duration: 0.16, gain: 0.22 });
    this._playTone({ type: 'sine', freqStart: 1760, freqEnd: 1760, duration: 0.22, gain: 0.16, delay: 0.15 });
  }

  playJetFlyby() {
    this.init();
    if (!this.ctx) return;
    this._playNoise({ duration: 1.4, freq: 580, q: 1.4, filterType: 'bandpass', gain: 0.48, decay: 1.35 });
    this._playTone({ type: 'sawtooth', freqStart: 360, freqEnd: 95, duration: 1.25, gain: 0.2 });
  }

  playHeartbeat() {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastHeartbeatTime < 680) return;
    this.lastHeartbeatTime = now;
    this._playTone({ type: 'sine', freqStart: 78, freqEnd: 42, duration: 0.11, gain: 0.32 });
    this._playTone({ type: 'sine', freqStart: 68, freqEnd: 38, duration: 0.12, gain: 0.24, delay: 0.15 });
  }

  playGhostBreath(distance = 5) {
    if (!this.ctx) return;
    const atten = Math.max(0.05, 1 / (1 + distance * 0.16));
    this._playNoise({ duration: 0.42, freq: 1150, q: 2.8, filterType: 'bandpass', gain: 0.18 * atten, decay: 0.38 });
  }

  toggleLobbyMusic(enable) {
    this.musicEnabled = enable;
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
    if (!enable) return;
    this.init();
    const bassSeq = [55, 55, 65.4, 55, 73.4, 55, 61.7, 49]; // Dark A-minor tactical COD/CF pulse
    const leadSeq = [220, 0, 261.6, 246.9, 220, 0, 329.6, 293.7];
    this._musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.volume <= 0.02) return;
      const idx = this._musicStep++ % bassSeq.length;
      this._playTone({ type: 'sawtooth', freqStart: bassSeq[idx], freqEnd: bassSeq[idx], duration: 0.32, gain: 0.06 });
      if (leadSeq[idx] > 0) {
        this._playTone({ type: 'triangle', freqStart: leadSeq[idx], freqEnd: leadSeq[idx], duration: 0.24, gain: 0.045, delay: 0.15 });
      }
    }, 420);
  }

  announce(text) {
    try {
      if (!('speechSynthesis' in window) || this.volume <= 0.05) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 1.18;
      u.pitch = 0.82;
      u.volume = Math.min(1, this.volume * 0.85);
      window.speechSynthesis.speak(u);
    } catch {
      // SpeechSynthesis optional
    }
  }
}

export const sound = new SoundEngine();
