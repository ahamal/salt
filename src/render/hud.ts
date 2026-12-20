// DOM heads-up display: scores, timer, wanted level, health, weapon, kill feed,
// minimap, arrows pointing at other players, and big announcements.
import type { Sim } from '../sim/sim';
import type { Renderer } from './renderer';
import { CARS, CAR_TANK } from '../sim/data/vehicles';
import { Ev, KIND_COP, TEAMS, CALLS, MOVE } from '../sim/defs';
import { WDEF, Wp, PT, WP_COUNT, ptName } from '../sim/data/weapons';
import { icon, PICKUP_PIC } from './art/icons';

// The picture set (art/icons.ts): the weapon on the panel is the same picture that is on its
// pickup, and a kill in the feed shows what did it. Each picture is drawn once and kept.
const PICS = new Map<string, string>();
const pic = (name: string, px: number, style = '') => { let u = PICS.get(name); if (!u) { u = icon(name, 128, '', true).toDataURL(); PICS.set(name, u); } return `<img src="${u}" width="${px}" height="${px}" style="vertical-align:middle;${style}">`; };
/** What picture stands for each way of dying. */
const CAUSE_PIC: Record<string, string> = { shot: 'pistol', rocket: 'rocket', grenade: 'grenade', electro: 'electro', fire: 'fire', roadkill: 'car', carexp: 'car', mine: 'mine', fall: 'fall', water: 'water', busted: 'star', shell: 'rocket', flame: 'flamer', molotov: 'molotov' };

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const el = (tag: string, cls = '', parent?: HTMLElement): HTMLElement => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};
const VERB: Record<string, string> = {
  shot: 'shot', rocket: 'blew up', roadkill: 'ran over', fire: 'torched', electro: 'fried', carexp: 'blew up',
  mine: 'mined', grenade: 'blew up', water: 'drowned', fall: 'dropped', tackle: 'flattened',
};
const SELF: Record<string, string> = {
  water: 'went for a swim', fall: 'fell to their death', busted: 'was busted', fire: 'burned', carexp: 'went up with the car',
  rocket: 'blew themselves up', grenade: 'blew themselves up', mine: 'hit a mine', shot: 'was shot by police', roadkill: 'was run down',
};
const MODE_NAME = { dm: 'Deathmatch', points: 'Points', tag: 'Tag', tdm: 'Teams', surv: 'Survivor', cap: 'Capture' };

/** Size in pixels of the full map's drawing (it is scaled to fit the window). */
const FULL = 720;

export class Hud {
  root: HTMLElement;
  private scores: HTMLElement; private timer: HTMLElement; private wanted: HTMLElement; private feed: HTMLElement;
  private hpBar: HTMLElement; private arBar: HTMLElement; private hpLbl: HTMLElement; private weapon: HTMLElement; private buffs: HTMLElement;
  private carinfo: HTMLElement; private carBar: HTMLElement; private carLbl: HTMLElement;
  private big: HTMLElement; private hint: HTMLElement; private mini: CanvasRenderingContext2D;
  private full!: HTMLElement; private fullG!: CanvasRenderingContext2D; private fullTitle!: HTMLElement;
  /** Is the full map showing? The match carries on underneath it. */
  mapOpen = false;
  private arrows: HTMLElement[] = []; private tags: HTMLElement[] = [];
  private weaponKey = ''; private buffKey = ''; private prizeKey = '';
  private prizeLine: HTMLElement | null = null; private prizeMark: HTMLElement | null = null;
  private feedItems: { e: HTMLElement; t: number }[] = [];
  private bigT = 0; private bigPri = 0;
  private scoreKey = '';
  private pt = { x: 0, y: 0 };
  private frame = 0;

  /** Open or close the full map (no argument: switch). */
  toggleMap(open = !this.mapOpen) {
    this.mapOpen = open;
    this.full.style.display = open ? '' : 'none';
  }

