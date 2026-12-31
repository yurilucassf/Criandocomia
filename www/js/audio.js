/**
 * Motor de áudio procedural via Web Audio API.
 * Sem arquivos externos: sintetiza estádio/torcida dinâmica, chute, rede, trave, apito e carrinho.
 */

export class StadiumAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.crowdGain = null;
    this.crowdFilter = null;
    this.enabled = true;
    this.started = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.78 : 0;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(2.5);
      this.setupCrowdBed();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.started = true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.enabled ? 0.78 : 0, now, 0.05);
    }
  }

  createNoiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(1, len, rate);
    const data = buffer.getChannelData(0);
    // Slightly pinkened noise feels warmer and more like a stadium crowd
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.12) * 1.4));
    }
    return buffer;
  }

  setupCrowdBed() {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.75;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.06;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();

    this.crowdFilter = filter;
    this.crowdGain = gain;
  }

  setCrowdTension(level = 0.2) {
    if (!this.ctx || !this.crowdGain || !this.crowdFilter) return;
    const clamped = Math.max(0, Math.min(1, level));
    const now = this.ctx.currentTime;
    this.crowdGain.gain.setTargetAtTime(0.05 + clamped * 0.14, now, 0.28);
    this.crowdFilter.frequency.setTargetAtTime(480 + clamped * 480, now, 0.28);
  }

  playKick(power = 0.8) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.25, Math.min(1.2, power));

    // Low leather thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 + p * 45, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    oscGain.gain.setValueAtTime(0.55 * p, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.18);

    // Crisp boot snap
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 1.6;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.28 * p, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    noise.start(now);
    noise.stop(now + 0.09);
  }

  playNetSwish() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(850, now + 0.34);
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(now);
    noise.stop(now + 0.4);
  }

  playPostClang() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [392, 740, 1188];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.48);
      gain.gain.setValueAtTime(0.28 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48 - idx * 0.06);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.52);
    });
  }

  playWhistle(style = 'short') {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const duration = style === 'fulltime' ? 0.85 : style === 'foul' ? 0.48 : 0.28;

    const carrier = this.ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(2860, now);

    const trill = this.ctx.createOscillator();
    const trillGain = this.ctx.createGain();
    trill.type = 'sine';
    trill.frequency.value = 34;
    trillGain.gain.value = 115;
    trill.connect(trillGain);
    trillGain.connect(carrier.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
    gain.gain.setValueAtTime(0.14, now + duration - 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    carrier.connect(gain);
    gain.connect(this.master);
    trill.start(now);
    carrier.start(now);
    trill.stop(now + duration + 0.04);
    carrier.stop(now + duration + 0.04);
  }

  playTackle() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.28);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  playCrowdGroan() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(840, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 0.9);
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(now);
    noise.stop(now + 1.1);
  }

  playGoalRoar(isGolaco = false) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = isGolaco ? 2.8 : 2.1;

    // Layer 1: Stadium roar surge
    const roar = this.ctx.createBufferSource();
    roar.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(isGolaco ? 1320 : 1080, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(640, now + dur);
    filter.Q.value = 0.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.linearRampToValueAtTime(isGolaco ? 0.62 : 0.48, now + 0.25);
    gain.gain.setValueAtTime(isGolaco ? 0.5 : 0.38, now + dur * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    roar.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    roar.start(now);
    roar.stop(now + dur + 0.1);

    // Layer 2: Celebratory brassy chord swell
    const chord = isGolaco ? [261.6, 329.6, 392.0, 523.2] : [261.6, 329.6, 392.0];
    chord.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      cGain.gain.setValueAtTime(0.001, now + i * 0.04);
      cGain.gain.linearRampToValueAtTime(isGolaco ? 0.075 : 0.05, now + 0.18 + i * 0.04);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + (isGolaco ? 1.5 : 1.05));
      osc.connect(cGain);
      cGain.connect(this.master);
      osc.start(now + i * 0.04);
      osc.stop(now + 1.6);
    });
  }

  playUiTick(freq = 640) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.025);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playHeartbeat() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [
      { t: 0, f: 56, g: 0.24 },
      { t: 0.18, f: 62, g: 0.18 }
    ].forEach((beat) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(beat.f, now + beat.t);
      osc.frequency.exponentialRampToValueAtTime(34, now + beat.t + 0.13);
      gain.gain.setValueAtTime(0.001, now + beat.t);
      gain.gain.linearRampToValueAtTime(beat.g, now + beat.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + beat.t + 0.14);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + beat.t);
      osc.stop(now + beat.t + 0.16);
    });
  }

  playContractStamp(accepted = true) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Paper thump impact
    const thump = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(accepted ? 140 : 112, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    tGain.gain.setValueAtTime(0.42, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thump.connect(tGain);
    tGain.connect(this.master);
    thump.start(now);
    thump.stop(now + 0.16);

    const chord = accepted ? [392.0, 493.88, 587.33] : [196.0, 185.0];
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.03 + idx * 0.045);
      gain.gain.setValueAtTime(0.001, now + 0.03 + idx * 0.045);
      gain.gain.linearRampToValueAtTime(accepted ? 0.08 : 0.07, now + 0.06 + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (accepted ? 0.56 : 0.34));
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + 0.03 + idx * 0.045);
      osc.stop(now + 0.6);
    });
  }
}
