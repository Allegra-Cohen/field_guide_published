// THE LAYOUT — where every box sits and how big it is, on a fine snap grid. Pure: no
// DOM, no React. (Replaced the square-cell grid, 2026-12-22: Allegra drags and resizes
// every box herself; the grid only makes edges line up.)
//
// ONE UNIT = one dot plus the gap after it (the reader's 9 + 6 = 15px), so dots sit on
// the same grid as box edges. Every box's position and size are whole units. A box's
// position is measured from its PARENT's top-left corner (a top-level box's, from the
// page's), so edges line up across every level.
//
// THE ONTOLOGY IS FIXED. A box only ever moves inside its parent's inside; nesting
// comes from the graph (model.ts), never from the layout.
//
// Inside a box: its label at the top, its sub-concepts below that, its own dots in a
// band along the bottom, a one-unit margin all round.

import { GEO } from '../diagramPack'
import type { MapBox } from './model'

export const U = GEO.dot + GEO.dotGap
/** Outline + padding (px) around a box's label and dots. */
export const FRAME = GEO.border + GEO.pad

export interface Rect { x: number; y: number; w: number; h: number }
/** The starting arrangement's top-level row width, in units (~1200px). */
export const SEED_PAGE_W = 80
export type Layout = Record<string, Rect>
/** How tall a label is, set in `widthPx`. The UI measures it in the real font. */
export type LabelHeight = (label: string, widthPx: number) => number

const dotsPerRow = (w: number) => Math.max(1, w - 2)

/** Units from a box's top edge to where its contents may start: frame + label + gap. */
export const labelTop = (box: MapBox, w: number, lh: LabelHeight) =>
  Math.ceil((FRAME + lh(box.label, w * U - 2 * FRAME) + GEO.labelGap) / U)

/** Rows of this box's own dots at width `w`. */
export const dotRows = (box: MapBox, w: number) => Math.ceil(box.docs.length / dotsPerRow(w))
/** The band its own dots take along the bottom, in units, including the margin under
 *  them; just the margin when it has none. */
export const bottomBand = (box: MapBox, w: number) => dotRows(box, w) + 1

/** Where a box's sub-concepts may go, in units from its top-left: [x0, x1) × [y0, y1). */
export function inside(box: MapBox, r: Rect, lh: LabelHeight) {
  return { x0: 1, y0: labelTop(box, r.w, lh), x1: r.w - 1, y1: r.h - bottomBand(box, r.w) }
}

/** Whether a box can be `w` × `h`: room for its label, its dots, and every sub-concept
 *  where it already sits. */
export function fits(box: MapBox, w: number, h: number, layout: Layout, lh: LabelHeight): boolean {
  if (w < 3) return false
  const area = inside(box, { x: 0, y: 0, w, h }, lh)
  if (area.y1 < area.y0) return false
  return box.children.every((c) => {
    const k = layout[c.id]
    return !k || (k.x >= area.x0 && k.y >= area.y0 && k.x + k.w <= area.x1 && k.y + k.h <= area.y1)
  })
}

/** Two rects overlap (touching edges don't count). */
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// --- the starting arrangement ----------------------------------------------------

/** Shelf-pack sizes into rows `width` units wide, one unit apart. */
function shelves(sizes: { w: number; h: number }[], width: number) {
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b].h - sizes[a].h)
  const at: { x: number; y: number }[] = new Array(sizes.length)
  let x = 0, y = 0, shelfH = 0, usedW = 0
  for (const i of order) {
    const s = sizes[i]
    if (x > 0 && x + s.w > width) { y += shelfH + 1; x = 0; shelfH = 0 }
    at[i] = { x, y }
    x += s.w + 1
    shelfH = Math.max(shelfH, s.h)
    usedW = Math.max(usedW, x - 1)
  }
  return { at, w: usedW, h: y + shelfH }
}

/** A tidy, nearly square arrangement of one box and everything inside it, written into
 *  `out` (its own rect at 0,0). Used for any box Allegra hasn't placed. */
