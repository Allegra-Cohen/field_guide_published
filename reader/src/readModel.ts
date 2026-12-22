// The reader's derived view of the read graph — one pass over the payload, turning it
// into the sets and maps everything downstream wants.
//
// It lives here rather than inside a canvas because it is NOT viz code: the panels, the
// header search, the node graph and the polygon canvas all read the same `Model`. Both
// canvases are ways of DRAWING this; neither owns it.
import type { CanvasOrder } from './canvasOrder'
import { buildOrder } from './canvasOrder'
import type { GraphEdge, ReadArtifact, ReadGraph, ReadNode } from './types'

// --- deriving the field from the read graph --------------------------------

// `kind` is carried, not inferred at render: an `authored_by` edge runs
// document → person OR organization (that's the whole point of the curator's single
// Authors field), so a byline has to be able to say which it got. Rendering every
// credit as a person chip made an org credit look like a person.
export interface Author { id: string; label: string; kind: 'person' | 'organization' }

// Everything the scene builder and the two panels need, computed once from a read
// graph so per-render work stays a set/map lookup rather than a re-scan of every edge.
export interface Model {
  artifacts: ReadArtifact[]
  concepts: ReadNode[]
  nodeById: Map<string, ReadNode>
  artifactById: Map<string, ReadArtifact>    // a link may point at a remark, not a node
  conceptDepth: Map<string, number>         // depth in the subtopic_of hierarchy
  subtopicEdges: GraphEdge[]                 // concept → parent concept
  anchored: GraphEdge[]                      // artifact → node (remarks_on / cites)
  docsOfConcept: Map<string, string[]>       // conceptId → docIds (about)
  // The Guide's own articles ABOUT a concept (`remarks_on`, not `cites`: an article
  // that merely links a concept in passing isn't about it), in `artifacts`' order. The
  // concept card lists them above its documents (Allegra, 2026-12-22).
  remarksAbout: Map<string, string[]>        // conceptId → artifactIds (remarks_on)
  // The same `about` edge read the other way, for the card: a document says what it is
  // filed under. Already computed for the layout (`buildOrder` below clusters documents
  // by it); this exposes it rather than walking the edges a second time.
  conceptsOfDocument: Map<string, string[]>  // docId → conceptIds (about, reversed)
  authorsOf: Map<string, Author[]>           // docId → its authors (people AND orgs)
  memberOf: Map<string, string[]>            // personId → orgIds (member_of)
  writesAt: Map<string, string[]>            // person|orgId → sourceIds (writes_at)
  docsByAuthor: Map<string, string[]>        // person|orgId → docIds (authored_by, reversed)
  order: CanvasOrder                         // where things sit — see canvasOrder.ts
}

/** Append to a Map-of-arrays, creating the array on first use. Exported because
 *  `buildScene` in GraphCanvas bins concepts by depth the same way. */
export function push<K, T>(m: Map<K, T[]>, k: K, v: T) {
  const a = m.get(k)
  if (a) a.push(v)
  else m.set(k, [v])
}

// Longest path from a root, so a poly-parented concept sits BELOW all its parents
// and the hierarchy edges point consistently downward. `subtopic_of` is a
// poly-hierarchy (a concept can have several parents) and may even contain a cycle;
// the visiting-set guard keeps that from recurring forever, matching the spirit of
// ontologyTable.ts on the curator side.
function computeDepth(concepts: ReadNode[], parents: Map<string, string[]>) {
  const depth = new Map<string, number>()
  const visiting = new Set<string>()
  const of = (id: string): number => {
    const memo = depth.get(id)
    if (memo !== undefined) return memo
    const ps = parents.get(id)
    if (!ps || ps.length === 0) { depth.set(id, 0); return 0 }
    if (visiting.has(id)) return 0
    visiting.add(id)
    let d = 0
    for (const p of ps) d = Math.max(d, of(p) + 1)
    visiting.delete(id)
    depth.set(id, d)
    return d
  }
  for (const c of concepts) of(c.id)
  return depth
}

