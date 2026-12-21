// DOM heads-up display: scores, timer, wanted level, health, weapon, kill feed,
// minimap, arrows pointing at other players, and big announcements.
import type { Sim } from '../sim/sim';
import type { Renderer } from './renderer';
import { CARS, CAR_TANK } from '../sim/data/vehicles';
import { Ev, KIND_COP, TEAMS, CALLS, MOVE } from '../sim/defs';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { WDEF, Wp, PT, WP_COUNT, ptName } from '../sim/data/weapons';
import { icon, PICKUP_PIC, PICKUP_NAME } from './art/icons';
import { takeRise, TAKE_SECS } from './items';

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
const SELF: Record<string, string> = {
  water: 'went for a swim', fall: 'fell to their death', busted: 'was busted', fire: 'burned', carexp: 'went up with the car',
  rocket: 'blew themselves up', grenade: 'blew themselves up', mine: 'hit a mine', shot: 'was shot by police', roadkill: 'was run down',
};
const MODE_NAME = { dm: 'Deathmatch', points: 'Points', tag: 'Tag', tdm: 'Teams', surv: 'Survivor', cap: 'Capture' };

/** Size in pixels of the full map's drawing (it is scaled to fit the window). */
const FULL = 720;
/** The corner map's drawing, in pixels: a plain rectangle. */
const MW = 200, MH = 140;
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const chip = (col: string) => `<i class="chip" style="background:${col}"></i>`;
/** Dark or light lettering, whichever reads on this colour. */
const inkOn = (c: number) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11 > 140 ? '#0b1320' : '#ffffff');

export class Hud {
  root: HTMLElement;
  private scores: HTMLElement; private timer: HTMLElement; private wanted: HTMLElement; private feed: HTMLElement;
  private hpBar: HTMLElement; private arBar: HTMLElement; private arWrap: HTMLElement; private hpWrap: HTMLElement; private buffs: HTMLElement;
  private card: HTMLElement; private ammo: HTMLElement; private rank: HTMLElement; private race: HTMLElement; private top: HTMLElement;
  private world: HTMLElement; private got: HTMLElement; private gotT = 0; private gotAt: { x: number; y: number; z: number } | null = null; private capCar = -1; private capKey = '';
  private cardKey = ''; private wantedKey = ''; private hpFlash = 0; private buffMax: Record<string, number> = {};
  private keep: DOMRect[] = [];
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

  constructor(private mapImg: HTMLCanvasElement, private miniImg: HTMLCanvasElement = mapImg) {
    const root = (this.root = document.getElementById('hud')!);
    root.innerHTML = '';
    // things drawn at a place in the world (names, arrows, prompts) lie under the display itself
    this.world = el('div', '', root); this.world.id = 'world';
    const top = (this.top = el('div', '', root)); top.id = 'top';
    this.timer = el('div', '', top); this.timer.id = 'timer';
    this.race = el('div', '', top); this.race.id = 'race';
    this.feed = el('div', '', root); this.feed.id = 'feed';
    // everything about you, in the top right corner: bars and the count on the left, the weapon's picture on the right
    const you = el('div', '', root); you.id = 'you';
    const main = el('div', 'main', you), left = el('div', 'left', main);
    this.hpBar = el('i', '', (this.hpWrap = el('div', 'blk', left)));
    this.arBar = el('i', '', (this.arWrap = el('div', 'blk ar', left)));
    this.ammo = el('div', '', left); this.ammo.id = 'ammo';
    this.card = el('div', '', main); this.card.id = 'card';
    this.wanted = el('div', '', you); this.wanted.id = 'stars';
    this.rank = el('div', '', you); this.rank.id = 'rank';
    this.buffs = el('div', '', you); this.buffs.id = 'buffs';
    const mini = el('div', '', root); mini.id = 'mini';
    const mc = el('canvas', '', mini) as HTMLCanvasElement;
    mc.width = MW; mc.height = MH;
    this.mini = mc.getContext('2d')!;
    this.mini.imageSmoothingEnabled = false;
    // a click on the minimap opens the whole map; Tab does the same (the mouse may be captured)
    mini.title = 'Full map (Tab)';
    // (a click here must not also fire the weapon)
    for (const ev of ['mousedown', 'mouseup', 'click'] as const) mini.addEventListener(ev, e => { e.stopPropagation(); e.preventDefault(); if (ev === 'click') this.toggleMap(); });
    this.full = el('div', 'panel', root); this.full.id = 'fullmap'; this.full.style.display = 'none';
    const head = el('div', 'fmhead', this.full);
    this.fullTitle = el('span', '', head);
    const close = el('button', 'mapbtn', head); close.textContent = '×'; close.title = 'Close (Tab)';
    for (const ev of ['mousedown', 'mouseup', 'click'] as const) close.addEventListener(ev, e => { e.stopPropagation(); e.preventDefault(); if (ev === 'click') this.toggleMap(false); });
    const row = el('div', 'fmrow', this.full);
    const fc = el('canvas', '', row) as HTMLCanvasElement;
    // (the whole table of scores is beside the whole map: one key answers where and who)
    this.scores = el('div', '', row); this.scores.id = 'scores';
    fc.width = FULL; fc.height = FULL;
    this.fullG = fc.getContext('2d')!;
    const lg = el('div', 'fmlegend', this.full);
    lg.innerHTML = '<i style="background:#ffe066"></i>weapons <i style="background:#ff6b6b"></i>health and armour <i style="background:#ff7ad9"></i>power-ups <i style="background:#7fe0d0"></i>car weapons <i style="background:#4d7dff"></i>police after someone else';
    this.hurt = el('div', '', root); this.hurt.id = 'hurt';
    for (let i = 0; i < 5; i++) { const m = el('div', 'hitmark', this.world); m.style.display = 'none'; this.marks.push({ e: m, t: 0 }); }
    this.zone = el('div', '', root); this.zone.id = 'place';
    this.big = el('div', '', root); this.big.id = 'big';
    // a prompt stands on the thing it is about; what a pickup gave rises from where you stand
    this.hint = el('div', 'cap', this.world); this.hint.style.display = 'none';
    this.got = el('div', 'got', this.world); this.got.style.display = 'none';
  }

