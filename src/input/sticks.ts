// Controls that are not a keyboard and mouse: a gamepad, and thumbs on a touch screen. Both
// come down to the same thing (two sticks and some buttons), so both fill one record that
// main.ts turns into the game's Input beside the keyboard's.

export interface Sticks {
  /** Left stick: x right, y down, each -1..1. */
  lx: number; ly: number;
  /** Right stick, the same way. Pushed far enough, it is where the player aims. */
  rx: number; ry: number;
  fire: boolean; sprint: boolean; jump: boolean; roll: boolean; enter: boolean; special: boolean; horn: boolean;
  next: boolean; prev: boolean; reload: boolean;
  /** Fire while driving (the trigger is the accelerator then). */
  carFire: boolean;
  /** Pedals, 0..1 each. */
  gas: number; brake: number;
  /** Start and Back on a pad. */
  pause: boolean; map: boolean;
}
export const noSticks = (): Sticks => ({ lx: 0, ly: 0, rx: 0, ry: 0, fire: false, sprint: false, jump: false, roll: false, enter: false, special: false, horn: false, next: false, prev: false, reload: false, carFire: false, gas: 0, brake: 0, pause: false, map: false });

// ---------------------------------------------------------------- gamepad
const DEAD = 0.18;
const dz = (v: number) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

/** The first connected pad with the standard layout, read into `out`. False if there is none, or nothing on it is being touched. */
export function readPad(out: Sticks): boolean {
  const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
  let p: Gamepad | null = null;
  for (const g of pads) if (g && g.connected && g.buttons.length >= 10) { p = g; break; }
  if (!p) return false;
  const b = (i: number) => !!p!.buttons[i] && p!.buttons[i].pressed, v = (i: number) => (p!.buttons[i] ? p!.buttons[i].value : 0);
  out.lx = dz(p.axes[0] ?? 0); out.ly = dz(p.axes[1] ?? 0); out.rx = dz(p.axes[2] ?? 0); out.ry = dz(p.axes[3] ?? 0);
  // A jump (handbrake when driving), B roll (mine or oil when driving), X in and out, Y next weapon, the bumpers through the weapons,
  // right trigger fire and the accelerator, left trigger sprint and the brake, click the left stick for the horn
  out.jump = b(0); out.roll = b(1); out.special = b(1); out.enter = b(2); out.next = b(3) || b(5); out.prev = b(4);
  out.gas = v(7); out.brake = v(6); out.fire = v(7) > 0.3; out.sprint = v(6) > 0.3 || b(10); out.horn = b(10);
  out.carFire = b(5); out.reload = b(11);
  out.pause = b(9); out.map = b(8);
  let any = out.lx !== 0 || out.ly !== 0 || out.rx !== 0 || out.ry !== 0 || out.gas > 0.05 || out.brake > 0.05;
  for (let i = 0; i < p.buttons.length && !any; i++) if (p.buttons[i].pressed) any = true;
  return any;
}

/** A knock felt in the hands. strength 0..1. */
export function rumble(strength: number, ms = 140) {
  const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of pads) {
    const act = g && (g as Gamepad & { vibrationActuator?: { playEffect(kind: string, o: object): Promise<unknown> } }).vibrationActuator;
    if (act) void act.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.6) }).catch(() => {});
  }
}

// ---------------------------------------------------------------- touch
// The left thumb gets a stick wherever it lands on the left of the screen; the right thumb an
// aiming stick on the right, which fires for as long as the thumb is down (a tap is a shot the
// way the player faces; a drag turns them to shoot that way). Buttons sit above the
// right thumb. Driving, the left stick steers and two pedals take the place of the aim stick.
export class TouchPad {
  s = noSticks();
  /** Set from outside: whether the player is driving (the layout changes) and whether a vehicle is within reach (the in/out button shows). */
  driving = false; canEnter = false;
  /** True once a finger has touched the screen: from then on the game takes its controls from here. */
  used = false;
  private root: HTMLElement;
  private left = { id: -1, ox: 0, oy: 0, base: null as unknown as HTMLElement, nub: null as unknown as HTMLElement };
  private right = { id: -1, ox: 0, oy: 0, base: null as unknown as HTMLElement, nub: null as unknown as HTMLElement };
  private btn: Record<string, HTMLElement> = {};
  private held = new Map<number, string>();
  private R = 56;

