// WHAT GOES IN WHICH BOX — the data TextPrioritized.tsx draws, kept out of the
// component itself for the same reason canvasLayout.ts is separate from the canvas it
// feeds: this is a question about the graph, not about drawing.
//
// Unlike the polygon/quilt drawings, there is deliberately NO SERVER GEOMETRY MODULE
// here (no textDiagram.py to match polygons.py/quilts.py). The shape is plain nested
// boxes — CSS grid can lay that out on its own, so there is no pixel math for a server
// to hand down. This is a real break from precedent, worth reconsidering if the shape
// ever needs to be more than "squares inside squares."

import type { Author, Model } from './readModel'
import type { ReadArtifact } from './types'

/** One concept's box: its own label, the remark's documents that are `about` it (as
 *  circle dots), the people/orgs who wrote those documents (as square dots), and any
 *  concept nested inside it because it's `subtopic_of` THIS concept. */
export interface ConceptBox {
  id: string
  label: string
  docs: string[]
  agents: Author[]
  children: ConceptBox[]
}

export interface TextDiagram {
  /** Top-level boxes: this remark's SUBJECT concepts only (see `buildTextDiagram`)
   *  that aren't `subtopic_of` any OTHER concept the remark also touches. Usually one
   *  (the remark's own parent concept), but nothing here assumes that — a remark with
   *  two unrelated concepts gets two boxes side by side. */
  roots: ConceptBox[]
  /** Documents that aren't `about` any concept the remark touches — attached to the
   *  remark (as a subject or a link) with nothing to nest them in. Drawn loose, not
   *  dropped. */
  looseDocs: string[]
  /** Subject people/orgs neither captured as an author inside a box above nor already
   *  counted in looseDocs' authors — e.g. a person named as a subject in their own
   *  right, not via any document. Also drawn loose. */
  looseAgents: Author[]
}

function authorOf(model: Model, id: string): Author | undefined {
  const n = model.nodeById.get(id)
  if (n && (n.type === 'person' || n.type === 'organization'))
    return { id: n.id, label: n.label, kind: n.type }
  return undefined
}

export function buildTextDiagram(artifact: ReadArtifact, model: Model): TextDiagram {
  // CONCEPTS: subjects (remarks_on) ONLY — a box is what the curator formally tagged
  // the remark as being about, full stop. Reverted 2026-10-20 from a brief subjects
  // UNION links experiment: letting any inline `[text](node:id)` mention grow the box
  // set made the diagram's size track the prose rather than the curation, and it grew
  // past what fits on a laptop screen in one glance — defeating the point of a diagram
  // you can take in at a look. An inline concept link stays clickable (it opens the
  // SideCard via `renderMarkdown`'s `onCite`, in Viewer.tsx — a completely separate
  // path from this file) without drawing a box.
  // DOCUMENTS still come from subjects UNION links: a remark mentions plenty of
  // documents it never formally subjects, and those are meant to show up as dots, not
  // as their own boxes — PEOPLE/ORGS stay subjects-only for the same reason as always
  // (a remark linking a person's name inline is a different thing than remarking on
  // their work).
  const conceptIds = new Set(
    artifact.subjects
      .filter((s) => s.type === 'concept').map((s) => s.id))
  const docIds = new Set(
    [...artifact.subjects, ...artifact.links]
      .filter((s) => s.type === 'document').map((s) => s.id))
  const subjectAgentIds = new Set(
    artifact.subjects.filter((s) => s.type === 'person' || s.type === 'organization')
      .map((s) => s.id))

  // child concept id -> its in-set parent (subtopic_of, restricted to concepts THIS
  // remark touches). First parent wins if a concept has more than one in-set
  // parent — a poly-hierarchy collapsed to a tree, same simplification the old
  // node-graph's `conceptDepth` made for the same reason (canvasOrder.ts).
  const parentOf = new Map<string, string>()
  for (const e of model.subtopicEdges) {
    if (conceptIds.has(e.source) && conceptIds.has(e.target) && !parentOf.has(e.source))
      parentOf.set(e.source, e.target)
  }

  const usedDocs = new Set<string>()
  const usedAgents = new Set<string>()

  function buildBox(id: string): ConceptBox {
    const docs = (model.docsOfConcept.get(id) ?? []).filter((d) => docIds.has(d))
    const agentMap = new Map<string, Author>()
    for (const d of docs) {
      usedDocs.add(d)
      // GATED ON subjectAgentIds — the comment above already said this, but the code
      // didn't actually do it: every author of every included document was becoming a
      // dot, subject or not, which is exactly the "you added people and orgs" bug.
      // Fixed: a person/org only gets a dot if THEY are also a subject of this remark.
      for (const a of model.authorsOf.get(d) ?? [])
        if (subjectAgentIds.has(a.id)) agentMap.set(a.id, a)
    }
    for (const a of agentMap.keys()) usedAgents.add(a)
    const children = [...conceptIds]
      .filter((cid) => parentOf.get(cid) === id)
      .map(buildBox)
    return {
      id,
      label: model.nodeById.get(id)?.label ?? id,
      docs,
      agents: [...agentMap.values()],
      children,
    }
  }

  const roots = [...conceptIds]
    .filter((id) => !parentOf.has(id))
    .map(buildBox)

  const looseDocs = [...docIds].filter((d) => !usedDocs.has(d))
  for (const d of looseDocs)
    for (const a of model.authorsOf.get(d) ?? [])
      if (subjectAgentIds.has(a.id)) usedAgents.add(a.id)

  const looseAgents = [...subjectAgentIds]
    .filter((id) => !usedAgents.has(id))
    .map((id) => authorOf(model, id))
    .filter((a): a is Author => a !== undefined)

  return { roots, looseDocs, looseAgents }
}
