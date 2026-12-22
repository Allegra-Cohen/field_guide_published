// MODEL — the map's boxes and dots, from the published graph. Pure: no DOM, no React.
//
// A concept is a box. A concept that is `subtopic_of` another is a box INSIDE that
// one. A document is a dot, in every concept box it is directly `about` (the same rule
// as the reader's margin diagram, reader/src/textDiagram.ts). Documents only: people
// and organizations are not drawn (Allegra, 2026-12-21).
//
// Order is stable and meaningless (by label), on purpose: where a box goes is
// Allegra's to decide (layout.json, a later stage), not something this file implies.

export interface GraphNode { id: string; type: string; label: string }
export interface GraphEdge { source: string; target: string; type: string }
export interface Graph { nodes: GraphNode[]; edges: GraphEdge[] }

export interface MapDoc { id: string; label: string }
export interface MapBox {
  id: string
  label: string
  /** Documents directly `about` this concept (not its sub-concepts'). */
  docs: MapDoc[]
  /** Its sub-concepts, each a box drawn inside this one. */
  children: MapBox[]
}

export interface MapModel {
  /** Top-level concepts: those that are not `subtopic_of` any concept. */
  roots: MapBox[]
  /** Every box by id, at every depth. */
  boxes: Map<string, MapBox>
  /** Each box's parent id; top-level boxes have none. */
  parentOf: Map<string, string>
  /** Documents with no concept to sit in. Expected to be empty; reported, not hidden. */
  looseDocs: MapDoc[]
}

const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label)

export function buildModel(graph: Graph): MapModel {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]))
  const isConcept = (id: string) => nodes.get(id)?.type === 'concept'

  const parentOf = new Map<string, string>()
  for (const e of graph.edges) {
    if (e.type !== 'subtopic_of' || !isConcept(e.source) || !isConcept(e.target)) continue
    // A concept with two parents would be drawn twice; the graph has none today. If one
    // appears, the first edge wins and the second is ignored rather than duplicating.
    if (!parentOf.has(e.source)) parentOf.set(e.source, e.target)
  }

  const boxes = new Map<string, MapBox>()
  for (const n of graph.nodes) {
    if (n.type === 'concept') boxes.set(n.id, { id: n.id, label: n.label, docs: [], children: [] })
  }

  const placed = new Set<string>()
  for (const e of graph.edges) {
    if (e.type !== 'about') continue
    const doc = nodes.get(e.source)
    const box = boxes.get(e.target)
    if (doc?.type !== 'document' || !box) continue
    if (box.docs.some((d) => d.id === doc.id)) continue
    box.docs.push({ id: doc.id, label: doc.label })
    placed.add(doc.id)
  }

  const roots: MapBox[] = []
  for (const box of boxes.values()) {
    const p = parentOf.get(box.id)
    if (p && boxes.has(p)) boxes.get(p)!.children.push(box)
    else roots.push(box)
  }
  for (const box of boxes.values()) {
    box.children.sort(byLabel)
    box.docs.sort(byLabel)
  }
  roots.sort(byLabel)

  const looseDocs = graph.nodes
    .filter((n) => n.type === 'document' && !placed.has(n.id))
    .map((n) => ({ id: n.id, label: n.label }))
    .sort(byLabel)

  return { roots, boxes, parentOf, looseDocs }
}
