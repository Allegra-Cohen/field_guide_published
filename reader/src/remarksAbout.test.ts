import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { buildModel } from './readModel'
import type { ReadGraph } from './types'

// The concept card's "In the Guide" list (SideCard ConceptBody) reads `remarksAbout`.
describe('remarksAbout', () => {
  const g = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../public/read/read-graph.json'), 'utf8')) as ReadGraph
  const m = buildModel(g)
  const label = (id: string) => m.nodeById.get(id)?.label
  const byLabel = (l: string) => m.concepts.find((c) => c.label === l)!.id

  it('lists every article whose subjects include the concept', () => {
    for (const a of g.artifacts)
      for (const s of a.subjects)
        if (m.nodeById.get(s.id)?.type === 'concept')
          expect(m.remarksAbout.get(s.id), `${a.label} → ${label(s.id)}`).toContain(a.id)
  })
  it('and only those', () => {
    for (const [cid, rids] of m.remarksAbout)
      for (const rid of rids)
        expect(m.artifactById.get(rid)!.subjects.map((s) => s.id), label(cid)).toContain(cid)
  })
  it('Learning and memory has both of its articles, in the guide\'s order', () => {
    const rids = m.remarksAbout.get(byLabel('Learning and memory'))!
    expect(rids).toHaveLength(2)
    const order = m.artifacts.map((a) => a.id)
    expect(order.indexOf(rids[0])).toBeLessThan(order.indexOf(rids[1]))
  })
})
