// Players' names on the screen, for the game and for the lab alike. In view: a plate in their colour over the head, with the name on
// it when they are near enough to matter and a bare mark when they are far. Out of view: an arrow at the edge, for the nearest three
// and whoever is IT, kept clear of the display.
import '@fontsource/barlow-condensed/latin-700.css';
import './plates.css';

export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** Dark or light lettering, whichever reads on this colour. */
const inkOn = (c: number) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11 > 140 ? '#0b1320' : '#ffffff');

/** Somebody to name: where they stand (x and y on the ground, z up). */
export interface Named { name: string; color: number; x: number; y: number; z: number; it?: boolean }
export interface PlateView {
  w: number; h: number;
  /** Who is looking: distances are from here, and `yaw` is the way that is up on the screen. */
  x: number; y: number; yaw: number;
  /** Where a place in the world falls on the screen. False: it is behind the camera. */
  project(x: number, y: number, z: number, out: { x: number; y: number }): boolean;
  /** Pieces of the display that no arrow may lie on. */
  keep?: DOMRect[];
}

export class Plates {
  private tags: HTMLElement[] = []; private arrows: HTMLElement[] = [];
  private pt = { x: 0, y: 0 };
  constructor(private parent: HTMLElement) {}
  private get(list: HTMLElement[], i: number, cls: string) { let e = list[i]; if (!e) { e = document.createElement('div'); e.className = cls; this.parent.appendChild(e); list[i] = e; } e.style.display = ''; return e; }

  draw(who: Named[], v: PlateView) {
    let ai = 0, ti = 0;
    const off: { p: Named; d: number }[] = [];
    for (const p of who) {
      const on = v.project(p.x, p.y, p.z + 1, this.pt) && this.pt.x > 30 && this.pt.x < v.w - 30 && this.pt.y > 30 && this.pt.y < v.h - 30, d = Math.hypot(p.x - v.x, p.y - v.y);
      if (!on) { off.push({ p, d }); continue; }
      const t = this.get(this.tags, ti++, 'ntag'), near = d < 16 || !!p.it, key = `${p.color}|${near}|${!!p.it}|${p.name}`;
      t.style.left = this.pt.x + 'px'; t.style.top = this.pt.y - 12 + 'px';
      if (t.dataset.k !== key) {
        t.dataset.k = key; t.className = near ? 'ntag' : 'ntag far';
        t.style.setProperty('--c', hex(p.color)); t.style.color = inkOn(p.color);
        t.textContent = near ? (p.it ? `IT ${p.name}` : p.name) : '';
      }
    }
    off.sort((a, b) => (!!a.p.it === !!b.p.it ? a.d - b.d : a.p.it ? -1 : 1));
    for (const { p, d } of off.slice(0, off[0]?.p.it ? 4 : 3)) {
      const a = this.get(this.arrows, ai++, 'arrow');
      // world bearing turned into screen space (the chase camera rotates the view)
      const ang = Math.atan2(p.y - v.y, p.x - v.x) - (v.yaw + Math.PI / 2), k = 1 / Math.max(Math.abs(Math.cos(ang)) / (v.w * 0.5 - 34), Math.abs(Math.sin(ang)) / (v.h * 0.5 - 34));
      const ax = v.w / 2 + Math.cos(ang) * k; let ay = v.h / 2 + Math.sin(ang) * k;
      for (const q of v.keep ?? []) if (ax > q.left - 16 && ax < q.right + 16 && ay > q.top - 16 && ay < q.bottom + 16) ay = q.bottom + 18;
      a.style.left = ax + 'px'; a.style.top = ay + 'px';
      a.style.opacity = String(p.it ? 1 : Math.max(0.45, 1 - d / 80));
      a.style.transform = `rotate(${ang + Math.PI / 2}rad) scale(${p.it ? 1.4 : 1})`;
      a.style.borderBottomColor = hex(p.color);
    }
    for (let i = ai; i < this.arrows.length; i++) this.arrows[i].style.display = 'none';
    for (let i = ti; i < this.tags.length; i++) this.tags[i].style.display = 'none';
  }
}
