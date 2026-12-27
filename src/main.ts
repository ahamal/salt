// Entry point: menus, input, the fixed-step loop, and wiring sim -> renderer/HUD/sound.
import { decodeMap, LoadedMap } from './map/format';
import { Sim } from './sim/sim';
import { DT, MatchCfg, Mode, defaultCfg, Char } from './sim/defs';
import { CARS, CAR_TANK } from './sim/data/vehicles';
import { Wp } from './sim/data/weapons';
import { Renderer } from './render/renderer';
import { Mat } from './sim/world';
import { MODES, MODE_IDS } from './sim/data/modes';
import { minimapCanvas } from './render/worldmesh';
import { Hud } from './render/hud';
import { Sound } from './render/audio';
import { NetClient } from './net/client';
import { wsConn } from './net/transport';
import type { Conn } from './net/transport';
import { hostMatch, joinPeer, Hosted } from './net/p2p';
import { emptyInput, TEAMS, CALLS } from './sim/defs';
import { Sticks, noSticks, readPad, rumble, TouchPad } from './input/sticks';
import { FLAVORS, flavorOf, flavorUrl } from './flavor';

type State = 'menu' | 'play' | 'paused' | 'end';
interface Settings { mode: Mode; bots: number; difficulty: number; cops: number; length: number; scheme: Scheme; name: string; muted: boolean;
  /** Feel settings: mouse sensitivity, camera turn speed, lean and distance multipliers, steering aid, screen shake. */
  sens: number; camTurn: number; camLean: number; camDist: number; assist: boolean; shake: number; autoTarget: boolean;
  /** Id of the map to play. */
  map: string;
  /** Practice, for learning the controls: bots that stand still, and a city with nobody in it. */
  still: boolean; quiet: boolean;
  /** How finely to draw: -1 lets the game choose from how fast frames are coming, else 0 low, 1 medium, 2 high. */
  quality: number }
type Scheme = 'direct' | 'mouse';

const LS = 'salt-settings-v1', LS_OLD = ['carjack-city-settings-v1', 'bcb-settings-v3']; // settings saved under the game's earlier names are carried over
const settings: Settings = Object.assign(
  { mode: 'dm', bots: 7, difficulty: 1, cops: 2, length: 1, scheme: 'direct', name: 'You', muted: false, sens: 1, camTurn: 1, camLean: 1, camDist: 1, assist: true, shake: 1, autoTarget: true, map: 'saltmarsh2', quality: -1, still: false, quiet: false } as Settings,
  JSON.parse(localStorage.getItem(LS) || localStorage.getItem(LS_OLD[0]) || localStorage.getItem(LS_OLD[1]) || '{}'),
);
const save = () => localStorage.setItem(LS, JSON.stringify(settings));
// New Saltmarsh became the map to start on, with every seat filled: settings saved before that switch over once.
if ((settings as Settings & { levelV?: number }).levelV !== 2) { if (settings.map === 'saltmarsh') settings.map = 'saltmarsh2'; if (settings.bots === 5) settings.bots = 7; (settings as Settings & { levelV?: number }).levelV = 2; save(); }
// Cursor aim became the default; settings saved before that switch over to it once.
if ((settings as Settings & { schemeV?: number }).schemeV !== 2) { settings.scheme = 'direct'; (settings as Settings & { schemeV?: number }).schemeV = 2; save(); }

/** Fetch and decode a compiled map (built by `npm run maps`). */
async function loadMap(id: string): Promise<LoadedMap> {
  const res = await fetch(`${import.meta.env.BASE_URL}maps/${id}.map`);
  if (!res.ok) throw new Error(`map "${id}" not found (${res.status}); run "npm run maps"`);
  return decodeMap(new Uint8Array(await res.arrayBuffer()));
}
/** The game this page is showing: its name, its words and its maps (see flavor.ts). */
const flavor = flavorOf(location.search);
document.title = flavor.name;
/** The title as the menus draw it, its last word in colour. */
const WORDMARK = (() => { const w = flavor.name.split(' '), last = w.pop()!; return `<h1 class="wordmark">${w.join(' ')} <em>${last}</em></h1>`; })();
const menuHost = document.getElementById('menu')!;
menuHost.innerHTML = `<div class="menu"><div class="hero">${WORDMARK}<p class="tagline">Loading city…</p></div></div>`;
interface MapEntry { id: string; title: string; players: [number, number] }
/** Whether this game offers its players that map. */
const offered = (m: MapEntry) => flavor.maps.includes(m.id);
let mapList: MapEntry[] = [];
try { mapList = await (await fetch(`${import.meta.env.BASE_URL}maps/index.json`)).json(); } catch { /* the picker is simply empty */ }
let map: LoadedMap;
/** The id of the map that is loaded (the one the menu and a match server know it by). */
let mapId = '';
try {
  // ?map=<id> picks a compiled map (for example the road test map)
  const asked = new URLSearchParams(location.search).get('map');
  let want = asked ?? settings.map;
  // (a map this game does not offer, another game's or one since put away, is only loaded when asked for by name in the address)
  if (!asked && mapList.some(m => m.id === want && !offered(m))) want = '';
  // A map remembered from an earlier visit may no longer exist (Marazul became Miami): take
  // its successor, or failing that the first map on the list, instead of refusing to start.
  if (mapList.length && !mapList.some(m => m.id === want)) {
    want = want === 'marazul' && mapList.some(m => m.id === 'miami') ? 'miami' : (mapList.find(offered) ?? mapList[0]).id;
    settings.map = want; save();
  }
  mapId = want;
  try { map = await loadMap(want); }
  catch (first) {
    // the file itself is missing or damaged: fall back to the first map that does load
    const other = mapList.find(m => offered(m) && m.id !== want);
    if (!other) throw first;
    map = await loadMap(other.id);
    mapId = other.id;
    settings.map = other.id; save();
  }
} catch (err) {
  menuHost.innerHTML = `<div class="card"><h1>Could not load the map</h1><p class="sub">${String((err as Error).message)}</p></div>`;
  throw err;
}
const canvas = document.getElementById('view') as HTMLCanvasElement;
const mapImg = minimapCanvas(map.world);
const hud = new Hud(mapImg, minimapCanvas(map.world, true));
const sound = new Sound();
sound.muted = settings.muted;

function scheme(): Scheme {
  // a saved choice of a scheme that no longer exists falls back to mouse aim
  return settings.scheme === 'mouse' ? 'mouse' : 'direct';
}

/** ?view=1 on the address: a map to look round. Straight in, the bots stand still as dummies, the streets are empty, no police, no clock, and nothing hurts you. */
const viewing = new URLSearchParams(location.search).get('view') === '1';

function makeCfg(human: boolean): MatchCfg {
  const L = settings.length;
  if (viewing && human) return { ...defaultCfg(), safe: true, mode: 'dm', human: true, bots: 11, difficulty: 0, copCap: 0, fragLimit: 1e9, timeLimit: 1e9, seed: 1, playerName: settings.name || 'You', aimAssist: scheme() === 'mouse' ? 0.06 : 0.17, viewRange: 28, steerAssist: settings.assist, autoTarget: settings.autoTarget, still: true, quiet: true };
  return {
    ...defaultCfg(), mode: settings.mode, human, bots: human ? settings.bots : 6, difficulty: settings.difficulty, copCap: settings.cops,
    roundLimit: [2, 3, 5][L], capLimit: [250, 500, 800][L],
    fragLimit: settings.mode === 'tdm' ? [10, 20, 30][L] : [5, 10, 20][L], pointLimit: [15000, 30000, 60000][L], tagLimit: [60, 90, 150][L], timeLimit: human ? [300, 600, 900][L] : 1e9,
    seed: (Math.random() * 1e9) | 0, playerName: settings.name || 'You', aimAssist: scheme() === 'mouse' ? 0.06 : 0.17, viewRange: 28, steerAssist: settings.assist, autoTarget: settings.autoTarget,
    still: human && settings.still, quiet: human && settings.quiet, ...(human && settings.quiet ? { copCap: 0 } : {}),
  };
}

// ------------------------------------------------------------------ online
// A match on a server: `net` holds the connection and a copy of the match, and `sim` points at
// that copy, so everything below draws it as it would a local match. Null when playing here.
const params = new URLSearchParams(location.search);
/** Where the match servers are: this site by default, or ?server=ws://host:port for another (a local one, say). */
const serverBase = (params.get('server') || location.origin).replace(/\/$/, '');
const httpBase = serverBase.replace(/^ws/, 'http'), wsBase = serverBase.replace(/^http/, 'ws');
let net: NetClient | null = null;
let netNote = '';
const idleInput = emptyInput();

let sim = new Sim(map, makeCfg(false));
const renderer = new Renderer(canvas, sim);
const applyTune = () => { if (settings.quality >= 0) renderer.setQuality(settings.quality); renderer.tune.turn = settings.camTurn; renderer.tune.dist = settings.camDist; renderer.tune.shake = settings.shake; sim.cfg.steerAssist = settings.assist; sim.cfg.autoTarget = settings.autoTarget; for (const p of sim.players) if (!p.bot) { p.opts.steerAssist = settings.assist; p.opts.autoTarget = settings.autoTarget; } };
applyTune();
let state: State = 'menu';
let endT = 0;
let watch = 0, watchT = 0;

