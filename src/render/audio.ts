// Tiny synthesised sound effects (no audio files): noise bursts and oscillators.
import type { Ev } from '../sim/defs';
import { Wp } from '../sim/data/weapons';

/**
 * How a car's engine sounds. It is a loop of soft thumps, one for each time a cylinder fires, no two quite alike,
 * played slower or faster: that is what makes it an engine and not a note. Under it is the rumble of the road.
 */
const ENGINE = {
  /** Thumps a second at rest, and flat out at the top of a gear. */
  idle: 24, top: 78,
  /** The share of top speed at which each gear runs out. */
  gears: [0.36, 0.7, 1.12],
  /** How unlike each other the thumps are, and how much breath is in them. */
  rough: 0.28, breath: 0.5,
  /** Where the muffler cuts off (Hz): at rest, and what speed and pulling away add to it. */
  dull: 270, bright: 130, pull: 190,
  /** Loudness: at a steady speed, and what pulling away adds to it. */
  vol: 0.12, effort: 0.08,
  /** Loudness of the road at full speed. */
  road: 0.1,
};
/** Thumps a second in the loop as it is recorded. */
const ENGINE_RATE = 40;

export class Sound {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private eng: { loop: AudioBufferSourceNode; muffler: BiquadFilterNode; gain: GainNode; road: GainNode } | null = null;
  /** The engine as it is heard, which follows the car a little late: speed (0 to 1), gear, when it last changed gear, and when it was last asked. */
  private heard = { speed: 0, gear: 0, shift: 0, at: 0, on: false };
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
      this.eng = this.makeEngine(ctx);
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

  private makeEngine(ctx: AudioContext) {
    // the loop: 48 turns of a four-cylinder engine
    const rate = 22050, gap = rate / ENGINE_RATE, n = Math.round(gap * 4 * 48);
    const thumps = ctx.createBuffer(1, n, rate), d = thumps.getChannelData(0);
    const cylinder = [1, 0.86, 0.95, 0.8];
    for (let k = 0; k < 4 * 48; k++) {
      const loud = cylinder[k % 4] * (1 + (Math.random() * 2 - 1) * ENGINE.rough);
      const from = Math.round((k + (Math.random() - 0.5) * ENGINE.rough * 0.3) * gap), rise = gap * 0.11;
      let air = 0;
      for (let i = 0; i < gap * 1.4; i++) {
        const shape = (i / rise) * Math.exp(1 - i / rise);
        air += (Math.random() * 2 - 1 - air) * 0.12;
        d[(from + i + n) % n] += loud * shape * (1 + air * 4 * ENGINE.breath);
      }
    }
    let mean = 0; for (let i = 0; i < n; i++) mean += d[i] / n;
    for (let i = 0; i < n; i++) d[i] -= mean;
    const loop = ctx.createBufferSource(); loop.buffer = thumps; loop.loop = true;
    const muffler = ctx.createBiquadFilter(); muffler.type = 'lowpass'; muffler.frequency.value = ENGINE.dull; muffler.Q.value = 0.5;
    const gain = ctx.createGain(); gain.gain.value = 0;
    loop.connect(muffler).connect(gain).connect(this.master);
    const tyres = ctx.createBufferSource(); tyres.buffer = this.noise; tyres.loop = true; tyres.playbackRate.value = 0.35;
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260; low.Q.value = 0.3;
    const road = ctx.createGain(); road.gain.value = 0;
    tyres.connect(low).connect(road).connect(this.master);
    loop.start(); tyres.start();
    return { loop, muffler, gain, road };
  }
  /** The engine of the car being driven. ratio: its speed as a share of its top speed. */
  engine(on: boolean, ratio: number) {
    if (!this.ctx || !this.eng) return;
    const t = this.ctx.currentTime, h = this.heard, e = this.eng, E = ENGINE;
    const r = Math.min(1.1, Math.max(0, ratio)), dt = Math.min(0.1, t - h.at);
    h.at = t;
    if (!on) {
      if (h.on) { e.gain.gain.setTargetAtTime(0, t, 0.12); e.road.gain.setTargetAtTime(0, t, 0.12); }
      h.on = false;
      return;
    }
    if (!h.on) { h.on = true; h.speed = r; h.gear = 0; while (r > E.gears[h.gear]) h.gear++; }
    // cars here reach full speed in about a second: the ear is given longer, or the gears would rattle past
    const pull = Math.min(1, Math.max(0, (r - h.speed) * 2.5));
    h.speed += (r - h.speed) * (1 - Math.exp(-dt / (r > h.speed ? 0.6 : 0.35)));
    if (t - h.shift > 0.4) {
      if (h.gear < E.gears.length - 1 && h.speed > E.gears[h.gear]) { h.gear++; h.shift = t; }
      else if (h.gear > 0 && h.speed < E.gears[h.gear - 1] - 0.08) { h.gear--; h.shift = t; }
    }
    const turning = Math.min(1, h.speed / E.gears[h.gear]), clutch = t - h.shift < 0.14 ? 0.55 : 1;
    e.loop.playbackRate.setTargetAtTime((E.idle + (E.top - E.idle) * turning) / ENGINE_RATE, t, 0.09);
    e.muffler.frequency.setTargetAtTime(E.dull + E.bright * h.speed + E.pull * pull, t, 0.1);
    e.gain.gain.setTargetAtTime((E.vol + E.effort * pull) * clutch, t, 0.07);
    e.road.gain.setTargetAtTime(E.road * h.speed * h.speed, t, 0.15);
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
