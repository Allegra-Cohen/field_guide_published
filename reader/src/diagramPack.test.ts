import { describe, expect, it } from 'vitest'
import { GEO, cellFor, outerGeom, outerRows, spanPx } from './diagramPack'

// An outer box's own dots: one column down the right while they fit beside the inner
// boxes, full-width rows underneath when they don't (2026-12-02 — a parent concept with
// ~25 documents of its own drew a one-dot-wide line far past its box).
describe('outerGeom — where an outer box puts its own dots', () => {
  const cell = cellFor(330, 3)          // a typical three-column margin
  const boxW = spanPx(2, cell)          // one inner box + the strip column
  const step = GEO.dot + GEO.dotGap
  const oneColumn = Math.floor((cell + GEO.dotGap) / step)   // beside one inner box

  it('keeps dots in the strip while one column beside the inner box holds them', () => {
    const g = outerGeom(1, oneColumn, boxW, 1, cell)
    expect(g.belowRows).toBe(0)
    expect(g.stripW).toBeGreaterThan(0)
  })

  it('one more than a column holds: all of them go underneath, wrapped full width', () => {
    const g = outerGeom(1, 25, boxW, 1, cell)   // the 2026-12-02 remark
    expect(g.stripW).toBe(0)
    expect(g.childCell).toBe(cell)      // the inner box keeps its full size
    const across = Math.floor((g.innerW + GEO.dotGap) / step)
    expect(g.belowRows).toBe(Math.ceil(25 / across))
    expect(outerGeom(1, oneColumn + 1, boxW, 1, cell).belowRows).toBeGreaterThan(0)
  })

  it('counts the rows underneath in the box height, and never runs away', () => {
    const strip = outerGeom(1, 3, boxW, 1, cell)
    const below = outerGeom(1, 25, boxW, 1, cell)
    // (rows are whole grid cells, so two dot rows may still fit in the same count)
    expect(outerRows(below, 1, 20, cell)).toBeGreaterThanOrEqual(outerRows(strip, 1, 20, cell))
    expect(outerRows(outerGeom(1, 120, boxW, 1, cell), 1, 20, cell))
      .toBeGreaterThan(outerRows(strip, 1, 20, cell))
    // the old runaway: 25 dots in a 1-dot column was 25 dot-steps tall
    expect(outerRows(below, 1, 20, cell) * (cell + GEO.gap)).toBeLessThan(25 * step)
  })

  it('no dots: no strip, nothing underneath', () => {
    const g = outerGeom(2, 0, boxW, 2, cell)
    expect(g.stripW).toBe(0)
    expect(g.belowRows).toBe(0)
  })
})