// ------------------------------------------------------------------ input
const keys = new Set<string>();
const mouse = { x: 0, y: 0, down: false, right: false };
let wheel = 0, lastNext = 0;
let face = 0, faceChar = -1;
// ---- a gamepad, or thumbs on a touch screen (see src/input/sticks.ts) ------------------
// Whichever was touched last is in charge: keys and mouse, or sticks.
const padState = noSticks();
let sticks: Sticks | null = null;
let padPause = false, padMap = false, padGo = false;
const touch: TouchPad | null = ('ontouchstart' in window || new URLSearchParams(location.search).has('touch'))
  ? new TouchPad(document.body, what => { if (what === 'map') hud.toggleMap(); else if (state === 'play') setState('paused'); })
  : null;
const usingKeys = () => { if (!touch || !touch.used) sticks = null; };
window.addEventListener('keydown', usingKeys);
window.addEventListener('mousedown', e => { if ((e as MouseEvent & { pointerType?: string }).pointerType !== 'touch') usingKeys(); });

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Enter', 'ControlLeft', 'ShiftLeft']);
window.addEventListener('keydown', e => {
  if (state === 'play' && GAME_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  sound.init();
  if (e.code === 'Escape') { if (state === 'play') setState('paused'); else if (state === 'paused') setState('play'); }
  if (e.code === 'Tab' && state === 'play') hud.toggleMap();
  if (e.code === 'Escape' && hud.mapOpen) hud.toggleMap(false);
  if (e.code === 'KeyM') { settings.muted = !settings.muted; sound.setMuted(settings.muted); save(); }
  if (e.code === 'KeyC' && state === 'play') renderer.recentre();
  // online: keys 1 to 6 say one of the fixed call-outs to everybody
  if (net && state === 'play' && /^Digit[1-6]$/.test(e.code)) net.call(Number(e.code.slice(5)) - 1);
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); mouse.down = false; if (state === 'play' && !net) setState('paused'); });
canvas.addEventListener('mousedown', e => { if (e.button === 0) mouse.down = true; if (e.button === 2) mouse.right = true; sound.init(); if (state === 'play') capture(); });
window.addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.right = false; });
window.addEventListener('mousemove', e => {
  if (captured()) { aimDX += e.movementX * settings.sens; aimDY += e.movementY * settings.sens; }
  else { mouse.x = e.clientX; mouse.y = e.clientY; }
});

// ---- captured-mouse aiming (chase camera) ---------------------------------------------
// The system cursor cannot be moved by a web page, so under the chase camera the mouse is
// captured and the game draws its own reticle. The reticle is remembered as a direction and
// distance from the character in the world, not as a place on the screen: when the camera
// eases round behind the player, the reticle stays put in the world and so drifts back to
// "straight ahead" on screen, the way stick aiming settles on a console.
const aim = { ang: 0, dist: 5 };
let aimDX = 0, aimDY = 0;
let flickX = 0, flickY = 0, flickCd = 0;
const AIM_MIN = 1.5, AIM_MAX = 11;
const reticle = document.createElement('div');
reticle.id = 'reticle';
document.body.appendChild(reticle);
const captured = () => document.pointerLockElement === canvas;
const wantsCapture = () => scheme() === 'mouse';
function capture() {
  if (wantsCapture() && document.pointerLockElement !== canvas) {
    try { const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* not available: the free cursor still works */ }
  }
}
function release() {
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}
document.addEventListener('pointerlockchange', () => {
  // Esc releases the mouse; treat that as a pause, as players expect
  if (document.pointerLockElement !== canvas && state === 'play' && wantsCapture()) setState('paused');
});
const pt2 = { x: 0, y: 0 }, gp = { x: 0, y: 0 };
/** Move the reticle by the mouse travel since last tick, in screen space, and store it back in world terms. */
function steerReticle(c: Char) {
  const hgt = c.z + 0.5;
  if (aimDX !== 0 || aimDY !== 0) {
    const wx = c.x + Math.cos(aim.ang) * aim.dist, wy = c.y + Math.sin(aim.ang) * aim.dist;
    const vis = renderer.project(wx, wy, hgt, pt2);
    const m = 24;
    const sx = Math.max(m, Math.min(window.innerWidth - m, (vis ? pt2.x : window.innerWidth / 2) + aimDX));
    const sy = Math.max(m, Math.min(window.innerHeight - m, (vis ? pt2.y : window.innerHeight / 2) + aimDY));
    if (renderer.groundPoint(sx, sy, hgt, gp)) {
      const dx = gp.x - c.x, dy = gp.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.2) aim.ang = Math.atan2(dy, dx);
      aim.dist = Math.max(AIM_MIN, Math.min(AIM_MAX, d));
    }
    aimDX = 0; aimDY = 0;
  }
  // The camera turning or leaning can carry the reticle off the screen (most easily when
  // aiming back towards the camera). Reel it in towards the character until it is visible.
  // (not while the camera is still travelling to the character, for example just after a respawn)
  const m = 30;
  const settled = Math.hypot(renderer.cam.x - c.x, renderer.cam.y - c.y) < 4;
  for (let i = 0; settled && i < 4 && aim.dist > AIM_MIN; i++) {
    const vis = renderer.project(c.x + Math.cos(aim.ang) * aim.dist, c.y + Math.sin(aim.ang) * aim.dist, hgt, pt2);
    if (vis && pt2.x > m && pt2.x < window.innerWidth - m && pt2.y > m && pt2.y < window.innerHeight - m) break;
    aim.dist = Math.max(AIM_MIN, aim.dist * 0.94);
  }
}
window.addEventListener('wheel', e => { if (state === 'play') wheel = Math.sign(e.deltaY); }, { passive: true });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('resize', () => renderer.resize());

const k = (...codes: string[]) => codes.some(c => keys.has(c));
const scr = { x: 0, y: 0 };

/**
 * Whoever the cursor is on: the lockable character or car whose body is nearest the cursor
 * on screen, and no farther from it than a small radius in pixels. Nobody, if none is that close.
 */
const PICK_PX = 105, PICK_CAR_PX = 140;
function pickUnder(c: Char, sx: number, sy: number) {
  const inp = c.input;
  inp.aimId = -1; inp.aimCar = false;
  // radii are for a 900-pixel-tall view and scale with the window
  const k = window.innerHeight / 900;
  // a person within reach of the cursor always wins over a car, so someone standing by a car can be picked
  let bd = 1e9, person = false;
  for (const t of sim.lockables(c)) {
    if (!renderer.project(t.x, t.y, t.z + (t.isCar ? 0.3 : 0.45), scr)) continue;
    const d = Math.hypot(scr.x - sx, scr.y - sy);
    if (d > (t.isCar ? PICK_CAR_PX : PICK_PX) * k) continue;
    if (t.isCar ? person || d >= bd : person && d >= bd) continue;
    bd = d; person = !t.isCar; inp.aimId = t.id; inp.aimCar = t.isCar;
  }
}

/** The player's input from two sticks and some buttons. */
function applySticks(c: Char, st: Sticks) {
  const inp = c.input;
  if (faceChar !== c.id) { faceChar = c.id; face = c.h; aim.ang = c.h; aim.dist = 5; }
  const driving = c.car >= 0;
  inp.jump = st.jump; inp.handbrake = st.jump; inp.enter = st.enter; inp.horn = st.horn;
  inp.roll = !driving && st.roll; inp.sprint = false; inp.special = driving && st.special; inp.reload = st.reload;
  inp.fire = driving ? st.carFire : st.fire;
  inp.wnext = st.next ? 1 : st.prev ? -1 : 0;
  // no cursor to pick with: the game takes whoever is ahead
  inp.lockDir = null; inp.aimId = -2; inp.aimCar = false;
  // sticks are relative to the view: up is away from the camera
  const yaw = renderer.cam.yaw;
  const world = (x: number, y: number, out: { x: number; y: number }) => { const f = -y, r = x; out.x = Math.cos(yaw) * f - Math.sin(yaw) * r; out.y = Math.sin(yaw) * f + Math.cos(yaw) * r; };
  world(st.rx, st.ry, gp);
  const push = Math.hypot(st.rx, st.ry), aiming = push > 0.35;
  // the farther the right stick is pushed, the farther a grenade or a petrol bomb is thrown (a bare tap: a middling throw)
  inp.td = aiming ? 1.5 + (Math.min(1, push) - 0.35) / 0.65 * (AIM_MAX - 1.5) : 0;
  if (aiming) face = Math.atan2(gp.y, gp.x);
  if (driving) {
    const car = sim.charCar(c);
    inp.throttle = Math.max(-1, Math.min(1, st.gas - st.brake));
    inp.steer = Math.max(-1, Math.min(1, st.lx));
    inp.mx = 0; inp.my = 0;
    // a turret or a rider's gun follows the right stick; anything else points where the car does
    const riding = !!car && car.driver !== c.id;
    const turret = !!car && (car.type === CAR_TANK || !!CARS[car.type].bike || !!CARS[car.type].heli || !!CARS[car.type].mount || riding);
    if (turret) { inp.face = face; if (riding) inp.fire = st.fire || st.carFire; else if (!touch || !touch.used) inp.fire = st.carFire || st.fire && !!CARS[car!.type].bike; } else { inp.face = null; face = c.h; }
    aim.ang = face;
    return;
  }
  world(st.lx, st.ly, gp);
  inp.mx = gp.x; inp.my = gp.y; inp.throttle = 0; inp.steer = 0;
  if (aiming) inp.face = face; else { inp.face = null; face = c.h; }
  aim.ang = face;
}

