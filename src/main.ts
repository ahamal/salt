// Entry point: menus, input, the fixed-step loop, and wiring sim -> renderer/HUD/sound.
import { decodeMap, LoadedMap } from './map/format';
import { Sim } from './sim/sim';
import { DT, MatchCfg, defaultCfg, Char } from './sim/defs';
import { CARS, CAR_TANK } from './sim/data/vehicles';
import { Wp } from './sim/data/weapons';
import { Renderer } from './render/renderer';
import { Mat } from './sim/world';
import { MODES } from './sim/data/modes';
import { minimapCanvas } from './render/worldmesh';
import { paperMap } from './render/papermap';
import { Hud } from './render/hud';
import { Sound } from './render/audio';
import type { Early } from './early';
import { NetClient } from './net/client';
import { wsConn } from './net/transport';
import type { Conn } from './net/transport';
import { hostMatch, joinPeer, Hosted } from './net/p2p';
import { emptyInput } from './sim/defs';
import { Sticks, noSticks, readPad, rumble, TouchPad } from './input/sticks';
import { Flavor, FLAVORS, flavorOf, flavorUrl } from './flavor';
import type { Mode } from './sim/data/modes';
import { Scheme, save, settings } from './settings';
import { makeScreens, Page, Private } from './ui/screens';

type State = 'menu' | 'play' | 'paused' | 'end';
const early = (globalThis as unknown as { __early?: Early }).__early;
/** Fetch and decode a compiled map (built by `npm run maps`). */
async function loadMap(id: string): Promise<LoadedMap> {
  const ahead = early?.id === id ? await early.map : null, base = `${import.meta.env.BASE_URL}maps/${id}`; // (begun already, as a rule: early.ts)
  let bytes = ahead;
  if (!bytes) { const res = await fetch(`${base}.map`); if (!res.ok) throw new Error(`map "${id}" not found (${res.status}); run "npm run maps"`); bytes = new Uint8Array(await res.arrayBuffer()); }
  const map = decodeMap(bytes); map.tilesAt = `${base}/`; return map;
}
/** The game this page is showing: its name, its words and its maps (see flavor.ts). */
const flavor = flavorOf(location.search);
document.title = flavor.name;
document.body.classList.add('in-' + flavor.id);
const params = new URLSearchParams(location.search);
/** The servers' word on who is playing (null until they answer; false if they cannot be reached). */
let online: { matches: number; players: number } | null | false = null;
/** Every screen that is not the match. What their buttons do is here; what they look like is there. */
const ui = makeScreens(document.getElementById('ui')!, {
  flavor, maps: () => mapList.filter(offered), mapId: () => mapId, sim: () => sim, online: () => online,
  net: () => (net ? { lobby: net.lobby, seat: net.seat, code: netCode, link: net.link, admin: m => net?.admin(m) } : null),
  hands: () => (touch?.used || matchMedia('(pointer: coarse)').matches ? 'thumbs' : sticks === padState ? 'pad' : 'keys'),
  canHost: typeof RTCPeerConnection !== 'undefined' && typeof Worker !== 'undefined' && !('ontouchstart' in window),
  start: () => void enterMatch(), resume: () => setState('play'), leave: to => void leaveMatch(to), quick: mode => void quickPlay(mode), join: code => void joinByCode(code), create: p => void createMatch(p),
  // (another map means the page again, back where the choice was made)
  otherMap: id => { settings.map = id; save(); const u = new URL(location.href); u.searchParams.delete('map'); u.searchParams.set('menu', 'practice'); void ui.cover().then(() => { location.href = u.toString(); }); },
  // the other city is the same page, showing that game
  land: (f: Flavor) => { const u = flavorUrl(location.href, f); for (const k of ['map', 'menu', 'game', 'tried', 'view', 'at', 'drive']) u.searchParams.delete(k); void ui.cover().then(() => { location.href = u.toString(); }); },
  tune: () => { sound.setMuted(settings.muted); applyTune(); },
});
// (one quiet word until the city has loaded; the front screen flies in then: ui.open below)
ui.wait('');
interface MapEntry { id: string; title: string; players: [number, number] }
/** Whether this game offers its players that map. */
const offered = (m: MapEntry) => flavor.maps.includes(m.id);
let mapList: MapEntry[] = [];
try { mapList = (await early?.index as MapEntry[] | undefined) ?? await (await fetch(`${import.meta.env.BASE_URL}maps/index.json`)).json(); } catch { /* the picker is simply empty */ }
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
  ui.wait(`The city could not be opened. ${(err as Error).message}`);
  throw err;
}
const canvas = document.getElementById('view') as HTMLCanvasElement;
const paper = flavor.id === 'kathmandu', mapImg = paper ? paperMap(map.world) : minimapCanvas(map.world);
const hud = new Hud(mapImg, paper ? mapImg : minimapCanvas(map.world, true), flavor.died, paper, paper ? (await import('./render/placenames')).placeNames(mapId) : null);
const sound = new Sound();
sound.muted = settings.muted;