function seedBox(box: MapBox, lh: LabelHeight, out: Layout): { w: number; h: number } {
  let best: { w: number; h: number; place?: () => void } | null = null
  // Never so narrow that the label's longest word has to break.
  const longest = box.label.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '')
  const oneLine = lh(longest, 10000)
  // (4px spare: canvas measuring and the browser's own layout differ by a pixel or two.)
  const wordFits = (w: number) => lh(longest, w * U - 2 * FRAME - 4) <= oneLine
  const better = (w: number, h: number) => wordFits(w) &&
    (!best || Math.abs(w - h) + (w * h) / 50 < Math.abs(best.w - best.h) + (best.w * best.h) / 50)

  if (box.children.length === 0) {
    for (let w = 6; w <= 60; w++) {
      const h = labelTop(box, w, lh) + bottomBand(box, w)
      if (better(w, h)) best = { w, h: Math.max(h, 4) }
    }
  } else {
    const kids = box.children.map((c) => seedBox(c, lh, out))
    const widest = Math.max(...kids.map((k) => k.w))
    const total = kids.reduce((n, k) => n + k.w + 1, 0)
    for (let width = widest; width <= total; width++) {
      const p = shelves(kids, width)
      const w = p.w + 2
      const top = labelTop(box, w, lh)
      const h = top + p.h + (box.docs.length ? 1 : 0) + bottomBand(box, w)
      if (better(w, h)) best = { w, h, place: () => {
        box.children.forEach((c, i) => { out[c.id] = { x: 1 + p.at[i].x, y: top + p.at[i].y, w: kids[i].w, h: kids[i].h } })
      } }
    }
  }
  best!.place?.()
  out[box.id] = { x: 0, y: 0, w: best!.w, h: best!.h }
  return best!
}

/** The starting arrangement for the whole map: every box packed, the top level in
 *  rows `pageW` units wide. */
export function seedLayout(roots: MapBox[], lh: LabelHeight, pageW: number): Layout {
  const out: Layout = {}
  const sizes = roots.map((r) => seedBox(r, lh, out))
  const p = shelves(sizes, pageW)
  roots.forEach((r, i) => { out[r.id] = { ...out[r.id], x: p.at[i].x, y: p.at[i].y } })
  return out
}

/** Allegra's saved layout over the starting one: a box she placed keeps her place and
 *  size; any box she hasn't (a newly added concept) keeps the seed's. */
export const mergeLayout = (seed: Layout, saved: Layout): Layout => ({ ...seed, ...saved })

// --- narrower screens: the arrangement's columns, stacked -------------------------

/** The top-level boxes grouped into the arrangement's own COLUMNS: runs of boxes whose
 *  horizontal extents overlap, separated by a clear vertical gap all the way down.
 *  Allegra's map has two (the Foundations half and the Thinking for ourselves half);
 *  whatever she arranges, this finds them. Left to right. */
export function columnsOf(roots: MapBox[], layout: Layout): MapBox[][] {
  const sorted = [...roots].sort((a, b) => layout[a.id].x - layout[b.id].x)
  const cols: { right: number; boxes: MapBox[] }[] = []
  for (const b of sorted) {
    const r = layout[b.id]
    const last = cols.at(-1)
    if (last && r.x < last.right) { last.boxes.push(b); last.right = Math.max(last.right, r.x + r.w) }
    else cols.push({ right: r.x + r.w, boxes: [b] })
  }
  return cols.map((c) => c.boxes)
}

/** The same arrangement with its columns stacked one under another, left column on
 *  top, one unit apart; each column keeps its own internal arrangement exactly. Only
 *  top-level boxes move (everything else is relative to its parent). */
export function stackColumns(roots: MapBox[], layout: Layout): Layout {
  const out: Layout = { ...layout }
  let top = 0
  for (const col of columnsOf(roots, layout)) {
    const x0 = Math.min(...col.map((b) => layout[b.id].x))
    const y0 = Math.min(...col.map((b) => layout[b.id].y))
    let bottom = top
    for (const b of col) {
      const r = layout[b.id]
      out[b.id] = { ...r, x: r.x - x0, y: r.y - y0 + top }
      bottom = Math.max(bottom, r.y - y0 + top + r.h)
    }
    top = bottom + 1
  }
  return out
}