/**
 * The height at which the cursor is read as a place in the world: chest height for a gun (what the cursor is on is what gets shot), the
 * ground for something thrown (where the cursor lies on the ground is where it lands).
 */
const aimHeight = (c: Char) => c.z + (c.car < 0 && (c.wp === Wp.Grenade || c.wp === Wp.Molotov) ? 0.05 : 0.5);
function applyInput(c: Char) {
  if (sticks) { applySticks(c, sticks); return; }
  const inp = c.input;
  // how far off the player is aiming (a grenade or a petrol bomb is thrown to land about there)
  inp.td = captured() ? aim.dist : renderer.groundPoint(mouse.x, mouse.y, aimHeight(c), gp) ? Math.min(AIM_MAX, Math.hypot(gp.x - c.x, gp.y - c.y)) : 0;
  const up = k('ArrowUp', 'KeyW') ? 1 : 0, down = k('ArrowDown', 'KeyS') ? 1 : 0;
  const left = k('ArrowLeft', 'KeyA') ? 1 : 0, right = k('ArrowRight', 'KeyD') ? 1 : 0;
  if (faceChar !== c.id) { faceChar = c.id; face = c.h; aim.ang = c.h; aim.dist = 5; }
  inp.fire = k('KeyJ', 'ControlLeft', 'ControlRight') || mouse.down;
  inp.jump = k('Space');
  inp.handbrake = k('Space');
  inp.enter = k('KeyE', 'Enter', 'KeyF');
  inp.special = k('ShiftLeft', 'ShiftRight', 'KeyK');
  inp.sprint = false; // (there is no sprint: one pace on foot. The input is only for what walks the map's own paths, to ask for the long jump)
  inp.roll = k('KeyQ') || mouse.right;
  inp.reload = k('KeyR');
  inp.lockDir = null; inp.aimId = -2; inp.aimCar = false;
  inp.horn = k('KeyH');
  let next = k('KeyX') ? 1 : k('KeyZ') ? -1 : 0;
  if (!next && wheel && !lastNext) { next = wheel; }
  wheel = 0;
  inp.wnext = next; lastNext = next;
  inp.throttle = up - down;
  inp.steer = right - left;
  if (c.car >= 0) {
    const car = sim.charCar(c);
    if (car && (car.type === CAR_TANK || CARS[car.type].bike || CARS[car.type].heli || CARS[car.type].mount || car.driver !== c.id)) {
      // A tank's turret follows the mouse, independent of where the hull is driving, in either
      // control mode: the cursor where it is free, the reticle where the mouse is captured.
      // A bike's rider aims their handgun the same way.
      if (captured()) { steerReticle(c); face = aim.ang; }
      else { face = renderer.aimAngle(mouse.x, mouse.y, c.x, c.y, c.z + 0.5); aim.ang = face; }
      inp.face = face;
    } else { face = c.h; aim.ang = c.h; aimDX = 0; aimDY = 0; inp.face = null; }
    return;
  }
  const sc = scheme();
  if (sc === 'direct') {
    // Cursor aim: the ordinary mouse cursor stays free. You run the way you push, facing
    // the way you run; while fire is held the character turns to shoot at the cursor, so
    // you can strafe. The cursor also marks who fire would lock on to.
    const yaw = renderer.cam.yaw;
    const f = up - down, r = right - left;
    inp.mx = Math.cos(yaw) * f - Math.sin(yaw) * r;
    inp.my = Math.sin(yaw) * f + Math.cos(yaw) * r;
    pickUnder(c, mouse.x, mouse.y);
    if (inp.fire) { face = renderer.aimAngle(mouse.x, mouse.y, c.x, c.y, aimHeight(c)); inp.face = face; }
    else { inp.face = null; face = c.h; }
    aim.ang = face;
  } else {
    // move relative to the camera, aim at the point on the ground under the cursor
    const lk = sim.lockPos(c);
    if (captured()) {
      if (lk) {
        // locked on: the reticle snaps to the target and rides on it; a quick flick of the
        // mouse asks for the next target in that direction
        aim.ang = Math.atan2(lk.y - c.y, lk.x - c.x);
        aim.dist = Math.max(0.6, Math.min(AIM_MAX, Math.hypot(lk.x - c.x, lk.y - c.y)));
        flickX = flickX * 0.8 + aimDX; flickY = flickY * 0.8 + aimDY; aimDX = 0; aimDY = 0;
        flickCd -= DT;
        if (Math.hypot(flickX, flickY) > 60 && flickCd <= 0) {
          const cx = window.innerWidth / 2, cy = window.innerHeight / 2, n = 80 / Math.hypot(flickX, flickY);
          if (renderer.groundPoint(cx, cy, c.z + 0.5, gp)) {
            const ox = gp.x, oy = gp.y;
            if (renderer.groundPoint(cx + flickX * n, cy + flickY * n, c.z + 0.5, gp)) inp.lockDir = Math.atan2(gp.y - oy, gp.x - ox);
          }
          flickX = 0; flickY = 0; flickCd = 0.25;
        }
      } else { steerReticle(c); flickX = 0; flickY = 0; flickCd = 0; }
      face = aim.ang;
      if (renderer.project(c.x + Math.cos(aim.ang) * aim.dist, c.y + Math.sin(aim.ang) * aim.dist, c.z + 0.5, pt2)) pickUnder(c, pt2.x, pt2.y); else inp.aimId = -1;
    }
    else {
      face = renderer.aimAngle(mouse.x, mouse.y, c.x, c.y, aimHeight(c)); aim.ang = face;
      pickUnder(c, mouse.x, mouse.y);
    }
    inp.face = face;
    // keys are relative to the view
    const ref = renderer.cam.yaw;
    const f = up - down, r = right - left;
    inp.mx = Math.cos(ref) * f - Math.sin(ref) * r;
    inp.my = Math.sin(ref) * f + Math.cos(ref) * r;
  }
}

// ------------------------------------------------------------------ menus
const menuEl = document.getElementById('menu')!;
const endEl = document.getElementById('end')!;
const pauseEl = document.getElementById('pause')!;
const MODE_CHOICES: [Mode, string][] = MODE_IDS.map(id => [id, MODES[id].name]);

function seg<T>(label: string, opts: [T, string][], get: () => T, set: (v: T) => void, after?: () => void): HTMLElement {
  const row = document.createElement('div');
  row.className = 'opt';
  const l = document.createElement('label'); l.textContent = label; row.appendChild(l);
  const s = document.createElement('div'); s.className = 'seg'; row.appendChild(s);
  const btns: HTMLButtonElement[] = [];
  opts.forEach(([v, text]) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = () => { set(v); save(); btns.forEach((x, i) => x.classList.toggle('on', opts[i][0] === get())); after?.(); };
    if (v === get()) b.classList.add('on');
    btns.push(b); s.appendChild(b);
  });
  return row;
}

function slider(label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void): HTMLElement {
  const row = document.createElement('div');
  row.className = 'opt';
  const l = document.createElement('label'); l.textContent = label; row.appendChild(l);
  const wrap = document.createElement('div'); wrap.className = 'seg'; wrap.style.alignItems = 'center'; row.appendChild(wrap);
  const inp = document.createElement('input');
  inp.type = 'range'; inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(get());
  inp.style.width = '150px'; inp.style.flex = '1'; inp.style.minWidth = '0';
  const val = document.createElement('span'); val.style.minWidth = '44px'; val.textContent = get().toFixed(2);
  inp.oninput = () => { set(Number(inp.value)); val.textContent = Number(inp.value).toFixed(2); save(); applyTune(); };
  wrap.append(inp, val);
  return row;
}

/** Sliders for how the camera, mouse and driving aid feel; shown in the menu and on the pause screen. */
function feelSettings(): HTMLDetailsElement {
  const box = document.createElement('details');
  box.className = 'feel';
  const sum = document.createElement('summary'); sum.textContent = 'Camera and feel settings'; box.appendChild(sum);
  box.appendChild(slider('Mouse speed', 0.4, 2.5, 0.05, () => settings.sens, v => (settings.sens = v)));
  box.appendChild(slider('Camera turn', 0.4, 2, 0.05, () => settings.camTurn, v => (settings.camTurn = v)));
  box.appendChild(slider('Camera lean', 0, 2, 0.05, () => settings.camLean, v => (settings.camLean = v)));
  box.appendChild(slider('Camera distance', 0.8, 1.4, 0.02, () => settings.camDist, v => (settings.camDist = v)));
  box.appendChild(slider('Screen shake', 0, 1, 0.05, () => settings.shake, v => (settings.shake = v)));
  box.appendChild(seg('Steering aid', [[true, 'On'], [false, 'Off']], () => settings.assist, v => (settings.assist = v), applyTune));
  box.appendChild(seg('Drawing', [[-1, 'Auto'], [2, 'High'], [1, 'Medium'], [0, 'Low']], () => settings.quality, v => (settings.quality = v), applyTune));
  box.appendChild(seg('Auto-target', [[true, 'On'], [false, 'Off']], () => settings.autoTarget, v => (settings.autoTarget = v), applyTune));
  return box;
}

