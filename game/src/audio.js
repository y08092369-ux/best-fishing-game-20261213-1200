// Emberfall Angler — every sound is synthesized with WebAudio: water, birds, plucked
// pentatonic music, splashes, reel clicks and catch jingles. No audio files, works offline.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = 0;
    this.noteIndex = 0;
    this.ambientOn = false;
  }

  /** Browsers only allow audio after a gesture; main.js calls this on the first input. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.startWater();
    this.ambientOn = true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  now() { return this.ctx ? this.ctx.currentTime : 0; }

  tone(freq, { type = 'sine', dur = 0.25, vol = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  noise({ dur = 0.3, vol = 0.2, freq = 800, q = 0.8, delay = 0, sweepTo = null } = {}) {
    if (!this.ctx) return;
    const t = this.now() + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t); filter.Q.value = q;
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  /** Looping filtered noise = the lake lapping against the dock posts. */
  startWater() {
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = this.ctx.createGain(); gain.gain.value = 0.16;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
  }

  cast()  { this.noise({ dur: 0.35, vol: 0.12, freq: 500, sweepTo: 1800, q: 2 }); }
  splash(big = false) {
    this.noise({ dur: big ? 0.55 : 0.3, vol: big ? 0.34 : 0.2, freq: 900, sweepTo: 300, q: 0.7 });
    this.tone(big ? 220 : 320, { dur: 0.22, vol: 0.08, slideTo: 90 });
  }
  plip() { this.tone(620 + Math.random() * 240, { dur: 0.09, vol: 0.05, slideTo: 240 }); }
  bite() { this.tone(1180, { type: 'triangle', dur: 0.14, vol: 0.22 }); this.tone(1560, { type: 'triangle', dur: 0.18, vol: 0.2, delay: 0.09 }); }
  hook() { this.noise({ dur: 0.18, vol: 0.2, freq: 1400, sweepTo: 500 }); this.tone(440, { dur: 0.15, vol: 0.12, slideTo: 880 }); }
  reelTick() { this.noise({ dur: 0.03, vol: 0.06, freq: 2600, q: 4 }); }
  strain() { this.tone(140, { type: 'sawtooth', dur: 0.12, vol: 0.035, slideTo: 190 }); }
  snap() { this.noise({ dur: 0.12, vol: 0.3, freq: 3000, q: 1 }); this.tone(900, { dur: 0.3, vol: 0.12, slideTo: 160 }); }
  escape() { this.splash(true); this.tone(520, { dur: 0.4, vol: 0.1, slideTo: 240 }); }
  coin() { this.tone(1320, { type: 'square', dur: 0.08, vol: 0.06 }); this.tone(1760, { type: 'square', dur: 0.16, vol: 0.06, delay: 0.07 }); }
  buy() { this.coin(); this.tone(880, { type: 'triangle', dur: 0.2, vol: 0.12, delay: 0.05 }); }
  denied() { this.tone(180, { type: 'square', dur: 0.16, vol: 0.08 }); }
  click() { this.tone(760, { type: 'triangle', dur: 0.06, vol: 0.08 }); }
  quest() { [660, 880, 1100].forEach((f, i) => this.tone(f, { type: 'triangle', dur: 0.22, vol: 0.14, delay: i * 0.09 })); }
  thunder() { this.noise({ dur: 1.4, vol: 0.16, freq: 120, q: 0.5, sweepTo: 60 }); }

  /** Catch jingle grows with rarity: a pluck for a minnow, a small fanfare for a legend. */
  catchJingle(rarity) {
    const base = [523, 587, 659, 784, 880, 1047, 1319];
    const count = 3 + rarity;
    for (let i = 0; i < count; i++) {
      this.tone(base[Math.min(i, base.length - 1)], { type: 'triangle', dur: 0.34, vol: 0.16, delay: i * 0.1 });
      this.tone(base[Math.min(i, base.length - 1)] * 2, { dur: 0.2, vol: 0.05, delay: i * 0.1 });
    }
    if (rarity >= 3) this.noise({ dur: 0.7, vol: 0.05, freq: 6000, q: 0.6, delay: 0.15 });
  }

  bird() {
    const f = 2200 + Math.random() * 1200;
    const chirps = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < chirps; i++) this.tone(f + Math.random() * 300, { dur: 0.09, vol: 0.035, slideTo: f * 1.25, delay: i * 0.13 });
  }

  frog() { this.tone(180, { type: 'square', dur: 0.14, vol: 0.03, slideTo: 120 }); }

  /**
   * Gentle generative music: a slow pentatonic pluck melody over a soft pad root,
   * scheduled from the game loop so it breathes with play instead of looping a file.
   */
  updateMusic(dt, { night = false, fighting = false } = {}) {
    if (!this.ctx || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    const scale = night ? [220, 261.6, 329.6, 392, 440, 523.3] : [261.6, 329.6, 392, 440, 523.3, 659.3];
    this.noteIndex = Math.max(0, Math.min(scale.length - 1, this.noteIndex + [ -2, -1, -1, 0, 1, 1, 2 ][Math.floor(Math.random() * 7)]));
    const freq = scale[this.noteIndex];
    this.tone(freq, { type: 'triangle', dur: fighting ? 0.5 : 1.1, vol: fighting ? 0.07 : 0.055 });
    this.tone(freq / 2, { dur: 1.6, vol: 0.028 });
    if (Math.random() < 0.3) this.tone(freq * 1.5, { type: 'sine', dur: 0.9, vol: 0.03, delay: 0.22 });
    this.musicTimer = fighting ? 0.42 + Math.random() * 0.25 : 1.15 + Math.random() * 1.1;
  }
}
