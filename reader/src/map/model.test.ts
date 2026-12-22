import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { buildModel, type Graph } from './model'

const tiny: Graph = {
  nodes: [
    { id: 'A', type: 'concept', label: 'Alpha' },
    { id: 'B', type: 'concept', label: 'Beta' },
    { id: 'C', type: 'concept', label: 'Gamma' },
    { id: 'd1', type: 'document', label: 'Doc one' },
    { id: 'd2', type: 'document', label: 'Doc two' },
    { id: 'd3', type: 'document', label: 'Doc three' },
    { id: 'p1', type: 'person', label: 'Someone' },
  ],
  edges: [
    { source: 'B', target: 'A', type: 'subtopic_of' },
    { source: 'd1', target: 'A', type: 'about' },
    { source: 'd2', target: 'B', type: 'about' },
    { source: 'd2', target: 'C', type: 'about' },
    { source: 'd1', target: 'p1', type: 'authored_by' },
  ],
}

describe('buildModel', () => {
  const m = buildModel(tiny)
  it('nests a subtopic inside its parent', () => {
    expect(m.roots.map((r) => r.id)).toEqual(['A', 'C'])
    expect(m.boxes.get('A')!.children.map((c) => c.id)).toEqual(['B'])
    expect(m.parentOf.get('B')).toBe('A')
  })
  it('puts a document in every box it is about, and only documents', () => {
    expect(m.boxes.get('A')!.docs.map((d) => d.id)).toEqual(['d1'])
    expect(m.boxes.get('B')!.docs.map((d) => d.id)).toEqual(['d2'])
    expect(m.boxes.get('C')!.docs.map((d) => d.id)).toEqual(['d2'])
  })
  it('reports documents with nowhere to go', () => {
    expect(m.looseDocs.map((d) => d.id)).toEqual(['d3'])
  })
})

describe('the published graph', () => {
  const file = path.resolve(__dirname, '../../../public/read/read-graph.json')
  const m = buildModel(JSON.parse(fs.readFileSync(file, 'utf8')))
  it('has every concept as a box and every document placed', () => {
    expect(m.boxes.size).toBe(67)
    expect(m.roots.length).toBe(11)
    expect(m.looseDocs).toEqual([])
  })
})
