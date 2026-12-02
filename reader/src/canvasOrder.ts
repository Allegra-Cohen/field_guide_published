// WHERE THINGS SIT on the reader's canvas — the ordering pass, kept out of Viewer.tsx
// because it's the one piece of that canvas that can be checked without a browser.
//
// The problem it solves: position on the canvas used to carry NO information. Artifacts
// sat in whatever order the API returned them and concepts in whatever order they came
// within their depth block, so two remarks about completely unrelated corners of the
// field landed side by side as often as not, and their anchor edges crossed the whole
// canvas to get where they were going. A reader couldn't see that two remarks were about
// separate things, because nothing about the layout said so.
//
// Two moves fix that, and they're different moves:
//
//   ORDER    — related things become ADJACENT. A barycenter pass: a concept sorts near
//              the artifacts that point at it, an artifact sorts near the concepts it
//              points at. This is the standard layered-graph heuristic; it reduces edge
//              crossings well without pretending to minimize them.
//   GAPS     — unrelated things become VISIBLY APART. Ordering alone can't do this: two
//              remarks sharing nothing still end up touching if nothing separates them.
//              So a blank cell is left wherever the BRANCH changes (the skip itself lives
//              in buildScene, which owns the geometry; this module just says which branch
//              each node is in).
//
// WHY BRANCHES AND NOT CONNECTED COMPONENTS. The first version of this split the graph
// into connected components, unioning the `subtopic_of` edges in so that a gap could
// never be driven between a parent and its subtopic. That killed the feature outright: a
// hierarchy is connected BY CONSTRUCTION, so one chain of subtopics welds the whole
// ontology into a single component, every artifact attaches to it, and no gap ever fires.
// The real guide showed exactly that — one cluster, zero gaps.
//
// The safeguard was also guarding an impossible case. A gap only ever separates nodes
// WITHIN ONE ROW, and a row is one depth of the hierarchy; `computeDepth` measures the
// LONGEST path from a root, so a child is always strictly deeper than every one of its
// parents. A parent and its subtopic can never share a row, so no gap could have come
// between them anyway.
//
// So a cluster here is a BRANCH: the subtree of the root concept a node hangs under. That
// is the natural reading of "these are separate parts of the field", it's what the walk
// below already computes, and it separates top-level branches at every depth.
//
// THE ORDER IS COMPUTED FROM THE FIELD ALONE — every artifact and every concept, never
// from what the reader currently has open. That is load-bearing, not incidental: if
// opening an artifact re-sorted the tiers, the whole canvas would shuffle under the
// reader's cursor at the moment they clicked. Opening a remark adds a document tier and
// changes nothing else's position.

export interface OrderInput {
  artifactIds: string[]                        // in whatever order the API gave them
  conceptIds: string[]
  documentIds: string[]
  labelOf: (id: string) => string              // only ever a deterministic tiebreak
  parentsOf: Map<string, string[]>             // concept → its parent concepts
  conceptsOfArtifact: Map<string, string[]>    // artifact → concepts it anchors to
  conceptsOfDocument: Map<string, string[]>    // document → concepts it is `about`
}

export interface CanvasOrder {
  artifactIds: string[]              // tier 1, in the order it should be laid out
  conceptRank: Map<string, number>   // sort key for a concept WITHIN its depth block
  docRank: Map<string, number>       // sort key for a document in the tier-3 block
  branch: Map<string, number>        // artifact|concept → branch; a change means a gap
}

// --- laying a tier out ------------------------------------------------------

/** One node's place in a tier: `index` is its position in the WRAP (nodes only), and
 *  `gaps` is how many branch-gaps precede it within its own row. Keeping the two apart
 *  is the whole point — see layTier. */
export interface Slot { id: string; index: number; gaps: number }