  /** Online: how the link is ('' when playing here), and the round trip in ms. Shown on the scoreboard, and as a warning when it is poor. */
  private link = ''; private netEl: HTMLElement | null = null;
  net(link: string, ping: number) {
    if (link === this.link && !link) return;
    this.link = link;
    if (!this.netEl) { this.netEl = el('div', '', this.top); this.netEl.id = 'net'; }
    const bad = link === 'lagging' || link === 'lost' || ping > 250;
    this.netEl.style.display = link && bad ? '' : 'none';
    if (bad) this.netEl.textContent = link === 'ok' ? `Slow connection, ${ping} ms` : 'Reconnecting…';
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
    if (this.feedItems.length > 4) this.feedItems.shift()!.e.remove();
  }

  onEvents(sim: Sim, events: Ev[]) {
    const name = (i: number) => { const p = sim.players[i]; return `<b style="color:${hex(p.color)}">${p.name}</b>`; };
    for (const e of events) {
      if (e.t === 'call') { this.onCall(sim, e.player, e.n); continue; }
      if (e.t === 'hit' && e.kind === 1 && e.by === sim.human && sim.human >= 0) { this.pendingMarks.push({ x: e.x, y: e.y, z: e.z }); continue; }
      if (e.t === 'kill') {
        const how = pic(CAUSE_PIC[e.cause] ?? 'skull', 18, 'margin:0 3px');
        // (who, the picture of what did it, whom: no words between)
        if (e.killer >= 0) this.addFeed(`${name(e.killer)} ${how} ${name(e.victim)}`);
        else this.addFeed(`${how}${name(e.victim)} ${SELF[e.cause] ?? 'died'}`);
        if (e.killer === sim.human || e.victim === sim.human) { const f = this.feedItems[this.feedItems.length - 1]; f.e.classList.add('me'); f.t += 1; }
        // (an arrest was announced when it was made, while the player lay on the ground: not again here)
        if (e.victim === sim.human && e.cause !== 'busted') this.say('SALTED', e.killer >= 0 ? `by ${sim.players[e.killer].name}` : '', 2.6, 3);
        else if (e.killer === sim.human) this.say('FRAG', sim.players[e.victim].name, 1.2, 1);
      } else if (e.t === 'wreck') {
        if (e.player === sim.human) this.pendingMarks.push({ x: e.x, y: e.y, z: e.z + 0.6 });
      } else if (e.t === 'msg') {
        if (e.player < 0 || e.player === sim.human) { if (e.text === 'BUSTED') this.say('BUSTED', 'face down, hands where they can see them', 3.4, 3); else this.say(e.text, '', 1.8, 2); }
      } else if (e.t === 'pickup' && e.player === sim.human) {
        // (the thing itself is seen lifting away, in render/items.ts: its name goes up under it)
        this.gotT = 0; this.gotAt = { x: e.x, y: e.y, z: e.z }; this.got.textContent = PICKUP_NAME[e.pt] ?? '';
      }
    }
  }
  private zone!: HTMLElement; private zoneKey = ''; private zoneT = 0;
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

