// A "hand-drawn" black line, as an SVG path: the fork's handle and tines carried past
// the drawing to the edges of the window (Fork.tsx), so the fork itself doesn't have to
// grow (Allegra, 2026-12-01).
//
// UNITS ARE THE DRAWING'S PIXELS (the knot drawing's, upright: lib/forkGeometry.ts), so a line drawn here at
// the drawing's thickness stays that thickness at any window size: Fork.tsx scales the
// SVG by the same factor as the image.
//
// What makes it look hand-drawn rather than ruled: the centre line drifts on two slow
// sines, and the thickness breathes about ±10%, also on slow sines. No per-point noise:
// it made the lines jagged. Both RAMP IN from zero at
// the join, so the first stretch exactly matches the drawing's own line end (y and
// thickness measured there) and the seam doesn't show.
//
// DETERMINISTIC (seeded), so the server-rendered page and the browser draw the same line.

function seeded(seed: number) {
  // mulberry32
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Catmull-Rom through the points, as cubic Béziers (continuing an open path). */
function smooth(pts: [number, number][]): string {
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * A filled outline running from `x0` (the join) in direction `dir` (+1 right, -1 left)
 * for `length` units, centred on `y`. `thickness` is the TRUE stroke; where the line
 * runs at a slant (a swerve) the drawn cross-section is wider, as a slanted pen line's is.
 */
export function handLine(
  { x0, y, thickness, dir, length, seed, swerve }:
  { x0: number; y: number; thickness: number; dir: 1 | -1; length: number; seed: number;
    /** Optional sideways move over the first `over` units: starts at `slope` (the
     *  drawing's own line's slope at the join, sideways per unit of length, so there's
     *  no kink) and ends `dx` across, running straight from there. How the tree's
     *  branches spread wider than the drawing has them (Fork.tsx). */
    swerve?: { dx: number; slope: number; over: number } },
): string {
  // Cubic Hermite from (0, slope) to (dx, 0): smooth both ends.
  const sideways = (s: number) => {
    if (!swerve) return 0;
    if (s >= swerve.over) return swerve.dx;
    const t = s / swerve.over;
    return (t ** 3 - 2 * t ** 2 + t) * swerve.slope * swerve.over + (-2 * t ** 3 + 3 * t ** 2) * swerve.dx;
  };
  // Its rate (sideways per unit along). A slanted line's cross-section is wider than
  // its stroke by √(1+rate²), and `thickness` is the cross-section we draw, so a
  // swerving line is thickened through the slant and settles back to the true stroke.
  const rate = (s: number) => {
    if (!swerve || s >= swerve.over) return 0;
    const t = s / swerve.over;
    return (3 * t ** 2 - 4 * t + 1) * swerve.slope + (-6 * t ** 2 + 6 * t) * swerve.dx / swerve.over;
  };
  const rand = seeded(seed);
  // Fine steps through the swerve so its curve is smooth; coarse after, where it's
  // only the gentle wobble.
  const fine = swerve ? swerve.over + 150 : 0;
  const phase1 = rand() * Math.PI * 2, phase2 = rand() * Math.PI * 2;
  const top: [number, number][] = [], bottom: [number, number][] = [];
  for (let s = 0; s <= length; s += s < fine ? 30 : 110) {
    const ramp = Math.min(s / 400, 1); // 0 at the join → full wobble 400 units out
    // SMOOTH ONLY: slow sines for both drift and thickness. There used to be a random
    // nudge per point as well (±1 unit sideways, ±12% thickness), which read as jagged
    // where the points sit close together, through a swerve (Allegra, 2026-12-01: "too
    // wonky"; the drawing's own lines are smooth).
    const drift = (Math.sin(s / 900 + phase1) * 4 + Math.sin(s / 420 + phase2) * 1.5) * ramp;
    const t = thickness * Math.sqrt(1 + rate(s) ** 2)
      * (1 + (Math.sin(s / 700 + phase2) * 0.06 + Math.sin(s / 330 + phase1) * 0.04) * ramp);
    const x = x0 + dir * s, cy = y + sideways(s) + drift;
    top.push([x, cy - t / 2]);
    bottom.push([x, cy + t / 2]);
  }
  bottom.reverse();
  const [sx, sy] = top[0];
  return `M${sx.toFixed(1)},${sy.toFixed(1)}${smooth(top)} L${bottom[0][0].toFixed(1)},${bottom[0][1].toFixed(1)}${smooth(bottom)} Z`;
}