/** The SC monogram: a salt-white S and an orange C overlapping it, on a navy plate. */
/** The letters in the game's mark: Salt City's are drawn; a game without a mark of its own has its initials. */
const MARK = flavor === FLAVORS[0]
  ? '<path d="M31.5 23.6 C31.5 16.8 12.5 16.8 12.5 25.2 C12.5 33.6 31.5 30.4 31.5 38.8 C31.5 47.2 12.5 47.2 12.5 40.4" fill="none" stroke="#f3efe6" stroke-width="7"/><path d="M50.2 22.8 A13 13 0 1 0 50.2 41.2" fill="none" stroke="#ff6a2b" stroke-width="7.5"/>'
  : (([a, b]) => `<text x="32" y="43" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-style="italic" font-weight="900" font-size="29" letter-spacing="-2" fill="#f3efe6">${a}<tspan fill="#ff6a2b">${b ?? ''}</tspan></text>`)(flavor.name.split(' ').map(w => w[0]));
const LOGO = (cls = '') => `<svg class="logo ${cls}" viewBox="0 0 64 64" role="img" aria-label="${flavor.name}"><rect x="3" y="3" width="58" height="58" rx="13" fill="#0b1320" stroke="#f3efe6" stroke-width="4"/>${MARK}</svg>`;
// (the screen that asks for a phone to be turned is in the page itself, with the first game's name: give it this game's)
{ const t = document.getElementById('turn'); if (t && flavor !== FLAVORS[0]) { t.querySelector('.logo')!.outerHTML = LOGO(); t.querySelector('.wordmark')!.outerHTML = WORDMARK; } }

/** Which screen of the menu is up: the front screen, or one of the things it leads to. */
let menuView: 'home' | 'practice' | 'private' | 'settings' | 'help' = 'home';
/** What the server said about who is playing (null until it answers; false if it cannot be reached). */
let online: { matches: number; players: number } | null | false = null;
/** Settings for a private match being set up. */
const priv = { mode: 'dm' as Mode, length: 1, seats: 8, difficulty: 1, cops: 2, map: '', here: false };
async function askOnline() {
  try { const res = await fetch(`${httpBase}/api/list`); const j = await res.json(); if (!res.ok || !j.matches) throw new Error(); online = { matches: j.matches.length, players: j.players }; }
  catch { online = false; }
  if (state === 'menu' && !net) buildMenu();
}

/** Options that most people never change, folded away under one line. */
function more(title: string, rows: HTMLElement[]): HTMLDetailsElement {
  const box = document.createElement('details'); box.className = 'feel';
  const sum = document.createElement('summary'); sum.textContent = title; box.appendChild(sum);
  for (const r of rows) box.appendChild(r);
  return box;
}

/**
 * The menu. The front screen is the name of the game and three ways to play, and nothing
 * else; each choice that needs setting up opens a screen of its own with a way back.
 */
