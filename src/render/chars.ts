// People in the game, drawn with the figures of the art direction (docs/ART_DIRECTION.md
// sections 6 and 7) and posed from what the simulation says each one is doing. Everything a
// pose is worked out from is something a network client is also sent about other people, so
// somebody else's player moves the same as your own.
import * as THREE from 'three';
import { Char, KIND_PLAYER, KIND_PED, KIND_COP } from '../sim/defs';
import { PEOPLE } from '../sim/data/people';
import { Wp, WDEF } from '../sim/data/weapons';
import { Figure, Look, Weapon, ringMesh } from './art/people';
import { PAL } from './art/palette';
import type { Models } from './models';

const pick = (a: number[], n: number) => a[((Math.floor(n) % a.length) + a.length) % a.length];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SHORTS = [0x2e86de, 0xe17055, 0x00b894, 0x6c5ce7, 0xfdcb6e, 0x2d3436];
const TOWEL = [0, 0xff6b6b, 0x4ecdc4, 0xffd166, 0xf5f1e6];

/** How somebody is dressed: a player in their colour, an officer, or one of the people of the city by their kind. */
export function lookFor(c: Char): Look {
  const id = Math.abs(c.id), hair = pick(PAL.hair, id * 7 + 3);
  if (c.kind === KIND_PLAYER) return { top: c.color, legs: 0x22252b, skin: pick(PAL.skin, c.player * 3 + 1), hair: pick(PAL.hair, c.player * 5 + 1) };
  const skin = c.ai && c.ai.skin ? c.ai.skin : pick(PAL.skin, id);
  if (c.kind === KIND_COP) return { top: c.color, legs: 0x141a24, skin, hair, hat: c.swat ? 'helmet' : 'officer', hatCol: c.swat ? 0x0d0f12 : 0x16306e, vest: c.swat };
  const who = c.ai && c.ai.role != null ? PEOPLE[c.ai.role] : null;
  if (!who) return { top: c.color, legs: 0x39424e, skin, hair };
  const k: Look = { top: c.color, legs: who.legs, skin, hair, hat: who.hat, hatCol: who.hatCol, item: who.item };
  switch (who.name) {
    case 'Tourist': case 'Jogger': k.shortSleeves = k.shorts = true; break;
    case 'Beachgoer': k.shortSleeves = k.shorts = true; k.legs = pick(SHORTS, id); break; // (their table entry gives bare legs: here that is shorts in some bright colour)
    case 'Skater': case 'Dock worker': case 'Builder': case 'Islander': k.shortSleeves = true; break;
    case 'Street vendor': k.shortSleeves = true; k.apron = 0x2e86c1; break;
    case 'Old-timer': k.hair = PAL.hair[4]; break;
    case 'Doctor': k.coat = 0xf5f1e6; break;
    case 'Mechanic': k.bib = true; k.top = 0x7f8c8d; break;
    case 'Paramedic': k.itemCol = 0xd22b2b; k.stripe = 0xdfe6e9; break;
    case 'Firefighter': k.stripe = 0xdfe6e9; break;
    case 'Priest': k.collar = true; break;
    case 'Security guard': k.badge = true; break;
    case 'Lifeguard': k.shortSleeves = k.shorts = true; k.item = 'float'; break;
  }
  return k;
}

const HELD: Weapon[] = ['pistol', 'smg', 'shotgun', 'rocket', 'flamer', 'molotov', 'grenade', 'electro'];

/** Somebody new to draw: their figure, and for a player the ring under them and the outline that shows through walls. */
export function makeCharArt(c: Char, models: Models, scene: THREE.Scene): THREE.Group {
  const g = new THREE.Group(), fig = new Figure(lookFor(c));
  g.add(fig.root);
  const who = c.kind === KIND_PED && c.ai && c.ai.role != null ? PEOPLE[c.ai.role] : null;
  if (who && who.name === 'Skater') models.part(g, 0.42, 0.03, 0.13, 0, 0.02, 0, 0x8e5a2b, false);
  if (who && c.ai.towel) { const tw = models.part(g, 1.0, 0.02, 0.52, 0.1, 0.012, 0, TOWEL[c.ai.towel] ?? 0xf5f1e6, false); tw.name = 'towel'; tw.visible = false; }
  if (c.kind === KIND_PLAYER) {
    const ring = ringMesh(c.color); ring.name = 'ring'; g.add(ring);
    // while nothing can hurt them: a pale ring outside their own (the figure itself stays drawn)
    const shield = ringMesh(0xdff3ff); shield.name = 'shield'; shield.scale.setScalar(1.45); shield.position.y = 0.035; shield.visible = false; g.add(shield);
    // A silhouette that draws only where a wall is in the way: for the local player alone, once
    // the camera's own test says their body has been hidden for a moment.
    const sil = new THREE.Mesh(models.box, models.xrayMat(c.color));
    sil.scale.set(0.3, 0.8, 0.38); sil.position.y = 0.42; sil.renderOrder = 20; sil.name = 'sil'; sil.visible = false;
    g.add(sil);
  }
  g.userData = { fig, hp: c.hp + c.armor, sitY: 0, old: who?.name === 'Old-timer', skip: 0 };
  scene.add(g);
  return g;
}

/** Take somebody off the screen for good. */
export function dropCharArt(g: THREE.Group, scene: THREE.Scene) { scene.remove(g); (g.userData.fig as Figure | undefined)?.dispose(); }

/**
 * Pose somebody for this frame. `far` people are moved every other frame, which cannot be seen
 * at that size and halves the work in a crowd.
 */
