// Lock tips of a hair outline (AET-45 measuring tool): where the silhouette comes to a point, how many there are,
// how wide each lock is at half its depth and how far it reaches past the hair either side of it. Scored the same way
// on the render and on the reference warped into render space, so "fewer, wider, longer locks" is a number per view.
//
// Method: the distance from the head centre along the ordered outer contour of the hair (a radial profile would jump
// between a sideburn and the empty face). A tip is a local maximum of that profile with enough prominence; its depth
// is the prominence, its width the chord between the contour points either side where the profile falls to half
// that depth. Both masks are blurred at the reference pixel
// size first (sigma = scale / 2), so detail finer than the reference can show does not count as a tip, and the
// reference's nearest-sampled staircase edges do not either. Rays that leave the reference panel are not scored.

export interface LockTip {
  x: number;
  y: number;
  /** Prominence along the radial profile, in head units (ear top to chin). */
  depth: number;
  /** Chord between the half-depth points either side, in head units. */
  width: number;
  /** Above the ear top (crown and top) or below it (sides, hem, bangs). */
  zone: 'top' | 'lower';
}

export interface LockTipStats {
  tips: LockTip[];
  count: { top: number; lower: number };
  medianWidth: number;
  medianDepth: number;
}

export function blurThreshold(mask: Uint8Array, w: number, h: number, sigma: number): Uint8Array {
  if (sigma < 0.5) return mask.slice();
  const radius = Math.ceil(sigma * 2.5);
  const kernel = Array.from({ length: 2 * radius + 1 }, (_, i) => Math.exp(-((i - radius) ** 2) / (2 * sigma * sigma)));
  const sum = kernel.reduce((a, b) => a + b, 0);
  const k = kernel.map((v) => v / sum);
  const tmp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let i = -radius; i <= radius; i++) {
      const xx = Math.min(w - 1, Math.max(0, x + i));
      acc += mask[y * w + xx] * k[i + radius];
    }
    tmp[y * w + x] = acc;
  }
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let i = -radius; i <= radius; i++) {
      const yy = Math.min(h - 1, Math.max(0, y + i));
      acc += tmp[yy * w + x] * k[i + radius];
    }
    out[y * w + x] = acc >= 0.5 ? 1 : 0;
  }
  return out;
}

/** Largest 8-connected component of a mask. */
function largestComponent(mask: Uint8Array, w: number, h: number): Uint8Array {
  const label = new Int32Array(w * h).fill(-1);
  let best = -1, bestSize = 0, next = 0;
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || label[i] >= 0) continue;
    let size = 0;
    label[i] = next; stack.push(i);
    while (stack.length) {
      const j = stack.pop() as number; size++;
      const x = j % w, y = (j - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const k = yy * w + xx;
        if (mask[k] && label[k] < 0) { label[k] = next; stack.push(k); }
      }
    }
    if (size > bestSize) { bestSize = size; best = next; }
    next++;
  }
  return Uint8Array.from(label, (l) => (l === best && best >= 0 ? 1 : 0));
}

// Clockwise in image coordinates (y down): E, SE, S, SW, W, NW, N, NE.
const DIRS: [number, number][] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

/** Outer boundary of the largest component, in order (Moore-neighbour tracing, Jacob's stop). */
export function outerContour(mask: Uint8Array, w: number, h: number): [number, number][] {
  const m = largestComponent(mask, w, h);
  const fg = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
  let start = -1;
  for (let i = 0; i < w * h; i++) if (m[i]) { start = i; break; }
  if (start < 0) return [];
  const sx = start % w, sy = (start - sx) / w;
  const out: [number, number][] = [[sx, sy]];
  let cx = sx, cy = sy, back = 4; // came from the west (background)
  let second: [number, number] | null = null;
  for (let guard = 0; guard < 4 * w * h; guard++) {
    let found = -1;
    for (let k = 1; k <= 8; k++) {
      const d = (back + k) % 8;
      if (fg(cx + DIRS[d][0], cy + DIRS[d][1])) { found = d; break; }
    }
    if (found < 0) break; // single pixel
    const nx = cx + DIRS[found][0], ny = cy + DIRS[found][1];
    if (cx === sx && cy === sy && second && nx === second[0] && ny === second[1]) break;
    if (!second) second = [nx, ny];
    // The last background neighbour checked becomes the backtrack: it lies at found - 1, seen from the new pixel.
    const bx = cx + DIRS[(found + 7) % 8][0], by = cy + DIRS[(found + 7) % 8][1];
    back = DIRS.findIndex(([dx, dy]) => dx === bx - nx && dy === by - ny);
    cx = nx; cy = ny;
    if (cx === sx && cy === sy) continue;
    out.push([cx, cy]);
  }
  return out;
}

