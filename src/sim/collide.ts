// Contact geometry. No world, no state: shapes in, a contact out.
//
// Every solid body here is a "rounded box": a rectangle (the core) grown outwards by a
// radius. A car is its drawn rectangle with a small radius at the corners; a person is a
// core of no size with a radius of 0.2; a wall cell is a rectangle with no radius; a fence
// is a rectangle of no width. Two rounded boxes touch when their cores come within the sum
// of their radii, so one test covers all of them. See docs/PHYSICS.md part 4.

/** A contact: how deep, the direction that pushes the first shape out of the second, and a point where they touch. */
export interface Hit { depth: number; nx: number; ny: number; cx: number; cy: number }
export const newHit = (): Hit => ({ depth: 0, nx: 0, ny: 0, cx: 0, cy: 0 });

/**
 * Do two plain rectangles overlap? Each is a centre, a heading, a length along the heading
 * and a width across it. On a hit, out holds how deep, the direction that pushes the first
 * away from the second, and a point where they touch.
 */
export function boxOverlap(ax: number, ay: number, ah: number, al: number, aw: number, bx: number, by: number, bh: number, bl: number, bw: number, out: Hit): boolean {
  const ac = Math.cos(ah), as = Math.sin(ah), bc = Math.cos(bh), bs = Math.sin(bh);
  const dx = ax - bx, dy = ay - by;
  let best = 1e9, nx = 0, ny = 0;
  // the four face directions: if the boxes are apart along any one of them, they do not touch
  for (let k = 0; k < 4; k++) {
    const ux = k === 0 ? ac : k === 1 ? -as : k === 2 ? bc : -bs, uy = k === 0 ? as : k === 1 ? ac : k === 2 ? bs : bc;
    const ra = (al / 2) * Math.abs(ac * ux + as * uy) + (aw / 2) * Math.abs(-as * ux + ac * uy);
    const rb = (bl / 2) * Math.abs(bc * ux + bs * uy) + (bw / 2) * Math.abs(-bs * ux + bc * uy);
    const d = dx * ux + dy * uy;
    const o = ra + rb - Math.abs(d);
    if (o <= 0) return false;
    if (o < best) { best = o; const sg = d >= 0 ? 1 : -1; nx = ux * sg; ny = uy * sg; }
  }
  // where they touch: the corners of each that lie inside the other
  let cx = 0, cy = 0, cn = 0;
  for (let k = 0; k < 4; k++) {
    const sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
    let px = ax + ac * sl * al / 2 - as * sw * aw / 2, py = ay + as * sl * al / 2 + ac * sw * aw / 2;
    let lx = (px - bx) * bc + (py - by) * bs, ly = -(px - bx) * bs + (py - by) * bc;
    if (Math.abs(lx) <= bl / 2 + 0.01 && Math.abs(ly) <= bw / 2 + 0.01) { cx += px; cy += py; cn++; }
    px = bx + bc * sl * bl / 2 - bs * sw * bw / 2; py = by + bs * sl * bl / 2 + bc * sw * bw / 2;
    lx = (px - ax) * ac + (py - ay) * as; ly = -(px - ax) * as + (py - ay) * ac;
    if (Math.abs(lx) <= al / 2 + 0.01 && Math.abs(ly) <= aw / 2 + 0.01) { cx += px; cy += py; cn++; }
  }
  out.depth = best; out.nx = nx; out.ny = ny;
  if (cn) { out.cx = cx / cn; out.cy = cy / cn; } else { out.cx = (ax + bx) / 2; out.cy = (ay + by) / 2; }
  return true;
}

/**
 * Two rounded boxes: cores of size (al, aw) and (bl, bw), radii ra and rb. They touch when
 * the cores come within ra + rb of each other.
 */
