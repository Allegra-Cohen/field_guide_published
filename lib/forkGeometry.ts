// The tree's measurements (components/Fork.tsx). A plain module, not the client
// component, so server-rendered code can read the numbers too.
//
// UNITS are the knot drawing's pixels (splash_fork_knot.png, 1031×325). The drawing is
// 40% of the fork box's width, so the box is 2577.5 units wide.

export const ART_W = 1031;
export const ART_H = 325;
export const FORK_W = ART_W / 0.4;

/** Where each branch ends up, as a FRACTION of the fork box's width: three even
 *  columns, left to right information, coordination, human condition. */
export const COLUMN_FRACTIONS = [0.01, 0.345, 0.68];
export const COLUMNS = COLUMN_FRACTIONS.map((f) => f * FORK_W);

/** Line ends where the trim cut them (drawing px): the branches at the top edge, with
 *  their slope there (sideways per unit UP) and TRUE stroke (the cut's width divided by
 *  √(1+slope²): a slanted line's cross-section is wider than its stroke). */
export const BRANCH_ENDS = [
  { x: 240, t: 25, slope: -1.1 },
  { x: 470, t: 25, slope: 0.1 },
  { x: 795.5, t: 29, slope: 1.15 },
];
/** Where the drawn branches START: JOIN_Y units BELOW the cut, inside the drawing, so
 *  the drawn line overlaps the drawn tine and covers the flat cut (a slanted line cut
 *  straight across leaves a corner at the edge). x measured at that depth. */
export const JOIN_Y = 10;
export const BRANCH_JOINS = [251, 469, 784];
/** The trunk at the bottom edge, with its slope per unit DOWN. */
export const TRUNK = { x: 496, t: 23, slope: -0.25 };