/**
 * Distance from (cx, cy) along the outer contour; NaN on contour pixels that touch the edge of the reference panel
 * (the outline goes on past what the reference shows there, so no tip is scored).
 */
export function contourProfile(mask: Uint8Array, panel: Uint8Array, w: number, h: number, cx: number, cy: number) {
  const pts = outerContour(mask, w, h);
  const r = new Float64Array(pts.length);
  pts.forEach(([x, y], i) => {
    let edge = false;
    for (const [dx, dy] of DIRS) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || !panel[yy * w + xx]) { edge = true; break; }
    }
    r[i] = edge ? NaN : Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
  });
  return { pts, r };
}

/**
 * Arc window (head units) of the baseline a lock stands out from, and of the walk that finds its base. A lock longer
 * than about the window reads short (its flanks run past the walk) and the baseline rises under it; a window much
 * larger merges neighbouring lumps into one wide lock. Synthetic fixture (lockTips.test.ts, triangles on a disk):
 * at 0.4 a 0.40-long lock read 0.29 deep and a 0.70-long one 0.21 (width 0.04 for 0.10); at 0.8 they read 0.38 and
 * 0.58 (width 0.09); at 1.2 the hime reference's whole side reads as one lock 0.68-1.22 wide. 0.8 measures every lock
 * the undercut reference has (depth under 0.15) and the hime's to about 0.6.
 */
export const LOCK_WINDOW = 0.8;

export function findLockTips(profile: { pts: [number, number][]; r: Float64Array }, unit: number, earTopY: number, minProminence: number): LockTipStats {
  const { pts, r: raw } = profile;
  const n = raw.length;
  // A lock is a bump over the outline around it, not over the head centre: subtract a moving average over
  // LOCK_WINDOW of contour (the head's own curve), so the crown is not one head-sized tip. Contour samples are
  // 1-1.4 px apart, so samples stand in for pixels.
  const win = Math.max(3, Math.round(LOCK_WINDOW * unit));
  const r = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(raw[i])) { r[i] = NaN; continue; }
    let sum = 0, cnt = 0;
    for (let k = -win; k <= win; k++) {
      const v = raw[(((i + k) % n) + n) % n];
      if (Number.isFinite(v)) { sum += v; cnt++; }
    }
    r[i] = raw[i] - sum / cnt;
  }
  const at = (i: number) => r[((i % n) + n) % n];
  const tips: LockTip[] = [];
  for (let i = 0; i < n; i++) {
    const v = r[i];
    if (!Number.isFinite(v)) continue;
    if (!(v >= at(i - 1) && v > at(i + 1))) continue; // plateau: last sample only
    // Prominence within the window: walk each way until a higher sample or the window's end; the higher of the two
    // minima is the base. A walk that reaches an unscored (panel-edge) sample leaves the depth unknown: no tip.
    const walk = (dir: number) => {
      let min = v;
      for (let k = 1; k <= win && k < n; k++) {
        const s2 = at(i + dir * k);
        if (!Number.isFinite(s2)) return NaN;
        if (s2 > v) break;
        min = Math.min(min, s2);
      }
      return min;
    };
    const minL = walk(-1), minR = walk(1);
    if (!Number.isFinite(minL) || !Number.isFinite(minR)) continue;
    const prom = v - Math.max(minL, minR);
    if (prom < minProminence) continue;
    const half = v - prom / 2;
    let l = 1, rr = 1;
    while (l < win && at(i - l) > half) l++;
    while (rr < win && at(i + rr) > half) rr++;
    const pt = (j: number) => pts[((j % n) + n) % n];
    const [lx, ly] = pt(i - l), [rx, ry] = pt(i + rr), [tx, ty] = pt(i);
    tips.push({ x: tx, y: ty, depth: prom / unit, width: Math.hypot(rx - lx, ry - ly) / unit, zone: ty < earTopY ? 'top' : 'lower' });
  }
  const med = (a: number[]) => {
    if (!a.length) return NaN;
    const s = [...a].sort((p, q) => p - q);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };
  return {
    tips,
    count: { top: tips.filter((t) => t.zone === 'top').length, lower: tips.filter((t) => t.zone === 'lower').length },
    medianWidth: med(tips.map((t) => t.width)),
    medianDepth: med(tips.map((t) => t.depth)),
  };
}
