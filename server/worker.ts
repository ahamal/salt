// Salt City on Cloudflare. The Worker answers the addresses that are not files:
//   GET  /api/quick?map=&mode=   an open match with room, or a new one     -> { code, map }
//   POST /api/create             a private match with the settings posted  -> { code, map }
//   GET  /api/list               open matches and how many are playing
//   GET  /api/where/<code>       which map a match is on
//   GET  /ws/<code>              the WebSocket of a match
//   POST /api/host               a match somebody will host in their own browser  -> { code, map, key }
//   GET  /sig/<code>[?key=]      the introductions relay for such a match (see src/net/p2p.ts)
// Each match is one Durable Object (MatchRoom) holding a MatchServer; one more (Lobby) keeps
// the list of open matches. Everything else is the built game, served as static files.
// See docs/MASTERPLAN.md part 5.1 and docs/NETCODE.md.
//
// This file is bundled by Wrangler, not type-checked with the rest (it needs Cloudflare's
// own types): the few platform things it uses are declared loosely just below.
// @ts-ignore: resolved by Wrangler
import { DurableObject } from 'cloudflare:workers';
import { decodeMap } from '../src/map/format';
import { MatchServer, MatchSettings } from '../src/net/server';
import { LobbyList, makeCode, validCode, cleanSettings } from '../src/net/lobby';
import type { Conn } from '../src/net/transport';

declare const WebSocketPair: { new(): { 0: any; 1: any } };
interface Env { ASSETS: { fetch(req: Request | string): Promise<Response> }; MATCH: any; LOBBY: any; SIGNAL: any }

/** The maps a match may be played on. */
const MAPS = ['saltmarsh2', 'saltmarsh', 'miami']; // (Kathmandu is put away for now: maps/kathmandu.ts is marked hidden)
const MAX_MATCHES = 200;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' } });
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url), path = url.pathname;
    if (req.method === 'OPTIONS') return json({});
    const lobby = env.LOBBY.get(env.LOBBY.idFromName('lobby'));
    const room = (code: string) => env.MATCH.get(env.MATCH.idFromName(code));

    if (path === '/api/list') return lobby.fetch('https://lobby/list');
    if (path === '/api/quick') {
      const want = url.searchParams.get('map') ?? '', mode = url.searchParams.get('mode') ?? '';
      const prefer = url.searchParams.get('prefer') ?? '';
      const res = await lobby.fetch(`https://lobby/quick?map=${MAPS.includes(want) ? want : ''}&mode=${encodeURIComponent(mode)}&prefer=${MAPS.includes(prefer) ? prefer : ''}`);
      const j = await res.json() as { code?: string; map?: string; fresh?: boolean; error?: string };
      if (!j.code) return json({ error: j.error ?? 'The servers are full. Try again in a minute.' }, 503);
      if (j.fresh) {
        const settings = cleanSettings({ map: j.map, mode }, MAPS, true);
        await room(j.code).fetch('https://room/open', { method: 'POST', body: JSON.stringify({ code: j.code, settings, open: true }) });
      }
      return json({ code: j.code, map: j.map });
    }
    if (path === '/api/create' && req.method === 'POST') {
      let s: unknown = {};
      try { const t = await req.text(); if (t.length < 2000) s = JSON.parse(t || '{}'); } catch { /* defaults */ }
      const settings = cleanSettings(s, MAPS, false);
      const full = await (await lobby.fetch('https://lobby/room')).json() as { ok: boolean };
      if (!full.ok) return json({ error: 'The servers are full. Try again in a minute.' }, 503);
      // (a code nobody holds: with thirty letters and five places, a clash is a one in a hundred thousand chance a match, and /open refuses one)
      for (let tries = 0; tries < 4; tries++) {
        const code = makeCode(rand);
        const res = await room(code).fetch('https://room/open', { method: 'POST', body: JSON.stringify({ code, settings, open: false }) });
        if (res.ok) return json({ code, map: settings.map });
      }
      return json({ error: 'Could not make a match. Try again.' }, 503);
    }
    const signal = (code: string) => env.SIGNAL.get(env.SIGNAL.idFromName(code));
    if (path.startsWith('/api/where/')) {
      const code = path.slice(11);
      if (!validCode(code)) return json({ error: 'No such match.' }, 404);
      const res = await room(code).fetch('https://room/where');
      // (not one of ours: perhaps one somebody is hosting themselves)
      return res.ok ? res : signal(code).fetch('https://signal/where');
    }
    if (path === '/api/host' && req.method === 'POST') {
      let s: unknown = {};
      try { const t = await req.text(); if (t.length < 2000) s = JSON.parse(t || '{}'); } catch { /* defaults */ }
      const settings = cleanSettings(s, MAPS, false);
      for (let tries = 0; tries < 4; tries++) {
        const code = makeCode(rand), key = makeCode(rand, 8) + makeCode(rand, 8);
        if ((await room(code).fetch('https://room/where')).ok) continue;
        const res = await signal(code).fetch('https://signal/open', { method: 'POST', body: JSON.stringify({ map: settings.map, key }) });
        if (res.ok) return json({ code, map: settings.map, key, settings });
      }
      return json({ error: 'Could not make a match. Try again.' }, 503);
    }
    if (path.startsWith('/sig/')) {
      const code = path.slice(5);
      if (!validCode(code) || req.headers.get('upgrade') !== 'websocket') return new Response('not a match', { status: 404 });
      return signal(code).fetch(req);
    }
    if (path.startsWith('/ws/')) {
      const code = path.slice(4);
      if (!validCode(code) || req.headers.get('upgrade') !== 'websocket') return new Response('not a match', { status: 404 });
      return room(code).fetch(req);
    }
    if (path.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
};