  constructor(private mapImg: HTMLCanvasElement) {
    const root = (this.root = document.getElementById('hud')!);
    root.innerHTML = '';
    this.scores = el('div', 'panel', root); this.scores.id = 'scores';
    const top = el('div', '', root); top.id = 'top';
    this.timer = el('div', '', top); this.timer.id = 'timer';
    this.wanted = el('div', '', top); this.wanted.id = 'wanted';
    this.feed = el('div', '', root); this.feed.id = 'feed';
    const st = el('div', 'panel', root); st.id = 'status';
    this.hpLbl = el('div', 'lbl', st);
    this.hpBar = el('i', '', el('div', 'bar', st));
    el('div', 'lbl', st).textContent = 'Armor';
    this.arBar = el('i', '', el('div', 'bar armor', st));
    this.stamBar = el('i', '', (this.stamWrap = el('div', 'bar stam', st)));
    this.weapon = el('div', '', st); this.weapon.id = 'weapon';
    this.buffs = el('div', '', st); this.buffs.id = 'buffs';
    this.carinfo = el('div', '', st); this.carinfo.id = 'carinfo';
    this.carLbl = el('div', 'lbl', this.carinfo);
    this.carBar = el('i', '', el('div', 'bar car', this.carinfo));
    const mini = el('div', 'panel', root); mini.id = 'mini';
    const mc = el('canvas', '', mini) as HTMLCanvasElement;
    mc.width = 176; mc.height = 176;
    this.mini = mc.getContext('2d')!;
    this.mini.imageSmoothingEnabled = false;
    // a click on the minimap opens the whole map; Tab does the same (the mouse may be captured)
    mini.title = 'Full map (Tab)';
    // (a click here must not also fire the weapon)
    for (const ev of ['mousedown', 'mouseup', 'click'] as const) mini.addEventListener(ev, e => { e.stopPropagation(); e.preventDefault(); if (ev === 'click') this.toggleMap(); });
    this.full = el('div', 'panel', root); this.full.id = 'fullmap'; this.full.style.display = 'none';
    const head = el('div', 'fmhead', this.full);
    this.fullTitle = el('span', '', head);
    const close = el('button', 'mapbtn', head); close.textContent = '✕'; close.title = 'Close (Tab)';
    for (const ev of ['mousedown', 'mouseup', 'click'] as const) close.addEventListener(ev, e => { e.stopPropagation(); e.preventDefault(); if (ev === 'click') this.toggleMap(false); });
    const fc = el('canvas', '', this.full) as HTMLCanvasElement;
    fc.width = FULL; fc.height = FULL;
    this.fullG = fc.getContext('2d')!;
    const lg = el('div', 'fmlegend', this.full);
    lg.innerHTML = '<i style="background:#ffe066"></i>weapons <i style="background:#ff6b6b"></i>health and armour <i style="background:#ff7ad9"></i>power-ups <i style="background:#7fe0d0"></i>car weapons <i style="background:#4d7dff"></i>police after someone else';
    this.hurt = el('div', '', root); this.hurt.id = 'hurt';
    for (let i = 0; i < 5; i++) { const m = el('div', 'hitmark', root); m.textContent = '✕'; m.style.display = 'none'; this.marks.push({ e: m, t: 0 }); }
    this.zone = el('div', '', root); this.zone.id = 'zone';
    this.big = el('div', '', root); this.big.id = 'big';
    this.hint = el('div', '', root); this.hint.id = 'hint';
  }

  /** Online: how the link is ('' when playing here), and the round trip in ms. Shown on the scoreboard, and as a warning when it is poor. */
  private link = ''; private netEl: HTMLElement | null = null;
  net(link: string, ping: number) {
    if (link === this.link && !link) return;
    this.link = link;
    if (!this.netEl) { this.netEl = el('div', 'panel', this.root); this.netEl.id = 'net'; }
    const bad = link === 'lagging' || link === 'lost' || ping > 250;
    this.netEl.style.display = link && bad ? '' : 'none';
    if (bad) this.netEl.textContent = link === 'ok' ? `Slow connection · ${ping} ms` : 'Reconnecting…';
  }
  setVisible(v: boolean) {
    this.root.style.display = v ? '' : 'none';
  }

  say(text: string, sub = '', secs = 2, pri = 1) {
    if (this.bigT > 0 && pri < this.bigPri) return;
    this.big.innerHTML = '';
    this.big.textContent = text;
    if (sub) el('small', '', this.big).textContent = sub;
    this.bigT = secs; this.bigPri = pri;
  }

  /** Somebody said one of the fixed call-outs: it goes in the feed, in their colour. */
  private onCall(sim: Sim, player: number, n: number) {
    const p = sim.players[player];
    if (p && CALLS[n]) this.addFeed(`<b style="color:${hex(p.color)}">${p.name}</b>: ${CALLS[n]}`);
  }
  private addFeed(html: string) {
    const e = el('div', 'f', this.feed);
    e.innerHTML = html;
    this.feedItems.push({ e, t: 6 });
    if (this.feedItems.length > 6) this.feedItems.shift()!.e.remove();
  }