export function roundBoxContact(ax: number, ay: number, ah: number, al: number, aw: number, ra: number, bx: number, by: number, bh: number, bl: number, bw: number, rb: number, out: Hit): boolean {
  const reach = ra + rb;
  // cores overlapping outright: the plain rectangle test, plus the rounding
  if (boxOverlap(ax, ay, ah, al, aw, bx, by, bh, bl, bw, out)) { out.depth += reach; return true; }
  // otherwise the nearest approach of the two cores is between a corner of one and the other's outline
  const ac = Math.cos(ah), as = Math.sin(ah), bc = Math.cos(bh), bs = Math.sin(bh);
  // Two passes: find the nearest approach, then average every pairing that is about as near.
  // Flat faces meeting squarely touch along a line, and the contact belongs in its middle;
  // taking just one end of it would hand out a twist that is not there.
  let best = reach, pax = 0, pay = 0, pbx = 0, pby = 0, cnt = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < 8; k++) {
      const fromA = k < 4, sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
      // a corner of one core...
      const px = fromA ? ax + ac * sl * al / 2 - as * sw * aw / 2 : bx + bc * sl * bl / 2 - bs * sw * bw / 2;
      const py = fromA ? ay + as * sl * al / 2 + ac * sw * aw / 2 : by + bs * sl * bl / 2 + bc * sw * bw / 2;
      // ...and the nearest point of the other core to it
      const ox = fromA ? bx : ax, oy = fromA ? by : ay, oc = fromA ? bc : ac, os = fromA ? bs : as, ol = fromA ? bl : al, ow = fromA ? bw : aw;
      const lx = (px - ox) * oc + (py - oy) * os, ly = -(px - ox) * os + (py - oy) * oc;
      const qlx = Math.max(-ol / 2, Math.min(ol / 2, lx)), qly = Math.max(-ow / 2, Math.min(ow / 2, ly));
      const qx = ox + oc * qlx - os * qly, qy = oy + os * qlx + oc * qly;
      const d = Math.hypot(px - qx, py - qy);
      if (pass === 0) { if (d < best) best = d; }
      else if (d <= best + 0.015) { cnt++; if (fromA) { pax += px; pay += py; pbx += qx; pby += qy; } else { pax += qx; pay += qy; pbx += px; pby += py; } }
    }
    if (pass === 0 && best >= reach) return false;
  }
  if (!cnt || best < 1e-6) return false;
  pax /= cnt; pay /= cnt; pbx /= cnt; pby /= cnt;
  const sep = Math.hypot(pax - pbx, pay - pby);
  if (sep < 1e-6) return false;
  out.depth = reach - best;
  out.nx = (pax - pbx) / sep; out.ny = (pay - pby) / sep;
  out.cx = (pax + pbx) / 2; out.cy = (pay + pby) / 2;
  return true;
}

/** Which sides of a solid rectangle face open space: north (low y), east (high x), south, west. */
export const OPEN_N = 1, OPEN_E = 2, OPEN_S = 4, OPEN_W = 8, OPEN_ALL = 15;

const CX = new Float64Array(4), CY = new Float64Array(4);

/**
 * A rounded box (core centre, heading, core length and width, radius r) against a solid
 * rectangle that is square to the grid: x0..x1 by y0..y1. The rectangle may have no width
 * (a fence on a grid line).
 *
 * `open` says which of the rectangle's sides face open space. A wall is many cells in a row,
 * and a body sliding along it must not catch on the joins between them, so a side that
 * backs on to more wall never pushes: the neighbouring cell owns that contact.
 *
 * (hx, hy) is where the body's middle is, used to choose a side when the body is in deep.
 */
