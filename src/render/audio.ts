// Tiny synthesised sound effects (no audio files): noise bursts and oscillators.
import type { Ev } from '../sim/defs';
import { Wp } from '../sim/data/weapons';

export class Sound {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private engOsc: OscillatorNode | null = null;
  private engGain: GainNode | null = null;
  private sirOsc: OscillatorNode | null = null;
  private sirGain: GainNode | null = null;
  muted = false;

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const ctx = new AudioContext();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(ctx.destination);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.engOsc = ctx.createOscillator(); this.engOsc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
      this.engOsc.connect(lp).connect(this.engGain).connect(this.master);
      this.engOsc.start();
      this.sirOsc = ctx.createOscillator(); this.sirOsc.type = 'square';
      this.sirGain = ctx.createGain(); this.sirGain.gain.value = 0;
      const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1400;
      this.sirOsc.connect(lp2).connect(this.sirGain).connect(this.master);
      this.sirOsc.start();
    } catch { this.ctx = null; }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.value = m ? 0 : 0.5;
  }

  private burst(vol: number, dur: number, freq: number, q = 0.7, type: BiquadFilterType = 'lowpass') {
    const ctx = this.ctx;
    if (!ctx || vol <= 0.01) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loopStart = Math.random() * 0.5;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  }
  private tone(vol: number, dur: number, f0: number, f1: number, type: OscillatorType = 'square') {
    const ctx = this.ctx;
    if (!ctx || vol <= 0.01) return;
    const o = ctx.createOscillator(); o.type = type;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  handle(events: Ev[], lx: number, ly: number, me: number) {
    if (!this.ctx) return;
    for (const e of events) {
      if (!('x' in e)) {
        if (e.t === 'msg' && (e.player === me || e.player < 0)) this.tone(0.2, 0.25, 660, 990, 'triangle');
        continue;
      }
      const d = Math.hypot(e.x - lx, e.y - ly);
      const v = Math.pow(Math.max(0, 1 - d / 24), 2);
      if (v <= 0.01) continue;
      switch (e.t) {
        case 'shot':
          if (e.wp === Wp.Pistol) this.burst(v * 0.55, 0.11, 1900, 1.2, 'bandpass');
          else if (e.wp === Wp.SMG) this.burst(v * 0.4, 0.07, 2400, 1.5, 'bandpass');
          else if (e.wp === Wp.Shotgun) this.burst(v * 0.9, 0.22, 900);
          else if (e.wp === Wp.Rocket) { this.burst(v * 0.6, 0.45, 600); this.tone(v * 0.2, 0.4, 300, 90, 'sawtooth'); }
          else if (e.wp === Wp.Flame) this.burst(v * 0.3, 0.16, 700);
          else if (e.wp === Wp.Electro) this.tone(v * 0.18, 0.12, 90 + Math.random() * 60, 1400, 'sawtooth');
          else this.burst(v * 0.3, 0.1, 500);
          break;
        case 'boom': this.burst(v * (e.r > 1.5 ? 1.4 : 0.6), e.r > 1.5 ? 0.9 : 0.4, 320); if (e.r > 1.5) this.tone(v * 0.5, 0.5, 110, 30, 'sine'); break;
        case 'crash': this.burst(v * Math.min(0.8, e.v * 0.1), 0.16, 1200, 0.8, 'bandpass'); break;
        case 'hit': if (e.kind === 1 && e.by === me) this.tone(0.16, 0.05, 1500, 1100, 'square'); else this.burst(v * 0.15, 0.04, 3200, 2, 'bandpass'); break;
        case 'splash': this.burst(v * 0.6, 0.5, 1500, 0.5, 'bandpass'); break;
        case 'blood': this.tone(v * 0.25, 0.18, 300, 110, 'sawtooth'); break;
        case 'pickup': if (e.player === me) { this.tone(0.22, 0.09, 700, 1100, 'triangle'); setTimeout(() => this.tone(0.22, 0.12, 1000, 1500, 'triangle'), 70); } break;
        case 'horn': this.tone(v * 0.3, 0.3, 392, 380, 'square'); break;
        case 'door': this.burst(v * 0.3, 0.06, 500); break;
        case 'break': this.burst(v * 0.5, 0.18, 4200, 1.5, 'bandpass'); break;
        case 'prop': if (e.st === 1) this.burst(v * 0.5, 0.12, 900, 0.9, 'bandpass'); break;
      }
    }
  }

  engine(on: boolean, ratio: number) {
    if (!this.ctx || !this.engOsc || !this.engGain) return;
    const t = this.ctx.currentTime;
    this.engGain.gain.setTargetAtTime(on ? 0.07 + ratio * 0.06 : 0, t, 0.08);
    this.engOsc.frequency.setTargetAtTime(55 + ratio * 150, t, 0.06);
  }
  private rotOsc: OscillatorNode | null = null; private rotGain: GainNode | null = null; private rotLfo: OscillatorNode | null = null;
  /** The beat of a helicopter's blades: a low drone chopped a dozen times a second, louder and quicker as the rotor winds up. */
  rotor(level: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.rotOsc) {
      if (level <= 0) return;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 62;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      const chop = ctx.createGain(); chop.gain.value = 0.5;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 4;
      const depth = ctx.createGain(); depth.gain.value = 0.5;
      lfo.connect(depth).connect(chop.gain);
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(lp).connect(chop).connect(g).connect(this.master);
      o.start(); lfo.start();
      this.rotOsc = o; this.rotGain = g; this.rotLfo = lfo;
    }
    const t = ctx.currentTime;
    this.rotGain!.gain.setTargetAtTime(level > 0 ? 0.05 + level * 0.11 : 0, t, 0.1);
    this.rotLfo!.frequency.setTargetAtTime(3 + level * 10, t, 0.1);
    this.rotOsc!.frequency.setTargetAtTime(48 + level * 26, t, 0.1);
  }
  siren(vol: number, time: number) {
    if (!this.ctx || !this.sirOsc || !this.sirGain) return;
    const t = this.ctx.currentTime;
    this.sirGain.gain.setTargetAtTime(vol * 0.07, t, 0.1);
    this.sirOsc.frequency.setTargetAtTime(Math.floor(time * 1.6) % 2 ? 660 : 880, t, 0.03);
  }
}
