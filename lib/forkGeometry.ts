// The tree's measurements (components/Fork.tsx). A plain module, not the client
// component, so server-rendered code can read the numbers too.
//
// UNITS are the knot drawing's pixels, measured on the UPRIGHT drawing (1031 across ×
// 325 along: splash_fork_knot_h.png turned back a quarter, anticlockwise — the upright
// file itself was deleted 2026-12-02, unused). The page shows the turned one
// (splash_fork_knot_h.png, 325 × 1031) so the fork lies on its side: the
// tines point RIGHT and the handle LEFT (Allegra, 2026-12-02). Everything here keeps the
// upright drawing's axes: ACROSS the tines (ART_W, now down the page) and ALONG them
// (ART_H, now across the page).

export const ART_W = 1031;
export const ART_H = 325;
/** The fork box's HEIGHT in units: the drawing is half of it. (Upright, the drawing was
 *  40% of the box's WIDTH; on its side, 40% made the lines too thin at a height that
 *  fits a laptop screen.) */
export const FORK_ACROSS = ART_W / 0.5;

/** Where each tine ends up, as a FRACTION of the fork box's height: three lanes, top to
 *  bottom information, coordination, human condition. */
export const LANE_FRACTIONS = [0.01, 0.345, 0.68];
export const LANES = LANE_FRACTIONS.map((f) => f * FORK_ACROSS);

/** Line ends where the trim cut them (upright drawing px): the tines at the top edge,
 *  with their slope there (sideways per unit UP) and TRUE stroke (the cut's width
 *  divided by √(1+slope²): a slanted line's cross-section is wider than its stroke). */
export const BRANCH_ENDS = [
  { x: 240, t: 25, slope: -1.1 },
  { x: 470, t: 25, slope: 0.1 },
  { x: 795.5, t: 29, slope: 1.15 },
];
/** Where the drawn tines START: JOIN_Y units BELOW the cut, inside the drawing, so the
 *  drawn line overlaps the drawn tine and covers the flat cut (a slanted line cut
 *  straight across leaves a corner at the edge). x measured at that depth. */
export const JOIN_Y = 10;
export const BRANCH_JOINS = [251, 469, 784];
/** The handle at the bottom edge, with its slope per unit DOWN. */
export const TRUNK = { x: 496, t: 23, slope: -0.25 };
