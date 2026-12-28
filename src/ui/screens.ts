// Every screen that is not the match: the front screen, Play, Friends, Practice, Travel, Story, Settings, the card table, the interval
// and the end. Each is drawn whole from what is true at that moment, and drawn again when something changes. What a button does to
// the game itself is asked of `Game` (main.ts); nothing here knows how a match runs.
import './ui.css';
import { Flavor, FLAVORS } from '../flavor';
import { DEFAULTS, Scheme, Settings, save, settings } from '../settings';
import { CALLS, TEAMS } from '../sim/defs';
import { MODES, MODE_IDS, Mode } from '../sim/data/modes';
import type { Sim } from '../sim/sim';
import type { LobbyState } from '../net/client';
import { icon } from '../render/art/icons';
import { temple as templeMark, C, esc, fitTitles, Lettering, shape, title, weaveUrl } from './kit';
import { manHat, manTopi } from './man';
import { CardTable } from './table';
import playRoad from './img/playk.webp'; import playAbove from './img/playk2.webp'; import playS from './img/plays.webp'; import cardsK from './img/cardsk.webp'; import cardsS from './img/cardss.webp';
import practiceK from './img/practicek.webp'; import practiceS from './img/practices.webp'; import radioK from './img/radiok.webp'; import radioS from './img/radios.webp'; import story from './img/story.webp'; import temple from './img/temple.webp'; import patan from './img/patan.jpg';

export type Page = 'home' | 'story' | 'reel' | 'play' | 'practice' | 'friends' | 'lobby' | 'wait' | 'settings' | 'cards' | 'pause' | 'end';
/** A match to be made for friends. */
export interface Private { mode: Mode; length: number; seats: number; difficulty: number; cops: number; map: string; here: boolean }
export interface Game {
  flavor: Flavor;
  /** The maps this game offers, and the one that is loaded. */
  maps(): { id: string; title: string }[]; mapId(): string;
  sim(): Sim;
  /** Who is playing: null until the servers answer, false when they cannot be reached. */
  online(): { players: number } | null | false;
  /** The match on a server or in a friend's browser that this page is in, if any. */
  net(): { lobby: LobbyState | null; seat: number; code: string; link: string; admin(msg: object): void } | null;
  /** What the player is holding. */
  hands(): 'keys' | 'pad' | 'thumbs';
  /** Whether a match can be run in this very page for friends to join. */
  canHost: boolean;
  start(): void; resume(): void; leave(): void; look(): void; quick(): void; join(code: string): void; create(p: Private): void;
  otherMap(id: string): void; land(f: Flavor): void;
  /** The settings that act on the picture and the sound have changed. */
  tune(): void;
}