export function buildModel(g: ReadGraph): Model {
  const nodeById = new Map(g.nodes.map((n) => [n.id, n]))
  const concepts = g.nodes.filter((n) => n.type === 'concept')
  const artifactById = new Map(g.artifacts.map((a) => [a.id, a]))
  const artifactIds = new Set(g.artifacts.map((a) => a.id))

  const parents = new Map<string, string[]>()   // child → parents, for depth only
  const subtopicEdges: GraphEdge[] = []
  const anchored: GraphEdge[] = []
  const docsOfConcept = new Map<string, string[]>()
  const conceptsOfDoc = new Map<string, string[]>()   // the same `about` edge, reversed
  const conceptsOfArtifact = new Map<string, string[]>()
  const authorsOf = new Map<string, Author[]>()
  const memberOf = new Map<string, string[]>()
  const writesAt = new Map<string, string[]>()
  const docsByAuthor = new Map<string, string[]>()

  for (const e of g.edges) {
    switch (e.type) {
      case 'subtopic_of':                       // source = child, target = parent
        subtopicEdges.push(e)
        push(parents, e.source, e.target)
        break
      case 'about':                             // document → concept
        push(docsOfConcept, e.target, e.source)
        push(conceptsOfDoc, e.source, e.target)
        break
      case 'authored_by': {                     // document → person | org
        push(docsByAuthor, e.target, e.source)  // author's credits (people AND orgs)
        // Both kinds, from nodeById rather than a person-only lookup — an
        // organization credited on a document is an author of it, and filtering it
        // out here is what kept org chips off documents entirely.
        const a = nodeById.get(e.target)
        if (a && (a.type === 'person' || a.type === 'organization'))
          push(authorsOf, e.source, { id: a.id, label: a.label, kind: a.type })
        break
      }
      case 'member_of':                         // person → organization
        push(memberOf, e.source, e.target)
        break
      case 'writes_at':                         // person | org → source
        push(writesAt, e.source, e.target)
        break
      case 'remarks_on':
      case 'cites':
        if (artifactIds.has(e.source)) {
          anchored.push(e)
          // Only the CONCEPT targets feed the layout. An artifact's cited documents
          // aren't on the canvas unless that artifact is open, so clustering on them
          // would let invisible nodes decide where the visible ones sit.
          if (nodeById.get(e.target)?.type === 'concept')
            push(conceptsOfArtifact, e.source, e.target)
        }
        break
    }
  }

  const conceptDepth = computeDepth(concepts, parents)

  const order = buildOrder({
    artifactIds: g.artifacts.map((a) => a.id),
    conceptIds: concepts.map((c) => c.id),
    documentIds: g.nodes.filter((n) => n.type === 'document').map((n) => n.id),
    labelOf: (id) => nodeById.get(id)?.label
      ?? g.artifacts.find((a) => a.id === id)?.label ?? id,
    parentsOf: parents,
    conceptsOfArtifact,
    conceptsOfDocument: conceptsOfDoc,
  })

  // `artifacts` is stored in the LAYOUT's order, not the API's — nothing downstream
  // depends on the order it arrived in, and keeping two orders around is how they
  // eventually disagree.
  const byId = new Map(g.artifacts.map((a) => [a.id, a]))
  const artifacts = order.artifactIds
    .map((id) => byId.get(id))
    .filter((a): a is ReadArtifact => a !== undefined)

  const remarksAbout = new Map<string, string[]>()
  const aboutPairs = new Set(anchored.filter((e) => e.type === 'remarks_on')
    .map((e) => `${e.source} ${e.target}`))
  for (const c of concepts)
    for (const a of artifacts)
      if (aboutPairs.has(`${a.id} ${c.id}`)) push(remarksAbout, c.id, a.id)

  return {
    artifacts, concepts, nodeById, artifactById, conceptDepth,
    subtopicEdges, anchored, docsOfConcept, remarksAbout, conceptsOfDocument: conceptsOfDoc,
    authorsOf, memberOf, writesAt, docsByAuthor,
    order,
  }
}