function scheme(): Scheme {
  // a saved choice of a scheme that no longer exists falls back to mouse aim
  return settings.scheme === 'mouse' ? 'mouse' : 'direct';
}

/** ?view=1 on the address: a map to look round. Straight in, the bots stand still as dummies, the streets are empty, no police, no clock, and nothing hurts you. */
let viewing = params.get('view') === '1';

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
/** Where the match servers are: this site by default, or ?server=ws://host:port for another (a local one, say). */
// (while working on the game the page and the match server are two programs: `npm run server` listens on 8787)
const serverBase = (params.get('server') || (import.meta.env.DEV ? `http://${location.hostname}:8787` : location.origin)).replace(/\/$/, '');
const httpBase = serverBase.replace(/^ws/, 'http'), wsBase = serverBase.replace(/^http/, 'ws');
let net: NetClient | null = null;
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
let padPause = false, padMap = false, padGo = false, padBack = false, padWay: Sticks['way'] = '';
const touch: TouchPad | null = ('ontouchstart' in window || new URLSearchParams(location.search).has('touch'))
  ? new TouchPad(document.body, (what, e) => { if (what === 'map') { if (!e || !hud.pressMap(e.clientX, e.clientY)) hud.toggleMap(); } else if (state === 'play') setState('paused'); })
  : null;
const usingKeys = () => { if (!touch || !touch.used) sticks = null; };
window.addEventListener('keydown', usingKeys);
window.addEventListener('mousedown', e => { if ((e as MouseEvent & { pointerType?: string }).pointerType !== 'touch') usingKeys(); });

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Enter', 'ControlLeft', 'ShiftLeft']);
window.addEventListener('keydown', e => {
  if (state === 'play' && GAME_KEYS.has(e.code)) e.preventDefault();
  if (state !== 'play' && ui.key(e)) return;
  if (e.repeat) return;
  keys.add(e.code);
  sound.init();
  if (e.code === 'Escape' && !hud.mapOpen) setState('paused');
  if (e.code === 'Tab' && state === 'play') hud.toggleMap();
  if (e.code === 'Escape' && hud.mapOpen) hud.toggleMap(false);
  if (e.code === 'KeyM') { settings.muted = !settings.muted; sound.setMuted(settings.muted); save(); ui.refresh(); }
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
  if (document.pointerLockElement !== canvas && state === 'play' && wantsCapture() && !(hud.mapOpen && canDrop())) setState('paused');
});
/** A click on the whole map drops you there: while looking round, and in any match here while working on the game. Never online, nor in a match on the public site. */
const canDrop = () => !net && (viewing || import.meta.env.DEV);
hud.canDrop = canDrop;
// (the mouse is let go while the map is up, so that there is a pointer to click with)
hud.onMap = open => { if (!canDrop() || state !== 'play') return; if (open) release(); else capture(); };
hud.onDrop = (x, y) => {
  const c = sim.humanChar(); if (!c || state !== 'play' || !drop(x, y)) return;
  renderer.snap(c.x, c.y, c.z, c.h); faceChar = -1; hud.toggleMap(false);
};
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

