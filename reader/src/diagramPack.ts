// HOW BIG EACH BOX IS AND WHERE IT SITS — the geometry behind the margin diagram,
// kept out of TextPrioritized.tsx for the same reason textDiagram.ts is: that file
// answers "what goes in which box", this one answers "how big is it", and the
// component only draws the answers.
//
// Pure functions, no DOM and no React. The one thing that genuinely cannot be
// computed — how tall a wrapped label turns out to be — is measured by the component
// and passed in.
//
// THIS FILE IS THE ONLY PLACE THE NUMBERS LIVE. Every size the diagram uses is in
// `GEO` below and reaches the CSS as an inline custom property, rather than being
// written once here and once in styles.css. Two numbers that have to agree WILL drift
// if they're written twice — that already happened once in this feature
// (--fg-note-col, 18rem here and 9.75rem there), which is why there is no --tp-box
// custom property any more.
//
// The rules encoded here were all decided by the curator, not chosen as defaults; see
// writeups/design/DIAGRAM_PACKING_PLAN.md for what was asked and why.

/** Every fixed measurement in the diagram, in CSS pixels. */
export const GEO = {
  /** Between grid cells, between dots' rows, between a box and its neighbours. */
  gap: 10,
  /** Inside a box, between its outline and its contents. */
  pad: 10,
  border: 1,
  dot: 9,
  dotGap: 6,
  /** Between a box's label and the contents under it. */
  labelGap: 6,
  /** Below this, three columns stop being worth having and the grid drops to two.
   *  6rem — the floor the old --tp-box clamp already used. */
  minCell: 96,
  /** A very wide margin stops growing boxes and centres the grid instead.
   *  LOWER THAN THE OLD 9rem CEILING, and not a taste call: dropping from three
   *  columns to two divides the same margin into bigger cells, so a 1280-wide window
   *  was drawing BIGGER boxes than a 1440-wide one and a tall diagram then squeezed
   *  the SideCard until the last row of boxes was cut off. Capping here is what keeps
   *  a narrower window from producing a taller drawing. */
  maxCell: 120,
  /** Narrowest an outer box's own dot strip is allowed to get before the boxes
   *  inside it start shrinking instead. */
  minStrip: 24,
} as const

/** A box's size in grid cells. */
export interface Cell { cols: number; rows: number }

/** Where one item ends up: top-left cell (0-based) and how many cells it covers. */
export interface Placement { x: number; y: number; w: number; h: number }

/** Three columns when the margin can hold three readable cells, two otherwise. The
 *  curator chose to let the arrangement rearrange between screen widths rather than
 *  shrink the boxes to keep three everywhere. */
export function columnsFor(width: number): number {
  return width >= 3 * GEO.minCell + 2 * GEO.gap ? 3 : 2
}

/** One cell's side, derived from the measured width so the grid fills the margin
 *  exactly — there is no second number to disagree with. */
export function cellFor(width: number, cols: number): number {
  return Math.min(GEO.maxCell, (width - (cols - 1) * GEO.gap) / cols)
}

/** The outside width of something covering `n` cells. */
export function spanPx(n: number, cell: number): number {
  return n * cell + (n - 1) * GEO.gap
}

/** What's left inside a box of that outside size, once its outline and padding are
 *  taken off. */
export function innerOf(outer: number): number {
  return outer - 2 * GEO.pad - 2 * GEO.border
}

/** How many dots fit in a box's inner area, under a label of the given height.
 *  Exact, not estimated — dots are all one size with one gap between them. */
export function dotCapacity(innerW: number, innerH: number, labelH: number): number {
  const step = GEO.dot + GEO.dotGap
  const perRow = Math.floor((innerW + GEO.dotGap) / step)
  const rows = Math.floor((innerH - labelH - GEO.labelGap + GEO.dotGap) / step)
  return Math.max(0, perRow) * Math.max(0, rows)
}

/** The shapes a plain box (no boxes inside it) is allowed to take, best first.
 *  One cell if everything fits in one; otherwise two cells — wide, tall, or both,
 *  leaving the choice to `pack` — and a 2×2 block as the last resort. A box never
 *  grows past four cells.
 *  `labelH(cols)` is the measured height of this box's label at that width. */