  onEvents(sim: Sim, events: Ev[]) {
    const name = (i: number) => { const p = sim.players[i]; return `<b style="color:${hex(p.color)}">${p.name}</b>`; };
    for (const e of events) {
      if (e.t === 'call') { this.onCall(sim, e.player, e.n); continue; }
      if (e.t === 'hit' && e.kind === 1 && e.by === sim.human && sim.human >= 0) { this.pendingMarks.push({ x: e.x, y: e.y, z: e.z }); continue; }
      if (e.t === 'kill') {
        const how = pic(CAUSE_PIC[e.cause] ?? 'skull', 18, 'margin:0 3px');
        if (e.killer >= 0) this.addFeed(`${name(e.killer)} ${how}<span style="opacity:.7">${VERB[e.cause] ?? 'killed'}</span> ${name(e.victim)}`);
        else this.addFeed(`${how}${name(e.victim)} ${SELF[e.cause] ?? 'died'}`);
        // (an arrest was announced when it was made, while the player lay on the ground: not again here)
        if (e.victim === sim.human && e.cause !== 'busted') this.say('WASTED', e.killer >= 0 ? `by ${sim.players[e.killer].name}` : '', 2.6, 3);
        else if (e.killer === sim.human) this.say('FRAG', sim.players[e.victim].name, 1.2, 1);
      } else if (e.t === 'wreck') {
        if (e.player === sim.human) this.pendingMarks.push({ x: e.x, y: e.y, z: e.z + 0.6 });
      } else if (e.t === 'msg') {
        if (e.player < 0 || e.player === sim.human) { if (e.text === 'BUSTED') this.say('BUSTED', 'face down, hands where they can see them', 3.4, 3); else this.say(e.text, '', 1.8, 2); }
      } else if (e.t === 'pickup' && e.player === sim.human) {
        const n = e.pt < WP_COUNT ? WDEF[e.pt].name : ({ [PT.Health]: 'Health', [PT.Armor]: 'Armor', [PT.Invuln]: 'Invulnerable', [PT.Invis]: 'Invisible', [PT.Double]: 'Double damage', [PT.CarMG]: 'Car guns', [PT.CarMines]: 'Car mines', [PT.CarOil]: 'Oil slicks' } as Record<number, string>)[e.pt];
        this.hintT = 2; this.hint.innerHTML = `${pic(PICKUP_PIC[e.pt] ?? 'star', 26, 'margin-right:6px')}+ ${n}`;
      }
    }
  }
  private hintT = 0;
  private zone!: HTMLElement; private zoneKey = ''; private zoneT = 0;
  private stamBar!: HTMLElement; private stamWrap!: HTMLElement;
  private hurt!: HTMLElement; private hurtA = 0; private lastHp = -1;
  private marks: { e: HTMLElement; t: number }[] = [];
  private pendingMarks: { x: number; y: number; z: number }[] = [];
  /** How hard the player was just hit (0..1); read and cleared by the game loop for camera shake. */
  jolt = 0;

