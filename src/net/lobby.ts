// The list of matches people can be sent to, and the making of match codes. Used by every
// kind of host (the Cloudflare lobby, the Node server): it holds no sockets and reads no clock.
import type { MatchSettings } from './server';
import { defaultSettings } from './server';

/** Letters and digits that cannot be mistaken for one another when read out or typed. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export function makeCode(rand: () => number, len = 5): string {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length) % ALPHABET.length];
  return s;
}
export const validCode = (s: string) => /^[a-z0-9]{4,8}$/.test(s);

export interface Listed { code: string; map: string; mode: string; humans: number; seats: number; open: boolean; at: number }

export class LobbyList {
  list = new Map<string, Listed>();
  /** A match says how it is doing (or, with humans below zero, that it is gone). `now` is in seconds, from whoever keeps time. */
  report(e: Omit<Listed, 'at'>, now: number) {
    if (e.humans < 0) this.list.delete(e.code); else this.list.set(e.code, { ...e, at: now });
  }
  /** Forget matches not heard from for a minute. */
  prune(now: number) { for (const [k, v] of this.list) if (now - v.at > 60) this.list.delete(k); }
  /**
   * The open match with room that has the most people in it (on this map and in this mode, if
   * asked for). `prefer` is the map the asker already has loaded: it wins a tie, and an empty
   * match on some other map is not worth sending them to (null: make a new one on theirs).
   */
  quick(now: number, map?: string, mode?: string, prefer?: string): Listed | null {
    this.prune(now);
    let best: Listed | null = null;
    for (const e of this.list.values()) {
      if (!e.open || e.humans >= e.seats || (map && e.map !== map) || (mode && e.mode !== mode)) continue;
      if (!best || e.humans > best.humans || (e.humans === best.humans && e.map === prefer && best.map !== prefer)) best = e;
    }
    if (best && best.humans === 0 && prefer && best.map !== prefer) return null;
    return best;
  }
  summary(now: number) {
    this.prune(now);
    const open = [...this.list.values()].filter(e => e.open);
    return { matches: open.map(({ code, map, mode, humans, seats }) => ({ code, map, mode, humans, seats })), players: [...this.list.values()].reduce((n, e) => n + e.humans, 0), total: this.list.size };
  }
}

/** Settings as a client asked for them, made safe: only known values, within their ranges. */
export function cleanSettings(s: any, maps: string[], quick: boolean): MatchSettings {
  const d = defaultSettings();
  const int = (v: unknown, a: number, b: number, dflt: number) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : dflt);
  s = s && typeof s === 'object' ? s : {};
  return {
    map: maps.includes(s.map) ? s.map : maps[0], mode: ['dm', 'points', 'tag', 'tdm', 'surv', 'cap'].includes(s.mode) ? s.mode : d.mode,
    length: int(s.length, 0, 2, d.length), seats: int(s.seats, 2, 8, d.seats), difficulty: int(s.difficulty, 0, 2, d.difficulty), cops: int(s.cops, 0, 3, d.cops), quick,
  };
}