// ---------------------------------------------------------------- one match
interface RoomInfo { code: string; settings: MatchSettings; open: boolean }

export class MatchRoom extends DurableObject {
  declare ctx: any; declare env: Env;
  private info: RoomInfo | null = null;
  private server: MatchServer | null = null;
  private starting: Promise<MatchServer | null> | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private began = 0; private done = 0; private lastSay = 0;
  /** For the trial: the longest wait between two turns of the clock, and ticks dropped for running late. */
  private worstGap = 0; private dropped = 0; private lastTurn = 0;

  private async load(): Promise<RoomInfo | null> {
    if (!this.info) this.info = (await this.ctx.storage.get('info')) ?? null;
    return this.info;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/open') {
      if (await this.load()) return json({ error: 'taken' }, 409);
      this.info = await req.json() as RoomInfo;
      await this.ctx.storage.put('info', this.info);
      this.say(0);
      return json({ ok: true });
    }
    const info = await this.load();
    if (!info) return json({ error: 'No such match.' }, 404);
    if (url.pathname === '/where') return json({ map: info.settings.map, ...(this.server ? { ticks: this.done, owed: Math.floor((Date.now() - this.began) * 60 / 1000), worstGapMs: this.worstGap, dropped: this.dropped, humans: this.server.humans() } : {}) });
    if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'not found' }, 404);

    const server = await this.start(info);
    if (!server) return new Response('the match could not be started', { status: 500 });
    const pair = new WebSocketPair();
    const client = pair[0], ws = pair[1];
    // (the ordinary WebSocket API, not the hibernating one: a match in play is never idle)
    ws.accept();
    server.connect(conn(ws));
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  /** Make the match (once), fetching its map from the site's own files, and start the clock. */
  private start(info: RoomInfo): Promise<MatchServer | null> {
    if (this.server) return Promise.resolve(this.server);
    return (this.starting ??= (async () => {
      const res = await this.env.ASSETS.fetch(new Request(`https://assets/maps/${info.settings.map}.map`));
      if (!res.ok) { this.starting = null; return null; }
      const map = decodeMap(new Uint8Array(await res.arrayBuffer()));
      const server = new MatchServer(map, info.settings, (rand() * 2 ** 31) | 0);
      server.onCount = n => this.say(n);
      server.onEmpty = () => this.stop();
      this.server = server;
      // The platform's clock only moves on between events, never inside one: read it once a
      // turn, and work out from it how many sixtieths of a second are owed. If the match has
      // fallen more than four behind, the rest are dropped: it slows for a moment, it never races.
      this.began = Date.now(); this.done = 0; this.lastTurn = this.began;
      this.timer = setInterval(() => {
        const now = Date.now();
        if (now - this.lastTurn > this.worstGap) this.worstGap = now - this.lastTurn;
        this.lastTurn = now;
        let owed = Math.floor((now - this.began) * 60 / 1000) - this.done;
        if (owed > 4) { this.dropped += owed - 4; this.began += (owed - 4) * 1000 / 60; owed = 4; }
        for (let i = 0; i < owed; i++) { server.tick(); this.done++; }
        if (now - this.lastSay > 20000) this.say(server.humans());
      }, 16);
      return server;
    })());
  }

  /** Tell the lobby how many people are here (below zero: the match is over). */
  private say(humans: number) {
    const info = this.info; if (!info) return;
    this.lastSay = Date.now();
    const body = JSON.stringify({ code: info.code, map: info.settings.map, mode: this.server ? this.server.settings.mode : info.settings.mode, humans, seats: info.settings.seats, open: info.open });
    this.ctx.waitUntil(this.env.LOBBY.get(this.env.LOBBY.idFromName('lobby')).fetch('https://lobby/report', { method: 'POST', body }).catch(() => {}));
  }

  /** Nobody has been here for a while: stop the clock, close up, and forget the match, so nothing more is billed. */
  private stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.say(-1);
    this.server?.close();
    this.server = null; this.starting = null; this.info = null;
    this.ctx.waitUntil(this.ctx.storage.deleteAll());
  }
}