// ------------------------------------------------------------------ the screens round a match
async function askOnline() {
  try { const res = await fetch(`${httpBase}/api/list`); const j = await res.json(); if (!res.ok || !j.matches) throw new Error(); online = { matches: j.matches.length, players: j.players }; }
  catch { online = false; }
  if (state === 'menu' && !net) ui.refresh();
}
/** Which search for a match is the one in hand: stopping one, or starting another, makes the answer to an older one be ignored. */
let search = 0;
const stopSearch = () => { search++; toMenu(); };
/** Say how the search goes, while the menus are up (between attempts to get back into a match the last picture stands instead). */
const seek = (text: string) => { if (state === 'menu') ui.wait(text, stopSearch); };
/** Back to the menus with a word on why. */
const giveUp = (why: string, page: 'home' | 'friends' = 'home') => { if (state !== 'menu') return void leaveMatch(page).then(() => ui.tell(why)); toMenu(page); ui.tell(why); };

/** Find out which map a match is on, and join it. */
async function joinByCode(code: string) {
  const mine = ++search; seek('Looking for their match…');
  try { const res = await fetch(`${httpBase}/api/where/${encodeURIComponent(code)}`); const j = await res.json(); if (mine !== search) return; if (!res.ok) throw new Error(j.error || 'No such match.'); joinOnline(code, j.map, j.p2p ? 'peer' : 'server'); }
  catch (err) { if (mine === search) giveUp(`Could not join that match. ${(err as Error).message || ''}`.trim()); }
}

/** Make a match for friends, on the servers or in this page. */
async function createMatch(priv: Private) {
  const mine = ++search; seek('Making it…');
  try {
    const res = await fetch(`${httpBase}/api/${priv.here ? 'host' : 'create'}`, { method: 'POST', body: JSON.stringify(priv.here ? { ...priv, map: mapId } : priv) });
    const j = await res.json(); if (mine !== search) return;
    if (!res.ok || !j.code) throw new Error(j.error || 'No answer from the server.');
    if (!priv.here) { joinOnline(j.code, j.map); return; }
    // hosting here: the match runs in a worker in this page, on a copy of the map file
    leaveNet();
    const bytes = await (await fetch(`${import.meta.env.BASE_URL}maps/${mapId}.map`)).arrayBuffer();
    const h = await hostMatch(bytes, j.settings, `${wsBase}/sig/${j.code}?key=${j.key}`, text => hud.say('RELAY', text, 3, 1));
    if (mine !== search) { h.close(); return; }
    hosted = h;
    joinOnline(j.code, mapId, { conn: h.conn });
  } catch (err) { if (mine === search) giveUp(`Could not make the match. ${(err as Error).message || ''}`.trim(), 'friends'); }
}

