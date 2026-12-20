// The shared box and the material caches for the few plain boxes the game still draws (a
// skater's board, a towel, the outline of a player behind a wall), and the old placeholder
// models: every vehicle and person built from boxes. The game no longer draws those (vehicles
// are in cars.ts, people in chars.ts, both from src/render/art); makeCar and makeChar are kept
// only because the style lab (src/lab/lab.ts) still stands them beside the new ones, "today's
// version", for comparison. When the lab drops that, they can go.
import * as THREE from 'three';
import { CARS, CAR_COP, CAR_SWAT, CAR_TANK } from '../sim/data/vehicles';
import type { CarDef } from '../sim/data/vehicles';
import { Car, Char, KIND_PLAYER, KIND_PED, KIND_COP } from '../sim/defs';
import { PEOPLE } from '../sim/data/people';

export class Models {
  box = new THREE.BoxGeometry(1, 1, 1);
  private mats = new Map<number, THREE.MeshLambertMaterial>();
  private glow = new Map<number, THREE.MeshBasicMaterial>();
  private xray = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthFunc: THREE.GreaterDepth, depthWrite: false });
  private xrays = new Map<number, THREE.MeshBasicMaterial>();
  constructor(private scene: THREE.Scene) {}

  mat(color: number): THREE.MeshLambertMaterial {
    let m = this.mats.get(color);
    if (!m) { m = new THREE.MeshLambertMaterial({ color }); this.mats.set(color, m); }
    return m;
  }
  glowMat(color: number): THREE.MeshBasicMaterial {
    let m = this.glow.get(color);
    if (!m) { m = new THREE.MeshBasicMaterial({ color }); this.glow.set(color, m); }
    return m;
  }
  xrayMat(color: number): THREE.MeshBasicMaterial {
    let m = this.xrays.get(color);
    if (!m) { m = this.xray.clone(); m.color.setHex(color); this.xrays.set(color, m); }
    return m;
  }
  part(parent: THREE.Object3D, sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, shadow = true): THREE.Mesh {
    const m = new THREE.Mesh(this.box, this.mat(color));
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    parent.add(m);
    return m;
  }


  /**
   * The vehicles that are not an ordinary car shape, each from a handful of boxes so that it
   * can be told from above at a glance: what it carries on its back, on its roof, or instead
   * of a roof. `body` already holds the lower body box (named 'body'), L long and Wd wide.
   */
  makeBody(car: Car, def: CarDef, body: THREE.Group, L: number, Wd: number, Hh: number, base: number) {
    const kind = def.body!, col = car.color, GLASS = 0x1b2733, top = base + Hh * 0.55;
    // Trim that runs the length of something (a stripe, a band, a roof) is made this much longer
    // than it, so the two ends never share a plane: two faces in one plane flicker as the depth
    // test picks one, then the other.
    const TRIM = 0.02;
    const P = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number, shadow = true) => this.part(body, sx, sy, sz, x, y, z, c, shadow);
    const glow = (c: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, name = '') => { const m = new THREE.Mesh(this.box, this.glowMat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); if (name) m.name = name; body.add(m); return m; };
    const wheels = (xs: number[]) => { for (const x of xs) for (const sz of [-1, 1]) P(0.32, 0.28, 0.14, x, 0.14, sz * (Wd / 2 - 0.03), 0x111111, false); };
    const lights = () => { for (const sz of [-1, 1]) { glow(0xfff3c4, 0.05, 0.1, 0.16, L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); glow(0xc0392b, 0.05, 0.1, 0.16, -L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); } };
    const bar = (y: number, x = 0) => { glow(0xff2222, 0.14, 0.09, 0.26, x, y, -0.16, 'sirenR'); glow(0x2255ff, 0.14, 0.09, 0.26, x, y, 0.16, 'sirenB'); };
    /** Somebody at the wheel, for vehicles with no roof: shown when it is being driven. */
    const driver = (x: number, y: number) => {
      const d = new THREE.Group(); d.name = 'driver'; d.visible = false;
      this.part(d, 0.2, 0.3, 0.32, x, y + 0.15, 0, 0x9aa5b1).name = 'shirt';
      this.part(d, 0.2, 0.2, 0.2, x + 0.01, y + 0.4, 0, 0xe8b796);
      body.add(d);
    };
    const main = body.getObjectByName('body') as THREE.Mesh;
    const front = L / 2 - 0.34, rear = -L / 2 + 0.34;
    if (kind !== 'boat') { wheels(L > 2.3 ? [front, rear, rear + 0.4] : [front, rear]); lights(); }
    switch (kind) {
      case 'suv':
        P(L * 0.72, Hh * 0.45, Wd * 0.9, -L * 0.06, top + Hh * 0.225, 0, GLASS).name = 'cab';
        P(L * 0.5, 0.04, Wd * 0.7, -L * 0.08, top + Hh * 0.47, 0, 0x2b2b2b, false); // roof rack
        break;
      case 'convertible':
        P(0.06, Hh * 0.5, Wd * 0.82, L * 0.14, top + Hh * 0.25, 0, GLASS, false);    // windscreen
        P(L * 0.3, 0.1, Wd * 0.7, -L * 0.12, top + 0.02, 0, 0x3a2a1c, false);         // seats
        P(L * 0.16, 0.12, Wd * 0.86, -L * 0.36, top + 0.06, 0, 0x1a1a1a, false);      // folded hood
        driver(-L * 0.04, top - 0.12);
        break;
      case 'lowrider':
        main.scale.y = Hh * 0.42; main.position.y = base + Hh * 0.21 - 0.01; // (its top clear of the wheel tops, not within a hair of them)
        P(L * 0.36, Hh * 0.42, Wd * 0.84, -L * 0.14, base + Hh * 0.6, 0, GLASS).name = 'cab';
        P(L + TRIM, 0.04, Wd + 0.04, 0, base + Hh * 0.2, 0, 0xe8e8e8, false);        // chrome strip
        break;
      case 'limo':
        P(L * 0.74, Hh * 0.44, Wd * 0.86, -L * 0.03, top + Hh * 0.22, 0, GLASS).name = 'cab';
        for (let k = -2; k <= 2; k++) P(0.07, Hh * 0.46, Wd * 0.88 + 0.012, -L * 0.03 + k * L * 0.15, top + Hh * 0.22, 0, col, false); // pillars between the windows
        P(L * 0.74 + TRIM, 0.04, Wd * 0.88, -L * 0.03, top + Hh * 0.46, 0, col, false); // roof
        break;
      case 'boxtruck':
        P(L * 0.24, Hh * 0.42, Wd * 0.9, L * 0.36, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(L * 0.68, Hh * 0.72, Wd, -L * 0.14, top + Hh * 0.36, 0, col);
        (main.material as THREE.Material) = this.mat(0xdfe3e6);
        break;
      case 'tanker':
        P(L * 0.22, Hh * 0.46, Wd * 0.9, L * 0.37, top + Hh * 0.22, 0, GLASS).name = 'cab';
        P(L * 0.68, Hh * 0.5, Wd * 0.92, -L * 0.13, top + Hh * 0.25, 0, col);
        P(L * 0.66, Hh * 0.2, Wd * 0.62, -L * 0.13, top + Hh * 0.6, 0, col);
        P(0.1, 0.1, 0.1, -L * 0.13, top + Hh * 0.75, 0, 0x2b2b2b, false);             // hatch
        P(L * 0.68 + TRIM, 0.05, Wd * 0.94, -L * 0.13, top + Hh * 0.2, 0, 0xcb4335, false); // hazard stripe
        break;
      case 'garbage':
        P(L * 0.22, Hh * 0.5, Wd * 0.9, L * 0.38, top + Hh * 0.25, 0, GLASS).name = 'cab';
        P(L * 0.56, Hh * 0.8, Wd, -L * 0.06, top + Hh * 0.4, 0, col);
        P(L * 0.16, Hh * 0.5, Wd * 0.94, -L * 0.42 - TRIM / 2, top + Hh * 0.2, 0, 0x2b2f33); // the hopper at the back (standing just proud of the tail)
        break;
      case 'schoolbus':
        P(L * 0.8, Hh * 0.5, Wd * 0.9, -L * 0.06, top + Hh * 0.25, 0, GLASS).name = 'cab';
        P(L * 0.82, 0.06, Wd * 0.94, -L * 0.06, top + Hh * 0.52, 0, col, false);       // yellow roof
        P(L + TRIM, 0.05, Wd + 0.04, 0, base + Hh * 0.3, 0, 0x111111, false);         // black stripe
        break;
      case 'icecream':
        P(L * 0.7, Hh * 0.5, Wd * 0.92, -L * 0.1, top + Hh * 0.25, 0, col);
        P(L * 0.2, Hh * 0.4, Wd * 0.86, L * 0.34, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(L * 0.7 + TRIM, 0.07, Wd + 0.04, -L * 0.1, top + Hh * 0.2, 0, 0xf2a7b8, false); // pink band
        P(0.14, 0.2, 0.14, -L * 0.1, top + Hh * 0.6, 0, 0xd9b382);                      // the cone
        P(0.22, 0.16, 0.22, -L * 0.1, top + Hh * 0.6 + 0.18, 0, 0xf2a7b8);              // and the scoop
        break;
      case 'news':
        P(L * 0.72, Hh * 0.5, Wd * 0.92, -L * 0.1, top + Hh * 0.25, 0, col);
        P(L * 0.2, Hh * 0.4, Wd * 0.86, L * 0.34, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(0.05, 0.3, 0.05, -L * 0.15, top + Hh * 0.5 + 0.15, 0, 0x555555, false);       // mast
        { const d = P(0.36, 0.04, 0.36, -L * 0.15, top + Hh * 0.5 + 0.32, 0, 0xe8e8e8); d.rotation.z = 0.5; d.name = 'dish'; }
        break;
      case 'armoured':
        P(L * 0.9, Hh * 0.5, Wd * 0.96, -L * 0.02, top + Hh * 0.25, 0, col);
        P(0.05, Hh * 0.16, Wd * 0.7, L * 0.44, top + Hh * 0.3, 0, GLASS, false);        // a slit of a windscreen
        for (const sz of [-1, 1]) P(L * 0.2, Hh * 0.12, 0.03, L * 0.2, top + Hh * 0.32, sz * (Wd * 0.48 + 0.01), GLASS, false);
        P(L * 0.9, 0.05, Wd + 0.04, -L * 0.02, base + Hh * 0.35, 0, 0x1e5631, false);   // green band
        break;
      case 'ambulance':
        P(L * 0.68, Hh * 0.52, Wd * 0.94, -L * 0.12, top + Hh * 0.26, 0, col);
        P(L * 0.2, Hh * 0.4, Wd * 0.86, L * 0.34, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(L + TRIM, 0.08, Wd + 0.04, 0, base + Hh * 0.38, 0, 0xd22b2b, false);         // red band
        P(0.3, 0.02, 0.1, -L * 0.12, top + Hh * 0.53, 0, 0xd22b2b, false); P(0.1, 0.021, 0.3, -L * 0.12, top + Hh * 0.53, 0, 0xd22b2b, false); // cross on the roof
        bar(top + Hh * 0.5 + 0.02, L * 0.3);
        break;
      case 'fire': {
        P(L * 0.22, Hh * 0.46, Wd * 0.9, L * 0.37, top + Hh * 0.23, 0, GLASS).name = 'cab';
        P(L * 0.66, Hh * 0.4, Wd * 0.96, -L * 0.14, top + Hh * 0.2, 0, col);
        for (const sz of [-1, 1]) P(L * 0.6, 0.04, 0.04, -L * 0.16, top + Hh * 0.46, sz * 0.14, 0xbfc5ca, false); // ladder rails
        for (let k = 0; k < 5; k++) P(0.03, 0.03, 0.3, -L * 0.4 + k * L * 0.12, top + Hh * 0.46, 0, 0xbfc5ca, false);
        P(L + TRIM, 0.06, Wd + 0.04, 0, base + Hh * 0.3, 0, 0xf0c419, false);          // yellow stripe
        bar(top + Hh * 0.48, L * 0.37);
        const t = new THREE.Group(); t.name = 'turret'; t.position.set(L * 0.1, 0, 0); body.add(t);
        this.part(t, 0.2, 0.16, 0.2, 0, top + Hh * 0.5, 0, 0x8a8f94); this.part(t, 0.5, 0.07, 0.07, 0.3, top + Hh * 0.54, 0, 0x8a8f94, false);
        break;
      }
      case 'guntruck': {
        P(L * 0.34, Hh * 0.45, Wd * 0.88, L * 0.12, top + Hh * 0.22, 0, GLASS).name = 'cab';
        for (const sz of [-1, 1]) P(L * 0.4, Hh * 0.2, 0.05, -L * 0.28, top + Hh * 0.1, sz * (Wd / 2 - 0.03), col, false); // bed sides
        const t = new THREE.Group(); t.name = 'turret'; t.position.set(-L * 0.2, 0, 0); body.add(t);
        this.part(t, 0.08, 0.3, 0.08, 0, top + 0.15, 0, 0x2b2b2b, false); this.part(t, 0.5, 0.08, 0.1, 0.22, top + 0.32, 0, 0x111111, false);
        this.part(t, 0.14, 0.12, 0.18, -0.02, top + 0.32, 0, 0x2b2f17, false);
        break;
      }
      case 'tow':
        P(L * 0.3, Hh * 0.5, Wd * 0.9, L * 0.3, top + Hh * 0.25, 0, GLASS).name = 'cab';
        { const b = P(L * 0.5, 0.07, 0.1, -L * 0.3, top + 0.22, 0, 0x2b2b2b, false); b.rotation.z = -0.5; } // the boom
        P(0.1, 0.4, 0.1, -L * 0.14, top + 0.2, 0, 0x2b2b2b, false);
        glow(0xffb020, 0.14, 0.08, 0.3, L * 0.3, top + Hh * 0.52, 0);
        break;
      case 'forklift':
        for (const sz of [-1, 1]) { P(0.05, 0.9, 0.05, L * 0.42, 0.5, sz * 0.16, 0x2b2b2b, false); P(0.5, 0.04, 0.08, L * 0.7, 0.08, sz * 0.16, 0x9aa0a6, false); } // mast and forks
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(0.04, 0.5, 0.04, sx * L * 0.2 - 0.05, top + 0.25, sz * (Wd / 2 - 0.06), 0x2b2b2b, false);
        P(L * 0.5, 0.04, Wd * 0.9, -0.05, top + 0.5, 0, 0x2b2b2b, false);                // cage roof
        P(L * 0.3, 0.2, Wd * 0.9, -L * 0.34, top + 0.08, 0, 0x2b2b2b);                    // counterweight
        driver(-0.05, top - 0.05);
        break;
      case 'golfcart':
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(0.04, 0.5, 0.04, sx * L * 0.28, top + 0.25, sz * (Wd / 2 - 0.05), 0xdddddd, false);
        P(L * 0.8, 0.05, Wd, 0, top + 0.52, 0, 0xf5f1e6);                                  // canopy
        P(L * 0.26, 0.12, Wd * 0.8, -L * 0.12, top + 0.04, 0, 0x3a2a1c, false);            // seat
        driver(-L * 0.06, top - 0.1);
        break;
      case 'boat':
        main.scale.set(L * 0.72, 0.22, Wd); main.position.set(-L * 0.14, 0.16, 0);
        P(L * 0.2, 0.2, Wd * 0.72, L * 0.3, 0.16, 0, col); P(L * 0.12, 0.18, Wd * 0.4, L * 0.44, 0.16, 0, col); // the bow, narrowing
        P(L * 0.7, 0.04, Wd * 0.8, -L * 0.14, 0.28, 0, 0xe8e2d0, false);                   // deck
        P(0.05, 0.16, Wd * 0.7, L * 0.08, 0.36, 0, GLASS, false);                          // windscreen
        P(0.16, 0.24, Wd * 0.5, -L * 0.48, 0.2, 0, 0x2b2b2b);                              // outboard, its top above the deck
        driver(-L * 0.08, 0.24);
        break;
    }
  }

  makeCar(car: Car): THREE.Group {
    const def = CARS[car.type];
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const L = def.len, Wd = def.wid, Hh = def.hgt;
    const base = 0.14;
    this.part(body, L, Hh * 0.55, Wd, 0, base + Hh * 0.275, 0, car.color).name = 'body';
    const boxy = car.type === 6 || car.type === 7 || car.type === 8 || car.type === CAR_SWAT;
    if (def.heli) {
      // fuselage (the body box made above), glass nose, tail boom and fin, skids, and two rotors that turn
      const main = body.getObjectByName('body') as THREE.Mesh;
      main.scale.set(L * 0.46, 0.5, Wd * 0.78); main.position.set(L * 0.1, 0.5, 0);
      this.part(body, L * 0.2, 0.36, Wd * 0.66, L * 0.36, 0.46, 0, 0x1b2733);            // cockpit glass
      this.part(body, L * 0.46, 0.13, 0.15, -L * 0.3, 0.58, 0, car.color);                // tail boom
      this.part(body, 0.14, 0.42, 0.06, -L * 0.5, 0.74, 0, car.color);                    // fin
      this.part(body, 0.3, 0.05, 0.3, -L * 0.48, 0.58, 0, car.color, false);              // tailplane
      for (const sz of [-1, 1]) {
        this.part(body, L * 0.5, 0.05, 0.06, L * 0.1, 0.03, sz * Wd * 0.42, 0x1a1a1a);    // skids
        for (const sx of [-1, 1]) this.part(body, 0.05, 0.24, 0.05, L * 0.1 + sx * L * 0.15, 0.15, sz * Wd * 0.4, 0x1a1a1a, false);
      }
      this.part(body, 0.12, 0.14, 0.12, L * 0.1, 0.8, 0, 0x2b2b2b, false);                // mast
      const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.set(L * 0.1, 0.9, 0);
      this.part(rotor, 2.86, 0.03, 0.16, 0, 0, 0, 0x15181c); this.part(rotor, 0.16, 0.03, 2.86, 0, 0, 0, 0x15181c);
      body.add(rotor);
      const tail = new THREE.Group(); tail.name = 'trotor'; tail.position.set(-L * 0.5, 0.74, 0.07);
      this.part(tail, 0.5, 0.06, 0.02, 0, 0, 0, 0x15181c, false); this.part(tail, 0.06, 0.5, 0.02, 0, 0, 0, 0x15181c, false);
      body.add(tail);
      const gun = this.part(body, 0.4, 0.07, 0.07, L * 0.42, 0.26, 0, 0x111111, false); gun.name = 'nosegun';
      // where it would come down: a ring on the ground straight below, drawn only in flight
      const mark = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0c10, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      mark.name = 'landmark'; mark.visible = false; g.add(mark);
    } else if (def.bike) {
      // two wheels, a frame and bars; the body box made above is the tank (motorbike) or top tube (bicycle)
      const moto = def.bike === 1;
      const main = body.getObjectByName('body') as THREE.Mesh;
      main.scale.set(L * (moto ? 0.5 : 0.62), moto ? 0.2 : 0.05, moto ? 0.2 : 0.05);
      main.position.set(moto ? 0.02 : 0, moto ? 0.36 : 0.34, 0);
      const wr = moto ? 0.3 : 0.28, ww = moto ? 0.12 : 0.05;
      for (const sx of [-1, 1]) this.part(body, wr, wr, ww, sx * (L / 2 - wr / 2), wr / 2, 0, 0x111111);
      this.part(body, 0.06, 0.3, 0.06, L * 0.3, 0.38, 0, 0x2b2b2b, false);               // fork
      this.part(body, 0.06, 0.05, moto ? 0.5 : 0.42, L * 0.3, 0.55, 0, 0x2b2b2b, false); // handlebar
      this.part(body, moto ? 0.36 : 0.16, 0.07, moto ? 0.22 : 0.1, -L * 0.14, moto ? 0.47 : 0.46, 0, moto ? 0x1a1a1a : 0x3a2a1c, false); // seat
      if (moto) {
        this.part(body, L * 0.4, 0.16, 0.16, -0.02, 0.2, 0, 0x3a3f45, false); // engine
        const hl = new THREE.Mesh(this.box, this.glowMat(0xfff3c4)); hl.scale.set(0.05, 0.09, 0.12); hl.position.set(L * 0.36, 0.5, 0); body.add(hl);
        const tl = new THREE.Mesh(this.box, this.glowMat(0xc0392b)); tl.scale.set(0.05, 0.06, 0.1); tl.position.set(-L * 0.42, 0.42, 0); body.add(tl);
      } else this.part(body, 0.05, 0.22, 0.05, -L * 0.14, 0.36, 0, car.color, false); // seat post
      // the rider, shown whenever somebody is on it
      const rider = new THREE.Group(); rider.name = 'rider'; rider.visible = false;
      const sy = moto ? 0.5 : 0.5;
      this.part(rider, 0.26, 0.12, 0.3, -L * 0.06, sy + 0.02, 0, 0x2a2f38);                 // legs, astride
      this.part(rider, 0.2, 0.3, 0.32, -L * 0.12, sy + 0.22, 0, 0x9aa5b1).name = 'shirt';   // torso
      this.part(rider, 0.2, 0.2, 0.2, -L * 0.1, sy + 0.47, 0, moto ? 0x1c1c1c : 0xe8b796);  // helmet or head
      this.part(rider, 0.3, 0.06, 0.4, L * 0.1, sy + 0.24, 0, 0x9aa5b1, false).name = 'arms';
      rider.rotation.z = -0.18; // leaning forward over the bars
      body.add(rider);
    } else if (def.body) {
      this.makeBody(car, def, body, L, Wd, Hh, base);
    } else if (car.type === CAR_TANK) {
      // turret and gun sit in their own group so they can swing round independently of the hull
      const turret = new THREE.Group(); turret.name = 'turret'; turret.position.x = -0.05; body.add(turret);
      this.part(turret, L * 0.5, 0.3, Wd * 0.62, 0, base + Hh * 0.55 + 0.15, 0, 0x3d4420);
      this.part(turret, L * 0.6, 0.1, 0.1, L * 0.45 + 0.05, base + Hh * 0.55 + 0.17, 0, 0x2b2f17);
      // tracks stop short of the hull's ends so their end faces do not share a plane with it
      this.part(body, L * 0.95, 0.22, 0.2, 0, 0.11, Wd / 2 - 0.08, 0x1a1a1a);
      this.part(body, L * 0.95, 0.22, 0.2, 0, 0.11, -Wd / 2 + 0.08, 0x1a1a1a);
    } else {
      const cabL = boxy ? L * 0.72 : L * 0.5, cabX = boxy ? -L * 0.1 : -L * 0.06;
      this.part(body, cabL, Hh * 0.45, Wd * 0.86, cabX, base + Hh * 0.55 + Hh * 0.225, 0, car.type === 5 ? car.color : 0x1b2733).name = 'cab';
      // the windscreen block sits lower and narrower than the cab it overlaps, so no two faces share a plane
      if (car.type === 5) this.part(body, L * 0.3, Hh * 0.39, Wd * 0.8, L * 0.12, base + Hh * 0.55 + Hh * 0.195, 0, 0x1b2733);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.part(body, 0.32, 0.28, 0.14, sx * (L / 2 - 0.3), 0.14, sz * (Wd / 2 - 0.03), 0x111111, false);
      // head and tail lights
      for (const sz of [-1, 1]) {
        const hl = new THREE.Mesh(this.box, this.glowMat(0xfff3c4)); hl.scale.set(0.05, 0.1, 0.16); hl.position.set(L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); body.add(hl);
        const tl = new THREE.Mesh(this.box, this.glowMat(0xc0392b)); tl.scale.set(0.05, 0.1, 0.16); tl.position.set(-L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); body.add(tl);
      }
      if (car.type === CAR_COP || car.type === CAR_SWAT) {
        // the white band stands clearly proud of the body sides and top (a hair's breadth would shimmer)
        this.part(body, L * 0.36, Hh * 0.26, Wd + 0.04, 0, base + Hh * 0.47, 0, 0xf2f2f2, false);
        const r = new THREE.Mesh(this.box, this.glowMat(0xff2222)); r.scale.set(0.14, 0.09, 0.26); r.position.set(-L * 0.06, base + Hh + 0.05, -0.16); r.name = 'sirenR'; body.add(r);
        const b = new THREE.Mesh(this.box, this.glowMat(0x2255ff)); b.scale.set(0.14, 0.09, 0.26); b.position.set(-L * 0.06, base + Hh + 0.05, 0.16); b.name = 'sirenB'; body.add(b);
      }
      if (car.type === 2) { const s = new THREE.Mesh(this.box, this.glowMat(0xffffff)); s.scale.set(0.2, 0.1, 0.36); s.position.set(-L * 0.06, base + Hh + 0.05, 0); body.add(s); }
    }
    if (car.type !== CAR_TANK && !def.bike && !def.heli) {
      // a door that swings out when somebody gets in or out: hinged at its front edge, hidden while shut
      const dl = L * 0.24;
      const hinge = new THREE.Group(); hinge.name = 'door'; hinge.visible = false;
      hinge.position.set(L * 0.05 + dl / 2, base + Hh * 0.42, 0);
      this.part(hinge, dl, Hh * 0.62, 0.05, -dl / 2, 0, 0, car.color, false);
      body.add(hinge);
    }
    g.userData.body = body;
    this.scene.add(g);
    return g;
  }

  makeChar(c: Char): THREE.Group {
    const g = new THREE.Group();
    const skin = c.ai && c.ai.skin ? c.ai.skin : 0xe8b796;
    const shirt = c.color;
    // somebody from the city is dressed as the kind of person they are: see PEOPLE
    const who = c.kind === KIND_PED && c.ai && c.ai.role != null ? PEOPLE[c.ai.role] : null;
    const legs = c.kind === KIND_COP ? 0x141a24 : c.kind === KIND_PLAYER ? 0x22252b : who ? who.legs : 0x39424e;
    const inner = new THREE.Group();
    g.add(inner);
    const l1 = this.part(inner, 0.14, 0.26, 0.11, 0, 0.13, -0.075, legs);
    const l2 = this.part(inner, 0.14, 0.26, 0.11, 0, 0.13, 0.075, legs);
    this.part(inner, 0.2, 0.3, 0.34, 0, 0.41, 0, shirt);
    this.part(inner, 0.2, 0.2, 0.2, 0.01, 0.66, 0, skin);
    if (c.kind === KIND_COP) this.part(inner, 0.24, 0.06, 0.24, 0.01, 0.78, 0, c.swat ? 0x0d0f12 : 0x16306e);
    if (c.kind !== KIND_PED || (who && who.armed)) { const gun = this.part(inner, 0.3, 0.07, 0.07, 0.22, 0.45, 0.17, 0x111111, false); gun.name = 'gun'; gun.visible = c.kind !== KIND_PED; }
    if (who) {
      const hc = who.hatCol;
      switch (who.hat) {
        case 'cap': this.part(inner, 0.22, 0.05, 0.22, 0.01, 0.785, 0, hc); this.part(inner, 0.1, 0.02, 0.2, 0.15, 0.765, 0, hc, false); break;
        case 'hard': this.part(inner, 0.24, 0.08, 0.24, 0.01, 0.8, 0, hc); this.part(inner, 0.3, 0.02, 0.26, 0.02, 0.765, 0, hc, false); break;
        case 'sun': this.part(inner, 0.38, 0.02, 0.38, 0.01, 0.77, 0, hc); this.part(inner, 0.2, 0.06, 0.2, 0.01, 0.81, 0, hc, false); break;
        case 'helmet': this.part(inner, 0.23, 0.12, 0.23, 0.005, 0.76, 0, hc); break;
        case 'officer': this.part(inner, 0.24, 0.06, 0.24, 0.01, 0.78, 0, hc); this.part(inner, 0.08, 0.02, 0.2, 0.15, 0.76, 0, 0x111111, false); break;
        case 'band': this.part(inner, 0.215, 0.045, 0.215, 0.01, 0.71, 0, hc, false); break;
      }
      switch (who.item) {
        case 'case': this.part(inner, 0.18, 0.13, 0.05, 0.02, 0.21, 0.215, 0x4a3524, false); break;
        case 'pack': this.part(inner, 0.1, 0.24, 0.26, -0.15, 0.43, 0, 0x2f3640); break;
        case 'camera': this.part(inner, 0.08, 0.08, 0.11, 0.14, 0.45, 0, 0x151515, false); break;
        case 'tools': this.part(inner, 0.2, 0.1, 0.09, 0.02, 0.2, 0.215, 0xc0392b, false); break;
        case 'board': this.part(inner, 0.2, 0.2, 0.06, 0, 0.36, 0.215, 0xffd166, false); break;
        case 'bag': this.part(inner, 0.13, 0.16, 0.07, 0.02, 0.22, 0.215, who.name === 'Paramedic' ? 0xd22b2b : 0xf5f1e6, false); break;
        case 'clip': this.part(inner, 0.02, 0.15, 0.11, 0.12, 0.44, 0.07, 0xf5f1e6, false); break;
      }
      // a few have something more that says who they are
      if (who.name === 'Skater') this.part(g, 0.42, 0.03, 0.13, 0, 0.02, 0, 0x8e5a2b, false);
      if (who.name === 'Priest') this.part(inner, 0.23, 0.035, 0.12, 0.005, 0.555, 0, 0xf5f1e6, false);
      if (who.name === 'Firefighter' || who.name === 'Paramedic') this.part(inner, 0.21, 0.04, 0.35, 0, 0.36, 0, 0xdfe6e9, false);
      if (who.name === 'Doctor') this.part(inner, 0.21, 0.12, 0.35, 0, 0.23, 0, 0xf5f1e6, false);
      if (who.name === 'Lifeguard') this.part(inner, 0.21, 0.1, 0.35, 0, 0.3, 0, 0xd22b2b, false);
      if (who.name === 'Security guard') this.part(inner, 0.02, 0.07, 0.07, 0.105, 0.48, 0.1, 0xf1c40f, false);
      if (c.ai.towel) { const tw = this.part(g, 1.0, 0.02, 0.52, 0.1, 0.012, 0, [0, 0xff6b6b, 0x4ecdc4, 0xffd166, 0xf5f1e6][c.ai.towel], false); tw.name = 'towel'; }
    }
    if (c.kind === KIND_PLAYER) {
      // coloured disc under each player so they stand out from the crowd
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      ring.position.y = 0.03; ring.name = 'ring';
      g.add(ring);
      // A silhouette that draws only where a wall is in the way. It is shown for the local player
      // alone, and only once the camera's own test says their body has been hidden for a moment
      // (see hideT): not for enemies, who may hide, and not for a foot that is merely near a wall.
      const sil = new THREE.Mesh(this.box, this.xrayMat(c.color));
      // kept inside the character's collision radius so it never pokes into a wall they are hugging;
      // lifted a little so its base does not share the ground plane
      sil.scale.set(0.3, 0.8, 0.38); sil.position.y = 0.42; sil.renderOrder = 20; sil.name = 'sil';
      g.add(sil);
    }
    g.userData = { inner, l1, l2 };
    this.scene.add(g);
    return g;
  }

}