function buildMenu() {
  menuEl.innerHTML = '';
  const panel = document.createElement('div'); panel.className = 'menu'; menuEl.appendChild(panel);
  const head = document.createElement('div'); head.className = 'hero'; panel.appendChild(head);
  const body = document.createElement('div'); body.className = 'body'; panel.appendChild(body);
  const brand = (small: boolean) => `<div class="brand${small ? ' small' : ''}">${LOGO(small ? 'small' : '')}${WORDMARK}</div>`;
  const back = (title: string) => {
    head.innerHTML = brand(true);
    const bar = document.createElement('div'); bar.className = 'topbar';
    const b = document.createElement('button'); b.className = 'quiet'; b.textContent = '← Back'; b.onclick = () => { menuView = 'home'; netNote = ''; buildMenu(); };
    const h = document.createElement('h2'); h.textContent = title;
    bar.append(b, h); body.appendChild(bar);
  };

  // in a match that has not started: the waiting room is the whole menu
  if (net && net.sim && net.lobby && net.lobby.state === 'waiting') { panel.classList.add('wide'); head.innerHTML = brand(true); buildLobby(head, body); return; }

  if (menuView === 'practice') {
    panel.classList.add('wide'); back('Practice');
    const info = document.createElement('div'); info.className = 'modeinfo';
    const setInfo = () => { info.textContent = MODES[settings.mode].info; };
    body.appendChild(seg<Mode>('Mode', MODE_CHOICES, () => settings.mode, v => (settings.mode = v), setInfo));
    body.appendChild(info); setInfo();
    const shown = mapList.filter(offered);
    if (shown.length > 1) body.appendChild(seg('Map', shown.map(m => [m.id, m.title] as [string, string]), () => settings.map, v => { settings.map = v; save(); const u = new URL(location.href); u.searchParams.delete('map'); u.searchParams.set('menu', 'practice'); location.href = u.toString(); }));
    body.appendChild(more('More options', [
      seg('Bots', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']], () => settings.bots, v => (settings.bots = v)),
      seg('Bot skill', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']], () => settings.difficulty, v => (settings.difficulty = v)),
      seg('Bots do', [[false, 'Fight back'], [true, 'Stand still']], () => settings.still, v => (settings.still = v)),
      seg('Police', [[0, 'Off'], [1, '1 star'], [2, '2 stars'], [3, '3 stars']], () => settings.cops, v => (settings.cops = v)),
      seg('City', [[false, 'Busy'], [true, 'Empty streets']], () => settings.quiet, v => (settings.quiet = v)),
      seg('Match', [[0, 'Short'], [1, 'Medium'], [2, 'Long']], () => settings.length, v => (settings.length = v)),
    ]));
    const play = document.createElement('button'); play.className = 'go'; play.textContent = 'START'; play.onclick = () => startMatch(); body.appendChild(play);
    return;
  }
  if (menuView === 'private') { panel.classList.add('wide'); back('Play with friends'); buildPrivate(body); return; }
  if (menuView === 'settings') {
    panel.classList.add('wide'); back('Settings');
    const aimInfo = document.createElement('div'); aimInfo.className = 'modeinfo';
    const setAim = () => { aimInfo.textContent = scheme() === 'direct' ? 'You face the way you run, and turn to shoot at the cursor while fire is held.' : 'The mouse is captured and steers a reticle; you always face it.'; };
    body.appendChild(seg<Scheme>('Aiming', [['direct', 'Cursor'], ['mouse', 'Reticle']], () => scheme(), v => (settings.scheme = v), setAim));
    body.appendChild(aimInfo); setAim();
    const feel = feelSettings(); feel.open = true; body.appendChild(feel);
    return;
  }
  if (menuView === 'help') {
    panel.classList.add('wide'); back('How to play');
    const sc = scheme();
    const keysEl = document.createElement('div'); keysEl.className = 'keys'; body.appendChild(keysEl);
    keysEl.innerHTML = [
      sc === 'direct' ? '<b>W A S D or arrows</b> run that way, facing where you run' : '<b>W A S D</b> move · the character always faces the reticle',
      sc === 'direct' ? '<b>Mouse</b> point and hold fire to turn and shoot there · on someone, it locks on' : '<b>Mouse</b> steers the reticle · put it on someone and hold fire to lock on',
      '<b>J, Ctrl or click</b> fire', '<b>Space</b> jump · handbrake in a car',
      '<b>Run into somebody</b> after a second at full pace: knocks them down', '<b>Q or right click</b> roll: dodge, vault a rail, put out fire',
      '<b>R</b> reload (it also reloads by itself when empty)',
      '<b>E or Enter</b> get in / out of a car · in a team match, beside a team-mate who is driving: ride with them and shoot', '<b>Helicopter</b>: Space climbs, Shift sinks, W S A D fly and turn, fire for the nose gun', '<b>X / Z or wheel</b> switch weapon',
      '<b>Shift</b> drop mine or oil (in a car)', '<b>H</b> horn · <b>M</b> mute · <b>Esc</b> pause',
      '<b>C</b> swing camera behind you',
      `<b>1 to 6</b> online, say: ${CALLS.join(' · ')}`,
      '<b>Wanted stars</b> go away when you wreck the police cars chasing you',
      wantsCapture() ? 'The mouse is captured while you play: it steers a reticle on the ground. <b>Esc</b> releases it and pauses.' : '',
    ].filter(Boolean).map(t => `<div>${t}</div>`).join('');
    return;
  }

  // ---- the front screen
  head.innerHTML = brand(false) + `<p class="tagline">${flavor.tagline}</p>`;
  const off = online === false;
  const way = (title: string, sub: string, f: () => void, cls = '', disabled = false) => {
    const b = document.createElement('button'); b.className = 'way ' + cls; b.disabled = disabled;
    b.innerHTML = `<b>${title}</b><span>${sub}</span>`; b.onclick = f; body.appendChild(b); return b;
  };
  way('Play online', online && online.players ? `${online.players} playing now` : 'Straight into a match', () => { void quickPlay(); }, 'go', off);
  way('Play with friends', 'Make a match and send a link', () => { menuView = 'private'; buildMenu(); }, '', off);
  way('Practice', 'Against bots, no connection needed', () => { menuView = 'practice'; buildMenu(); });
  way('Look around', 'Walk and drive. Nobody attacks you, and nothing hurts you', () => { const u = new URL(location.href); u.searchParams.set('view', '1'); u.searchParams.delete('menu'); location.href = u.toString(); });
  // the flight to each other city: the same page, showing that game
  for (const f of FLAVORS) if (f !== flavor) way(`✈ Fly to ${f.name}`, f.about, () => { const u = flavorUrl(location.href, f); for (const k of ['map', 'menu', 'game', 'tried', 'view']) u.searchParams.delete(k); location.href = u.toString(); }, 'flight');

  if (netNote) { const note = document.createElement('p'); note.className = 'note'; note.textContent = netNote; body.appendChild(note); }
  else if (off) { const note = document.createElement('p'); note.className = 'note quiet'; note.textContent = 'The match servers cannot be reached from here. Practice works without them.'; body.appendChild(note); }

  // your name, and a code somebody sent you: one quiet line
  const row = document.createElement('div'); row.className = 'fields'; body.appendChild(row);
  const nameIn = document.createElement('input'); nameIn.type = 'text'; nameIn.maxLength = 12; nameIn.value = settings.name === 'You' ? '' : settings.name; nameIn.placeholder = 'Your name'; nameIn.setAttribute('aria-label', 'Your name');
  nameIn.oninput = () => { settings.name = nameIn.value.replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 12) || 'You'; save(); };
  nameIn.onkeydown = e => e.stopPropagation();
  const codeIn = document.createElement('input'); codeIn.type = 'text'; codeIn.maxLength = 8; codeIn.placeholder = 'Match code'; codeIn.disabled = off; codeIn.setAttribute('aria-label', 'Match code');
  const joinB = document.createElement('button'); joinB.textContent = 'Join'; joinB.disabled = off;
  codeIn.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') joinB.click(); };
  joinB.onclick = () => { const code = codeIn.value.trim().toLowerCase(); if (code) void joinByCode(code); };
  row.append(nameIn, codeIn, joinB);

  const links = document.createElement('div'); links.className = 'links'; body.appendChild(links);
  const link = (t: string, f: () => void) => { const b = document.createElement('button'); b.className = 'quiet'; b.textContent = t; b.onclick = f; links.appendChild(b); };
  link('Settings', () => { menuView = 'settings'; buildMenu(); });
  link('How to play', () => { menuView = 'help'; buildMenu(); });
}

/** Find out which map a match is on, and join it. */
async function joinByCode(code: string) {
  netNote = 'Looking for that match…'; buildMenu();
  try { const res = await fetch(`${httpBase}/api/where/${encodeURIComponent(code)}`); const j = await res.json(); if (!res.ok) throw new Error(j.error || 'No such match.'); joinOnline(code, j.map, j.p2p ? 'peer' : 'server'); }
  catch (err) { netNote = `Could not join that match. ${(err as Error).message || ''}`.trim(); menuView = 'home'; buildMenu(); }
}

/** Set up a private match: what to play and where, with the rest folded away. */
function buildPrivate(card: HTMLElement) {
  if (!priv.map) priv.map = mapId;
  const info = document.createElement('div'); info.className = 'modeinfo';
  const setInfo = () => { info.textContent = MODES[priv.mode].info; };
  card.appendChild(seg<Mode>('Mode', MODE_CHOICES, () => priv.mode, v => (priv.mode = v), setInfo));
  card.appendChild(info); setInfo();
  const shown = mapList.filter(offered);
  card.appendChild(seg('Map', shown.map(m => [m.id, m.title] as [string, string]), () => priv.map, v => (priv.map = v)));
  const canHost = typeof RTCPeerConnection !== 'undefined' && typeof Worker !== 'undefined' && !('ontouchstart' in window);
  if (!canHost) priv.here = false;
  const hereInfo = document.createElement('div'); hereInfo.className = 'modeinfo';
  const setHere = () => { hereInfo.textContent = priv.here ? 'The match runs in this tab and friends connect straight to you. It ends if you close the tab, and some networks will not let them through.' : ''; hereInfo.style.display = priv.here ? '' : 'none'; };
  const rows = [
    seg('Players', [[2, '2'], [3, '3'], [4, '4'], [6, '6'], [8, '8']], () => priv.seats, v => (priv.seats = v)),
    seg('Bot skill', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']], () => priv.difficulty, v => (priv.difficulty = v)),
    seg('Police', [[0, 'Off'], [1, '1 star'], [2, '2 stars'], [3, '3 stars']], () => priv.cops, v => (priv.cops = v)),
    seg('Match', [[0, 'Short'], [1, 'Medium'], [2, 'Long']], () => priv.length, v => (priv.length = v)),
  ];
  if (canHost) { rows.push(seg('Runs on', [[false, 'Our servers'], [true, 'This computer']], () => priv.here, v => { priv.here = v; if (v) priv.map = mapId; }, setHere), hereInfo); setHere(); }
  card.appendChild(more('More options', rows));
  const p = document.createElement('p'); p.className = 'modeinfo'; p.style.margin = '12px 0 0'; p.textContent = 'Empty seats are played by bots. You get a link to send, and the match starts when you say so.'; card.appendChild(p);
  if (netNote) { const note = document.createElement('p'); note.className = 'note'; note.textContent = netNote; card.appendChild(note); }
  const go = document.createElement('button'); go.className = 'go'; go.textContent = 'CREATE MATCH';
  go.onclick = async () => {
    netNote = 'Making the match…'; buildMenu();
    try {
      const res = await fetch(`${httpBase}/api/${priv.here ? 'host' : 'create'}`, { method: 'POST', body: JSON.stringify(priv.here ? { ...priv, map: mapId } : priv) });
      const j = await res.json();
      if (!res.ok || !j.code) throw new Error(j.error || 'No answer from the server.');
      if (!priv.here) { joinOnline(j.code, j.map); return; }
      // hosting here: the match runs in a worker in this page, on a copy of the map file
      leaveNet();
      const bytes = await (await fetch(`${import.meta.env.BASE_URL}maps/${mapId}.map`)).arrayBuffer();
      const h = await hostMatch(bytes, j.settings, `${wsBase}/sig/${j.code}?key=${j.key}`, text => hud.say('RELAY', text, 3, 1));
      hosted = h;
      joinOnline(j.code, mapId, { conn: h.conn });
    } catch (err) { netNote = `Could not make the match. ${(err as Error).message || ''}`.trim(); buildMenu(); }
  };
  card.appendChild(go);
}

/** The waiting room of a private match: the link to send, who is here, and for the host the button that starts it. */
function buildLobby(hero: HTMLElement, card: HTMLElement) {
  const lb = net!.lobby!, host = lb.host === net!.seat;
  const link = (() => { const u = new URL(location.href); u.search = ''; if (flavor !== FLAVORS[0]) u.searchParams.set('flavor', flavor.id); u.searchParams.set('game', netCode); if (params.get('server')) u.searchParams.set('server', params.get('server')!); return u.toString(); })();
  const back = document.createElement('button'); back.className = 'quiet'; back.textContent = '← Leave'; back.onclick = () => toMenu(); hero.appendChild(back);
  const map = mapList.find(m => m.id === lb.settings.map);
  { const h = document.createElement('div'); h.className = 'topbar'; h.innerHTML = `<h2>Waiting room · match ${netCode}</h2>`; card.appendChild(h); }
  const lr = document.createElement('div'); lr.className = 'wayrow';
  const li = document.createElement('input'); li.type = 'text'; li.readOnly = true; li.value = link; li.style.flex = '1'; li.onfocus = () => li.select();
  const cp = document.createElement('button'); cp.textContent = 'Copy link'; cp.onclick = () => { void navigator.clipboard?.writeText(link).then(() => { cp.textContent = 'Copied'; }, () => { li.select(); }); };
  lr.append(li, cp); card.appendChild(lr);
  const tb = document.createElement('table'); tb.className = 'res';
  tb.innerHTML = '<tr><th>Seat</th><th>Player</th><th>Ping</th><th></th></tr>' + lb.seats.map((s, i) =>
    `<tr class="${i === net!.seat ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:#${s.color.toString(16).padStart(6, '0')}"></span> ${s.name}${i === lb.host ? ' <span class="hosttag">host</span>' : ''}</td><td>${s.bot ? '<span class="bot">bot</span>' : s.ping + ' ms'}</td><td>${host && !s.bot && i !== net!.seat ? `<button data-kick="${i}">Remove</button>` : ''}</td></tr>`).join('');
  card.appendChild(tb);
  tb.querySelectorAll('button[data-kick]').forEach(b => { (b as HTMLButtonElement).onclick = () => net?.admin({ kick: Number((b as HTMLElement).dataset.kick) }); });
  const sum = document.createElement('p'); sum.className = 'sub'; sum.style.margin = '6px 0 0';
  sum.textContent = [MODES[lb.settings.mode as Mode].title, map ? map.title : lb.settings.map, ['short', 'medium', 'long'][lb.settings.length] + ' match', lb.settings.cops ? `police up to ${lb.settings.cops}★` : 'no police'].join(' · ');
  card.appendChild(sum);
  if (host) {
    card.appendChild(seg<Mode>('Mode', MODE_CHOICES, () => lb.settings.mode, v => net?.admin({ settings: { ...lb.settings, mode: v } })));
    card.appendChild(seg('Match', [[0, 'Short'], [1, 'Medium'], [2, 'Long']], () => lb.settings.length, v => net?.admin({ settings: { ...lb.settings, length: v } })));
    card.appendChild(seg('Police', [[0, 'Off'], [1, '1 star'], [2, '2 stars'], [3, '3 stars']], () => lb.settings.cops, v => net?.admin({ settings: { ...lb.settings, cops: v } })));
    const go = document.createElement('button'); go.className = 'go'; go.style.marginTop = '14px'; go.textContent = 'START MATCH'; go.onclick = () => net?.admin({ start: true }); card.appendChild(go);
  } else { const w = document.createElement('p'); w.className = 'sub'; w.textContent = 'Waiting for the host to start the match.'; card.appendChild(w); }
}

function buildEnd() {
  endEl.innerHTML = '';
  const card = document.createElement('div'); card.className = 'card'; endEl.appendChild(card);
  const w = sim.players[sim.winner];
  const order = [...sim.players].sort((a, b) => sim.score(b) - sim.score(a));
  const sc = (p: typeof w) => (sim.cfg.mode === 'tag' ? p.tagT.toFixed(0) + 's' : String(sim.score(p)));
  const ping = (p: typeof w) => (net ? `<td>${p.bot ? '<span class="bot">bot</span>' : ((p as typeof w & { ping?: number }).ping ?? 0) + ' ms'}</td>` : '');
  const mine = sim.human >= 0 ? sim.players[sim.human] : null;
  const head = sim.teams && sim.winTeam >= 0
    ? (mine && mine.team === sim.winTeam ? `<em>YOUR TEAM WINS</em>` : `${TEAMS[sim.winTeam].name} team wins`) + ` <small style="font-size:16px;color:var(--dim)">${sim.teamScore(0)} – ${sim.teamScore(1)}</small>`
    : w && w.idx === sim.human ? '<em>YOU WIN</em>' : `${w ? w.name : 'Nobody'} wins`;
  card.innerHTML = `<h1>${head}</h1><p class="sub">${MODES[sim.cfg.mode].title} · ${Math.floor(sim.time / 60)}:${String(Math.floor(sim.time % 60)).padStart(2, '0')} played</p>` +
    `<table class="res"><tr><th>#</th><th>Player</th><th>${sim.cfg.mode === 'surv' ? 'Rounds' : sim.cfg.mode === 'points' ? 'Points' : sim.cfg.mode === 'tag' ? 'Time as IT' : 'Frags'}</th><th>Kills</th><th>Deaths</th>${net ? '<th>Ping</th>' : ''}</tr>` +
    order.map((p, i) => `<tr class="${p.idx === sim.human ? 'me' : ''}"><td>${i + 1}</td><td>${p.team >= 0 ? `<span class="dot" style="background:#${p.color.toString(16).padStart(6, '0')}"></span> ` : ''}${p.name}</td><td>${sc(p)}</td><td>${p.kills}</td><td>${p.deaths}</td>${ping(p)}</tr>`).join('') + '</table>';
  // awards: whoever did most of each thing worth a mention (nobody, if nobody did it at all)
  {
    const best = (f: (p: typeof w) => number, least: number) => { let b: typeof w | null = null; for (const p of sim.players) if (f(p) >= least && (!b || f(p) > f(b))) b = p; return b; };
    const rows: string[] = [];
    const add = (title: string, p: typeof w | null, what: string) => { if (p) rows.push(`<div><b>${title}</b> ${p.name} <span>${what}</span></div>`); };
    let p = best(x => x.bestRun, 3); add('Longest run', p, p ? `${p.bestRun} kills without dying` : '');
    p = best(x => x.roadkills, 2); add('Road hog', p, p ? `${p.roadkills} run over` : '');
    p = best(x => x.blasts, 2); add('Demolition', p, p ? `${p.blasts} blown up` : '');
    p = best(x => x.tackles, 2); add('Bruiser', p, p ? `${p.tackles} knocked down` : '');
    p = best(x => x.air, 10); add('Biggest air', p, p ? `${(p.air / 10).toFixed(1)} s off the ground in a car` : '');
    if (rows.length) { const aw = document.createElement('div'); aw.className = 'awards'; aw.innerHTML = rows.join(''); card.appendChild(aw); }
  }
  const act = document.createElement('div'); act.className = 'actions'; card.appendChild(act);
  if (net) {
    // online the next match is the server's to start: quick play rolls on by itself, a private match waits for its host
    const lb = net.lobby, host = !!lb && lb.host === net.seat, quick = !lb || lb.settings.quick;
    const note = document.createElement('span'); note.className = 'sub'; note.style.margin = '0';
    note.textContent = quick ? `Next match in ${lb ? lb.endsIn : 12} s` : host ? '' : 'Waiting for the host to start the next match.';
    if (!quick && host) { const again = document.createElement('button'); again.className = 'go'; again.textContent = 'PLAY AGAIN'; again.onclick = () => net?.admin({ rematch: true }); act.appendChild(again); }
    const back = document.createElement('button'); back.textContent = 'Leave'; back.onclick = () => toMenu();
    act.append(note, back);
    return;
  }
  const again = document.createElement('button'); again.className = 'go'; again.textContent = 'PLAY AGAIN'; again.onclick = () => startMatch();
  const back = document.createElement('button'); back.textContent = 'Menu'; back.onclick = () => toMenu();
  act.append(again, back);
}

function buildPause() {
  pauseEl.innerHTML = '';
  const card = document.createElement('div'); card.className = 'card'; card.style.width = 'min(380px, 92vw)'; pauseEl.appendChild(card);
  // online the match does not stop for anybody: this is a menu over it, not a pause
  card.innerHTML = `<div class="pausehead">${LOGO('small')}<h1>${net ? 'Menu' : 'Paused'}</h1></div><p class="sub">${net ? `Match ${netCode} · it carries on without you · Esc to go back` : `${flavor.name} · Esc to resume`}</p>`;
  const act = document.createElement('div'); act.className = 'actions'; act.style.flexWrap = 'wrap'; card.appendChild(act);
  const mk = (t: string, f: () => void, cls = '') => { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.onclick = f; act.appendChild(b); };
  mk('RESUME', () => setState('play'), 'go');
  if (!net) mk('Restart', () => startMatch());
  mk(net ? 'Leave match' : 'Menu', () => toMenu());
  mk(settings.muted ? 'Unmute' : 'Mute', () => { settings.muted = !settings.muted; sound.setMuted(settings.muted); save(); buildPause(); });
  const feel = feelSettings(); feel.open = true; card.appendChild(feel);
}

function setState(s: State) {
  state = s;
  menuEl.classList.toggle('hidden', s !== 'menu');
  endEl.classList.toggle('hidden', s !== 'end');
  pauseEl.classList.toggle('hidden', s !== 'paused');
  hud.setVisible(s !== 'menu');
  if (s === 'paused') buildPause();
  if (s === 'end') buildEnd();
  if (s !== 'play') { sound.engine(false, 0); sound.rotor(0); sound.siren(0, 0); release(); }
  else capture();
  keys.clear(); mouse.down = false; mouse.right = false;
}

/** A match this page is hosting for others, if any. */
let hosted: Hosted | null = null;
/** Leave an online match, if in one (and if this page was hosting it, that is the end of it for everybody). */
function leaveNet() {
  if (hosted) { hosted.close(); hosted = null; }
  if (!net) return;
  net.close(); net = null;
}

/**
 * Join the match with this code. The map has to be the one loaded: if it is another, the
 * page is reloaded on that map and joins when it comes up.
 */
function joinOnline(code: string, want: string, how: 'server' | 'peer' | { conn: Conn } = 'server') {
  if (want !== mapId) {
    // (a map this build does not have cannot be played: say so rather than reload for ever)
    if (!mapList.some(m => m.id === want) || params.get('game') === code && params.get('tried') === want) { netNote = `That match is on a map this page does not have (${want}).`; buildMenu(); return; }
    settings.map = want; save();
    const u = flavorUrl(location.href, FLAVORS.find(f => f.maps.includes(want)) ?? flavor); u.searchParams.set('game', code); u.searchParams.set('tried', want); u.searchParams.delete('map');
    location.href = u.toString();
    return;
  }
  sound.init(); sound.setMuted(settings.muted);
  if (typeof how === 'string') leaveNet();
  const tokenKey = 'salt-token-' + code;
  if (how === 'peer') {
    // a match in somebody's browser: be introduced, connect to them, then carry on as for any match
    netNote = 'Connecting to the host…'; buildMenu();
    netHow = 'peer'; netCode = code; peerBusy = true;
    joinPeer(`${wsBase}/sig/${code}`).then(conn => { peerBusy = false; joinOnline(code, want, { conn }); }, err => { peerBusy = false; netNote = (err as Error).message; buildMenu(); });
    return;
  }
  netHow = how === 'server' ? 'server' : hosted ? 'host' : 'peer';
  const cl = new NetClient(how === 'server' ? wsConn(new WebSocket(`${wsBase}/ws/${code}`)) : how.conn, map, { name: settings.name || 'Player', token: sessionStorage.getItem(tokenKey) || '', steerAssist: settings.assist, autoTarget: settings.autoTarget, reticle: scheme() === 'mouse' });
  cl.clock = () => performance.now();
  net = cl; netCode = code; netNote = 'Connecting…';
  cl.onMatch = () => {
    if (net !== cl || !cl.sim) return;
    sessionStorage.setItem(tokenKey, cl.token);
    sim.restoreWorld();
    sim = cl.sim;
    renderer.reset(sim);
    applyTune();
    endT = 0; faceChar = -1; netNote = ''; retry = null;
    lobbyKey = '';
    setState(cl.lobby && cl.lobby.state === 'waiting' ? 'menu' : 'play');
    if (state === 'menu') buildMenu();
    const u = new URL(location.href); u.searchParams.set('game', code); u.searchParams.delete('tried'); history.replaceState(null, '', u.toString());
    if (state === 'play') hud.say(MODES[sim.cfg.mode].title.toUpperCase(), 'online', 2.2, 2);
  };
  buildMenu();
}
let netCode = '';
/** How the match in hand was reached, and (when the link has dropped) the attempts to get back into it. */
let netHow: 'server' | 'peer' | 'host' = 'server';
let retry: { until: number; next: number } | null = null;
/** An introduction to a browser-hosted match is under way (it can take a while; one at a time). */
let peerBusy = false;
/** What the waiting room and results last showed, so they are rebuilt only when something changes. */
let lobbyKey = '';

/** Ask the server for a match to join (an open one with room, or a new one), and join it. */
async function quickPlay() {
  netNote = 'Finding a match…'; buildMenu();
  try {
    const res = await fetch(`${httpBase}/api/quick?${flavor.maps.length === 1 ? 'map' : 'prefer'}=${encodeURIComponent(flavor.maps.includes(mapId) ? mapId : flavor.maps[0])}`);
    const j = await res.json();
    if (!res.ok || !j.code) throw new Error(j.error || 'No answer from the server.');
    joinOnline(j.code, j.map);
  } catch (err) {
    netNote = `Could not reach the match server. ${(err as Error).message || ''}`.trim(); buildMenu();
  }
}

/** ?at=x,y while looking round: start there, or at the nearest place somebody fits, and with &drive=1 at the wheel of a car. The map viewer's Play uses it. */
function dropIn() {
  const at = params.get('at')?.split(',').map(Number), me = sim.players.find(p => !p.bot), c = me && sim.playerChar(me), w = map.world, G = w.ground, drive = params.get('drive') === '1', room = drive ? 1.2 : 0.3;
  if (!at || !at.every(Number.isFinite) || !c) return;
  const fits = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([a, b]) => w.inb(Math.floor(x + a * room), Math.floor(y + b * room)) && Math.abs(w.surface(x + a * room, y + b * room, w.lv - 0.1) - G) < 0.05) && w.hitMat !== Mat.Water && !!map.nav.reach[map.nav.nodeAt(x, y, G)];
  map.nav.flood(map.nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z)); // (nowhere shut in)
  for (let r = 0; r < 30; r += 0.5) for (let k = 0, n = Math.max(1, Math.round(r * 6)); k < n; k++) {
    const x = at[0] + Math.cos((k / n) * Math.PI * 2) * r, y = at[1] + Math.sin((k / n) * Math.PI * 2) * r; if (!fits(x, y)) continue;
    c.x = c.px = x; c.y = c.py = y; c.z = c.pz = G; if (drive) sim.enterCar(c, sim.addCar(1, x, y, G, -Math.PI / 2)); return;
  }
}