// Where each node in an already-ordered tier goes, and how much gap sits in front of it.
// Grid arithmetic (columns, rows, pixels) belongs to buildScene; this is the part with a
// rule in it, which is why it lives here where it can be tested.
//
// A GAP IS HORIZONTAL SPACE, NOT A SLOT IN THE WRAP. The first version skipped a wrap
// index to leave the blank cell, which meant the gap took a node's place in the row: a
// tier that fitted across the canvas suddenly needed one more cell than there was room
// for, and its LAST node wrapped onto a continuation row. That reads as a lie — a
// continuation row sits exactly where the next depth of the hierarchy sits, so a concept
// pushed onto one looks like a subtopic of the row above it. (A real guide showed exactly
// that: five depth-1 concepts, five columns of canvas, and Human-AI Interaction wrapped
// under Literacy & Reading as though it were beneath it.)
//
// So `index` counts nodes and nothing else, and the gap widens the row instead. The
// canvas scrolls sideways, which it is already built to do — better a slightly wider row
// than a node in a row that misstates the ontology.
//
// A gap at column 0 is dropped: nothing precedes it in that row, so it would only indent
// the row rather than separate anything.
export function layTier(
  ids: string[], cols: number, branchOf: (id: string) => number,
): Slot[] {
  const out: Slot[] = []
  let gaps = 0            // gap-widths so far in the CURRENT row
  let row = 0
  let prev: number | null = null
  ids.forEach((id, index) => {
    const r = Math.floor(index / cols)
    if (r !== row) { row = r; gaps = 0 }     // every row starts flush left again
    const b = branchOf(id)
    if (prev !== null && b !== prev && index % cols !== 0) gaps++
    out.push({ id, index, gaps })
    prev = b
  })
  return out
}

// --- barycenters ------------------------------------------------------------

// The mean position of a node's neighbours — the number a barycenter sort orders on.
// A node with NO neighbours returns Infinity rather than 0, so it sorts to the end of
// its cluster instead of to the front: a concept nothing remarks on has no claim on the
// prime left-hand slot, and returning 0 would have given it one.
function barycenter(neighbours: string[] | undefined, pos: Map<string, number>): number {
  if (!neighbours || neighbours.length === 0) return Infinity
  let sum = 0
  let n = 0
  for (const id of neighbours) {
    const p = pos.get(id)
    if (p !== undefined) { sum += p; n++ }
  }
  return n === 0 ? Infinity : sum / n
}

/** Barycenter, then label. The label tiebreak is what makes the result deterministic
 *  rather than merely plausible — without it two nodes pulled equally hard would order
 *  on Map iteration and the canvas would differ between reloads. */
function byBarycenter(bary: (id: string) => number, labelOf: (id: string) => string) {
  return (a: string, b: string) => {
    const ba = bary(a)
    const bb = bary(b)
    if (ba !== bb) return ba - bb
    return labelOf(a).localeCompare(labelOf(b))
  }
}

// --- the pass ---------------------------------------------------------------