  constructor(parent: HTMLElement, private onTap: (what: 'pause' | 'map') => void) {
    const root = this.root = document.createElement('div');
    root.id = 'touch';
    parent.appendChild(root);
    const mkStick = (st: typeof this.left) => {
      st.base = document.createElement('div'); st.base.className = 'tstick'; st.nub = document.createElement('i'); st.base.appendChild(st.nub); root.appendChild(st.base);
    };
    mkStick(this.left); mkStick(this.right);
    const mk = (key: string, label: string) => { const b = document.createElement('div'); b.className = 'tbtn t-' + key; b.textContent = label; b.dataset.k = key; root.appendChild(b); this.btn[key] = b; };
    mk('jump', 'JUMP'); mk('roll', 'ROLL'); mk('enter', 'CAR'); mk('next', 'GUN'); mk('gas', 'GO'); mk('brake', 'STOP'); mk('special', 'DROP'); mk('carFire', 'FIRE'); mk('pause', 'II');
    root.addEventListener('pointerdown', e => this.down(e));
    root.addEventListener('pointermove', e => this.move(e));
    const up = (e: PointerEvent) => this.up(e);
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('contextmenu', e => e.preventDefault());
    // a phone or tablet: the HUD makes room for the thumbs from the start (a laptop with a touch screen, once it is touched)
    if (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touching');
    this.layout();
  }

  show(v: boolean) { this.root.style.display = v ? '' : 'none'; if (!v) this.release(); }
  private release() { this.left.id = this.right.id = -1; this.held.clear(); this.s = noSticks(); this.left.base.style.display = this.right.base.style.display = 'none'; for (const k in this.btn) this.btn[k].classList.remove('on'); }

  /** Called every frame: which buttons belong on screen just now. */
  layout() {
    const d = this.driving;
    const vis = (k: string, on: boolean) => { this.btn[k].style.display = on ? '' : 'none'; };
    vis('jump', true); vis('roll', !d); vis('next', true); vis('enter', d || this.canEnter); vis('gas', d); vis('brake', d); vis('special', d); vis('carFire', d);
    this.root.classList.toggle('drive', d);
    this.btn.jump.textContent = d ? 'BRAKE' : 'JUMP';
    this.btn.enter.textContent = d ? 'OUT' : 'CAR';
  }

  private down(e: PointerEvent) {
    if (!this.used) document.body.classList.add('touching');
    this.used = true;
    e.preventDefault();
    const t = e.target as HTMLElement, k = t.dataset ? t.dataset.k : undefined;
    // the whole map, if it is open, closes at a touch; the small one in the corner opens it
    const fm = document.getElementById('fullmap'), mini = document.getElementById('mini');
    if (fm && fm.style.display !== 'none') { this.onTap('map'); return; }
    if (!k && mini) { const b = mini.getBoundingClientRect(); if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) { this.onTap('map'); return; } }
    try { this.root.setPointerCapture(e.pointerId); } catch { /* not a pointer the browser will follow: its moves still arrive while it stays on the screen */ }
    if (k) {
      if (k === 'pause' || k === 'map') { this.onTap(k); return; }
      this.held.set(e.pointerId, k); t.classList.add('on'); this.buttons();
      return;
    }
    const leftSide = e.clientX < window.innerWidth * 0.45;
    const st = leftSide ? this.left : this.right;
    if (st.id >= 0 || (!leftSide && this.driving)) return;
    st.id = e.pointerId; st.ox = e.clientX; st.oy = e.clientY;
    st.base.style.display = 'block'; st.base.style.left = e.clientX + 'px'; st.base.style.top = e.clientY + 'px'; st.nub.style.transform = '';
    if (st === this.right) this.s.fire = true;
  }
  private move(e: PointerEvent) {
    const st = e.pointerId === this.left.id ? this.left : e.pointerId === this.right.id ? this.right : null;
    if (!st) return;
    let dx = (e.clientX - st.ox) / this.R, dy = (e.clientY - st.oy) / this.R;
    const d = Math.hypot(dx, dy);
    if (d > 1) { dx /= d; dy /= d; }
    st.nub.style.transform = `translate(${dx * this.R}px, ${dy * this.R}px)`;
    if (st === this.left) { this.s.lx = dx; this.s.ly = dy; this.s.sprint = d > 0.95; }
    else { this.s.rx = dx; this.s.ry = dy; }
  }
  private up(e: PointerEvent) {
    const k = this.held.get(e.pointerId);
    if (k) { this.held.delete(e.pointerId); if (![...this.held.values()].includes(k)) this.btn[k].classList.remove('on'); this.buttons(); return; }
    const st = e.pointerId === this.left.id ? this.left : e.pointerId === this.right.id ? this.right : null;
    if (!st) return;
    st.id = -1; st.base.style.display = 'none';
    if (st === this.left) { this.s.lx = 0; this.s.ly = 0; this.s.sprint = false; } else { this.s.rx = 0; this.s.ry = 0; this.s.fire = false; }
  }
  private buttons() {
    const on = (k: string) => [...this.held.values()].includes(k);
    const s = this.s;
    s.jump = on('jump'); s.roll = on('roll'); s.enter = on('enter'); s.next = on('next'); s.special = on('special');
    s.gas = on('gas') ? 1 : 0; s.brake = on('brake') ? 1 : 0; s.carFire = on('carFire');
  }
}
