import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { buildModel, type MapBox } from './model'
import { columnsOf, fits, inside, overlaps, seedLayout, stackColumns, U, type Layout } from './layout'

// A rough label estimate: 7.5px per character at 13px bold, 15px per line.
const est = (label: string, w: number) => Math.ceil((label.length * 7.5) / Math.max(1, w)) * 15

/** Every box inside its parent's inside, and no two siblings overlapping. */
function checkTree(boxes: MapBox[], layout: Layout, parent?: MapBox) {
  for (const b of boxes) {
    const r = layout[b.id]
    expect(r, b.label).toBeDefined()
    if (parent) {
      const a = inside(parent, layout[parent.id], est)
      expect(r.x >= a.x0 && r.y >= a.y0 && r.x + r.w <= a.x1 && r.y + r.h <= a.y1, b.label).toBe(true)
    }
    for (const o of boxes) if (o !== b) expect(overlaps(r, layout[o.id]), `${b.label} / ${o.label}`).toBe(false)
    checkTree(b.children, layout, b)
  }
}

describe('the starting arrangement of the published graph', () => {
  const file = path.resolve(__dirname, '../../../public/read/read-graph.json')
  const m = buildModel(JSON.parse(fs.readFileSync(file, 'utf8')))
  const layout = seedLayout(m.roots, est, 80)
  it('places every box inside its parent, nothing overlapping', () => {
    expect(Object.keys(layout)).toHaveLength(67)
    checkTree(m.roots, layout)
  })
  it('every box fits its own contents', () => {
    for (const b of m.boxes.values()) expect(fits(b, layout[b.id].w, layout[b.id].h, layout, est), b.label).toBe(true)
  })
  it('a unit is one dot plus one gap', () => expect(U).toBe(15))
})

describe('stacking the arrangement\'s columns', () => {
  const box = (id: string) => ({ id, label: id, docs: [], children: [] })
  const roots = ['a', 'b', 'c', 'd'].map(box)
  // Two columns: a over b on the left (0–10), c and d on the right (11–30), d wider.
  const layout: Layout = {
    a: { x: 0, y: 0, w: 10, h: 5 }, b: { x: 0, y: 6, w: 10, h: 5 },
    c: { x: 11, y: 0, w: 8, h: 4 }, d: { x: 11, y: 5, w: 19, h: 9 },
  }
  it('finds the columns by the clear gap between them', () => {
    expect(columnsOf(roots, layout).map((c) => c.map((b) => b.id).sort())).toEqual([['a', 'b'], ['c', 'd']])
  })
  it('a box overlapping two runs joins them into one column', () => {
    const l = { ...layout, b: { x: 5, y: 6, w: 10, h: 5 } }
    expect(columnsOf(roots, l)).toHaveLength(1)
  })
  it('stacks left over right, each column intact, one unit apart', () => {
    const s = stackColumns(roots, layout)
    expect(s.a).toEqual({ x: 0, y: 0, w: 10, h: 5 })
    expect(s.b).toEqual({ x: 0, y: 6, w: 10, h: 5 })
    expect(s.c).toEqual({ x: 0, y: 12, w: 8, h: 4 })
    expect(s.d).toEqual({ x: 0, y: 17, w: 19, h: 9 })
  })
})
