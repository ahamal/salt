// The story's saves: three slots, kept by the browser on this device. Each slot also keeps the save before its last one, so that a
// damaged save costs the player one step and not the whole story. Nothing here knows what the story is, only how far into it a slot is.

/** The story's parts, in order, as a save counts them. Those from `MADE` on are not made yet. */
export const PARTS = ['Pashupati', 'What you owe', 'The taxi', 'The courtyards', 'Short'];
export const MADE = 2;
export const SLOTS = 3;
export interface Save { /** Which of PARTS is to be played next. */ part: number; /** When it was saved, in ms since 1970. */ when: number; /** When this story was begun. */ begun: number }

const KEY = (slot: number, before = false) => `story-slot-${slot + 1}${before ? '-before' : ''}`;
const good = (s: unknown): s is Save => { const v = s as Save | null; return !!v && Number.isInteger(v.part) && v.part >= 0 && Number.isFinite(v.when) && Number.isFinite(v.begun); };
const read = (key: string): Save | null => { try { const s = JSON.parse(localStorage.getItem(key) ?? 'null'); return good(s) ? s : null; } catch { return null; } };

/** What is in a slot: its last save, or the one before if that cannot be read; null if it is empty. */
export const load = (slot: number): Save | null => read(KEY(slot)) ?? read(KEY(slot, true));
export const all = (): { slot: number; save: Save }[] => Array.from({ length: SLOTS }, (_, slot) => ({ slot, save: load(slot) })).filter((s): s is { slot: number; save: Save } => !!s.save);
/** The slot played last, or null if there are none. */
export const latest = () => all().reduce<{ slot: number; save: Save } | null>((b, s) => (!b || s.save.when > b.save.when ? s : b), null);
/** The first slot with nothing in it, or -1. */
export const free = () => Array.from({ length: SLOTS }, (_, i) => i).find(i => !load(i)) ?? -1;
/** Put a save in a slot. False if the browser would not keep it (it is full, or keeps nothing for this page). */
export function store(slot: number, part: number, now = Date.now()): boolean {
  const old = load(slot);
  try { if (old) localStorage.setItem(KEY(slot, true), JSON.stringify(old)); localStorage.setItem(KEY(slot), JSON.stringify({ part, when: now, begun: old?.begun ?? now } satisfies Save)); return true; } catch { return false; }
}
export function wipe(slot: number) { try { localStorage.removeItem(KEY(slot)); localStorage.removeItem(KEY(slot, true)); } catch { /* there was nothing kept */ } }
/** How long ago, in a few words. */
export function ago(when: number, now = Date.now()): string {
  const m = Math.floor((now - when) / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : h < 24 ? `${h} h ago` : d === 1 ? 'Yesterday' : `${d} days ago`;
}
