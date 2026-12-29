// The ways a match can be played: the one list of them. The menus, the match display, the lobby, both servers and the dev
// page all read it, so a mode is added, renamed or taken away here. (What each one does is in rules.ts, by its id.)
export interface ModeDef { /** On a button. */ name: string; /** In full. */ title: string; info: string }
export const MODES = {
  dm: { name: 'Deathmatch', title: 'Deathmatch', info: 'Kill the other players. +1 per kill, −1 if you kill yourself, drown or get busted. First to the limit wins.' },
  tdm: { name: 'Team Deathmatch', title: 'Team Deathmatch', info: 'Two teams, Gold and Blue. A kill scores for your team and you cannot hurt your own side. The first team to the limit wins.' },
  cap: { name: 'Capture the Zones', title: 'Capture the Zones', info: 'Two teams and three zones, A, B and C. Stand in a zone with no enemy in it to take it; every zone your team holds scores a point a second. The first team to the limit wins.' },
  surv: { name: 'Last Man Standing', title: 'Last Man Standing', info: 'One life a round. The last player alive takes the round, and nobody comes back until it is over. If two and a half minutes pass, it goes to whoever of the living has killed most. First to the limit of rounds wins.' },
  points: { name: 'Points', title: 'Points', info: 'Score from everything: 2,000 for a kill, 1,000 for a roadkill, 3,000 for a kill by exploding car or mine, plus pedestrians, cops and wrecked cars. Chain kills to raise your multiplier.' },
  tag: { name: 'Tag', title: 'Tag', info: 'One player is IT: unarmed, cannot collect pickups, and any car they drive slowly breaks down. Only time spent as IT scores. Kill IT to become IT.' },
} satisfies Record<string, ModeDef>;
export type Mode = keyof typeof MODES;
export const MODE_IDS = Object.keys(MODES) as Mode[];
export const isMode = (v: unknown): v is Mode => typeof v === 'string' && (MODE_IDS as string[]).includes(v);