function setState(s: State, page: Page = 'home') {
  state = s;
  document.body.classList.toggle('playing', s === 'play');
  hud.setVisible(s !== 'menu');
  if (s === 'play') ui.hide(); else ui.go(s === 'paused' ? 'pause' : s === 'end' ? 'end' : net?.lobby?.state === 'waiting' ? 'lobby' : page);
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
    if (!mapList.some(m => m.id === want) || params.get('game') === code && params.get('tried') === want) { giveUp(`That match is on a map this page does not have (${want}).`); return; }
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
    seek('Connecting to the host…');
    netHow = 'peer'; netCode = code; peerBusy = true; const mine = search;
    joinPeer(`${wsBase}/sig/${code}`).then(conn => { peerBusy = false; if (mine === search) joinOnline(code, want, { conn }); else conn.close(); }, err => { peerBusy = false; if (mine === search && state === 'menu') giveUp((err as Error).message); });
    return;
  }
  netHow = how === 'server' ? 'server' : hosted ? 'host' : 'peer';
  const cl = new NetClient(how === 'server' ? wsConn(new WebSocket(`${wsBase}/ws/${code}`)) : how.conn, map, { name: settings.name && settings.name !== 'You' ? settings.name : 'Player', token: sessionStorage.getItem(tokenKey) || '', steerAssist: settings.assist, autoTarget: settings.autoTarget, reticle: scheme() === 'mouse' });
  cl.clock = () => performance.now();
  net = cl; netCode = code;
  cl.onMatch = () => {
    if (net !== cl || !cl.sim) return;
    sessionStorage.setItem(tokenKey, cl.token);
    sim.restoreWorld();
    sim = cl.sim;
    renderer.reset(sim);
    applyTune();
    endT = 0; faceChar = -1; retry = null;
    lobbyKey = '';
    const waiting = cl.lobby?.state === 'waiting', back = state !== 'menu';
    // (whether it is waiting or being played may only be heard a moment later: until then nothing is assumed, and the frame loop below does it)
    if (waiting || back) setState(waiting ? 'menu' : 'play'); else if (cl.lobby) void enterOnline('online');
    const u = new URL(location.href); u.searchParams.set('game', code); u.searchParams.delete('tried'); history.replaceState(null, '', u.toString());
    if (back && state === 'play') hud.say(MODES[sim.cfg.mode].title.toUpperCase(), 'online', 2.2, 2);
  };
  seek('Connecting…');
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
async function quickPlay(mode?: Mode) {
  const mine = ++search; seek('Finding a match…');
  try {
    const res = await fetch(`${httpBase}/api/quick?${flavor.maps.length === 1 ? 'map' : 'prefer'}=${encodeURIComponent(flavor.maps.includes(mapId) ? mapId : flavor.maps[0])}${mode ? `&mode=${mode}` : ''}`);
    const j = await res.json(); if (mine !== search) return;
    if (!res.ok || !j.code) throw new Error(j.error || 'No answer from the server.');
    joinOnline(j.code, j.map);
  } catch (err) {
    if (mine === search) giveUp(`Could not reach the match server. ${(err as Error).message || ''}`.trim());
  }
}

/** ?at=x,y while looking round: start there, or at the nearest place somebody fits, and with &drive=1 at the wheel of a car. The map viewer's Play uses it. */
function dropIn() {
  const at = params.get('at')?.split(',').map(Number);
  if (at && at.every(Number.isFinite)) drop(at[0], at[1], params.get('drive') === '1');
}
/** Put the player down here, on foot or at the wheel of a car, or at the nearest place somebody fits. False if there is none near. */
function drop(ax: number, ay: number, drive = false): boolean {
  const me = sim.players.find(p => !p.bot), c = me && sim.playerChar(me), w = map.world, G = w.ground, room = drive ? 1.2 : 0.3;
  if (!c) return false;
  const fits = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([a, b]) => w.inb(Math.floor(x + a * room), Math.floor(y + b * room)) && Math.abs(w.surface(x + a * room, y + b * room, w.lv - 0.1) - G) < 0.05) && w.hitMat !== Mat.Water && !!map.nav.reach[map.nav.nodeAt(x, y, G)];
  if (!map.nav.known) map.nav.flood(map.nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z)); // (nowhere shut in)
  for (let r = 0; r < 30; r += 0.5) for (let k = 0, n = Math.max(1, Math.round(r * 6)); k < n; k++) {
    const x = ax + Math.cos((k / n) * Math.PI * 2) * r, y = ay + Math.sin((k / n) * Math.PI * 2) * r; if (!fits(x, y)) continue;
    const car = sim.charCar(c); if (car) { if (car.driver === c.id) car.driver = -1; if (car.rider === c.id) car.rider = -1; c.car = -1; }
    c.door = c.climb = 0; c.onCar = -1; c.mantleT = c.drownT = c.rollT = 0; c.vx = c.vy = c.vz = 0; c.grounded = true; c.fallFrom = G;
    c.x = c.px = x; c.y = c.py = y; c.z = c.pz = G; if (drive) sim.enterCar(c, sim.addCar(1, x, y, G, -Math.PI / 2)); return true;
  }
  return false;
}

/** A new match against bots, made ready but not yet begun. */
function setUp() {
  // (looking round, nobody has pressed anything yet, and a browser lets nothing be heard before that: the sound is set up once there is something to see)
  if (viewing) setTimeout(() => sound.init(), 1500); else sound.init();
  sound.setMuted(settings.muted);
  leaveNet();
  sim.restoreWorld(); // the map is shared: mend what the last match broke
  sim = new Sim(map, makeCfg(true));
  renderer.reset(sim);
  applyTune();
  endT = 0; faceChar = -1;
  if (viewing) dropIn();
}
/**
 * Into a match from the menus, without a cut: the cards leave and the screen fades out; in the dark the match is made, the camera is put
 * with the player and the streets there are drawn, with nobody moving yet; then the game fades in as the camera comes down to the player.
 */