export function poseChar(c: Char, g: THREE.Group, dt: number, time: number, local: boolean, hidden: boolean, far: boolean, byPos: (id: number) => Char | undefined) {
  const ud = g.userData, fig = ud.fig as Figure, s = fig.s;
  const ring = g.getObjectByName('ring'), sil = g.getObjectByName('sil'), towel = g.getObjectByName('towel');
  const pa = c.kind === KIND_PED ? c.ai : null;
  const sp = Math.hypot(c.vx, c.vy), going = wrap(Math.atan2(c.vy, c.vx) - c.h);
  const swim = !c.dead && c.drownT > 0 && c.mantleT <= 0;
  const sit = !c.dead && !!pa && pa.mode === 'post' && !!pa.sit && !pa.back;
  s.dead = c.dead; s.deadPose = c.id % 3;
  s.speed = sit || c.door === 4 ? 0 : sp; s.moveA = sp > 0.05 ? going : 0;
  s.sprint = c.sprinting && sp > 3;
  s.swim = swim;
  s.air = !c.dead && !c.grounded && c.climb === 0 && !swim && c.mantleT <= 0 && c.onCar < 0;
  s.rollT = c.dead ? 0 : c.rollT; if (c.rollT > 0 && sp > 0.2) s.rollA = going;
  // knocked down while dazed, getting up as it wears off; or held face down under arrest
  s.down = c.arrestT > 0 ? 1 : Math.min(1, Math.max(0, c.stunT) * 2.5);
  s.cower = !!pa && (pa.mode === 'cower' || !!pa.kneel);
  // (a client is not told that somebody is fleeing, only how fast they go: an ordinary walker going at a run is running away)
  s.flee = !!pa && !s.cower && (pa.mode === 'flee' || (pa.mode === undefined && sp > 2.6 && pa.role != null && PEOPLE[pa.role].pace < 2));
  s.stoop = ud.old ? 1 : 0;
  s.reload = c.kind === KIND_PLAYER && c.reloadT > 0 ? 1 - c.reloadT / Math.max(0.1, WDEF[c.reloadWp]?.reload ?? 1) : -1;
  // what is in their hands
  let w: Weapon = 'none';
  if (c.kind === KIND_PLAYER) w = c.climb !== 0 || c.door >= 3 ? 'none' : HELD[c.wp] ?? 'pistol';
  else if (c.kind === KIND_COP) w = c.swat ? 'smg' : 'pistol';
  else if (pa && pa.mode === 'fight') w = 'pistol';
  if (w !== fig.weapon) fig.setWeapon(w);
  s.throwReady = (w === 'molotov' || w === 'grenade') && !!c.input && !!c.input.fire;
  // sitting on the ground where they have settled: legs out in front
  s.seat = sit ? 3 : 0; s.legs = sit ? [84, -6] : null;
  ud.sitY += ((sit ? -0.25 : 0) - ud.sitY) * Math.min(1, dt * 8);
  fig.root.position.y = ud.sitY;
  if (towel) towel.visible = sit;
  // hurt since the last frame: a flinch away from whoever did it
  const hp = c.hp + c.armor;
  if (hp < ud.hp - 0.5 && !c.dead) { const by = byPos(c.lastBy); fig.flinch(by ? wrap(Math.atan2(by.y - c.y, by.x - c.x) - c.h) : Math.PI); }
  ud.hp = hp;
  if (c.dead && !ud.wasDead) { const by = byPos(c.lastBy); s.downA = by ? wrap(Math.atan2(c.y - by.y, c.x - by.x) - c.h) : 0; }
  ud.wasDead = c.dead;
  // climbing into a car: duck down into the seat
  const duck = c.door === 4 ? 1 - Math.max(0, c.doorT) / 0.12 : 0;
  fig.root.scale.setScalar(1 - Math.min(1, Math.max(0, duck)) * 0.55);
  // the particular thing they are doing, the most pressing first
  const role = pa && pa.role != null ? PEOPLE[pa.role] : null;
  s.fallV = c.grounded ? 0 : Math.max(0, -c.vz);
  s.act = c.dead ? '' : c.arrestT > 0 ? 'arrest' : c.burnT > 0 ? 'burn' : c.mantleT > 0 ? 'mantle' : c.climb !== 0 ? 'ladder' : c.door === 2 ? 'door' : c.door === 3 ? 'drag' : c.door === 4 ? 'getin'
    : c.onCar >= 0 ? 'roof' : c.kind === KIND_PLAYER && c.winded ? 'winded'
    : pa && pa.kneel ? 'help' : pa && pa.mode === 'gawk' ? 'gawk' : pa && role && role.temper === 'guard' && pa.mode !== 'fight' && sp < 0.3 ? 'guard'
    : pa && pa.mode === 'post' && role && (role.name === 'Builder' || role.name === 'Mechanic') && sp < 0.2 ? 'work' : role && role.name === 'Skater' && sp > 0.5 ? 'skate' : '';
  if (s.act === 'help') s.cower = false;
  if (ring) ring.visible = !c.dead;
  if (sil) sil.visible = local && hidden && !c.dead;
  // (the pale ring is steady, and blinks through its last second as a warning)
  const shield = g.getObjectByName('shield');
  if (shield) shield.visible = !c.dead && c.invulnT > 0 && (c.invulnT > 1 || Math.floor(time * 8) % 2 === 0);
  fig.root.visible = c.dead || !(c.invisT > 0 && Math.floor(time * 8) % 2 !== 0);
  if (far) { ud.skip ^= 1; if (ud.skip) { ud.owed = dt; return; } dt += ud.owed ?? 0; ud.owed = 0; }
  fig.update(dt);
}

/** A shot was fired from this spot: whoever is standing there kicks back, or lets go of what they were about to throw. */
export function shotBy(g: THREE.Group) { const fig = g.userData.fig as Figure; if (fig.weapon === 'molotov' || fig.weapon === 'grenade') fig.throwNow(); else fig.fire(); }