/** Amaravati's Play poster: one of two for now, picked afresh each time the page is opened. */
const playK = Math.random() < 0.5 ? playRoad : playAbove;
const root = document.documentElement, LENGTHS: [number, string][] = [[0, 'Short'], [1, 'Medium'], [2, 'Long']], POLICE: [number, string][] = [[0, 'None'], [1, 'One star'], [2, 'Two'], [3, 'Three']], SKILL: [number, string][] = [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']], ON_OFF: [boolean, string][] = [[false, 'Off'], [true, 'On']];
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const colour = (c: number) => '#' + c.toString(16).padStart(6, '0');
const MODE_PIC: Record<Mode, string> = { dm: 'skull', tdm: 'person', cap: 'flag', surv: 'health', points: 'star', tag: 'car' };
const SHORT: Record<Mode, string> = { dm: 'Everybody for themselves.', tdm: 'Gold against Blue. You cannot hurt your own side.', cap: 'Two teams. Hold the zones A, B and C to score.', surv: 'One life a round. Last one alive takes it.', points: 'Everything scores. Wreck things in a row for more.', tag: 'Be IT for as long as you can.' };
const TABS = ['Controls', 'Picture', 'Sound', 'For everybody', 'How to play'];
const TAB_KEYS: (keyof Settings)[][] = [['scheme', 'sens', 'autoTarget', 'assist'], ['quality', 'camTurn', 'camLean', 'camDist'], ['muted'], ['big', 'calm', 'shake', 'lefty'], []];
const REELS = ['Home', 'Pashupati', 'What you owe', 'The taxi', 'The courtyards', 'Short'];
const TALK: [boolean, string][] = [[false, 'Landed?'], [false, 'Brother. You landed 9 hours ago.'], [false, 'You have brought everything?'], [true, 'I was robbed'], [false, '…'], [false, 'That is not a thing that happened to you. That is a thing that happened to me.'], [false, 'Come. Wear shoes.']];
const WHO = '<svg viewBox="-16 -22 32 32"><circle cy="-13" r="7" fill="#ffb020"/><path d="M-12 8Q-12-5 0-5Q12-5 12 8Z" fill="#ffb020"/></svg>';
/** A plane seen from above, in one flat colour like the gear. */
const PLANE = (turn: number) => `<svg class="plane" viewBox="-50 -50 100 100" aria-hidden="true"><path transform="rotate(${turn})" fill="#fbeccb" d="M0-46L8-34V-12L44 12V23L8 12V29L19 38V46L0 40L-19 46V38L-8 29V12L-44 23V12L-8-12V-34Z"/></svg>`;
const GEAR = `<svg viewBox="-17 -17 34 34">${Array.from({ length: 8 }, (_, i) => `<rect x="-3.4" y="-15" width="6.8" height="8" fill="#fbeccb" transform="rotate(${i * 45})"/>`).join('')}<circle r="8" fill="none" stroke="#fbeccb" stroke-width="5.5"/></svg>`;

export function makeScreens(host: HTMLElement, game: Game) {
  const ktm = game.flavor.id === 'kathmandu', other = FLAVORS.find(f => f !== game.flavor)!;
  const sheet = document.createElement('div'), over = document.createElement('div'), note = document.createElement('div');
  sheet.className = 'pages'; over.className = 'over'; note.className = 'note'; note.setAttribute('role', 'status');
  host.classList.add(ktm ? 'k' : 's'); host.append(sheet, over, note);
  host.style.setProperty('--w', weaveUrl());
  let at: Page = 'home', from: Page = 'home', tab = 0, table: CardTable | null = null, showing = 0, noteT = 0;
  let waiting = { text: '', stop: null as null | (() => void) };
  /** Practice with nobody after you, for looking round the city. */
  let alone = false;
  const priv: Private = { mode: 'dm', length: 1, seats: 8, difficulty: 1, cops: 2, map: '', here: false };
  const pics = new Map<string, string>(), pic = (n: string) => { let u = pics.get(n); if (!u) pics.set(n, (u = icon(n, 128, '', true).toDataURL())); return `<img src="${u}" alt="">`; };
  const calm = () => settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- the pieces
  /** The large word of a page in its city's letters, and in Amaravati the Nepali one that hangs over it. */
  const big = (s: string, h = 86, o: Lettering = {}) => title(s, h, { slab: !ktm, ...o });
  const nepali = (s: string, h = 72, o: Lettering = {}) => (ktm ? title(s, h, { face: C.paper, rim: C.sindoor, back: C.brick, ...o }) : '');
  /** Amaravati's name on its front screen: the temple and the sun, the Nepali word large, the English one under it, both cut to one width so that they stand as one block. */
  const amaravati = () => { const max = { desk: 34, side: 21.5, tall: 24 }[shape()]; return templeMark() + title('अमरावती', 400, { max }) + nepali('AMARAVATI', 400, { max }); };
  const head = (n: string, s: string, h = 86) => `<div class="head">${n ? nepali(n, 72, { side: 0.4, tall: 0.6 }) : ''}${big(s, h, { side: 0.5, tall: 0.62, max: shape() === 'tall' ? 23 : 74 })}</div>`;
  const back = (to: Page, w = 'Back') => `<button class="b back" data-go="${to}">${w}</button>`;
  const ground = '<div class="bg ground"></div>';
  /** A poster on the wall: a picture with its name printed under it. */
  const poster = (what: string, img: string, n: string, word: string, cls = '') => `<button class="poster ${cls}" ${what} aria-label="${word}"><img src="${img}" alt=""><span>${word}${ktm ? `<i>${n}</i>` : ''}</span></button>`;

  // Choices on a page. Each remembers how to read and to set its own value, so a button says only which one it is.
  let sets: ((i: number) => void)[] = [];
  const pick = <T,>(vals: [T, string][], get: () => T, set: (v: T) => void) => { const k = sets.push(i => set(vals[i][0])) - 1; return vals.map(([v, w], i) => `<button class="b" aria-pressed="${v === get()}" data-set="${k}:${i}">${w}</button>`).join(' '); };
  const row = (label: string, inside: string, help = '') => `<div class="opt"><span><b>${label}</b>${help ? `<small>${help}</small>` : ''}</span><span class="vals">${inside}</span></div>`;
  let slides: ((v: number) => void)[] = [];
  const slide = (label: string, key: 'sens' | 'camTurn' | 'camLean' | 'camDist' | 'shake', min: number, max: number) => { const k = slides.push(v => { settings[key] = v; keep(); }) - 1; return row(label, `<input type="range" min="${min}" max="${max}" step="0.05" value="${settings[key]}" data-slide="${k}" aria-label="${label}">`); };
  const keep = () => { save(); game.tune(); applySettings(); };
  const mine = <T,>(vals: [T, string][], get: () => T, set: (v: T) => void) => pick(vals, get, v => { set(v); keep(); });
  function applySettings() { root.classList.toggle('calm', settings.calm); document.body.classList.toggle('big', settings.big); document.body.classList.toggle('lefty', settings.lefty); }
  applySettings();

  const modeCards = (get: () => Mode, set: (m: Mode) => void) => { const k = sets.push(i => set(MODE_IDS[i])) - 1; return `<div class="games">${MODE_IDS.map((m, i) => `<button class="game" aria-pressed="${get() === m}" data-set="${k}:${i}">${pic(MODE_PIC[m])}<b>${MODES[m].name}</b></button>`).join('')}</div><p class="dim">${SHORT[get()]}</p>`; };
  /** While something is fetched or found: the game's name, a moving line, and only when it can be stopped a word and a button. */
  const loader = () => `<div class="mid">${ktm ? title('AMARAVATI', 92, { side: 0.5, tall: 0.6 }) : big('Salt City', 92, { side: 0.5, tall: 0.6 })}<div class="bar"><i></i></div>${waiting.text ? `<span>${esc(waiting.text)}</span>` : ''}${waiting.stop ? '<button class="b" data-do="stop">Stop</button>' : ''}</div>`;

  // ---------------------------------------------------------------- the pages
  const pages: Record<Page, () => [cls: string, html: string]> = {
    home: () => ['home', `<div class="wash"></div>
      <div class="name">${ktm ? amaravati() : shape() === 'tall' ? big('Salt City', 78, { tall: 1 }) : big('Salt', 112, { side: 0.5 }) + big('City', 112, { face: C.dust, side: 0.5 })}</div>
      <div class="wall">${poster('data-go="play"', ktm ? playK : playS, 'खेल', 'Play', 'lead')}${ktm ? poster('data-go="story"', story, 'कथा', 'Story') : ''}${poster('data-go="cards"', ktm ? cardsK : cardsS, 'तास', 'Cards', ktm ? '' : 'wide')}${poster('data-go="practice"', ktm ? practiceK : practiceS, 'अभ्यास', 'Practice', 'wide')}</div>
      <button class="hop" data-do="hop">${PLANE(ktm ? 90 : 45)}<span>${ktm ? 'Fly' : 'Go'} to ${other.name}</span></button><button class="gear" data-go="settings" aria-label="Settings">${GEAR}</button>`],
    story() {
      const reel = (i: number) => `<svg viewBox="-30 -30 60 60"><circle r="27" fill="${i ? '#6a574b' : C.marigold}" stroke="#1d120c" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${Math.sin(a * Math.PI / 180) * 15}" cy="${-Math.cos(a * Math.PI / 180) * 15}" r="5.6" fill="#1d120c"/>`).join('')}<circle r="6.5" fill="#fbeccb"/><text y="4" font-size="10" font-weight="800" text-anchor="middle" fill="#1d120c">${i + 1}</text></svg>`;
      return ['', `${ground}<img class="sidepic" src="${story}" alt="">${head('कथा', 'Story')}${back('home')}<div class="in half"><button class="b main" data-go="reel">See how it opens</button><p class="dim">The story is being written.</p>
        <ul class="reels">${REELS.map((s, i) => `<li>${reel(i)}<span><b>${i < 2 ? s : 'Not seen yet'}</b></span></li>`).join('')}</ul></div>`];
    },
    reel: () => ['', `<div class="bg" style="background:${C.sindoor}"></div><svg class="still" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice"><circle cx="640" cy="330" r="250" fill="#ffb020" stroke="#fbeccb" stroke-width="7"/><image href="${temple}" x="318" y="66" width="644" height="644"/><rect y="578" width="1280" height="142" fill="#7d2114"/></svg><div class="reeltitle">${nepali('पहिलो रिल', 60)}${title('PASHUPATI', 130, { side: 0.5, tall: 0.44 })}</div><button class="b back" data-go="story">Skip</button>`],
    play() {
      const off = game.online() === false, side = off ? 'No connection' : '';
      const ticket = (what: string, word: string, o: { lead?: boolean; off?: boolean; side?: string } = {}) => `<button class="tick ${o.lead ? 'lead' : ''} ${o.off ? 'off' : ''}" ${o.off ? 'data-do="nonet" aria-disabled="true"' : what}><b>${word}</b>${o.side ? `<em>${o.side}</em>` : ''}</button>`;
      return ['', `${ground}<img class="sidepic" src="${ktm ? playK : playS}" alt="">${head('खेल', 'Play')}${back('home')}<div class="in half">${ticket('data-do="quick"', 'Random match', { lead: !off, off, side })}${ticket('data-go="friends"', 'With friends', { off, side })}</div>`];
    },
    practice() {
      const s = settings, maps = game.maps();
      return ['', `${ground}${head('', 'Practice', 80)}${back('home')}<div class="in high">${modeCards(() => s.mode, m => { s.mode = m; save(); })}
        <button class="b main start" data-do="start">Start</button>
        <div class="sheet opts">${maps.length > 1 ? row('Where', pick(maps.map(m => [m.id, m.title]), () => s.map, game.otherMap)) : ''}${row('How many bots', mine([1, 2, 3, 4, 5, 6, 7].map(n => [n, String(n)]), () => s.bots, v => (s.bots = v)))}${row('The bots are', mine(SKILL, () => s.difficulty, v => (s.difficulty = v)))}${row('They', pick<'fight' | 'still' | 'away'>([['fight', 'Fight back'], ['still', 'Stand still'], ['away', 'Leave you alone']], () => (alone ? 'away' : s.still ? 'still' : 'fight'), v => { alone = v === 'away'; s.still = v === 'still'; save(); }))}${row('Police', mine(POLICE, () => s.cops, v => (s.cops = v)))}${row('Streets', mine([[false, 'Busy'], [true, 'Empty']], () => s.quiet, v => (s.quiet = v)))}${row('Match', mine(LENGTHS, () => s.length, v => (s.length = v)))}</div></div>`];
    },
    friends() {
      if (!priv.map) priv.map = game.mapId();
      const maps = game.maps(), p = priv;
      return ['', `${ground}<img class="radios" src="${ktm ? radioK : radioS}" alt="">${head('', 'Friends', 80)}${back('play')}<div class="in high"><div class="two">
        <div class="tick"><b>I have a code</b><button class="b" data-do="code">Type it</button></div>
        <div class="tick lead"><b>Make a match</b><button class="b main" data-do="create">Make it</button></div></div>
        ${modeCards(() => p.mode, m => (p.mode = m))}<div class="sheet opts">${maps.length > 1 ? row('Where', pick(maps.map(m => [m.id, m.title]), () => p.map, v => (p.map = v))) : ''}${row('Seats', pick([2, 3, 4, 6, 8].map(n => [n, String(n)]), () => p.seats, v => (p.seats = v)))}${row('The bots are', pick(SKILL, () => p.difficulty, v => (p.difficulty = v)))}${row('Police', pick(POLICE, () => p.cops, v => (p.cops = v)))}${row('Match', pick(LENGTHS, () => p.length, v => (p.length = v)))}${game.canHost ? row('Runs on', pick([[false, 'Our servers'], [true, 'This computer']], () => p.here, v => { p.here = v; if (v) p.map = game.mapId(); }), p.here ? 'It ends if you close this tab, and some networks will not let friends through.' : '') : ''}</div></div>`];
    },
    lobby() {
      const net = game.net()!, lb = net.lobby!, boss = lb.host === net.seat, st = lb.settings, change = (o: object) => net.admin({ settings: { ...st, ...o } });
      return ['', `${ground}${head('', 'Waiting for friends', 70)}<button class="b back" data-do="leave">Leave</button><div class="in high">
        <div class="two"><div class="tick lead"><b class="code">${esc(net.code.toUpperCase())}</b><button class="b paper" data-do="copy">Copy the link</button></div>
        <div class="wayin">${boss ? '<button class="b main" data-do="begin">Start the match</button>' : '<p class="gold">The host starts the match.</p>'}</div></div>
        <div class="two"><div class="sheet cast"><h3>Seats</h3>${lb.seats.map((s, i) => `<div class="man ${i === net.seat ? 'me' : ''}"><i style="background:${colour(s.color)}"></i><b>${esc(s.name)}</b><span>${s.bot ? 'bot' : i === lb.host ? 'host' : s.ping + ' ms'}</span>${boss && !s.bot && i !== net.seat ? `<button class="b" data-do="kick:${i}">Remove</button>` : ''}</div>`).join('')}</div>
        ${boss ? `<div class="sheet opts">${row('Game', pick(MODE_IDS.map(m => [m, MODES[m].name]), () => st.mode as Mode, v => change({ mode: v })))}${row('Match', pick(LENGTHS, () => st.length, v => change({ length: v })))}${row('Police', pick(POLICE, () => st.cops, v => change({ cops: v })))}</div>` : ''}</div></div>`];
    },
    wait: () => ['loader', loader()],
    settings() {
      const s = settings, hands = game.hands();
      const body = [
        () => row('Your name', `<button class="b" data-do="name">${esc(s.name === 'You' ? 'Choose' : s.name)}</button>`) + (hands === 'keys' ? row('Aiming', mine<Scheme>([['direct', 'Cursor'], ['mouse', 'Reticle']], () => s.scheme, v => (s.scheme = v)), s.scheme === 'direct' ? 'You face the way you run, and turn to shoot at the cursor.' : 'The mouse steers a mark on the ground, and you always face it.') + slide('Mouse speed', 'sens', 0.4, 2.5) : '') + row('Lock on to people', mine(ON_OFF, () => s.autoTarget, v => (s.autoTarget = v))) + row('Steering help', mine(ON_OFF, () => s.assist, v => (s.assist = v))),
        () => row('Picture quality', mine([[-1, 'Auto'], [2, 'High'], [1, 'Medium'], [0, 'Low']], () => s.quality, v => (s.quality = v))) + slide('Camera distance', 'camDist', 0.8, 1.4) + slide('Camera turns', 'camTurn', 0.4, 2) + (hands === 'keys' ? slide('Camera leans', 'camLean', 0, 2) : ''),
        () => row('Sound', mine([[true, 'Off'], [false, 'On']], () => s.muted, v => (s.muted = v))),
        () => row('Bigger words', mine(ON_OFF, () => s.big, v => (s.big = v))) + row('Calm movement', mine(ON_OFF, () => s.calm, v => (s.calm = v))) + slide('Shake', 'shake', 0, 1) + (hands === 'thumbs' ? row('Left-handed', mine(ON_OFF, () => s.lefty, v => (s.lefty = v))) : ''),
        howTo,
      ];
      return ['', `${ground}${head('', 'Settings', 80)}<button class="b back" data-do="back">Back</button><div class="in high"><div class="set"><nav>${TABS.map((w, i) => `<button class="b" aria-pressed="${tab === i}" data-do="tab:${i}">${w}</button>`).join('')}</nav><div class="sheet">${body[tab]()}${TAB_KEYS[tab].length ? '<button class="b again" data-do="reset">Put these back as they were</button>' : ''}</div></div></div>`];
    },
    cards() { table ??= new CardTable(game.flavor.cards); return [`table ${game.flavor.cards === 'Callbreak' ? 'call' : 'rum'}`, table.html()]; },
    pause() {
      const sim = game.sim(), net = game.net(), me = sim.players[sim.human], cfg = sim.cfg, looking = cfg.safe, live = !!net;
      const order = [...sim.players].sort((a, b) => sim.score(b) - sim.score(a)), goal = { dm: cfg.fragLimit, tdm: cfg.fragLimit, cap: cfg.capLimit, surv: cfg.roundLimit, points: cfg.pointLimit, tag: cfg.tagLimit }[cfg.mode];
      const far: [string, string | number][] = !me || looking ? [] : [sim.teams ? ['Your side', TEAMS[me.team].name] : ['Place', `${ord(order.indexOf(me) + 1)} of ${order.length}`], ['Score', `${sim.teams ? sim.teamScore(me.team) : Math.floor(sim.score(me))} of ${goal}`], ['Left', clock(Math.max(0, cfg.timeLimit - sim.time))], ['Playing', MODES[cfg.mode].name], ...(net ? [['Code', net.code.toUpperCase()] as [string, string]] : [])];
      return [`bars ${live ? 'live' : ''}`, `<div class="dimmer"></div><div class="pause">${live ? '' : nepali('मध्यान्तर', 84, { side: 0.42, tall: 0.62 })}${big(live ? 'The show goes on' : 'Interval', live ? 84 : 140, { side: live ? 0.5 : 0.44, tall: live ? 0.45 : 0.55 })}<button class="b main" data-do="resume">Carry on</button><div class="row">${live || looking ? '' : '<button class="b" data-do="start">Start again</button>'}<button class="b" data-go="settings">Settings</button><button class="b" data-do="askleave">Leave</button></div></div>${far.length ? `<div class="sheet sofar"><h3>So far</h3>${far.map(([a, b]) => `<div>${a}<b>${esc(b)}</b></div>`).join('')}</div>` : ''}`];
    },
    end() {
      const sim = game.sim(), net = game.net(), cfg = sim.cfg, me = sim.players[sim.human], w = sim.players[sim.winner], team = sim.teams && sim.winTeam >= 0;
      const won = team ? me?.team === sim.winTeam : !!w && w === me, says = won ? (team ? 'Your side wins' : 'You win') : team ? `${TEAMS[sim.winTeam].name} wins` : `${w?.name ?? 'Nobody'} wins`;
      const order = [...sim.players].sort((a, b) => sim.score(b) - sim.score(a)), points = cfg.mode === 'points' || cfg.mode === 'tag' || cfg.mode === 'surv' || cfg.mode === 'cap';
      const score = (p: typeof w) => (cfg.mode === 'tag' ? p.tagT.toFixed(0) + ' s' : String(Math.floor(sim.score(p))));
      // prizes: whoever did most of each thing worth a mention (nobody, if nobody did it at all), yours first
      const best = (f: (p: typeof w) => number, least: number) => order.reduce<typeof w | null>((b, p) => (f(p) >= least && (!b || f(p) > f(b)) ? p : b), null), prizes: { p: typeof w; html: string }[] = [];
      const prize = (name: string, picture: string, p: typeof w | null, what: (p: typeof w) => string) => { if (p) prizes.push({ p, html: `<div class="prize">${pic(picture)}<span><b>${name}</b>${esc(p.name)}, ${what(p)}</span></div>` }); };
      prize('Longest run', 'star', best(p => p.bestRun, 3), p => `${p.bestRun} kills`); prize('Road hog', 'car', best(p => p.roadkills, 2), p => `${p.roadkills} run over`); prize('Demolition', 'fire', best(p => p.blasts, 2), p => `${p.blasts} blown up`);
      prize('Bruiser', 'skull', best(p => p.tackles, 2), p => `${p.tackles} knocked down`); prize('Biggest air', 'fall', best(p => p.air, 10), p => `${(p.air / 10).toFixed(1)} s in the air`);
      prizes.sort((a, b) => Number(b.p === me) - Number(a.p === me));
      const lb = net?.lobby, quick = !lb || lb.settings.quick, boss = !!lb && lb.host === net!.seat;
      const again = !net ? '<button class="b main" data-do="start">Play again</button><button class="b" data-do="change">Change</button>' : quick ? `<span class="b main still" role="status">Next match in ${lb ? lb.endsIn : 12}</span>` : boss ? '<button class="b main" data-do="rematch">Play again</button>' : '<span class="gold">The host starts the next match.</span>';
      return ['finish', `${ground}<div class="head">${nepali('समाप्त', 72, { side: 0.4, tall: 0.6 })}${big(says, 104, { side: 0.44, tall: 0.55, max: shape() === 'side' ? 30 : shape() === 'tall' ? 35 : 47 })}</div>
        <svg class="winner" viewBox="-150 -262 300 290"><circle cy="-115" r="138" fill="${ktm ? C.marigold : C.dust}" stroke="${C.paper}" stroke-width="5"/><rect x="-1000" y="-8" width="2000" height="400" fill="#241812"/>${ktm ? manTopi : manHat}</svg>
        <div class="sheet cast"><h3>The players<span>${points ? '<i>score</i>' : ''}<i>kills</i><i>deaths</i></span></h3><div class="roll">${order.map((p, i) => `<div class="man ${p === me ? 'me' : ''}"><u>${i + 1}</u>${sim.teams ? `<i style="background:${colour(p.color)}"></i>` : ''}<b>${esc(p.name)}</b><s></s>${points ? `<em>${score(p)}</em>` : ''}<em>${p.kills}</em><em class="low">${p.deaths}</em></div>`).join('')}</div>${prizes.length ? `<div class="prizes">${prizes.slice(0, 3).map(p => p.html).join('')}</div>` : ''}</div>
        <div class="row ending">${again}<button class="b" data-do="leave">Leave</button></div>`];
    },
  };

  /** Six things to learn, for what is in your hands, and then everything else. */
  function howTo(): string {
    const jump = '<path d="M-20 18Q-4-34 16 0M2-2L18 4L24-14"/>', roll = '<path d="M16-8A19 19 0 1 0 16 12M18-22V-6H2"/>', h = game.hands(), i = { keys: 0, pad: 1, thumbs: 2 }[h];
    const six: [string, string, string[]][] = [['Run', 'person', ['W A S D', 'Left stick', 'Left thumb']], ['Shoot', 'pistol', ['Click', 'Right trigger', 'Right thumb']], ['Get in a car', 'car', ['E', 'X', 'The car button']], ['Change gun', 'shotgun', ['X or wheel', 'Y', 'The gun button']], ['Jump', jump, ['Space', 'A', 'The jump button']], ['Roll clear', roll, ['Q', 'B', 'The roll button']]];
    const rest: [string, string][] = [['Space', 'the handbrake, in a car'], ['R', 'reload. It also reloads by itself'], ['Shift', 'drop a mine or oil, in a car'], ['Tab', 'the whole map and the table'], ['C', 'turn the camera behind you'], ['H', 'horn'], ['M', 'sound off and on'], ['Esc', 'stop for a while'], ['Space and Shift', 'up and down, in a helicopter'], ['1 to 6', `with other people, say: ${CALLS.join(', ')}`]];
    return `<div class="how">${six.map(([a, p, k]) => `<div>${p[0] === '<' ? `<svg viewBox="-30 -30 60 60" fill="none" stroke="#fbeccb" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>` : pic(p)}<span>${a}<br><kbd>${k[i]}</kbd></span></div>`).join('')}</div>
      <ul class="tips"><li>Run into somebody after a second at full pace to knock them down.</li><li>Beside a team-mate who is driving, get in to ride with them and shoot.</li><li>Wanted stars go when you wreck the police cars chasing you.</li></ul>${h === 'keys' ? `<dl class="keylist">${rest.map(([k, w]) => `<div><dt><kbd>${k}</kbd></dt><dd>${w}</dd></div>`).join('')}</dl>` : ''}`;
  }

  // ---------------------------------------------------------------- putting a page up
  /** Something on the page that can be pressed, by what it does: to find it again when the page has been drawn afresh. */
  const mark = (e: Element | null) => { const d = (e as HTMLElement | null)?.dataset; return !d ? '' : d.go ? `[data-go="${d.go}"]` : d.do ? `[data-do="${d.do}"]` : d.set ? `[data-set="${d.set}"]` : d.slide ? `[data-slide="${d.slide}"]` : ''; };
  function draw(fresh: boolean) {
    const m = mark(document.activeElement), was = sheet.querySelector('.in')?.scrollTop ?? 0, rolled = sheet.querySelector('.roll')?.scrollTop ?? 0, had = sheet.contains(document.activeElement);
    for (const k of ['side', 'tall'] as const) root.classList.toggle(k, shape() === k);
    sets = []; slides = [];
    const [cls, html] = pages[at]();
    sheet.innerHTML = `<div class="scr ${cls} ${fresh ? 'cut' : ''}">${html}</div>`;
    host.classList.toggle('through', at === 'home' || at === 'pause');
    fitTitles(sheet);
    if (!fresh) { const i = sheet.querySelector('.in'), r = sheet.querySelector('.roll'); if (i) i.scrollTop = was; if (r) r.scrollTop = rolled; if (had && m) sheet.querySelector<HTMLElement>(m)?.focus({ preventScroll: true }); }
    else if (root.classList.contains('keys')) first(sheet)?.focus({ preventScroll: true });
  }
  const first = (box: HTMLElement) => box.querySelector<HTMLElement>('button.poster.lead, button.b.main, button.tick.lead, button.game[aria-pressed="true"]') ?? box.querySelector<HTMLElement>('button');
  function go(p: Page) {
    if (p === 'settings' && at !== 'settings') from = at;
    over.innerHTML = ''; const fresh = at !== p || host.classList.contains('hidden') || !sheet.firstChild; at = p; showing++; host.classList.remove('hidden'); draw(fresh);
    if (p === 'reel') void playReel();
  }
  const tell = (s: string) => { note.textContent = s; note.classList.add('on'); clearTimeout(noteT); noteT = window.setTimeout(() => note.classList.remove('on'), 5000); };

  // ---- a question over the page, and one with something to type
  function ask(q: string, sub: string, yes: string, no: string, f: () => void) {
    over.innerHTML = `<div class="ask"><div class="sheet"><b>${q}</b>${sub}<div class="row"><button class="b main" data-do="no">${no}</button><button class="b" data-do="yes">${yes}</button></div></div></div>`; asked = f; over.querySelector('button')!.focus();
  }
  function type(q: string, value: string, most: number, ok: string, f: (s: string) => void) {
    over.innerHTML = `<div class="ask"><div class="sheet"><b>${q}</b><input class="line-in" maxlength="${most}" aria-label="${q}" value="${esc(value)}" autocapitalize="off" autocomplete="off" spellcheck="false"><div class="row"><button class="b main" data-do="yes">${ok}</button><button class="b" data-do="no">Back</button></div></div></div>`;
    const i = over.querySelector('input')!; asked = () => f(i.value.trim()); i.focus(); i.select();
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); answer(true); } if (e.key === 'Escape') answer(false); };
  }
  let asked: (() => void) | null = null;
  const answer = (yes: boolean) => { const f = asked; asked = null; if (yes) f?.(); over.innerHTML = ''; if (root.classList.contains('keys')) first(sheet)?.focus({ preventScroll: true }); };

  // ---- the page that moves by itself. It stops if another page has been put up since.
  const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
  async function playReel() {
    const mine2 = showing, still = async (ms: number) => { await wait(ms); return showing === mine2; };
    if (!(await still(2400))) return;
    sheet.innerHTML = `<div class="scr chat"><img class="bg" src="${patan}" alt=""><div class="phone" aria-live="polite"></div><button class="b back" data-go="story">Skip</button></div>`;
    const phone = sheet.querySelector('.phone')!;
    if (root.classList.contains('keys')) sheet.querySelector('button')!.focus();
    for (const [me, words] of TALK) {
      const p = document.createElement('p');
      if (me) { if (!(await still(1300))) return; p.className = 'me'; phone.append(p); }
      else { p.className = 'dots'; p.textContent = '•••'; phone.append(p); if (!(await still(900))) return; p.className = ''; }
      p.textContent = words;
      if (!(await still(700 + words.length * 22))) return;
    }
    if (await still(1800)) go('story');
  }

  // ---------------------------------------------------------------- what is pressed, by mouse, thumb, keys or controller
  const link = () => { const n = game.net()!, u = new URL(location.href), server = u.searchParams.get('server'); u.search = ''; if (game.flavor !== FLAVORS[0]) u.searchParams.set('flavor', game.flavor.id); u.searchParams.set('game', n.code); if (server) u.searchParams.set('server', server); return u.toString(); };
  const acts: Record<string, (v: string) => void> = {
    // (in Amaravati the little plane flies off to the right first)
    hop: () => { const b = sheet.querySelector('.hop'); if (!ktm || calm() || !b) return game.land(other); if (b.classList.contains('away')) return; b.classList.add('away'); setTimeout(() => game.land(other), 650); },
    quick: () => game.quick(), nonet: () => tell('No connection'), start: () => (alone && at === 'practice' ? game.look() : game.start()), resume: () => game.resume(), look: () => game.look(), leave: () => game.leave(),
    askleave: () => (game.sim().cfg.safe ? game.leave() : ask('Leave the match?', 'Your score so far is lost.', 'Leave', 'Stay', game.leave)),
    change: () => { game.leave(); go('practice'); }, stop: () => waiting.stop?.(),
    create: () => game.create(priv), begin: () => game.net()?.admin({ start: true }), rematch: () => game.net()?.admin({ rematch: true }), kick: v => game.net()?.admin({ kick: Number(v) }),
    copy: () => { const u = link(); (navigator.clipboard?.writeText(u) ?? Promise.reject()).then(() => tell('Copied. Send it to your friends.'), () => type('Copy this link', u, 400, 'Done', () => {})); },
    code: () => type('What is the code?', '', 8, 'Go in', s => { if (s) game.join(s.toLowerCase()); }),
    name: () => type('What should people call you?', settings.name === 'You' ? '' : settings.name, 12, 'That’s me', s => { settings.name = s.replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 12) || 'You'; save(); draw(false); }),
    tab: v => { tab = Number(v); draw(false); }, back: () => go(from), reset: () => { for (const k of TAB_KEYS[tab]) (settings as unknown as Record<string, unknown>)[k] = DEFAULTS[k]; keep(); draw(false); },
    lift: c => { table?.lift(c); draw(false); }, sort: by => { table?.sort(by as 'suit' | 'number'); draw(false); },
    yes: () => answer(true), no: () => answer(false),
  };
  let ready = false, early: DOMStringMap | null = null;
  const press = (d: DOMStringMap) => {
    if (!ready && d.do !== 'hop') { early = { ...d }; waiting = { text: '', stop: null }; go('wait'); return; }
    if (d.go) go(d.go as Page);
    else if (d.set) { const [k, i] = d.set.split(':').map(Number); sets[k](i); draw(false); }
    else if (d.do) { const [name, v = ''] = d.do.split(':'); acts[name](v); }
  };
  host.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b) press(b.dataset); });
  host.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.dataset.slide) slides[Number(t.dataset.slide)](Number(t.value)); });
  addEventListener('pointerdown', () => root.classList.remove('keys'), true);

  /** One step back from wherever this is. */
  function goBack() {
    if (over.firstChild) return answer(false);
    if (at === 'pause') return game.resume();
    if (at === 'wait') return waiting.stop?.();
    if (at === 'cards') return go('home');
    sheet.querySelector<HTMLElement>('.back')?.click();
  }
  /** Move to the nearest thing that way. */
  function step(dx: number, dy: number) {
    root.classList.add('keys');
    const box = over.firstChild ? over : sheet, all = [...box.querySelectorAll<HTMLElement>('button, input')].filter(e => e.getClientRects().length), now = document.activeElement as HTMLElement;
    if (!all.includes(now)) { first(box)?.focus({ preventScroll: true }); return; }
    if (dx && (now as HTMLInputElement).type === 'range') { const r = now as HTMLInputElement; r.value = String(Number(r.value) + dx * Number(r.step)); r.dispatchEvent(new Event('input', { bubbles: true })); return; }
    // (of a hand of cards only the left edge of each shows)
    const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return e.classList.contains('cd') ? [r.x + 12, r.y + r.height / 2] : [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = mid(now);
    let best: HTMLElement | null = null, least = 1e9;
    for (const e of all) { if (e === now) continue; const [a, b] = mid(e), on = (a - x) * dx + (b - y) * dy, off = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (on >= 4 && on + off * 2.2 < least) { least = on + off * 2.2; best = e; } }
    best?.focus({ preventScroll: true }); best?.scrollIntoView({ block: 'nearest' });
  }
  const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  let resizeT = 0;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = window.setTimeout(() => { if (!host.classList.contains('hidden') && at !== 'reel') draw(false); }, 120); });
  // (the letters come in after the page has: the titles are measured again when they have)
  void document.fonts.ready.then(() => fitTitles(sheet)); document.fonts.addEventListener('loadingdone', () => fitTitles(sheet));

  return {
    get at() { return at; },
    go, tell,
    /** The city is loaded: the front screen can stand before it, and whatever was pressed too soon is done now. */
    open() { ready = true; const d = early; early = null; if (d) { if (at === 'wait') go('home'); press(d); } },
    hide() { host.classList.add('hidden'); over.innerHTML = ''; showing++; },
    /** Draw the page again, because something it shows may have changed. */
    refresh() { if (!host.classList.contains('hidden') && at !== 'reel') draw(false); },
    /** The page for while something is fetched or found. `stop` gives it a way out. */
    wait(text: string, stop: (() => void) | null = null) { waiting = { text, stop }; if (at === 'wait' && !host.classList.contains('hidden')) draw(false); else go('wait'); },
    /** Whether this page covers the city entirely, so that nothing need be drawn behind it. */
    get solid() { return !host.classList.contains('hidden') && !host.classList.contains('through'); },
    /** A key pressed while a page is up. True: it was for the page. */
    key(e: KeyboardEvent): boolean {
      if (WAYS[e.key]) { e.preventDefault(); step(...WAYS[e.key]); return true; }
      if (e.key === 'Escape') { if (!e.repeat) goBack(); return true; }
      if (e.key === 'Tab') root.classList.add('keys');
      return false;
    },
    /** A controller's button pressed while a page is up. */
    pad(what: 'left' | 'right' | 'up' | 'down' | 'press' | 'back') {
      if (what === 'press') { root.classList.add('keys'); const e = document.activeElement as HTMLElement | null; if (e && host.contains(e)) e.click(); else first(over.firstChild ? over : sheet)?.focus(); }
      else if (what === 'back') goBack(); else step(...WAYS['Arrow' + what[0].toUpperCase() + what.slice(1)]);
    },
  };
}