/** A socket as the match server sees it. More than 90 messages in a second, or one over 512 bytes, is not a game client. */
function conn(ws: any): Conn {
  let n = 0, since = Date.now();
  const c: Conn = {
    send: b => { try { ws.send(b); } catch { /* closed */ } },
    close: code => { try { ws.close(code ?? 1000); } catch { /* closed */ } },
    onMessage: () => {}, onClose: () => {},
  };
  // (binary messages as plain buffers: the platform would otherwise hand them over as Blobs, which have to be read with a wait)
  try { ws.binaryType = 'arraybuffer'; } catch { /* an older runtime: they already are */ }
  ws.addEventListener('message', (e: { data: unknown }) => {
    if (!(e.data instanceof ArrayBuffer) || e.data.byteLength > 512) return;
    const t = Date.now(); if (t - since > 1000) { since = t; n = 0; }
    if (++n > 90) { c.close(1008); c.onClose(); return; }
    c.onMessage(new Uint8Array(e.data));
  });
  ws.addEventListener('close', () => c.onClose());
  ws.addEventListener('error', () => c.onClose());
  return c;
}

// ---------------------------------------------------------------- the lobby
export class Lobby extends DurableObject {
  private list = new LobbyList();
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url), now = Date.now() / 1000;
    if (url.pathname === '/report') { this.list.report(await req.json() as any, now); return json({ ok: true }); }
    if (url.pathname === '/list') return json(this.list.summary(now));
    if (url.pathname === '/room') { this.list.prune(now); return json({ ok: this.list.list.size < MAX_MATCHES }); }
    if (url.pathname === '/quick') {
      const map = url.searchParams.get('map') || undefined, mode = url.searchParams.get('mode') || undefined;
      const prefer = url.searchParams.get('prefer') || undefined;
      const found = this.list.quick(now, map, mode, prefer);
      if (found) return json({ code: found.code, map: found.map, fresh: false });
      if (this.list.list.size >= MAX_MATCHES) return json({ error: 'The servers are full. Try again in a minute.' });
      // a new match: listed at once, so two people asking together are sent to the same one
      let code = makeCode(rand);
      while (this.list.list.has(code)) code = makeCode(rand);
      const m = map ?? prefer ?? MAPS[0];
      this.list.report({ code, map: m, mode: mode && ['dm', 'points', 'tag', 'tdm', 'surv', 'cap'].includes(mode) ? mode : 'dm', humans: 0, seats: 8, open: true }, now);
      return json({ code, map: m, fresh: true });
    }
    return json({ error: 'not found' }, 404);
  }
}