function startMatch() {
  sound.init();
  sound.setMuted(settings.muted);
  leaveNet();
  sim.restoreWorld(); // the map is shared: mend what the last match broke
  sim = new Sim(map, makeCfg(true));
  renderer.reset(sim);
  applyTune();
  endT = 0; faceChar = -1;
  if (viewing) dropIn();
  setState('play');
  if (viewing) hud.say('LOOK AROUND', 'nothing can hurt you', 2.2, 2);
  else hud.say(MODES[sim.cfg.mode].title.toUpperCase(), sim.cfg.mode === 'tag' ? 'you start as IT — run' : 'go', 2.2, 2);
}
function toMenu() {
  leaveNet();
  menuView = 'home';
  { const u = new URL(location.href); if (u.searchParams.has('game')) { u.searchParams.delete('game'); history.replaceState(null, '', u.toString()); } }
  sim.restoreWorld();
  sim = new Sim(map, makeCfg(false));
  renderer.reset(sim);
  buildMenu();
  setState('menu');
}

// ------------------------------------------------------------------ loop
let last = performance.now(), acc = 0;
const focus = { x: 64, y: 64, z: 3, vx: 0, vy: 0, inCar: false, flying: false, h: -Math.PI / 2, turnWithFacing: false, firing: false, aimDriven: false, always: false, lookX: 0, lookY: 0 };