export function boxVsRect(ax: number, ay: number, ah: number, al: number, aw: number, r: number, x0: number, y0: number, x1: number, y1: number, open: number, hx: number, hy: number, out: Hit): boolean {
  const ac = Math.cos(ah), as = Math.sin(ah);
  const hl = al / 2, hw = aw / 2;
  // quick reject on the body's bounding box
  const ex = Math.abs(ac) * hl + Math.abs(as) * hw + r, ey = Math.abs(as) * hl + Math.abs(ac) * hw + r;
  if (ax + ex <= x0 || ax - ex >= x1 || ay + ey <= y0 || ay - ey >= y1) return false;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (let k = 0; k < 4; k++) {
    const sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
    const px = ax + ac * sl * hl - as * sw * hw, py = ay + as * sl * hl + ac * sw * hw;
    CX[k] = px; CY[k] = py;
    if (px < minX) minX = px; if (px > maxX) maxX = px;
    if (py < minY) minY = py; if (py > maxY) maxY = py;
  }
  // Is the core itself inside the rectangle? Apart along either grid axis, or along either of
  // the body's own axes, means not.
  let deep = maxX > x0 && minX < x1 && maxY > y0 && minY < y1;
  if (deep) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
    const dl = (mx - ax) * ac + (my - ay) * as, dw = -(mx - ax) * as + (my - ay) * ac;
    if (Math.abs(dl) >= hl + rx * Math.abs(ac) + ry * Math.abs(as) || Math.abs(dw) >= hw + rx * Math.abs(as) + ry * Math.abs(ac)) deep = false;
  }
  if (deep) {
    // Leave by the open side that is nearest. For a rectangle with no width (a fence) that is
    // always the side the body's middle is on: nothing is ever pushed through a fence.
    let best = 1e9, nx = 0, ny = 0;
    const thinX = x1 - x0 < 1e-6, thinY = y1 - y0 < 1e-6;
    for (let pass = 0; pass < 2 && best > 1e8; pass++) {
      const any = pass === 1; // nothing open (boxed in on every side): take the nearest side regardless
      if ((any || open & OPEN_W) && !(thinX && hx > x0) && !thinY) { const d = maxX - x0; if (d < best) { best = d; nx = -1; ny = 0; } }
      if ((any || open & OPEN_E) && !(thinX && hx <= x0) && !thinY) { const d = x1 - minX; if (d < best) { best = d; nx = 1; ny = 0; } }
      if ((any || open & OPEN_N) && !(thinY && hy > y0) && !thinX) { const d = maxY - y0; if (d < best) { best = d; nx = 0; ny = -1; } }
      if ((any || open & OPEN_S) && !(thinY && hy <= y0) && !thinX) { const d = y1 - minY; if (d < best) { best = d; nx = 0; ny = 1; } }
    }
    out.depth = best + r; out.nx = nx; out.ny = ny;
    // the contact point: the corners furthest in, averaged
    let sx = 0, sy = 0, n = 0, far = -1e9;
    for (let k = 0; k < 4; k++) { const d = -(CX[k] * nx + CY[k] * ny); if (d > far) far = d; }
    for (let k = 0; k < 4; k++) { const d = -(CX[k] * nx + CY[k] * ny); if (d >= far - 0.02) { sx += CX[k]; sy += CY[k]; n++; } }
    out.cx = sx / n; out.cy = sy / n;
    return true;
  }
  // Not inside: the nearest approach is between a corner of one and the outline of the other.
  let bestD = r, pax = 0, pay = 0, pbx = 0, pby = 0, cnt = 0;
  for (let pass = 0; pass < 2; pass++) {
    // the body's corners against the rectangle
    for (let k = 0; k < 4; k++) {
      const px = CX[k], py = CY[k];
      const ox = px < x0 ? -1 : px > x1 ? 1 : 0, oy = py < y0 ? -1 : py > y1 ? 1 : 0;
      // beyond a side that backs on to more wall: not this cell's contact
      if ((ox < 0 && !(open & OPEN_W)) || (ox > 0 && !(open & OPEN_E)) || (oy < 0 && !(open & OPEN_N)) || (oy > 0 && !(open & OPEN_S))) continue;
      const qx = ox < 0 ? x0 : ox > 0 ? x1 : px, qy = oy < 0 ? y0 : oy > 0 ? y1 : py;
      const d = Math.hypot(px - qx, py - qy);
      if (pass === 0) { if (d < bestD) bestD = d; }
      else if (d <= bestD + 0.01) { cnt++; pax += px; pay += py; pbx += qx; pby += qy; }
    }
    // the rectangle's corners against the body: only corners where two open sides meet stick out
    for (let k = 0; k < 4; k++) {
      const west = !(k & 1), north = !(k & 2);
      if (!(open & (west ? OPEN_W : OPEN_E)) || !(open & (north ? OPEN_N : OPEN_S))) continue;
      const vx = west ? x0 : x1, vy = north ? y0 : y1;
      const lx = (vx - ax) * ac + (vy - ay) * as, ly = -(vx - ax) * as + (vy - ay) * ac;
      const qlx = Math.max(-hl, Math.min(hl, lx)), qly = Math.max(-hw, Math.min(hw, ly));
      const ux = ax + ac * qlx - as * qly, uy = ay + as * qlx + ac * qly;
      const d = Math.hypot(ux - vx, uy - vy);
      if (pass === 0) { if (d < bestD) bestD = d; }
      else if (d <= bestD + 0.01) { cnt++; pax += ux; pay += uy; pbx += vx; pby += vy; }
    }
    if (pass === 0 && bestD >= r) return false;
  }
  if (!cnt) return false;
  pax /= cnt; pay /= cnt; pbx /= cnt; pby /= cnt;
  const sep = Math.hypot(pax - pbx, pay - pby);
  if (sep < 1e-7) return false;
  out.depth = r - bestD;
  out.nx = (pax - pbx) / sep; out.ny = (pay - pby) / sep;
  out.cx = pbx; out.cy = pby;
  return true;
}

