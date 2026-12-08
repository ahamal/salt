// Shared by the network tests: a match server and some clients joined by in-memory links,
// all advanced together one tick at a time.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap, LoadedMap } from '../src/map/format';
import { MatchServer, MatchSettings, defaultSettings } from '../src/net/server';
import { NetClient } from '../src/net/client';
import { Link, LinkOpts } from '../src/net/loopback';
import { emptyInput, Input } from '../src/sim/defs';

export function loadMap(id: string): LoadedMap { const r = RECIPES.find(x => x.id === id)!; return decodeMap(encodeMap(r.id, r.build())); }

export interface Rig { server: MatchServer; clients: NetClient[]; links: Link[]; tick: number; step(inputs?: (i: number, t: number) => Input | null): void; join(opts?: LinkOpts, name?: string, token?: string): NetClient }

/** One map object for the server and one each for the clients: on a real network they never share one. */
export function rig(mapId: string, settings: Partial<MatchSettings> = {}, seed = 4242): Rig {
  const server = new MatchServer(loadMap(mapId), { ...defaultSettings(), map: mapId, ...settings }, seed);
  const clientMap = loadMap(mapId);
  const idle = emptyInput();
  const r: Rig = {
    server, clients: [], links: [], tick: 0,
    join(opts = {}, name = `P${r.clients.length + 1}`, token = '') {
      const link = new Link({ seed: 100 + r.links.length, ...opts });
      server.connect(link.b);
      // (clients after the first get a map of their own too: each breaks its own glass)
      const cl = new NetClient(link.a, r.clients.length ? loadMap(mapId) : clientMap, { name, token, steerAssist: true, autoTarget: false, reticle: false });
      r.links.push(link); r.clients.push(cl);
      return cl;
    },
    step(inputs) {
      r.tick++;
      r.clients.forEach((c, i) => c.step((inputs && inputs(i, r.tick)) || idle));
      for (const l of r.links) l.flush();
      server.tick();
      for (const l of r.links) l.step();
    },
  };
  return r;
}