export function shapesForLeaf(
  dots: number, cell: number, cols: number, labelH: (spanCols: number) => number,
): Cell[] {
  const fits = (c: number, r: number) => dotCapacity(
    innerOf(spanPx(c, cell)), innerOf(spanPx(r, cell)), labelH(c)) >= dots
  if (fits(1, 1)) return [{ cols: 1, rows: 1 }]
  const two: Cell[] = []
  if (cols >= 2 && fits(2, 1)) two.push({ cols: 2, rows: 1 })
  if (fits(1, 2)) two.push({ cols: 1, rows: 2 })
  if (two.length) return two
  return [{ cols: Math.min(2, cols), rows: 2 }]
}

/** The shapes documents-that-belong-to-no-box are allowed to take — no outline, since
 *  nothing claims them, but otherwise sized exactly like a label-less leaf box
 *  (`shapesForLeaf`), so `pack` can wrap them wide instead of always stacking a tall
 *  single column. Reverted 2026-10-20: a fixed one-column stack read fine in the
 *  reader's narrow, tall margin but turned a handful of loose docs into a long vertical
 *  line eating most of a landscape preview card's height. */
export function looseShapes(dots: number, cell: number, cols: number): Cell[] {
  return shapesForLeaf(dots, cell, cols, () => 0)
}

/** How an outer box divides itself up. */
export interface OuterGeom {
  /** Boxes across, inside it. */
  childCols: number
  /** One inner box's side. Square, always. */
  childCell: number
  /** The outer box's OWN dots, as a column down the right. 0 when it has none, or
   *  when they go underneath instead (`belowRows`). */
  stripW: number
  /** Rows of the outer box's own dots UNDER the boxes inside it, full width. 0 when
   *  they fit in the strip (or there are none). */
  belowRows: number
  innerW: number
}

/** How many dots fit across a given width. */
const perRowIn = (width: number) =>
  Math.max(1, Math.floor((width + GEO.dotGap) / (GEO.dot + GEO.dotGap)))

/** The height of the inner boxes' block — and so of the dot strip beside it. */
export const childBlockH =(n: number, childCols: number, childCell: number) => {
  const rows = Math.ceil(n / childCols)
  return rows * childCell + (rows - 1) * GEO.gap
}

/** Columns an outer box covers: one per column of boxes inside it, plus one for its
 *  own dot strip when it has one. Never wider than the grid. */
export function outerSpan(nChildren: number, hasDots: boolean, cols: number): number {
  const forStrip = hasDots ? 1 : 0
  const childCols = Math.max(1, Math.min(nChildren, cols - forStrip))
  return Math.min(cols, childCols + forStrip)
}

/** Dividing an outer box's inside up.
 *
 *  Inner boxes are SLIGHTLY SMALLER SQUARES than top-level ones — an outer box's own
 *  outline and padding have to come from somewhere, and the curator chose to take it
 *  out of the inner boxes evenly rather than turn them into rectangles.
 *  WHEN THERE IS A DOT STRIP, take it out of the strip first: the inner boxes keep
 *  their full size and the strip gets whatever is left, down to `minStrip`.
 *
 *  `preferredChild` is the full cell size to try to keep (null for a box nested
 *  inside another outer box, which has no full-size reference to preserve and just
 *  divides its room evenly).
 *
 *  TOO MANY DOTS FOR THE STRIP → THEY GO UNDERNEATH (Allegra, 2026-12-02, "option A").
 *  The strip is only as tall as the boxes beside it. A parent concept with ~25
 *  documents of its own drew them as one dot-wide line far past its box, and the
 *  diagram's fit-to-height then shrank the whole drawing to fit that line. Now, when
 *  the strip can't hold them, there is no strip: the inner boxes keep their size and
 *  the dots wrap in full-width rows below them, counted into the box's height. */