/** The three corners of a diagonal wall's solid half in cell (cx, cy), anticlockwise seen from above (x east, y south), into out[0..5]. */
export function diagTri(shape: number, cx: number, cy: number, out: Float32Array | number[]) {
  // corners of the cell: 0 NW, 1 NE, 2 SE, 3 SW; the solid half leaves out the corner opposite its name
  const k = shape - 22; // DiagNW..DiagSW
  const X = [cx, cx + 1, cx + 1, cx], Y = [cy, cy, cy + 1, cy + 1];
  const skip = (k + 2) & 3;
  let n = 0;
  for (let i = 0; i < 4; i++) if (i !== skip) { out[n++] = X[i]; out[n++] = Y[i]; }
}

const TRI = new Float32Array(6);
/** Distance from a point to a diagonal wall's solid half (0 inside it); the nearest point of it is left in NEAR. */
export const NEAR = { x: 0, y: 0 };
export function diagNear(shape: number, cx: number, cy: number, px: number, py: number): number {
  diagTri(shape, cx, cy, TRI);
  let best = Infinity, inside = true;
  for (let i = 0; i < 3; i++) {
    const ax = TRI[i * 2], ay = TRI[i * 2 + 1], bx = TRI[((i + 1) % 3) * 2], by = TRI[((i + 1) % 3) * 2 + 1];
    const ex = bx - ax, ey = by - ay;
    // the corners run clockwise on screen (y down), so the inside is on the right of each side
    if (ex * (py - ay) - ey * (px - ax) < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey)));
    const qx = ax + ex * t, qy = ay + ey * t, d = Math.hypot(px - qx, py - qy);
    if (d < best) { best = d; NEAR.x = qx; NEAR.y = qy; }
  }
  if (inside) { NEAR.x = px; NEAR.y = py; return 0; }
  return best;
}

// Which side of its cell each side of a diagonal wall's solid half is, by shape (DiagNW..DiagSW)
// and side number (the sides run corner to corner in diagTri's order): 0 a north or south
// side, 1 an east or west side, 2 the slanting side.
const TRI_SIDE = [[0, 2, 1], [0, 1, 2], [1, 0, 2], [2, 0, 1]];
const TNX = new Float64Array(3), TNY = new Float64Array(3), TOPEN = [true, true, true];

/**
 * A rounded box against a diagonal wall: the triangle tri (from diagTri) of kind kd (0 NW ..
 * 3 SW). closedNS and closedEW say that the square side on that axis backs on to more wall,
 * so it never pushes (as with boxVsRect's open sides); the slanting side always can.
 */