/**
 * With drawing left on Auto: step it down when frames have been slow for three seconds on
 * end, and back up when they have been quick for ten. (Never while the page is hidden,
 * when the browser holds frames back on purpose.)
 */
let slowT = 0, fastT = 0;
function autoQuality(dt: number) {
  if (settings.quality >= 0 || document.hidden || state !== 'play') { slowT = fastT = 0; return; }
  if (dt > 0.03) { slowT += dt; fastT = 0; } else if (dt < 0.0125) { fastT += dt; slowT = Math.max(0, slowT - dt); } else { slowT = Math.max(0, slowT - dt); fastT = 0; }
  if (slowT > 3 && renderer.quality > 0) { renderer.setQuality(renderer.quality - 1); slowT = 0; fastT = -20; }
  else if (fastT > 10 && renderer.quality < 2) { renderer.setQuality(renderer.quality + 1); fastT = 0; }
}

/** Read the gamepad and the touch pad: who is in charge of the controls, and the buttons that work outside a match. */
function pollSticks() {
  const live = readPad(padState);
  if (touch) {
    const hc = sim.humanChar();
    touch.driving = !!hc && hc.car >= 0 && sim.charCar(hc)?.driver === hc.id; // (riding beside the driver, the thumbs aim and shoot as on foot)
    if (hc && hc.car < 0) { let near = false; for (const car of sim.cars) if (!car.dead && Math.abs(car.x - hc.x) < 3 && Math.abs(car.y - hc.y) < 3 && sim.distToCar(car, hc.x, hc.y) < 1.3) { near = true; break; } touch.canEnter = near; }
    touch.layout();
    touch.show(state === 'play');
    if (touch.used) sticks = touch.s;
  }
  if (live && !(touch && touch.used)) sticks = padState;
  if (sticks !== padState) { padPause = padMap = padGo = false; return; }
  // Start pauses and resumes; Back opens the map; A presses the main button of whatever screen is up
  if (padState.pause && !padPause) { if (state === 'play') setState('paused'); else if (state === 'paused') setState('play'); }
  if (padState.map && !padMap && state === 'play') hud.toggleMap();
  if (padState.jump && !padGo && state !== 'play') {
    const over = state === 'menu' ? menuEl : state === 'end' ? endEl : pauseEl;
    const b = [...over.querySelectorAll('button.go')].find(x => !(x as HTMLButtonElement).disabled) as HTMLButtonElement | undefined;
    b?.click();
  }
  padPause = padState.pause; padMap = padState.map; padGo = padState.jump;
}