export function buildOrder(input: OrderInput): CanvasOrder {
  const { labelOf, parentsOf } = input

  // Which artifacts point at a concept — the reverse of conceptsOfArtifact, and the
  // signal the concept sweep sorts on.
  const artifactsOfConcept = new Map<string, string[]>()
  for (const [artifactId, conceptIds] of input.conceptsOfArtifact)
    for (const c of conceptIds) {
      const a = artifactsOfConcept.get(c)
      if (a) a.push(artifactId)
      else artifactsOfConcept.set(c, [artifactId])
    }

  // SWEEP ONE, downward: concepts ordered against the artifacts' incoming order. The
  // API's own order is the seed — barycenter needs *a* starting position, and this is
  // the conventional one.
  const seed = new Map(input.artifactIds.map((id, i) => [id, i]))
  const conceptBary = (id: string) => barycenter(artifactsOfConcept.get(id), seed)

  // Children of each concept, for the walk below.
  const childrenOf = new Map<string, string[]>()
  const conceptSet = new Set(input.conceptIds)
  for (const [child, parents] of parentsOf)
    for (const p of parents) {
      if (!conceptSet.has(p)) continue
      const c = childrenOf.get(p)
      if (c) c.push(child)
      else childrenOf.set(p, [child])
    }

  // The concept order is a HIERARCHY WALK, not a flat barycenter sort, and that's the
  // one place this pass deliberately gives up crossings for readability. A flat sort
  // would scatter a parent's subtopics across their depth row wherever their artifacts
  // pulled them, which reads as an ontology that isn't the one we have. So barycenter
  // only ever orders SIBLINGS against each other (and orders the roots); the walk keeps
  // each subtree contiguous, which is also what lines a depth row up under the one above.
  //
  // The walk also ASSIGNS THE BRANCHES: every concept it reaches from a given root is in
  // that root's branch, which is what the gaps are drawn between. A poly-parented concept
  // belongs to whichever branch reaches it first — an arbitrary choice, but an unavoidable
  // one: a concept under two roots still has to sit in exactly one place on the canvas,
  // and there is no honest way to put it in both.
  const conceptRank = new Map<string, number>()
  const branch = new Map<string, number>()
  const visited = new Set<string>()
  let seq = 0
  const walk = (id: string, root: number) => {
    if (visited.has(id)) return
    visited.add(id)
    conceptRank.set(id, seq++)
    branch.set(id, root)
    const kids = (childrenOf.get(id) ?? [])
      .slice()
      .sort(byBarycenter(conceptBary, labelOf))
    for (const k of kids) walk(k, root)
  }

  const roots = input.conceptIds
    .filter((id) => (parentsOf.get(id) ?? []).filter((p) => conceptSet.has(p)).length === 0)
    .sort(byBarycenter(conceptBary, labelOf))
  let nextBranch = 0
  for (const r of roots) walk(r, nextBranch++)

  // Anything the walk never reached is in a `subtopic_of` CYCLE (the graph permits one —
  // see computeDepth's visiting guard). It still has to be placed, so it goes after the
  // walk, each ring becoming its own branch rather than being dropped on the floor.
  for (const id of input.conceptIds
    .filter((id) => !visited.has(id))
    .sort(byBarycenter(conceptBary, labelOf))) walk(id, nextBranch++)

  // An artifact joins the branch MOST of its concepts are in. Its anchors can straddle
  // two branches — a remark is entitled to be about two parts of the field — and when
  // they do, the minority edges cross the gap. That's the honest picture: the gap says
  // these branches are separate, and the edge says this remark spans them anyway.
  //
  // An artifact anchored to NO concept has no branch to join, so it goes to a trailing
  // one of its own, after every real branch.
  const artifactBranch = (id: string): number => {
    const counts = new Map<number, number>()
    for (const c of input.conceptsOfArtifact.get(id) ?? []) {
      const b = branch.get(c)
      if (b !== undefined) counts.set(b, (counts.get(b) ?? 0) + 1)
    }
    let best = nextBranch                          // the trailing branch
    let bestN = 0
    // Sorted by branch id first, so a tie in count resolves to the leftmost branch
    // rather than to Map insertion order.
    for (const [b, n] of [...counts].sort((x, y) => x[0] - y[0]))
      if (n > bestN) { best = b; bestN = n }
    return best
  }
  for (const id of input.artifactIds) branch.set(id, artifactBranch(id))

  // SWEEP TWO, upward: artifacts re-ordered against the concept positions just fixed.
  // This is the sweep that does the visible work — a remark migrates to sit above the
  // part of the ontology it's actually about. Branch first, so a remark can't be pulled
  // out of its branch by a barycenter that happens to land elsewhere.
  const artifactBary = (id: string) =>
    barycenter(input.conceptsOfArtifact.get(id), conceptRank)
  const inBranchOrder = byBarycenter(artifactBary, labelOf)
  const artifactIds = input.artifactIds
    .slice()
    .sort((a, b) => (branch.get(a) as number) - (branch.get(b) as number)
      || inBranchOrder(a, b))

  // Documents (tier 3) sort under the concepts they're `about`. They get no branch term:
  // the tier only ever holds ONE artifact's documents, so a gap would have nothing to
  // separate them from.
  const docBary = (id: string) => barycenter(input.conceptsOfDocument.get(id), conceptRank)
  const docRank = new Map<string, number>()
  input.documentIds
    .slice()
    .sort((a, b) => {
      const ba = docBary(a)
      const bb = docBary(b)
      if (ba !== bb) return ba - bb
      return labelOf(a).localeCompare(labelOf(b))
    })
    .forEach((id, i) => docRank.set(id, i))

  return { artifactIds, conceptRank, docRank, branch }
}