export function boxVsTri(ax: number, ay: number, ah: number, al: number, aw: number, r: number, tri: Float32Array, kd: number, closedNS: boolean, closedEW: boolean, out: Hit): boolean {
  const ac = Math.cos(ah), as = Math.sin(ah), hl = al / 2, hw = aw / 2;
  for (let k = 0; k < 4; k++) {
    const sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
    CX[k] = ax + ac * sl * hl - as * sw * hw; CY[k] = ay + as * sl * hl + ac * sw * hw;
  }
  // outward normals of the three sides, and which of them may push
  let deep = true;
  for (let e = 0; e < 3; e++) {
    const x0 = tri[e * 2], y0 = tri[e * 2 + 1], x1 = tri[((e + 1) % 3) * 2], y1 = tri[((e + 1) % 3) * 2 + 1];
    const ex = x1 - x0, ey = y1 - y0, len = Math.hypot(ex, ey);
    TNX[e] = ey / len; TNY[e] = -ex / len;
    const sd = TRI_SIDE[kd][e];
    TOPEN[e] = sd === 2 || (sd === 0 ? !closedNS : !closedEW);
    // the body wholly beyond this side: not in the triangle
    let near = 1e9;
    for (let k = 0; k < 4; k++) { const d = (CX[k] - x0) * TNX[e] + (CY[k] - y0) * TNY[e]; if (d < near) near = d; }
    if (near >= r) return false;
    if (near >= 0) deep = false;
  }
  if (deep) {
    // ...or the triangle wholly beyond one of the body's sides
    for (let a = 0; a < 2 && deep; a++) {
      const ux = a ? -as : ac, uy = a ? ac : as, half = a ? hw : hl;
      let lo = 1e9, hi = -1e9;
      for (let v = 0; v < 3; v++) { const d = (tri[v * 2] - ax) * ux + (tri[v * 2 + 1] - ay) * uy; if (d < lo) lo = d; if (d > hi) hi = d; }
      if (lo >= half || hi <= -half) deep = false;
    }
  }
  if (deep) {
    // inside: leave by the open side that is nearest
    let best = 1e9, be = -1;
    for (let pass = 0; pass < 2 && be < 0; pass++)
      for (let e = 0; e < 3; e++) {
        if (!pass && !TOPEN[e]) continue;
        let far = -1e9;
        for (let k = 0; k < 4; k++) { const d = -((CX[k] - tri[e * 2]) * TNX[e] + (CY[k] - tri[e * 2 + 1]) * TNY[e]); if (d > far) far = d; }
        if (far < best) { best = far; be = e; }
      }
    out.depth = best + r; out.nx = TNX[be]; out.ny = TNY[be];
    let sx = 0, sy = 0, n = 0;
    for (let k = 0; k < 4; k++) { const d = -((CX[k] - tri[be * 2]) * TNX[be] + (CY[k] - tri[be * 2 + 1]) * TNY[be]); if (d >= best - 0.02) { sx += CX[k]; sy += CY[k]; n++; } }
    out.cx = sx / n; out.cy = sy / n;
    return true;
  }
  // Not inside: the nearest approach is a corner of one against the outline of the other.
  let bestD = r, pax = 0, pay = 0, pbx = 0, pby = 0, cnt = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < 4; k++) {
      const px = CX[k], py = CY[k];
      // the nearest point of the triangle's outline to this corner, and the side it is on
      let dn = 1e9, qx = 0, qy = 0, qe = 0;
      for (let e = 0; e < 3; e++) {
        const x0 = tri[e * 2], y0 = tri[e * 2 + 1], ex = tri[((e + 1) % 3) * 2] - x0, ey = tri[((e + 1) % 3) * 2 + 1] - y0;
        const t = Math.max(0, Math.min(1, ((px - x0) * ex + (py - y0) * ey) / (ex * ex + ey * ey)));
        const d = Math.hypot(px - x0 - ex * t, py - y0 - ey * t);
        // (at a corner two sides are equally near: an open one takes it)
        if (d < dn - 1e-9 || (d < dn + 1e-9 && TOPEN[e] && !TOPEN[qe])) { dn = d; qx = x0 + ex * t; qy = y0 + ey * t; qe = e; }
      }
      if (!TOPEN[qe]) continue;
      // a corner behind the side it is nearest to is inside the triangle: the deep case would have caught the body
      if ((px - qx) * TNX[qe] + (py - qy) * TNY[qe] < -1e-9) continue;
      if (pass === 0) { if (dn < bestD) bestD = dn; }
      else if (dn <= bestD + 0.01) { cnt++; pax += px; pay += py; pbx += qx; pby += qy; }
    }
    // the triangle's corners against the body: only a corner between two open sides sticks out
    for (let v = 0; v < 3; v++) {
      if (!TOPEN[v] || !TOPEN[(v + 2) % 3]) continue;
      const vx = tri[v * 2], vy = tri[v * 2 + 1];
      const lx = (vx - ax) * ac + (vy - ay) * as, ly = -(vx - ax) * as + (vy - ay) * ac;
      const qlx = Math.max(-hl, Math.min(hl, lx)), qly = Math.max(-hw, Math.min(hw, ly));
      const ux = ax + ac * qlx - as * qly, uy = ay + as * qlx + ac * qly;
      const d = Math.hypot(ux - vx, uy - vy);
      if (pass === 0) { if (d < bestD) bestD = d; }
      else if (d <= bestD + 0.01) { cnt++; pax += ux; pay += uy; pbx += vx; pby += vy; }
    }
    if (pass === 0 && bestD >= r) return false;
  }
  if (!cnt) return false;
  pax /= cnt; pay /= cnt; pbx /= cnt; pby /= cnt;
  const sep = Math.hypot(pax - pbx, pay - pby);
  if (sep < 1e-7) return false;
  out.depth = r - bestD;
  out.nx = (pax - pbx) / sep; out.ny = (pay - pby) / sep;
  out.cx = pbx; out.cy = pby;
  return true;
}