  update(sim: Sim, r: Renderer, dt: number) {
    this.frame++;
    const me = sim.human >= 0 ? sim.players[sim.human] : null;
    const c = me ? sim.playerChar(me) : null;
    const cfg = sim.cfg;

    // timer and wanted level
    const left = Math.max(0, cfg.timeLimit - sim.time);
    this.timer.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    if (cfg.copCap > 0 && me) {
      let s = '';
      // lit stars, then a grey probation star for one just shed, then the empty ones
      for (let i = 0; i < cfg.copCap; i++) s += i < me.wanted ? '★' : i === me.wanted && me.probT > 0 ? '<span class="prob">★</span>' : '<span class="off">★</span>';
      // wrecked pursuers out of the number needed to shed the next star
      if (me.wanted > 0) s += `<span class="wrecks">${'✕'.repeat(me.wrecks)}${'<i>✕</i>'.repeat(Math.max(0, me.wanted - me.wrecks))}</span>`;
      if (this.wanted.innerHTML !== s) this.wanted.innerHTML = s;
    } else this.wanted.textContent = '';

    // scoreboard (rebuilt only when it changes)
    if (this.frame % 6 === 0) {
      // (in a team match the teams are kept together, the leading team first)
      const lead = sim.teams && sim.teamScore(1) > sim.teamScore(0) ? 1 : 0;
      const order = [...sim.players].sort((a, b) => (sim.teams && a.team !== b.team ? (a.team === lead ? -1 : 1) : sim.score(b) - sim.score(a)));
      const fmt = (p: typeof order[0]) => (cfg.mode === 'tag' ? p.tagT.toFixed(0) + 's' : String(sim.score(p)));
      const on = this.link !== '';
      const key = order.map(p => `${p.idx}:${fmt(p)}:${sim.playerChar(p) ? 1 : 0}:${sim.it}:${p.name}:${on ? (p.bot ? 'b' : ((p as { ping?: number }).ping ?? 0) >> 4) : ''}`).join('|') + this.link + (sim.teams ? `${sim.teamScore(0)},${sim.teamScore(1)}` : '') + sim.round + sim.zones.map(z => z.owner).join('');
      if (key !== this.scoreKey) {
        this.scoreKey = key;
        const lim = cfg.mode === 'tag' ? `${cfg.tagLimit}s as IT` : cfg.mode === 'dm' ? `first to ${cfg.fragLimit}` : cfg.mode === 'tdm' ? `first team to ${cfg.fragLimit}` : cfg.mode === 'cap' ? `first team to ${cfg.capLimit}` : cfg.mode === 'surv' ? `round ${sim.round} · first to ${cfg.roundLimit}` : `first to ${cfg.pointLimit}`;
        let h = `<h4>${MODE_NAME[cfg.mode]} · ${lim}</h4>`;
        // capture: the three zones, each in the colour of the team that holds it
        if (cfg.mode === 'cap') h += `<div class="zones">${sim.zones.map((z, i) => `<span style="color:${z.owner >= 0 ? hex(TEAMS[z.owner].colors[0]) : '#9fb0c3'}">${'ABC'[i]} ●</span>`).join(' ')}</div>`;
        let team = -2;
        for (const p of order) {
          if (sim.teams && p.team !== team) { team = p.team; h += `<div class="row team"><span class="dot" style="background:${hex(TEAMS[team].colors[0])}"></span><span class="nm">${TEAMS[team].name}</span><span>${sim.teamScore(team)}</span></div>`; }
          h += `<div class="row${p.idx === sim.human ? ' me' : ''}${sim.playerChar(p) ? '' : ' dead'}"><span class="dot" style="background:${hex(p.color)}"></span><span class="nm">${p.name}</span>${on ? (p.bot ? '<span class="bot">bot</span>' : `<span class="ping">${(p as { ping?: number }).ping ?? 0}</span>`) : ''}${cfg.mode === 'tag' && sim.it === p.idx ? '<span class="tag">IT</span>' : ''}<span>${fmt(p)}</span></div>`;
        }
        this.scores.innerHTML = h;
      }
    }

    // damage flash and hit markers
    const hpNow = c ? c.hp + c.armor : 0;
    if (c && this.lastHp >= 0 && hpNow < this.lastHp - 0.5) {
      const drop = this.lastHp - hpNow;
      this.hurtA = Math.min(0.7, this.hurtA + drop / 55);
      this.jolt = Math.max(this.jolt, Math.min(1, drop / 40));
    }
    this.lastHp = c ? hpNow : -1;
    if (this.hurtA > 0 || (c && c.hp < 30)) {
      this.hurtA = Math.max(0, this.hurtA - dt * 1.4);
      const low = c && c.hp < 30 ? 0.18 + Math.sin(sim.time * 7) * 0.08 : 0;
      this.hurt.style.opacity = String(Math.max(this.hurtA, low));
    } else if (this.hurt.style.opacity !== '0') this.hurt.style.opacity = '0';
    for (const pm of this.pendingMarks) {
      const m = this.marks.reduce((a, b) => (a.t <= b.t ? a : b));
      r.project(pm.x, pm.y, pm.z, this.pt);
      m.e.style.left = this.pt.x + 'px'; m.e.style.top = this.pt.y + 'px'; m.e.style.display = ''; m.t = 0.18;
    }
    this.pendingMarks.length = 0;
    for (const m of this.marks) if (m.t > 0) { m.t -= dt; if (m.t <= 0) m.e.style.display = 'none'; }

    // status panel
    if (c) {
      this.hpLbl.innerHTML = `<span>Health</span><span>${Math.ceil(c.hp)}</span>`;
      this.hpBar.style.width = `${Math.max(0, c.hp)}%`;
      this.arBar.style.width = `${Math.max(0, c.armor)}%`;
      this.stamWrap.style.visibility = c.stamina < 0.995 ? 'visible' : 'hidden';
      this.stamBar.style.width = `${Math.max(0, c.stamina) * 100}%`;
      this.stamBar.style.background = c.winded ? '#96360d' : '#ff6a2b';
      const car = sim.charCar(c);
      const isIt = cfg.mode === 'tag' && sim.it === sim.human;
      if (car) {
        const def = CARS[car.type];
        this.carinfo.style.display = '';
        // a helicopter also shows how far it is above whatever is under it
        const alt = def.heli ? ` · ${Math.max(0, car.z - sim.heliGround(car, def)).toFixed(1)} up` : '';
        this.carLbl.innerHTML = `<span>${def.name}</span><span>${Math.round((Math.hypot(car.vx, car.vy) * 12))} km/h${alt}</span>`;
        this.carBar.style.width = `${Math.max(0, (car.hp / def.hp) * 100)}%`;
        const parts: string[] = [];
        if (car.type === CAR_TANK) parts.push('CANNON');
        if (def.heli) parts.push(`NOSE GUN ${car.mg}`);
        if (def.mount) parts.push(def.mount.kind === 'gun' ? `GUN ${car.mg}` : 'WATER CANNON');
        if (def.bike) parts.push(c.wp === Wp.Pistol || c.wp === Wp.SMG ? WDEF[c.wp].name.toUpperCase() : 'PISTOL OR SMG ONLY');
        if (car.mg > 0 && !def.heli && !def.mount) parts.push(`${car.cwp === 0 ? '▸' : ''}GUNS ${car.mg}`);
        if (car.mines > 0) parts.push(`${car.cwp === 1 ? '▸' : ''}MINES ${car.mines}`);
        if (car.oil > 0) parts.push(`${car.cwp === 2 ? '▸' : ''}OIL ${car.oil}`);
        this.weaponKey = ''; this.weapon.innerHTML = `<span>${isIt ? 'NO WEAPONS' : parts.join(' · ') || 'No car weapons'}</span><span></span>`;
      } else {
        this.carinfo.style.display = 'none';
        const md = WDEF[c.wp];
        const a = c.reloadT > 0 ? 'reloading' : md.mag > 0 ? `${c.mag[c.wp]} / ${c.wp === Wp.Pistol ? '∞' : Math.max(0, Math.ceil(c.ammo[c.wp]) - c.mag[c.wp])}` : c.wp === Wp.Pistol ? '∞' : String(Math.ceil(c.ammo[c.wp]));
        const wkey = `${isIt}|${c.wp}|${a}`;
        if (wkey !== this.weaponKey) { this.weaponKey = wkey; this.weapon.innerHTML = isIt ? '<span>NO WEAPONS</span><span></span>' : `<span>${pic(PICKUP_PIC[c.wp], 30, 'margin:-4px 6px -2px 0')}${WDEF[c.wp].name}</span><span>${a}</span>`; }
      }
      const b: string[] = [];
      if (c.invulnT > 0) b.push(`${pic('invuln', 22)} INVULNERABLE ${c.invulnT.toFixed(0)}`);
      if (c.invisT > 0) b.push(`${pic('invis', 22)} INVISIBLE ${c.invisT.toFixed(0)}`);
      if (c.ddT > 0) b.push(`${pic('double', 22)} DOUBLE DAMAGE ${c.ddT.toFixed(0)}`);
      if (isIt) b.push('YOU ARE IT · SURVIVE');
      if (c.drownT > 0 && c.car < 0) b.push(`SWIMMING · ${Math.max(0, MOVE.swimSecs - c.drownT).toFixed(1)} s OF BREATH`);
      const bk = b.join('  '); if (bk !== this.buffKey) { this.buffKey = bk; this.buffs.innerHTML = bk; }
    } else if (me) {
      this.hpBar.style.width = '0%';
      if (!sim.over) this.say(this.big.firstChild?.textContent || 'WASTED', me.out ? (sim.roundGap > 0 ? 'next round coming' : 'out until the round is over') : `respawn in ${Math.max(0, me.respawnT).toFixed(1)}`, 0.2, 3);
    }

    // big message & feed timers
    if (this.bigT > 0) { this.bigT -= dt; if (this.bigT <= 0) { this.big.textContent = ''; this.bigPri = 0; } }
    for (const f of this.feedItems) { f.t -= dt; if (f.t < 1) f.e.style.opacity = String(Math.max(0, f.t)); }
    while (this.feedItems.length && this.feedItems[0].t <= 0) this.feedItems.shift()!.e.remove();

    // name the district (and neighbourhood) when the player crosses into it
    if (c && this.frame % 20 === 0) {
      const d = sim.world.zoneAt(c.x, c.y, c.z, 'district'), n = sim.world.zoneAt(c.x, c.y, c.z, 'neighbourhood');
      const key = (d ? d.name : '') + '|' + (n ? n.name : '');
      if (key !== this.zoneKey) {
        const first = this.zoneKey === '';
        this.zoneKey = key;
        if (d && !first) { this.zone.innerHTML = ''; this.zone.textContent = n ? n.name : d.name; if (n) { const sm = document.createElement('small'); sm.textContent = d.name; this.zone.appendChild(sm); } this.zoneT = 2.4; this.zone.style.opacity = '1'; }
      }
    }
    if (this.zoneT > 0) { this.zoneT -= dt; if (this.zoneT < 0.6) this.zone.style.opacity = String(Math.max(0, this.zoneT / 0.6)); }

    // contextual hint
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hint.textContent = ''; }
    else if (c && this.frame % 10 === 0) {
      let h = '';
      if (c.car < 0) { for (const car of sim.cars) if (!car.dead && Math.abs(car.z - c.z) < 0.8 && sim.distToCar(car, c.x, c.y) < 0.8) { h = 'E / Enter — get in'; break; } }
      else {
        const car = sim.charCar(c);
        if (car && CARS[car.type].heli) h = car.rotor < 0.98 ? 'rotor spinning up…' : car.grounded ? 'Space — lift off' : 'Space up · Shift down · W S forward and back · A D turn';
      }
      this.hint.textContent = h;
    }