let killer = -1;
let lastFrameAt = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  // (never less than nothing: after a long load the first frame's time can be from before `last` was taken, and a step backwards threw the camera out of the map)
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  pollSticks();
  autoQuality((now - lastFrameAt) / 1000); lastFrameAt = now;
  if (!net && sim.cfg.replica && state !== 'menu') {
    // Between attempts to get back into a match: the last picture stands, and nothing here may step it.
    if (retry && now < retry.until) {
      hud.net('lost', 0);
      if (now >= retry.next && !peerBusy) { retry.next = now + 2000; const r = retry; joinOnline(netCode, mapId, netHow === 'peer' ? 'peer' : 'server'); retry = r; }
    } else if (!peerBusy || !retry) { retry = null; toMenu(); netNote = 'The connection to the match was lost.'; buildMenu(); void askOnline(); }
  } else if (net) {
    // Online the match runs on the server whatever this page is doing: keep the clock going
    // through pauses and results, with hands off the controls when not playing.
    // A dropped link is tried again every two seconds for half a minute, with the token that
    // gives the same seat back, before giving up. (Not a match hosted in this very page: if
    // that has gone there is nothing to come back to.)
    const dropped = net.state === 'closed' || net.link === 'lost';
    if (dropped && net.state !== 'refused' && netHow !== 'host' && state !== 'menu' && (!retry || now < retry.until)) {
      if (!retry) retry = { until: now + 30000, next: now };
      hud.net('lost', 0);
      if (now >= retry.next) { retry.next = now + 2000; const r = retry; if (netHow === 'peer') joinOnline(netCode, mapId, 'peer'); else joinOnline(netCode, mapId); retry = r; }
    } else if (net.state === 'refused' || dropped) {
      retry = null;
      const why = net.state === 'refused' ? ['', 'This page is out of date. Reload it and try again.', 'That match is full.', 'You were removed from the match.', 'That match has ended.'][net.refused] || (net.refused === 9 ? 'This page and the server have different versions of the map. Reload the page.' : 'The server refused the connection.') : 'The connection to the match was lost.';
      toMenu(); netNote = why; buildMenu(); void askOnline();
    } else if (net.sim !== sim) {
      // connecting, or coming back: the last picture stands until the server answers
    } else {
      acc += dt * net.pace;
      let n = 0;
      while (acc >= DT && n < 6) {
        acc -= DT; n++;
        const hc = net.sim === sim ? sim.humanChar() : null;
        if (hc && state === 'play' && !sim.over) applyInput(hc);
        net.step(hc && state === 'play' && !sim.over ? hc.input : idleInput);
      }
      if (n === 6) acc = 0;
      net.frame(Math.min(1, acc / DT));
      if (net.sim === sim) {
        const lb = net.lobby;
        if (lb) {
          const key = `${lb.state}|${lb.host}|${lb.endsIn}|${JSON.stringify(lb.settings)}|${lb.seats.map(x => `${x.name}${x.bot ? 'b' : ''}${x.ping >> 4}`).join(',')}`;
          if (key !== lobbyKey) {
            lobbyKey = key;
            if (lb.state === 'waiting') { if (state !== 'menu') setState('menu'); buildMenu(); }
            else if (lb.state === 'playing' && state === 'menu') { setState('play'); hud.say(MODES[sim.cfg.mode].title.toUpperCase(), 'go', 2.2, 2); }
            else if (state === 'end') buildEnd();
          }
        }
        if (sim.over && state === 'play') { endT += dt; if (endT > 2.2) setState('end'); }
        if (!sim.over && state === 'end') { endT = 0; setState('play'); }
        hud.net(net.link, net.ping);
      }
    }
  } else if (!sim.cfg.replica && (state === 'play' || state === 'menu' || state === 'end')) {
    acc += dt * (state === 'end' ? 0.35 : 1);
    let n = 0;
    while (acc >= DT && n < 6) {
      acc -= DT; n++;
      const hc = sim.humanChar();
      if (hc && state === 'play' && !sim.over) applyInput(hc);
      sim.step();
    }
    if (n === 6) acc = 0;
    if (sim.over && state === 'play') { endT += dt; if (endT > 2.2) setState('end'); }
  }
  // camera focus: the human, or a bot while the menu is up
  let fc: Char | null = sim.humanChar();
  // dead, and killed by somebody: watch them until the respawn
  for (const ev of sim.events) if (ev.t === 'kill' && ev.victim === sim.human) killer = ev.killer;
  if (fc) killer = -1;
  else if (sim.human >= 0 && killer >= 0 && sim.players[killer]) fc = sim.playerChar(sim.players[killer]);
  if (!fc && sim.human < 0) {
    watchT -= dt;
    let w = sim.playerChar(sim.players[watch % sim.players.length]);
    if (!w || watchT <= 0) { watch++; watchT = 9; w = sim.playerChar(sim.players[watch % sim.players.length]); }
    fc = w;
  }
  if (fc) {
    const car = sim.charCar(fc);
    const a = acc / DT;
    focus.x = fc.px + (fc.x - fc.px) * a; focus.y = fc.py + (fc.y - fc.py) * a; focus.z = fc.z;
    if (car) { focus.x = car.px + (car.x - car.px) * a; focus.y = car.py + (car.y - car.py) * a; focus.z = car.z; }
    focus.vx = car ? car.vx : fc.vx; focus.vy = car ? car.vy : fc.vy; focus.inCar = !!car; focus.flying = !!car && !!CARS[car.type].heli && !car.grounded;
    focus.h = car ? car.h : fc.h;
    // with tank-style controls (and for bots on the menu screen) the camera simply stays behind the character
    focus.turnWithFacing = fc.player !== sim.human;
    focus.firing = fc.player === sim.human && fc.input.fire;
    focus.aimDriven = fc.player === sim.human && scheme() === 'mouse' && !sticks;
    focus.always = fc.player !== sim.human; // the menu's bot camera keeps turning
    // lean the view towards the reticle while aiming on foot with a captured mouse
    // (a fifth of the way, at most 1.6 blocks, so the character never slides to the edge of the screen)
    const lean = fc.player === sim.human && !car && captured() ? Math.min(1.6, aim.dist * 0.2) * settings.camLean : 0;
    focus.lookX = Math.cos(aim.ang) * lean; focus.lookY = Math.sin(aim.ang) * lean;
    if (state === 'play') {
      // a helicopter's noise is its rotor, not its road speed
      if (car && CARS[car.type].heli) sound.rotor(car.rotor); else { sound.rotor(0); sound.engine(!!car && CARS[car.type].bike !== 2, car ? Math.hypot(car.vx, car.vy) / CARS[car.type].max : 0); } // (a bicycle has no engine)
      let sv = 0;
      for (const c of sim.cars) if (c.siren && !c.dead) sv = Math.max(sv, 1 - Math.hypot(c.x - fc.x, c.y - fc.y) / 26);
      sound.siren(Math.max(0, sv), sim.time);
    }
  } else { focus.vx = 0; focus.vy = 0; focus.lookX = 0; focus.lookY = 0; if (state === 'play') { sound.engine(false, 0); sound.rotor(0); sound.siren(0, 0); } }
  // with a grenade or petrol bomb in hand: show where it would land, red if that is too close to throw safely
  {
    const hc = state === 'play' ? sim.humanChar() : null;
    if (hc && hc.car < 0 && (hc.wp === Wp.Grenade || hc.wp === Wp.Molotov)) {
      const ang = sticks ? face : captured() ? aim.ang : renderer.aimAngle(mouse.x, mouse.y, hc.x, hc.y, aimHeight(hc));
      sim.throwPath(hc, ang, renderer.throwPts);
      const n = renderer.throwPts.length;
      renderer.throwClose = n >= 3 && Math.hypot(renderer.throwPts[n - 3] - hc.x, renderer.throwPts[n - 2] - hc.y) < 2.7;
    } else renderer.throwPts.length = 0;
  }
  if (!net) hud.net('', 0);
  if (state !== 'menu') { hud.onEvents(sim, sim.events); }
  if (state === 'play') sound.handle(sim.events, focus.x, focus.y, sim.human);
  renderer.render(Math.min(1, acc / DT), state === 'paused' ? 0 : dt, focus);
  if (state !== 'menu') hud.update(sim, renderer, dt);
  if (hud.jolt > 0) { renderer.shake(hud.jolt * 0.45); if (sticks === padState) rumble(hud.jolt); hud.jolt = 0; }
  // the game-drawn reticle, only while the mouse is captured and the player is on foot
  const rc = state === 'play' && captured() ? sim.humanChar() : null;
  const rcCar = rc && rc.car >= 0 ? sim.charCar(rc) : null;
  if (rc && (rc.car < 0 || (rcCar && (rcCar.type === CAR_TANK || CARS[rcCar.type].bike || CARS[rcCar.type].heli || CARS[rcCar.type].mount || rcCar.driver !== rc.id))) && renderer.project(rc.x + Math.cos(aim.ang) * aim.dist, rc.y + Math.sin(aim.ang) * aim.dist, rc.z + 0.5, pt2)) {
    reticle.style.display = 'block';
    reticle.style.transform = `translate(${pt2.x}px, ${pt2.y}px)`;
  } else reticle.style.display = 'none';
  sim.events.length = 0;
}

{ const m = params.get('menu'); if (m === 'practice') { menuView = 'practice'; const u = new URL(location.href); u.searchParams.delete('menu'); history.replaceState(null, '', u.toString()); } }
buildMenu();
setState('menu');
void askOnline();
// (looking round a map: into the match at once, and kept from harm)
if (viewing) startMatch();
requestAnimationFrame(frame);
// Installed, or visited once, the game is kept by the browser: practice then works with no connection.
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
// a link to a match: join it (the server says which map it is on)
{
  const code = params.get('game');
  if (code) void joinByCode(code);
}
// Debug hook used for automated playtesting: step the match by hand and snap the camera.
(window as any).__game = {
  get sim() { return sim; }, get net() { return net; }, quickPlay, joinOnline, renderer, settings, startMatch, get state() { return state; }, map, aim,
  /** Dev check: model faces that share a plane and would flicker (empty when there are none). */
  zcheck() { return renderer.zcheckModels(); },
  advance(secs: number) {
    const n = Math.round(secs / DT);
    for (let i = 0; i < n; i++) {
      const hc = sim.humanChar();
      if (hc && !sim.over) applyInput(hc);
      sim.step();
      if (i < n - 30) sim.events.length = 0;
    }
    const fc = sim.humanChar();
    if (fc) { const car = sim.charCar(fc); renderer.cam.x = fc.x; renderer.cam.y = fc.y; renderer.cam.z = car ? car.z : fc.z; }
    last = performance.now();
    return sim.time;
  },
};