/** Distance from a point to a convex polygon (0 inside it; corners clockwise on the map). The nearest point of it is left in NEAR, and the side it lies on in NEAR_SIDE. */
export let NEAR_SIDE = 0;
export function polyNear(px: number[], py: number[], x: number, y: number): number {
  const n = px.length;
  let best = Infinity, inside = true;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = px[j], ay = py[j], ex = px[i] - ax, ey = py[i] - ay;
    if (ex * (y - ay) - ey * (x - ax) < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    const qx = ax + ex * t, qy = ay + ey * t, d = Math.hypot(x - qx, y - qy);
    if (d < best) { best = d; NEAR.x = qx; NEAR.y = qy; NEAR_SIDE = i; }
  }
  if (inside) { NEAR.x = x; NEAR.y = y; return 0; }
  return best;
}

const PNX = new Float64Array(40), PNY = new Float64Array(40);
/**
 * A rounded box against a convex polygon (corners clockwise on the map; side i runs from
 * corner i - 1 to corner i). closed[i] says side i backs on to more wall and never pushes.
 * The many-sided counterpart of boxVsTri.
 */
export function boxVsPoly(ax: number, ay: number, ah: number, al: number, aw: number, r: number, px: number[], py: number[], closed: boolean[] | undefined, out: Hit): boolean {
  const ac = Math.cos(ah), as = Math.sin(ah), hl = al / 2, hw = aw / 2, n = px.length;
  for (let k = 0; k < 4; k++) {
    const sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
    CX[k] = ax + ac * sl * hl - as * sw * hw; CY[k] = ay + as * sl * hl + ac * sw * hw;
  }
  let deep = true;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ex = px[i] - px[j], ey = py[i] - py[j], len = Math.hypot(ex, ey);
    PNX[i] = ey / len; PNY[i] = -ex / len;
    let near = 1e9;
    for (let k = 0; k < 4; k++) { const d = (CX[k] - px[j]) * PNX[i] + (CY[k] - py[j]) * PNY[i]; if (d < near) near = d; }
    if (near >= r) return false;
    if (near >= 0) deep = false;
  }
  if (deep) {
    for (let a = 0; a < 2 && deep; a++) {
      const ux = a ? -as : ac, uy = a ? ac : as, half = a ? hw : hl;
      let lo = 1e9, hi = -1e9;
      for (let v = 0; v < n; v++) { const d = (px[v] - ax) * ux + (py[v] - ay) * uy; if (d < lo) lo = d; if (d > hi) hi = d; }
      if (lo >= half || hi <= -half) deep = false;
    }
  }
  const open = (i: number) => !closed || !closed[i];
  if (deep) {
    let best = 1e9, be = -1;
    for (let pass = 0; pass < 2 && be < 0; pass++)
      for (let i = 0, j = n - 1; i < n; j = i++) {
        if (!pass && !open(i)) continue;
        let far = -1e9;
        for (let k = 0; k < 4; k++) { const d = -((CX[k] - px[j]) * PNX[i] + (CY[k] - py[j]) * PNY[i]); if (d > far) far = d; }
        if (far < best) { best = far; be = i; }
      }
    const bj = (be + n - 1) % n;
    out.depth = best + r; out.nx = PNX[be]; out.ny = PNY[be];
    let sx = 0, sy = 0, m = 0;
    for (let k = 0; k < 4; k++) { const d = -((CX[k] - px[bj]) * PNX[be] + (CY[k] - py[bj]) * PNY[be]); if (d >= best - 0.02) { sx += CX[k]; sy += CY[k]; m++; } }
    out.cx = sx / m; out.cy = sy / m;
    return true;
  }
  let bestD = r, pax = 0, pay = 0, pbx = 0, pby = 0, cnt = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < 4; k++) {
      const x = CX[k], y = CY[k];
      let dn = 1e9, qx = 0, qy = 0, qe = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ex = px[i] - px[j], ey = py[i] - py[j];
        const t = Math.max(0, Math.min(1, ((x - px[j]) * ex + (y - py[j]) * ey) / (ex * ex + ey * ey)));
        const d = Math.hypot(x - px[j] - ex * t, y - py[j] - ey * t);
        if (d < dn - 1e-9 || (d < dn + 1e-9 && open(i) && !open(qe))) { dn = d; qx = px[j] + ex * t; qy = py[j] + ey * t; qe = i; }
      }
      if (!open(qe)) continue;
      if ((x - qx) * PNX[qe] + (y - qy) * PNY[qe] < -1e-9) continue;
      if (pass === 0) { if (dn < bestD) bestD = dn; }
      else if (dn <= bestD + 0.01) { cnt++; pax += x; pay += y; pbx += qx; pby += qy; }
    }
    // the polygon's corners against the body: corner v lies between side v and side v + 1
    for (let v = 0; v < n; v++) {
      if (!open(v) || !open((v + 1) % n)) continue;
      const vx = px[v], vy = py[v];
      const lx = (vx - ax) * ac + (vy - ay) * as, ly = -(vx - ax) * as + (vy - ay) * ac;
      const qlx = Math.max(-hl, Math.min(hl, lx)), qly = Math.max(-hw, Math.min(hw, ly));
      const ux = ax + ac * qlx - as * qly, uy = ay + as * qlx + ac * qly;
      const d = Math.hypot(ux - vx, uy - vy);
      if (pass === 0) { if (d < bestD) bestD = d; }
      else if (d <= bestD + 0.01) { cnt++; pax += ux; pay += uy; pbx += vx; pby += vy; }
    }
    if (pass === 0 && bestD >= r) return false;
  }
  if (!cnt) return false;
  pax /= cnt; pay /= cnt; pbx /= cnt; pby /= cnt;
  const sep = Math.hypot(pax - pbx, pay - pby);
  if (sep < 1e-7) return false;
  out.depth = r - bestD;
  out.nx = (pax - pbx) / sep; out.ny = (pay - pby) / sep;
  out.cx = pbx; out.cy = pby;
  return true;
}