    // arrows and name tags for other players
    const vw = window.innerWidth, vh = window.innerHeight;
    let ai = 0, ti = 0;
    const cx = c ? c.x : r.cam.x, cy = c ? c.y : r.cam.y;
    for (const p of sim.players) {
      if (p.idx === sim.human) continue;
      const o = sim.playerChar(p);
      if (!o || (o.invisT > 0)) continue;
      const vis = r.project(o.x, o.y, o.z + 1, this.pt);
      const on = vis && this.pt.x > 30 && this.pt.x < vw - 30 && this.pt.y > 30 && this.pt.y < vh - 30;
      const isIt = cfg.mode === 'tag' && sim.it === p.idx;
      if (on) {
        let t = this.tags[ti];
        if (!t) { t = el('div', 'ntag', this.root); this.tags[ti] = t; }
        ti++;
        t.style.display = '';
        t.style.left = this.pt.x + 'px'; t.style.top = this.pt.y - 6 + 'px';
        t.style.color = hex(p.color);
        t.textContent = isIt ? `${p.name} · IT` : p.name;
      } else {
        let a = this.arrows[ai];
        if (!a) { a = el('div', 'arrow', this.root); this.arrows[ai] = a; }
        ai++;
        // world bearing turned into screen space (the chase camera rotates the view)
        const ang = Math.atan2(o.y - cy, o.x - cx) - (r.cam.yaw + Math.PI / 2);
        const rx = vw * 0.5 - 46, ry = vh * 0.5 - 46;
        const k = 1 / Math.max(Math.abs(Math.cos(ang)) / rx, Math.abs(Math.sin(ang)) / ry);
        a.style.display = '';
        a.style.left = vw / 2 + Math.cos(ang) * k + 'px';
        a.style.top = vh / 2 + Math.sin(ang) * k + 'px';
        const d = Math.hypot(o.x - cx, o.y - cy);
        const sc = (isIt ? 1.5 : 1) * (d < 30 ? 1.15 : 0.85);
        a.style.transform = `rotate(${ang + Math.PI / 2}rad) scale(${sc})`;
        a.style.borderBottomColor = hex(p.color);
      }
    }
    for (let i = ai; i < this.arrows.length; i++) this.arrows[i].style.display = 'none';
    for (let i = ti; i < this.tags.length; i++) this.tags[i].style.display = 'none';

