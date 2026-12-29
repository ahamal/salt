// The story's save slots: what is put in comes back, a damaged save falls back to the one before it, and slots do not touch each other.
const kept = new Map<string, string>(); let full = false;
(globalThis as any).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('full'); kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } };
const S = await import('../src/saves');
let failed = 0; const check = (what: string, ok: boolean) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failed++; };

check('nothing saved: no latest, and the first slot is free', S.latest() === null && S.free() === 0 && S.all().length === 0);
S.store(0, 0, 1000); S.store(0, 1, 2000);
check('a save comes back, and remembers when its story was begun', S.load(0)?.part === 1 && S.load(0)?.begun === 1000);
kept.set('story-slot-1', '{"part":');
check('a damaged save gives the one before it', S.load(0)?.part === 0);
S.store(0, 1, 3000); S.store(1, 0, 5000); S.store(2, 2, 4000);
check('the latest is the one saved last', S.latest()?.slot === 1);
check('with three saved, none is free', S.free() === -1);
S.wipe(1);
check('a wiped slot is empty, its spare copy too, and the others are not touched', !S.load(1) && ![...kept.keys()].some(k => k.startsWith('story-slot-2')) && S.free() === 1 && S.load(0)?.part === 1 && S.load(2)?.part === 2);
full = true; check('a browser that keeps nothing is reported, and nothing is lost', !S.store(0, 2, 9000) && S.load(0)?.part === 1);
check('times are said in words', S.ago(0, 30e3) === 'Just now' && S.ago(0, 5 * 60e3) === '5 min ago' && S.ago(0, 3 * 36e5) === '3 h ago' && S.ago(0, 30 * 36e5) === 'Yesterday' && S.ago(0, 72 * 36e5) === '3 days ago');
console.log(failed ? `\n${failed} FAILED` : '\nall passed'); process.exit(failed ? 1 : 0);
export {};