let entering = false, streets: { from: number; last: number; good: number; least: number; then: () => void } | null = null;
async function enterMatch() {
  if (entering) return;
  entering = true;
  sound.init(); // (now, while it still counts as the player's own press)
  try {
    await ui.cover();
    setUp();
    await overhead(700);
    setState('play');
    announce();
  } finally { entering = false; renderer.aloft = false; ui.uncover(); }
}
/** In the dark: the camera high over the player, and the streets there drawn, before anything is seen. Not sooner than `least` ms. */
function overhead(least: number) {
  const c = sim.humanChar();
  if (c) renderer.snap(c.x, c.y, c.z, c.h);
  if (!ui.calm) { renderer.arrive = 1; renderer.aloft = true; }
  return new Promise<void>(then => { streets = { from: performance.now(), last: performance.now(), good: 0, least, then }; });
}
/** The same into a match that is running on a server already: it does not wait for us, so the dark is shorter. */
async function enterOnline(word: string) {
  if (entering) return;
  entering = true;
  const here = net, still = () => net === here && !!net && net.sim === sim;
  try {
    await ui.cover();
    if (still()) await overhead(300);
    if (!still()) return;
    if (net!.lobby?.state === 'waiting') { setState('menu'); return; } // (it is waiting for its host after all)
    setState('play');
    hud.say(MODES[sim.cfg.mode].title.toUpperCase(), word, 2.2, 2);
  } finally { entering = false; renderer.aloft = false; ui.uncover(); }
}
/** Out of a match, the same way: dark, and then the menus. */
async function leaveMatch(page: Page = 'home') {
  if (entering) return;
  entering = true;
  try {
    await ui.cover();
    toMenu(page);
    const c = sim.playerChar(sim.players[watch % sim.players.length]); if (c) renderer.snap(c.x, c.y, c.z, c.h);
    await new Promise<void>(then => { streets = { from: performance.now(), last: performance.now(), good: 0, least: 200, then }; });
  } finally { entering = false; ui.uncover(); }
}
function startMatch() { setUp(); setState('play'); announce(); }
function announce() {
  if (viewing) hud.say('LOOK AROUND', 'nothing can hurt you', 2.2, 2);
  else hud.say(MODES[sim.cfg.mode].title.toUpperCase(), sim.cfg.mode === 'tag' ? 'you start as IT — run' : 'go', 2.2, 2);
}
function toMenu(page: Page = 'home') {
  leaveNet();
  search++; viewing = false;
  { const u = new URL(location.href), old = ['game', 'view', 'at', 'drive'].filter(k => u.searchParams.has(k)); if (old.length) { for (const k of old) u.searchParams.delete(k); history.replaceState(null, '', u.toString()); } }
  sim.restoreWorld();
  sim = new Sim(map, makeCfg(false));
  renderer.reset(sim);
  setState('menu', page);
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
  dt = Math.min(dt, 0.1); // (one long wait, as while a map is being made ready, is not three seconds of slow ones)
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
    touch.lefty = settings.lefty;
    touch.show(state === 'play');
    if (touch.used) sticks = touch.s;
  }
  if (live && !(touch && touch.used)) sticks = padState;
  if (sticks !== padState) { padPause = padMap = padGo = padBack = false; padWay = ''; return; }
  // Start pauses and resumes; Back opens the map. On a page the left stick or the arrows move, A presses and B goes back
  if (padState.pause && !padPause) { if (state === 'play') setState('paused'); else if (state === 'paused') setState('play'); }
  if (padState.map && !padMap && state === 'play') hud.toggleMap();
  const way = Math.abs(padState.lx) > 0.6 ? (padState.lx > 0 ? 'right' : 'left') : Math.abs(padState.ly) > 0.6 ? (padState.ly > 0 ? 'down' : 'up') : padState.way;
  if (state !== 'play') { if (way && way !== padWay) ui.pad(way); if (padState.jump && !padGo) ui.pad('press'); if (padState.roll && !padBack) ui.pad('back'); }
  padWay = way; padBack = padState.roll;
  padPause = padState.pause; padMap = padState.map; padGo = padState.jump;
}