    // The power item (maps that have one): from the call until it is taken, a line under the
    // clock saying what, where and how long, and a gold mark where it is, held at the edge of
    // the screen while it is out of view. Its clock is the map's, so every machine agrees.
    {
      const pz = sim.prize, pw = sim.map.power;
      if (!this.prizeLine) {
        this.prizeLine = el('div', '', this.root);
        Object.assign(this.prizeLine.style, { position: 'absolute', left: '50%', top: '92px', transform: 'translateX(-50%)', font: '700 13px ui-monospace, Menlo, monospace', letterSpacing: '0.08em', color: '#ffd23f', textShadow: '0 1px 2px #000', whiteSpace: 'nowrap', pointerEvents: 'none' });
        this.prizeMark = el('div', '', this.root);
        Object.assign(this.prizeMark.style, { position: 'absolute', width: '18px', height: '18px', margin: '-9px 0 0 -9px', border: '3px solid #ffd23f', borderRadius: '50%', boxShadow: '0 0 0 2px rgba(0,0,0,0.6), 0 0 10px #ffd23f', pointerEvents: 'none' });
      }
      const due = pz && pw ? (pz.active ? 0 : Math.max(0, pw.first + Math.max(0, Math.ceil((sim.time - pw.first) / pw.every)) * pw.every - sim.time)) : 99;
      const show = !!pz && !!pw && !sim.over && (pz.active || due <= 20);
      this.prizeLine.style.display = show ? '' : 'none'; this.prizeMark!.style.display = show ? '' : 'none';
      if (show) {
        const pl = pz!.active ? `${ptName(pz!.type).toUpperCase()} · ${pw!.name.toUpperCase()} · NOW` : `${ptName(pz!.type).toUpperCase()} · ${pw!.name.toUpperCase()} · ${Math.ceil(due)}`;
        if (pl !== this.prizeKey) { this.prizeKey = pl; this.prizeLine.innerHTML = pic(PICKUP_PIC[pz!.type] ?? 'double', 22, 'margin-right:6px') + pl; }
        const vis = r.project(pz!.x, pz!.y, pz!.z + 0.6, this.pt);
        let mx = this.pt.x, my = this.pt.y;
        if (!(vis && mx > 30 && mx < vw - 30 && my > 30 && my < vh - 30)) {
          const ang = Math.atan2(pz!.y - cy, pz!.x - cx) - (r.cam.yaw + Math.PI / 2), rx = vw * 0.5 - 70, ry = vh * 0.5 - 70, k = 1 / Math.max(Math.abs(Math.cos(ang)) / rx, Math.abs(Math.sin(ang)) / ry);
          mx = vw / 2 + Math.cos(ang) * k; my = vh / 2 + Math.sin(ang) * k;
        }
        const beat = 0.75 + 0.25 * Math.sin(sim.time * (pz!.active ? 9 : 5));
        this.prizeMark!.style.left = mx + 'px'; this.prizeMark!.style.top = my + 'px'; this.prizeMark!.style.opacity = String(beat);
      }
    }

