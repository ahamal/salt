// The map editor's copy of the plan: every change goes through here, so that it can be undone, saved, and put together with what Claude changes in the same file meanwhile.
import type { Plan, PlanShape } from '../map/plan';

/** Shapes as they become, by id; null where one goes. */
export type Edit = Map<string, PlanShape | null>;
interface Step { back: Edit; on: Edit; label: string }
const HELD = 'salt-editor-unsaved', KEY = { 'content-type': 'application/json', 'x-plan': '1' };
export const ask = async <T>(path: string, body?: unknown): Promise<T> => { const r = await fetch('/__plan' + path, body === undefined ? {} : { method: 'POST', headers: KEY, body: JSON.stringify(body) }), v = await r.json(); if (!r.ok) throw new Error(v.error ?? r.statusText); return v as T; };

export class Store {
  plan!: Plan;
  /** The file as last known, to tell whose a difference is. */
  private base = new Map<string, PlanShape>(); private rev = '';
  private undone: Step[] = []; private done: Step[] = [];
  /** Changed here and not yet in the file. */
  private owed: Edit = new Map(); private timer = 0; private busy = false; private again = false;
  watch = false; state: 'saved' | 'saving' | 'not saved' = 'saved';
  onChange: () => void = () => {}; onState: () => void = () => {}; onClaude: (ids: string[], step: () => void) => void = () => {};

  async open() {
    const r = await ask<{ plan: Plan; rev: string; listening: boolean }>('/'); this.plan = r.plan; this.rev = r.rev; this.base = new Map(r.plan.shapes.map(s => [s.id, s]));
    const held = localStorage.getItem(HELD); if (held) this.put(new Map(JSON.parse(held) as [string, PlanShape | null][]), 'Work kept from last time');
    import.meta.hot?.on('plan', () => void this.pull());
    return r.listening;
  }
  get(id: string) { return this.plan.shapes.find(s => s.id === id); }
  newId(kind: string) { let id; do id = kind[0] + Math.random().toString(36).slice(2, 8); while (this.get(id)); return id; }
  private lay(e: Edit) { const seen = new Set<string>(); this.plan.shapes = this.plan.shapes.flatMap(s => { if (!e.has(s.id)) return [s]; seen.add(s.id); const n = e.get(s.id); return n ? [n] : []; }); for (const [id, s] of e) if (s && !seen.has(id)) this.plan.shapes.push(s); }
  /** Make a change. It can be undone, and is saved a moment later. */
  put(e: Edit, label: string) {
    const on: Edit = new Map(), back: Edit = new Map();
    for (const [id, s] of e) { const was = this.get(id) ?? null; if (!s && !was || JSON.stringify(s) === JSON.stringify(was)) continue; back.set(id, was); on.set(id, s && { ...s, mine: true }); }
    if (!on.size) return; this.done.push({ back, on, label }); if (this.done.length > 300) this.done.shift(); this.undone = []; this.lay(on); this.owe(on); this.onChange();
  }
  private owe(e: Edit) { for (const [id, s] of e) this.owed.set(id, s); localStorage.setItem(HELD, JSON.stringify([...this.owed])); clearTimeout(this.timer); this.timer = window.setTimeout(() => void this.save(), 500); this.say('saving'); }
  private say(s: Store['state']) { this.state = s; this.onState(); }
  get canUndo() { return this.done[this.done.length - 1]?.label; } get canRedo() { return this.undone[this.undone.length - 1]?.label; }
  undo() { const s = this.done.pop(); if (s) { this.undone.push(s); this.lay(s.back); this.owe(s.back); this.onChange(); } return s?.label; }
  redo() { const s = this.undone.pop(); if (s) { this.done.push(s); this.lay(s.on); this.owe(s.on); this.onChange(); } return s?.label; }
  /** Send what is owed. Only the shapes that changed are sent, so nothing anybody else changed is lost. */
  async save(): Promise<boolean> {
    if (this.busy) { this.again = true; while (this.busy) await new Promise(r => setTimeout(r, 40)); }
    if (!this.owed.size) return true;
    clearTimeout(this.timer); this.busy = true; const sent = this.owed; this.owed = new Map(); this.say('saving');
    try {
      const r = await ask<{ was: string; rev: string }>('/save', { ops: { set: [...sent.values()].filter(s => !!s), del: [...sent].filter(([, s]) => !s).map(([id]) => id) }, watch: this.watch });
      for (const [id, s] of sent) if (s) this.base.set(id, s); else this.base.delete(id);
      const strange = r.was !== this.rev; this.rev = r.rev; if (this.owed.size) localStorage.setItem(HELD, JSON.stringify([...this.owed])); else localStorage.removeItem(HELD);
      this.busy = false; if (strange || this.again) { this.again = false; await this.pull(strange); } this.say(this.owed.size ? 'saving' : 'saved'); return true;
    } catch { this.owed = new Map([...sent, ...this.owed]); this.busy = false; this.say('not saved'); clearTimeout(this.timer); this.timer = window.setTimeout(() => void this.save(), 3000); return false; }
  }
  /** The file was changed by somebody else: take in their shapes, all but those changed here since. */
  private async pull(force = false) {
    if (this.busy) { this.again = true; return; }
    const r = await ask<{ plan: Plan; rev: string }>('/').catch(() => null); if (!r || (r.rev === this.rev && !force) || this.busy) return;
    const theirs = new Map(r.plan.shapes.map(s => [s.id, s])), on: Edit = new Map(), back: Edit = new Map();
    for (const id of new Set([...theirs.keys(), ...this.base.keys()])) { const t = theirs.get(id) ?? null, b = this.base.get(id) ?? null; if (JSON.stringify(t) === JSON.stringify(b) || this.owed.has(id)) continue; back.set(id, this.get(id) ?? null); on.set(id, t); }
    this.base = theirs; this.rev = r.rev; this.plan.size = r.plan.size; if (!on.size) return;
    const step = { back, on, label: 'What Claude changed' }; this.done.push(step); this.undone = []; this.lay(on); this.onChange();
    this.onClaude([...on.keys()], () => { const k = this.done.indexOf(step); if (k < 0) return; this.done.splice(k, 1); this.undone.push(step); this.lay(step.back); this.owe(step.back); this.onChange(); });
  }
}