export function outerGeom(
  nChildren: number, dots: number, boxW: number, maxChildCols: number,
  preferredChild: number | null,
): OuterGeom {
  const childCols = Math.max(1, Math.min(nChildren, maxChildCols))
  const innerW = innerOf(boxW)

  const divide = (withStrip: boolean) => {
    const forStrip = withStrip ? 1 : 0
    // One gap between each pair of inner boxes, plus one more before the strip.
    const gaps = (childCols - 1 + forStrip) * GEO.gap
    if (preferredChild !== null) {
      const left = innerW - childCols * preferredChild - gaps
      if (withStrip ? left >= GEO.minStrip : left >= 0)
        return { childCell: preferredChild, stripW: withStrip ? left : 0 }
    }
    const size = (innerW - gaps) / (childCols + forStrip)
    return { childCell: size, stripW: withStrip ? size : 0 }
  }

  if (dots === 0) return { childCols, ...divide(false), belowRows: 0, innerW }
  const strip = divide(true)
  const stripRows = Math.floor(
    (childBlockH(nChildren, childCols, strip.childCell) + GEO.dotGap) / (GEO.dot + GEO.dotGap))
  // ONE column, not as many as the strip's width holds: a strip that wrapped into a
  // second column drew a full line plus a couple of stragglers, which reads as a
  // mistake. More than one column's worth goes underneath instead.
  if (stripRows >= dots)
    return { childCols, ...strip, belowRows: 0, innerW }
  return {
    childCols, ...divide(false),
    belowRows: Math.ceil(dots / perRowIn(innerW)), innerW,
  }
}

/** An outer box's own height in grid rows, from its real pixel height. Rounded up,
 *  so the box always has room; the leftover sits empty under it. */
export function outerRows(
  g: OuterGeom, nChildren: number, labelH: number, cell: number,
): number {
  const below = g.belowRows > 0
    ? GEO.gap + g.belowRows * GEO.dot + (g.belowRows - 1) * GEO.dotGap : 0
  const height = 2 * GEO.border + 2 * GEO.pad + labelH + GEO.labelGap
    + childBlockH(nChildren, g.childCols, g.childCell) + below
  return Math.max(1, Math.ceil((height + GEO.gap) / (cell + GEO.gap)))
}

// --- packing ---------------------------------------------------------------

function fill(shapes: Cell[], cols: number): { places: Placement[]; rows: number } {
  const grid: boolean[][] = []
  const row = (y: number) => (grid[y] ??= new Array<boolean>(cols).fill(false))
  const free = (y: number, x: number, w: number, h: number) => {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) if (row(y + dy)[x + dx]) return false
    return true
  }
  const places: Placement[] = []
  for (const s of shapes) {
    const w = Math.min(s.cols, cols)
    const h = s.rows
    let y = 0
    for (;; y++) {
      let placed = false
      for (let x = 0; x + w <= cols; x++) {
        if (!free(y, x, w, h)) continue
        for (let dy = 0; dy < h; dy++)
          for (let dx = 0; dx < w; dx++) row(y + dy)[x + dx] = true
        places.push({ x, y, w, h })
        placed = true
        break
      }
      if (placed) break
    }
  }
  return { places, rows: grid.length }
}

/** Lay the items out on a `cols`-wide grid, first free spot wins, later items
 *  filling holes earlier ones left.
 *
 *  A box that needs two cells can be wide or tall, and `options` carries both. The
 *  curator asked for "whichever leaves no gap", so every combination is tried and the
 *  one finishing in the fewest rows wins — with the same total area, fewest rows IS
 *  fewest empty cells. Ties keep the first option, so the choice is stable.
 *  Combinations are capped: past five undecided boxes this just takes each item's
 *  first option, which no real remark comes close to. */
export function pack(options: Cell[][], cols: number): Placement[] {
  const open = options.map((o, i) => [i, o] as const).filter(([, o]) => o.length > 1)
  if (open.length === 0 || open.length > 5)
    return fill(options.map((o) => o[0]), cols).places

  let best: { places: Placement[]; rows: number } | null = null
  const total = open.reduce((n, [, o]) => n * o.length, 1)
  for (let combo = 0; combo < total; combo++) {
    const shapes = options.map((o) => o[0])
    let rest = combo
    for (const [i, o] of open) {
      shapes[i] = o[rest % o.length]
      rest = Math.floor(rest / o.length)
    }
    const tried = fill(shapes, cols)
    if (!best || tried.rows < best.rows) best = tried
  }
  return best!.places
}