    // minimap
    if (this.frame % 3 === 0) {
      const g = this.mini, S = 176, span = 64, W = sim.world.w, H = sim.world.h;
      const rot = true;
      let sx: number, sy: number;
      const k = S / span;
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (rot) {
        // rotate the map so "ahead" is up, centred on the player
        g.fillStyle = '#12233a'; g.fillRect(0, 0, S, S);
        sx = cx - span / 2; sy = cy - span / 2;
        g.translate(S / 2, S / 2); g.rotate(-(r.cam.yaw + Math.PI / 2)); g.translate(-S / 2, -S / 2);
        g.drawImage(this.mapImg, 0, 0, W, H, -sx * k, -sy * k, W * k, H * k);
      } else {
        sx = Math.max(0, Math.min(W - span, cx - span / 2)); sy = Math.max(0, Math.min(H - span, cy - span / 2));
        g.drawImage(this.mapImg, sx, sy, span, span, 0, 0, S, S);
      }
      const dot = (x: number, y: number, col: string, size: number) => { g.fillStyle = col; g.fillRect((x - sx) * k - size / 2, (y - sy) * k - size / 2, size, size); };
      // capture: the zones, in the colour of whoever holds them
      for (const z of sim.zones) { g.strokeStyle = z.owner >= 0 ? hex(TEAMS[z.owner].colors[0]) : '#d0d4da'; g.lineWidth = 2; g.beginPath(); g.arc((z.x - sx) * k, (z.y - sy) * k, Math.max(4, z.r * k), 0, Math.PI * 2); g.stroke(); }
      // the power item: a gold ring from the call until it is taken
      { const pz = sim.prize, pw = sim.map.power; if (pz && pw && (pz.active || pw.first + Math.max(0, Math.ceil((sim.time - pw.first) / pw.every)) * pw.every - sim.time <= 20)) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.beginPath(); g.arc((pz.x - sx) * k, (pz.y - sy) * k, 5 + 2 * Math.sin(sim.time * 6), 0, Math.PI * 2); g.stroke(); } }
      for (const pk of sim.pickups) if (pk.active) dot(pk.x, pk.y, pk.type < WP_COUNT ? '#ffe066' : pk.type <= PT.Armor ? '#ff6b6b' : pk.type <= PT.Double ? '#ff7ad9' : '#7fe0d0', 3);
      if (me && me.wanted > 0) {
        // police chasing you are not shown: watch the road, not the map. (Unless you are in a
        // news van: its scanner picks up every unit, yours included.)
        const mine = c ? sim.charCar(c) : null, scanner = !!mine && CARS[mine.type].body === 'news';
        for (const car of sim.cars) if (car.cop && !car.dead && (scanner || car.cop.target !== me.idx)) dot(car.x, car.y, Math.floor(sim.time * 4) % 2 ? '#4d7dff' : '#ff4d4d', 5);
        for (const o of sim.chars) if (o.kind === KIND_COP && !o.dead && o.ai && o.ai.target !== me.idx) dot(o.x, o.y, '#4d7dff', 3);
      }
      for (const p of sim.players) {
        const o = sim.playerChar(p);
        if (!o || (o.invisT > 0 && p.idx !== sim.human)) continue;
        g.fillStyle = '#000'; g.fillRect((o.x - sx) * k - 4.5, (o.y - sy) * k - 4.5, 9, 9);
        dot(o.x, o.y, hex(p.color), p.idx === sim.human ? 7 : 6);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      // North, on the rim: the map turns with the view, so this is the one fixed bearing
      const th = -(r.cam.yaw + Math.PI / 2), nx = S / 2 + Math.sin(th) * (S / 2 - 11), ny = S / 2 - Math.cos(th) * (S / 2 - 11);
      g.fillStyle = 'rgba(9,15,26,0.9)'; g.beginPath(); g.arc(nx, ny, 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ff5e5b'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#fff'; g.font = '700 11px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('N', nx, ny + 0.5);
    }

    // the full map: the whole city, north up, with the same marks as the minimap
    if (this.mapOpen && this.frame % 3 === 0) {
      const g = this.fullG, W = sim.world.w, H = sim.world.h;
      const k = FULL / Math.max(W, H), ox = (FULL - W * k) / 2, oy = (FULL - H * k) / 2;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#12233a'; g.fillRect(0, 0, FULL, FULL);
      g.drawImage(this.mapImg, 0, 0, W, H, ox, oy, W * k, H * k);
      const dot = (x: number, y: number, col: string, size: number) => { g.fillStyle = col; g.fillRect(ox + x * k - size / 2, oy + y * k - size / 2, size, size); };
      // district names, once each
      g.font = '600 13px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const seen = new Set<string>();
      for (const zn of sim.world.zones) {
        if (zn.type !== 'district' || seen.has(zn.name)) continue;
        seen.add(zn.name);
        const tx = ox + ((zn.x0 + zn.x1 + 1) / 2) * k, ty = oy + ((zn.y0 + zn.y1 + 1) / 2) * k;
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(zn.name.toUpperCase(), tx + 1, ty + 1);
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText(zn.name.toUpperCase(), tx, ty);
      }
      for (const pk of sim.pickups) if (pk.active) dot(pk.x, pk.y, pk.type < WP_COUNT ? '#ffe066' : pk.type <= PT.Armor ? '#ff6b6b' : pk.type <= PT.Double ? '#ff7ad9' : '#7fe0d0', 4);
      if (me && me.wanted > 0) {
        for (const car of sim.cars) if (car.cop && !car.dead && car.cop.target !== me.idx) dot(car.x, car.y, Math.floor(sim.time * 4) % 2 ? '#4d7dff' : '#ff4d4d', 6);
      }
      for (const p of sim.players) {
        const o = sim.playerChar(p);
        if (!o || (o.invisT > 0 && p.idx !== sim.human)) continue;
        const px = ox + o.x * k, py = oy + o.y * k, mine = p.idx === sim.human;
        if (mine) {
          // you: an arrowhead pointing the way you face, ringed so it is found at a glance
          g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 13 + Math.sin(sim.time * 4) * 2, 0, Math.PI * 2); g.stroke();
          g.save(); g.translate(px, py); g.rotate(o.h);
          g.fillStyle = '#000'; g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, 7); g.lineTo(-3, 0); g.lineTo(-7, -7); g.closePath(); g.fill();
          g.fillStyle = hex(p.color); g.beginPath(); g.moveTo(8, 0); g.lineTo(-5, 5); g.lineTo(-2, 0); g.lineTo(-5, -5); g.closePath(); g.fill();
          g.restore();
        } else {
          g.fillStyle = '#000'; g.fillRect(px - 5.5, py - 5.5, 11, 11);
          dot(o.x, o.y, hex(p.color), 8);
        }
      }
      this.fullTitle.textContent = `MAP · ${sim.cfg.mode === 'dm' ? 'Deathmatch' : sim.cfg.mode === 'tdm' ? 'Teams' : sim.cfg.mode === 'surv' ? 'Survivor' : sim.cfg.mode === 'cap' ? 'Capture' : sim.cfg.mode === 'points' ? 'Points' : 'Tag'} · Tab to close`;
    }
  }
}