    // the clock (only in a match that has one) and the wanted stars (only while wanted, or just let off)
    const left = Math.max(0, cfg.timeLimit - sim.time), timed = cfg.timeLimit < 360000;
    this.timer.style.display = timed ? '' : 'none';
    if (timed) this.timer.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    {
      let wk = '';
      if (cfg.copCap > 0 && me && (me.wanted > 0 || me.probT > 0)) wk = `${cfg.copCap}|${me.wanted}|${me.probT > 0 ? 1 : 0}|${me.wrecks}`;
      if (wk !== this.wantedKey) {
        this.wantedKey = wk;
        let s = '';
        if (wk && me) {
          // lit stars, then a blinking one for a star just shed, then the empty ones; then the pursuers still to wreck to shed the next
          for (let i = 0; i < cfg.copCap; i++) s += i < me.wanted ? pic('star', 24) : i === me.wanted && me.probT > 0 ? pic('starOff', 24, '').replace('<img', '<img class="prob"') : pic('starOff', 24);
          for (let i = 0; i < me.wanted; i++) s += `<i class="pip${i < me.wrecks ? '' : ' off'}"></i>`;
        }
        this.wanted.innerHTML = s;
      }
    }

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
        const lim = cfg.mode === 'tag' ? `${cfg.tagLimit}s as IT` : cfg.mode === 'dm' ? `first to ${cfg.fragLimit}` : cfg.mode === 'tdm' ? `first team to ${cfg.fragLimit}` : cfg.mode === 'cap' ? `first team to ${cfg.capLimit}` : cfg.mode === 'surv' ? `round ${sim.round}, first to ${cfg.roundLimit}` : `first to ${cfg.pointLimit}`;
        let h = `<h4>${MODE_NAME[cfg.mode]} · ${lim}</h4>`;
        // capture: the three zones, each in the colour of the team that holds it
        if (cfg.mode === 'cap') h += `<div class="zones">${sim.zones.map((z, i) => `<span style="color:${z.owner >= 0 ? hex(TEAMS[z.owner].colors[0]) : '#9fb0c3'}">${'ABC'[i]} ●</span>`).join(' ')}</div>`;
        let team = -2;
        for (const p of order) {
          if (sim.teams && p.team !== team) { team = p.team; h += `<div class="row team"><span class="dot" style="background:${hex(TEAMS[team].colors[0])}"></span><span class="nm">${TEAMS[team].name}</span><span>${sim.teamScore(team)}</span></div>`; }
          h += `<div class="row${p.idx === sim.human ? ' me' : ''}${sim.playerChar(p) ? '' : ' dead'}"><span class="dot" style="background:${hex(p.color)}"></span><span class="nm">${p.name}</span>${on ? (p.bot ? '<span class="bot">bot</span>' : `<span class="ping">${(p as { ping?: number }).ping ?? 0}</span>`) : ''}${cfg.mode === 'tag' && sim.it === p.idx ? '<span class="tag">IT</span>' : ''}<span>${fmt(p)}</span></div>`;
        }
        this.scores.innerHTML = h;
        // under the clock: who leads (or, if that is you, who is behind you) and what the match is played to; your own place is in your corner
        const goal = /\d{7}/.test(lim) ? '' : `<span class="goal">${lim}</span>`;
        let rc = '';
        if (cfg.mode === 'cap') rc += `<span class="r">${sim.zones.map(z => chip(z.owner >= 0 ? hex(TEAMS[z.owner].colors[0]) : '#9fb0c3')).join('')}</span>`;
        if (sim.teams) rc += [lead, 1 - lead].map(tm => `<span class="r${me && me.team === tm ? ' me' : ''}">${chip(hex(TEAMS[tm].colors[0]))}${TEAMS[tm].name} <b class="num">${sim.teamScore(tm)}</b></span>`).join('');
        else {
          const o = order[0] === me ? order[1] : order[0];
          if (o) rc += `<span class="r">${chip(hex(o.color))}${o.name}${cfg.mode === 'tag' && sim.it === o.idx ? ' <i class="it">IT</i>' : ''} <b class="num">${fmt(o)}</b></span>`;
        }
        this.race.innerHTML = rc + goal;
        this.rank.innerHTML = me ? `${sim.teams ? TEAMS[me.team].name : ord(order.indexOf(me) + 1)}<b class="num">${fmt(me)}</b>` : '';
      }
    }

    // damage flash and hit markers
    const hpNow = c ? c.hp + c.armor : 0;
    if (c && this.lastHp >= 0 && hpNow < this.lastHp - 0.5) {
      const drop = this.lastHp - hpNow;
      this.hurtA = Math.min(0.7, this.hurtA + drop / 55);
      this.jolt = Math.max(this.jolt, Math.min(1, drop / 40));
      this.hpFlash = 0.12; this.hpWrap.classList.add('hit');
    }
    this.lastHp = c ? hpNow : -1;
    if (this.hpFlash > 0) { this.hpFlash -= dt; if (this.hpFlash <= 0) this.hpWrap.classList.remove('hit'); }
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

    // your corner: health and armour as blocks of ten, the weapon as its picture, the count beside it
    if (c) {
      this.hpBar.style.width = `${Math.max(0, c.hp)}%`;
      const car = sim.charCar(c);
      const isIt = cfg.mode === 'tag' && sim.it === sim.human;
      let wpic = '', num = '', sub = '', low = false, dim = false;
      if (car) {
        // in a car the second bar is the car's own, and the picture is what the car fires
        const def = CARS[car.type];
        this.arWrap.className = 'blk car'; this.arWrap.style.display = '';
        this.arBar.style.width = `${Math.max(0, (car.hp / def.hp) * 100)}%`;
        wpic = 'car';
        if (car.type === CAR_TANK) wpic = 'rocket';
        else if (def.heli || (def.mount && def.mount.kind === 'gun')) { wpic = 'cargun'; num = String(car.mg); }
        else if (def.mount) wpic = 'water';
        else if (def.bike) { if (c.wp === Wp.Pistol || c.wp === Wp.SMG) wpic = PICKUP_PIC[c.wp]; }
        else {
          const have = [car.mg, car.mines, car.oil], names = ['cargun', 'mine', 'oil'];
          const k = have[car.cwp] > 0 ? car.cwp : have.findIndex(n => n > 0);
          if (k >= 0) { wpic = names[k]; num = String(have[k]); }
        }
      } else {
        this.arWrap.className = 'blk ar'; this.arWrap.style.display = c.armor > 0 ? '' : 'none';
        this.arBar.style.width = `${Math.max(0, c.armor)}%`;
        const md = WDEF[c.wp];
        wpic = PICKUP_PIC[c.wp]; dim = c.reloadT > 0;
        // (a weapon that never runs out shows what is in it and nothing after)
        if (md.mag > 0) { num = String(c.mag[c.wp]); low = c.mag[c.wp] <= md.mag * 0.2; if (c.wp !== Wp.Pistol) sub = String(Math.max(0, Math.ceil(c.ammo[c.wp]) - c.mag[c.wp])); }
        else if (c.wp !== Wp.Pistol) num = String(Math.ceil(c.ammo[c.wp]));
      }
      if (isIt) { wpic = ''; num = ''; sub = ''; }
      if (wpic !== this.cardKey) {
        this.cardKey = wpic;
        this.card.innerHTML = wpic ? pic(wpic, 76) : '';
        this.card.classList.remove('flip'); void this.card.offsetWidth; this.card.classList.add('flip');
      }
      this.card.classList.toggle('dim', dim || !wpic);
      const ak = `${num}|${sub}|${low}|${dim}`;
      if (ak !== this.weaponKey) { this.weaponKey = ak; this.ammo.className = (low ? 'low' : '') + (dim ? ' dim' : ''); this.ammo.innerHTML = num + (sub ? `<small>${sub}</small>` : ''); }
      // what is running: a round picture each, in a ring that empties as it runs out
      const b: string[] = [];
      const ring = (name: string, t: number, full = 0) => {
        const mx = (this.buffMax[name] = Math.max(full || t, this.buffMax[name] ?? 0));
        b.push(`<span class="buff" style="background:conic-gradient(#ff6a2b ${Math.round((t / mx) * 50) * 2}%, rgba(11,19,32,.75) 0)">${pic(name, 24)}</span>`);
      };
      if (c.invulnT > 0) ring('invuln', c.invulnT); else this.buffMax.invuln = 0;
      if (c.invisT > 0) ring('invis', c.invisT); else this.buffMax.invis = 0;
      if (c.ddT > 0) ring('double', c.ddT); else this.buffMax.double = 0;
      if (c.drownT > 0 && c.car < 0) ring('water', Math.max(0, MOVE.swimSecs - c.drownT), MOVE.swimSecs);
      if (isIt) b.push('<span class="buff it">IT</span>');
      const bk = b.join(''); if (bk !== this.buffKey) { this.buffKey = bk; this.buffs.innerHTML = bk; }
    } else if (me) {
      this.hpBar.style.width = '0%';
      if (!sim.over) this.say(this.big.firstChild?.textContent || 'SALTED', me.out ? (sim.roundGap > 0 ? 'next round coming' : 'out until the round is over') : `respawn in ${Math.max(0, me.respawnT).toFixed(1)}`, 0.2, 3);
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

    // a prompt, standing on the thing it is about: a car you can take, or your own helicopter
    const vw = window.innerWidth, vh = window.innerHeight;
    if (c && this.frame % 10 === 0) {
      let h = ''; this.capCar = -1;
      if (c.car < 0) { for (let i = 0; i < sim.cars.length; i++) { const car = sim.cars[i]; if (!car.dead && Math.abs(car.z - c.z) < 0.8 && sim.distToCar(car, c.x, c.y) < 0.8) { h = '<b>E</b>Get in'; this.capCar = i; break; } } }
      else {
        const car = sim.charCar(c);
        if (car && CARS[car.type].heli) { this.capCar = sim.cars.indexOf(car); h = car.rotor < 0.98 ? 'Rotor spinning up' : car.grounded ? '<b>Space</b>Lift off' : '<b>Space</b>Up<b>Shift</b>Down'; }
      }
      if (h !== this.capKey) { this.capKey = h; this.hint.innerHTML = h; }
    }
    {
      const car = c && this.capKey ? sim.cars[this.capCar] : null;
      if (car && r.project(car.x, car.y, car.z + 1.1, this.pt)) { this.hint.style.display = ''; this.hint.style.left = this.pt.x + 'px'; this.hint.style.top = this.pt.y + 'px'; }
      else this.hint.style.display = 'none';
      // the name of what was just picked up: it goes with the thing as that lifts away, over the top of it, growing and fading in step with it
      const ga = this.gotAt;
      if (ga && this.gotT < TAKE_SECS && r.project(ga.x, ga.y, ga.z + 1.15 + takeRise(this.gotT) * 1.6, this.pt)) {
        const k = this.gotT / TAKE_SECS;
        this.got.style.display = ''; this.got.style.left = this.pt.x + 'px'; this.got.style.top = this.pt.y + 'px';
        this.got.style.opacity = String(Math.min(1, 1.6 * (1 - k)));
        this.got.style.transform = `translate(-50%, -100%) scale(${1 + 0.5 * k})`;
        this.gotT += dt;
      } else { this.gotAt = null; this.got.style.display = 'none'; }
    }
    // (where the display's own pieces are, so that nothing pointing off the screen is drawn over them)
    if (this.frame % 30 === 1) this.keep = ['mini', 'feed', 'top', 'you'].map(id => document.getElementById(id)!.getBoundingClientRect());

    // Other players. In view: a plate in their colour over the head, with the name on it when they are
    // near enough to matter and a bare mark when they are far. Out of view: an arrow at the edge, for
    // the nearest three and whoever is IT, kept clear of the display.
    let ai = 0, ti = 0;
    const cx = c ? c.x : r.cam.x, cy = c ? c.y : r.cam.y;
    const off: { p: typeof sim.players[0]; ox: number; oy: number; d: number; it: boolean }[] = [];
    for (const p of sim.players) {
      if (p.idx === sim.human) continue;
      const o = sim.playerChar(p);
      if (!o || (o.invisT > 0)) continue;
      const vis = r.project(o.x, o.y, o.z + 1, this.pt);
      const on = vis && this.pt.x > 30 && this.pt.x < vw - 30 && this.pt.y > 30 && this.pt.y < vh - 30;
      const isIt = cfg.mode === 'tag' && sim.it === p.idx, d = Math.hypot(o.x - cx, o.y - cy);
      if (on) {
        let t = this.tags[ti];
        if (!t) { t = el('div', 'ntag', this.world); this.tags[ti] = t; }
        ti++;
        const near = d < 16 || isIt, key = `${p.idx}|${near}|${isIt}|${p.name}`;
        t.style.display = '';
        t.style.left = this.pt.x + 'px'; t.style.top = this.pt.y - 12 + 'px';
        if (t.dataset.k !== key) {
          t.dataset.k = key; t.className = near ? 'ntag' : 'ntag far';
          t.style.setProperty('--c', hex(p.color)); t.style.color = inkOn(p.color);
          t.textContent = near ? (isIt ? `IT ${p.name}` : p.name) : '';
        }
      } else off.push({ p, ox: o.x, oy: o.y, d, it: isIt });
    }
    off.sort((a, b) => (a.it === b.it ? a.d - b.d : a.it ? -1 : 1));
    for (const f of off.slice(0, off[0]?.it ? 4 : 3)) {
      let a = this.arrows[ai];
      if (!a) { a = el('div', 'arrow', this.world); this.arrows[ai] = a; }
      ai++;
      // world bearing turned into screen space (the chase camera rotates the view)
      const ang = Math.atan2(f.oy - cy, f.ox - cx) - (r.cam.yaw + Math.PI / 2);
      const rx = vw * 0.5 - 34, ry = vh * 0.5 - 34;
      const k = 1 / Math.max(Math.abs(Math.cos(ang)) / rx, Math.abs(Math.sin(ang)) / ry);
      const ax = vw / 2 + Math.cos(ang) * k; let ay = vh / 2 + Math.sin(ang) * k;
      for (const q of this.keep) if (ax > q.left - 16 && ax < q.right + 16 && ay > q.top - 16 && ay < q.bottom + 16) ay = q.bottom + 18;
      a.style.display = '';
      a.style.left = ax + 'px'; a.style.top = ay + 'px';
      a.style.opacity = String(f.it ? 1 : Math.max(0.45, 1 - f.d / 80));
      a.style.transform = `rotate(${ang + Math.PI / 2}rad) scale(${f.it ? 1.4 : 1})`;
      a.style.borderBottomColor = hex(f.p.color);
    }
    for (let i = ai; i < this.arrows.length; i++) this.arrows[i].style.display = 'none';
    for (let i = ti; i < this.tags.length; i++) this.tags[i].style.display = 'none';

    // The power item (maps that have one): from the call until it is taken, a line under the
    // clock saying what, where and how long, and a gold mark where it is, held at the edge of
    // the screen while it is out of view. Its clock is the map's, so every machine agrees.
    {
      const pz = sim.prize, pw = sim.map.power;
      if (!this.prizeLine) {
        this.prizeLine = el('div', '', this.top); this.prizeLine.id = 'prize';
        this.prizeMark = el('div', '', this.world);
        Object.assign(this.prizeMark.style, { position: 'absolute', width: '18px', height: '18px', margin: '-9px 0 0 -9px', border: '3px solid #ffd23f', borderRadius: '50%', boxShadow: '0 0 0 2px rgba(0,0,0,0.6), 0 0 10px #ffd23f', pointerEvents: 'none' });
      }
      const due = pz && pw ? (pz.active ? 0 : Math.max(0, pw.first + Math.max(0, Math.ceil((sim.time - pw.first) / pw.every)) * pw.every - sim.time)) : 99;
      const show = !!pz && !!pw && !sim.over && (pz.active || due <= 20);
      this.prizeLine.style.display = show ? '' : 'none'; this.prizeMark!.style.display = show ? '' : 'none';
      if (show) {
        const pl = pz!.active ? `${ptName(pz!.type)} at ${pw!.name} <b class="num">now</b>` : `${ptName(pz!.type)} at ${pw!.name} <b class="num">${Math.ceil(due)}</b>`;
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
      const g = this.mini, span = 64, spanY = (span * MH) / MW, W = sim.world.w, H = sim.world.h;
      // north is always up, as on the whole map, and you are always in the middle
      const k = MW / span, sx = cx - span / 2, sy = cy - spanY / 2;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#10141b'; g.fillRect(0, 0, MW, MH);
      g.drawImage(this.miniImg, 0, 0, W, H, -sx * k, -sy * k, W * k, H * k);
      const dot = (x: number, y: number, col: string, size: number) => { g.fillStyle = col; g.fillRect((x - sx) * k - size / 2, (y - sy) * k - size / 2, size, size); };
      // capture: the zones, in the colour of whoever holds them
      for (const z of sim.zones) { g.strokeStyle = z.owner >= 0 ? hex(TEAMS[z.owner].colors[0]) : '#d0d4da'; g.lineWidth = 2; g.beginPath(); g.arc((z.x - sx) * k, (z.y - sy) * k, Math.max(4, z.r * k), 0, Math.PI * 2); g.stroke(); }
      // the power item: a gold ring from the call until it is taken
      { const pz = sim.prize, pw = sim.map.power; if (pz && pw && (pz.active || pw.first + Math.max(0, Math.ceil((sim.time - pw.first) / pw.every)) * pw.every - sim.time <= 20)) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.beginPath(); g.arc((pz.x - sx) * k, (pz.y - sy) * k, 5 + 2 * Math.sin(sim.time * 6), 0, Math.PI * 2); g.stroke(); } }
      // (things to pick up are small round dots)
      for (const pk of sim.pickups) if (pk.active) { g.fillStyle = pk.type < WP_COUNT ? '#ffe066' : pk.type <= PT.Armor ? '#ff6b6b' : pk.type <= PT.Double ? '#ff7ad9' : '#7fe0d0'; g.beginPath(); g.arc((pk.x - sx) * k, (pk.y - sy) * k, 2, 0, Math.PI * 2); g.fill(); }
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
        if (p.idx === sim.human) {
          // you: an arrowhead with a black edge, pointing the way you face
          { const car = sim.charCar(o); g.save(); g.translate((o.x - sx) * k, (o.y - sy) * k); g.rotate(car ? car.h : o.h); }
          g.fillStyle = '#000'; g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, 7); g.lineTo(-3, 0); g.lineTo(-7, -7); g.closePath(); g.fill();
          g.fillStyle = hex(p.color); g.beginPath(); g.moveTo(8, 0); g.lineTo(-5, 5); g.lineTo(-2, 0); g.lineTo(-5, -5); g.closePath(); g.fill();
          g.restore();
          continue;
        }
        // (another player is a small plain triangle in their colour, pointing the way they face, with no edge)
        { const car = sim.charCar(o); g.save(); g.translate((o.x - sx) * k, (o.y - sy) * k); g.rotate(car ? car.h : o.h); g.fillStyle = hex(p.color); g.beginPath(); g.moveTo(4.5, 0); g.lineTo(-2.5, 2.8); g.lineTo(-2.5, -2.8); g.closePath(); g.fill(); g.restore(); }
      }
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
      g.font = '700 15px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const seen = new Set<string>();
      for (const zn of sim.world.zones) {
        if (zn.type !== 'district' || seen.has(zn.name)) continue;
        seen.add(zn.name);
        const tx = ox + ((zn.x0 + zn.x1 + 1) / 2) * k, ty = oy + ((zn.y0 + zn.y1 + 1) / 2) * k;
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(zn.name.toUpperCase(), tx + 1, ty + 1);
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText(zn.name.toUpperCase(), tx, ty);
      }
      for (const pk of sim.pickups) if (pk.active) { g.fillStyle = pk.type < WP_COUNT ? '#ffe066' : pk.type <= PT.Armor ? '#ff6b6b' : pk.type <= PT.Double ? '#ff7ad9' : '#7fe0d0'; g.beginPath(); g.arc(ox + pk.x * k, oy + pk.y * k, 2.5, 0, Math.PI * 2); g.fill(); }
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
          const car = sim.charCar(o); g.save(); g.translate(px, py); g.rotate(car ? car.h : o.h); g.fillStyle = hex(p.color); g.beginPath(); g.moveTo(5.5, 0); g.lineTo(-3.5, 3.5); g.lineTo(-3.5, -3.5); g.closePath(); g.fill(); g.restore();
        }
      }
      this.fullTitle.textContent = `Map, ${sim.cfg.mode === 'dm' ? 'Deathmatch' : sim.cfg.mode === 'tdm' ? 'Teams' : sim.cfg.mode === 'surv' ? 'Survivor' : sim.cfg.mode === 'cap' ? 'Capture' : sim.cfg.mode === 'points' ? 'Points' : 'Tag'}`;
    }
  }
}
