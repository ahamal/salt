// What a player has chosen, kept by the browser between visits: read once here, and saved whenever something changes.
import type { Mode } from './sim/defs';

export type Scheme = 'direct' | 'mouse';
export interface Settings { mode: Mode; bots: number; difficulty: number; cops: number; length: number; scheme: Scheme; name: string; muted: boolean;
  /** Feel settings: mouse sensitivity, camera turn speed, lean and distance multipliers, steering aid, screen shake. */
  sens: number; camTurn: number; camLean: number; camDist: number; assist: boolean; shake: number; autoTarget: boolean;
  /** Id of the map to play. */
  map: string;
  /** Practice, for learning the controls: bots that stand still, and a city with nobody in it. */
  still: boolean; quiet: boolean;
  /** How finely to draw: -1 lets the game choose from how fast frames are coming, else 0 low, 1 medium, 2 high. */
  quality: number;
  /** For everybody: larger words, menus that do not move, and the thumb buttons on the other side. */
  big: boolean; calm: boolean; lefty: boolean }

/** A new player's settings, and what "Put these back" goes back to. */
export const DEFAULTS: Settings = { mode: 'dm', bots: 7, difficulty: 1, cops: 2, length: 1, scheme: 'direct', name: 'You', muted: false, sens: 1, camTurn: 1, camLean: 1, camDist: 1, assist: true, shake: 1, autoTarget: true, map: 'saltmarsh2', quality: -1, still: false, quiet: false, big: false, calm: false, lefty: false };

const LS = 'salt-settings-v1', LS_OLD = ['carjack-city-settings-v1', 'bcb-settings-v3']; // settings saved under the game's earlier names are carried over
export const settings: Settings & { levelV?: number; schemeV?: number } = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(LS) || localStorage.getItem(LS_OLD[0]) || localStorage.getItem(LS_OLD[1]) || '{}') };
export const save = () => localStorage.setItem(LS, JSON.stringify(settings));
// New Saltmarsh became the map to start on, with every seat filled: settings saved before that switch over once.
if (settings.levelV !== 2) { if (settings.map === 'saltmarsh') settings.map = 'saltmarsh2'; if (settings.bots === 5) settings.bots = 7; settings.levelV = 2; save(); }
// Cursor aim became the default; settings saved before that switch over to it once.
if (settings.schemeV !== 2) { settings.scheme = 'direct'; settings.schemeV = 2; save(); }