/** A phone held upright: the page asks for it to be turned, and a match against bots waits meanwhile. */
const upright = matchMedia('(orientation: portrait) and (pointer: coarse) and (max-width: 600px)');
document.getElementById('turnpause')!.onclick = () => setState('paused');
let killer = -1;
let lastFrameAt = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  // (never less than nothing: after a long load the first frame's time can be from before `last` was taken, and a step backwards threw the camera out of the map)
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  pollSticks();
  autoQuality((now - lastFrameAt) / 1000); lastFrameAt = now;
  if (entering && !net && sim.cfg.replica) { /* (on the way out) */ }
  else if (!net && sim.cfg.replica && state !== 'menu') {
    // Between attempts to get back into a match: the last picture stands, and nothing here may step it.
    if (retry && now < retry.until) {
      hud.net('lost', 0);
      if (now >= retry.next && !peerBusy) { retry.next = now + 2000; const r = retry; joinOnline(netCode, mapId, netHow === 'peer' ? 'peer' : 'server'); retry = r; }
    } else if (!peerBusy || !retry) { retry = null; giveUp('The connection to the match was lost.'); void askOnline(); }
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
    } else if ((net.state === 'refused' || dropped) && !entering) {
      retry = null;
      const why = net.state === 'refused' ? ['', 'This page is out of date. Reload it and try again.', 'That match is full.', 'You were removed from the match.', 'That match has ended.'][net.refused] || (net.refused === 9 ? 'This page and the server have different versions of the map. Reload the page.' : 'The server refused the connection.') : 'The connection to the match was lost.';
      giveUp(why); void askOnline();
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
            if (lb.state === 'waiting') { if (state !== 'menu' || ui.at === 'wait') setState('menu'); else if (ui.at === 'lobby') ui.refresh(); }
            else if (state === 'menu') void enterOnline('go');
            else if (state === 'end') ui.refresh();
          }
        }
        if (sim.over && state === 'play') { endT += dt; if (endT > 2.2) setState('end'); }
        if (!sim.over && state === 'end') { endT = 0; void enterOnline('go'); }
        hud.net(net.link, net.ping);
      }
    }
  } else if (!entering && !sim.cfg.replica && !(state === 'play' && upright.matches) && (state === 'play' || state === 'menu' || state === 'end')) {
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
  // (a page that covers the whole city: nothing behind it need be drawn)
  if (!ui.solid || warm || entering) renderer.render(Math.min(1, acc / DT), state === 'paused' ? 0 : dt, focus);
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
  if (warm) warmUp();
  if (streets) { const s = streets, t = performance.now(); s.good = t - s.last < 45 ? s.good + 1 : 0; s.last = t; if (t - s.from > s.least && s.good >= 8 || t - s.from > 1800) { streets = null; s.then(); } }
}
/**
 * The first pictures of the city are slow: its near streets are made and its materials sent to the graphics card. That is done behind the
 * loading word, and the first page is put up once the pictures come steadily (or after five seconds, on a machine where they never do).
 */
let warm: { from: number; last: number; good: number } | null = null;
function warmUp() {
  const w = warm!, now = performance.now(); w.good = now - w.last < 45 ? w.good + 1 : 0; w.last = now;
  if (w.good >= 10 || now - w.from > 5000) { warm = null; ui.open(firstPage); }
}
const firstPage = params.get('menu') === 'practice' ? 'practice' : 'home';

setState('menu');
if (params.get('game') || viewing) ui.open(firstPage); else warm = { from: performance.now(), last: performance.now(), good: 0 };
if (params.get('menu')) { const u = new URL(location.href); u.searchParams.delete('menu'); history.replaceState(null, '', u.toString()); }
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
  drop, get sim() { return sim; }, get net() { return net; }, quickPlay, joinOnline, renderer, settings, startMatch, ui, get state() { return state; }, map, aim,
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