// ---------------------------------------------------------------- introductions for a match hosted in a browser
// The host's page keeps a socket open here for as long as it hosts; each friend opens one for
// the few seconds it takes to be introduced. Messages are passed between a friend and the
// host and nothing else is done with them. The sockets are the hibernating kind: between
// messages this object is asleep and costs nothing, however long the match lasts.
export class Signal extends DurableObject {
  declare ctx: any;
  private async info(): Promise<{ map: string; key: string } | null> { return (await this.ctx.storage.get('info')) ?? null; }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/open') {
      if (await this.info()) return json({ error: 'taken' }, 409);
      await this.ctx.storage.put('info', await req.json());
      // forgotten if the host never turns up
      await this.ctx.storage.setAlarm(Date.now() + 5 * 60 * 1000);
      return json({ ok: true });
    }
    const info = await this.info();
    if (!info) return json({ error: 'No such match.' }, 404);
    if (url.pathname === '/where') return json({ map: info.map, p2p: true });
    if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'not found' }, 404);
    const pair = new WebSocketPair();
    const client = pair[0], ws = pair[1];
    if (url.searchParams.get('key') === info.key) {
      for (const old of this.ctx.getWebSockets('host')) { try { old.close(1000, 'replaced'); } catch { /* closed */ } }
      this.ctx.acceptWebSocket(ws, ['host']);
      ws.serializeAttachment({ host: true });
    } else {
      const id = ((await this.ctx.storage.get('n')) ?? 0) + 1;
      await this.ctx.storage.put('n', id);
      this.ctx.acceptWebSocket(ws, ['peer', 'p' + id]);
      ws.serializeAttachment({ id });
      const host = this.ctx.getWebSockets('host')[0];
      if (host) host.send(JSON.stringify({ t: 'peer', id })); else ws.send(JSON.stringify({ t: 'nohost' }));
    }
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  async webSocketMessage(ws: any, data: unknown) {
    if (typeof data !== 'string' || data.length > 20000) return;
    let m: any; try { m = JSON.parse(data); } catch { return; }
    const who = ws.deserializeAttachment() ?? {};
    if (who.host) {
      if (typeof m.to !== 'number') return;
      for (const peer of this.ctx.getWebSockets('p' + m.to)) peer.send(JSON.stringify({ t: m.t, sdp: m.sdp }));
    } else {
      const host = this.ctx.getWebSockets('host')[0];
      if (host) host.send(JSON.stringify({ t: m.t, id: who.id, sdp: m.sdp }));
    }
  }

  async webSocketClose(ws: any) {
    const who = ws.deserializeAttachment() ?? {};
    try { ws.close(); } catch { /* closed */ }
    if (who.host) await this.ctx.storage.setAlarm(Date.now() + 5 * 60 * 1000); // the host may only have lost the line for a moment
    else { const host = this.ctx.getWebSockets('host')[0]; if (host) host.send(JSON.stringify({ t: 'gone', id: who.id })); }
  }

  /** Five minutes with no host: the match is over, forget it. */
  async alarm() {
    if (this.ctx.getWebSockets('host').length) return;
    for (const w of this.ctx.getWebSockets()) { try { w.close(1000, 'over'); } catch { /* closed */ } }
    await this.ctx.storage.deleteAll();
  }
}
