// The reader canvas's ordering pass. This is the part of that canvas that CAN be
// checked without a browser — it's a permutation and a cluster assignment, both pure
// functions of the graph. (Whether the result reads better is a different question, and
// only a real browser answers it; jsdom lays nothing out and draws no edges at all.)
//
// What's pinned here is what the pass is FOR:
//
//   1. an artifact migrates to sit near the concepts it anchors to (the barycenter);
//   2. separate top-level BRANCHES land in different clusters, which is what earns them
//      a gap — including when the whole ontology is one connected graph, which is the
//      case that broke the first version of this (see the header of canvasOrder.ts);
//   3. the hierarchy stays contiguous — a parent's subtopics are not scattered across
//      their depth row by whichever artifact happened to pull at them;
//   4. a branch with no artifact on it sorts away from the branch that has one;
//   5. nothing depends on the order the API returned things in, and nothing depends on
//      what the reader has open — the same graph orders the same way every time.

import { describe, it, expect } from 'vitest'
import { buildOrder, layTier, type OrderInput } from './canvasOrder'

// Two disjoint halves of a field, deliberately interleaved in the input arrays so that
// any test passing on API order alone would be lying:
//
//   LEFT   concept `lit` with subtopics `close` and `skim`; artifacts A-lit, A-close
//   RIGHT  concept `net` with subtopic `proto`;             artifact  A-net
//
// Nothing connects the two halves, which is exactly the case the gaps exist for.
const LABELS: Record<string, string> = {
  lit: 'Literacy', close: 'Close Reading', skim: 'Skimming',
  net: 'Networks', proto: 'Protocols',
  'a-lit': 'On literacy', 'a-close': 'On close reading', 'a-net': 'On networks',
  'd-read': 'A reading paper', 'd-net': 'A networks paper',
}

const INPUT: OrderInput = {
  // Interleaved on purpose: the right-hand artifact sits in the MIDDLE of the array.
  artifactIds: ['a-close', 'a-net', 'a-lit'],
  conceptIds: ['skim', 'net', 'lit', 'proto', 'close'],
  documentIds: ['d-net', 'd-read'],
  labelOf: (id) => LABELS[id] ?? id,
  parentsOf: new Map([['close', ['lit']], ['skim', ['lit']], ['proto', ['net']]]),
  conceptsOfArtifact: new Map([
    ['a-lit', ['lit']],
    ['a-close', ['close']],
    ['a-net', ['net']],
  ]),
  conceptsOfDocument: new Map([['d-read', ['close']], ['d-net', ['net']]]),
}

const branchOf = (o: ReturnType<typeof buildOrder>, id: string) => o.branch.get(id)

describe('the canvas ordering pass', () => {
  it('puts the two top-level branches of the field in different clusters', () => {
    const o = buildOrder(INPUT)

    // A whole subtree is one branch…
    const left = branchOf(o, 'lit')
    expect(branchOf(o, 'close')).toBe(left)
    expect(branchOf(o, 'skim')).toBe(left)
    expect(branchOf(o, 'a-lit')).toBe(left)
    expect(branchOf(o, 'a-close')).toBe(left)

    // …the other subtree is another…
    const right = branchOf(o, 'net')
    expect(branchOf(o, 'proto')).toBe(right)
    expect(branchOf(o, 'a-net')).toBe(right)

    // …and they are not the same one. This difference is what buildScene turns into a
    // blank cell between the two groups.
    expect(left).not.toBe(right)
  })

  // THE REGRESSION THAT PROMPTED THE REWRITE. The first version clustered by connected
  // component with `subtopic_of` unioned in, so a single shared subtopic welded the whole
  // ontology into one component and no gap could ever fire. A real ontology is connected
  // by construction, so that wasn't an edge case — it was every guide.
  //
  // Here `bridge` is a subtopic of BOTH roots, which is exactly the shape that used to
  // collapse everything. The two roots must still be different branches.
  it('still separates branches when a shared subtopic connects the whole graph', () => {
    const o = buildOrder({
      ...INPUT,
      conceptIds: [...INPUT.conceptIds, 'bridge'],
      parentsOf: new Map([...INPUT.parentsOf, ['bridge', ['lit', 'net']]]),
    })
    expect(branchOf(o, 'lit')).not.toBe(branchOf(o, 'net'))
    // The shared child can only sit in one place, so it joins whichever branch the walk
    // reached first — arbitrary, but a concept can't be drawn in two columns at once.
    expect([branchOf(o, 'lit'), branchOf(o, 'net')]).toContain(branchOf(o, 'bridge'))
  })

  // Gaps only ever separate nodes within ONE row, and a row is one depth; computeDepth
  // measures the LONGEST path, so a child is always strictly deeper than every parent.
  // A parent and its subtopic therefore never share a row — which is why the old
  // safeguard that collapsed everything was guarding a case that can't arise.
  it('gives a parent and its subtopic different hierarchy ranks', () => {
    const o = buildOrder(INPUT)
    expect(o.conceptRank.get('close')).not.toBe(o.conceptRank.get('lit'))
    expect(o.conceptRank.get('proto')).not.toBe(o.conceptRank.get('net'))
  })

  // The other half of the complaint that prompted this: a branch nothing remarks on
  // shouldn't sit flush against the branch the one artifact is about.
  it('sorts a branch with no artifact after the branch that has one', () => {
    const o = buildOrder({
      ...INPUT,
      // Only the literacy half is remarked on now; the networks half is untouched.
      artifactIds: ['a-lit'],
      conceptsOfArtifact: new Map([['a-lit', ['lit']]]),
    })
    expect(o.conceptRank.get('lit') as number).toBeLessThan(o.conceptRank.get('net') as number)
    expect(branchOf(o, 'lit')).not.toBe(branchOf(o, 'net'))
  })

  it('groups artifacts with the half of the field they are about', () => {
    const o = buildOrder(INPUT)
    const at = (id: string) => o.artifactIds.indexOf(id)

    // The two literacy remarks are adjacent, and the networks one is not between them —
    // which it WAS in the input array. That's the whole point of the pass.
    expect(Math.abs(at('a-lit') - at('a-close'))).toBe(1)
    const lo = Math.min(at('a-lit'), at('a-close'))
    const hi = Math.max(at('a-lit'), at('a-close'))
    expect(at('a-net') < lo || at('a-net') > hi).toBe(true)
  })

  // A flat barycenter sort would let an artifact pull one subtopic away from its
  // siblings. The walk is what stops that, and this is the assertion that would catch
  // someone "simplifying" it back to a flat sort.
  it('keeps a parent\'s subtopics contiguous in rank', () => {
    const o = buildOrder(INPUT)
    const rank = (id: string) => o.conceptRank.get(id) as number

    // Literacy is followed immediately by its two subtopics, in some order, with
    // nothing from the other half of the field wedged between them.
    const kids = [rank('close'), rank('skim')].sort((a, b) => a - b)
    expect(kids[0]).toBe(rank('lit') + 1)
    expect(kids[1]).toBe(rank('lit') + 2)
    // Networks' subtopic likewise.
    expect(rank('proto')).toBe(rank('net') + 1)
  })

  it('orders documents under the concepts they are about', () => {
    const o = buildOrder(INPUT)
    // `d-read` is about a LEFT concept and `d-net` about a RIGHT one, so they order the
    // same way the concepts do — the reading paper first, since its half sorts first.
    const readsFirst = (o.conceptRank.get('close') as number) < (o.conceptRank.get('net') as number)
    expect((o.docRank.get('d-read') as number) < (o.docRank.get('d-net') as number))
      .toBe(readsFirst)
  })

  // The order must not depend on the order things arrived in — otherwise the canvas
  // reshuffles between reloads for no reason the reader can see.
  it('is stable under a reshuffled input', () => {
    const shuffled: OrderInput = {
      ...INPUT,
      artifactIds: ['a-net', 'a-lit', 'a-close'],
      conceptIds: ['proto', 'close', 'net', 'skim', 'lit'],
      documentIds: ['d-read', 'd-net'],
    }
    const a = buildOrder(INPUT)
    const b = buildOrder(shuffled)

    expect(b.artifactIds).toEqual(a.artifactIds)
    for (const id of INPUT.conceptIds)
      expect(b.conceptRank.get(id)).toBe(a.conceptRank.get(id))
    for (const id of INPUT.documentIds)
      expect(b.docRank.get(id)).toBe(a.docRank.get(id))
  })

  // A concept nothing points at has no claim on the prime left-hand slot. Returning 0
  // for "no neighbours" (rather than Infinity) would have given it one.
  it('sorts an unreferenced concept after its referenced siblings', () => {
    const o = buildOrder(INPUT)
    // `close` is remarked on by a-close; `skim` by nothing. Both are children of `lit`.
    expect(o.conceptRank.get('close') as number).toBeLessThan(o.conceptRank.get('skim') as number)
  })

  // Degenerate shapes that must not throw: nothing at all, and a subtopic_of CYCLE
  // (the graph permits one — computeDepth in Viewer.tsx carries the same guard).
  it('survives an empty graph and a hierarchy cycle', () => {
    const empty = buildOrder({
      artifactIds: [], conceptIds: [], documentIds: [], labelOf: (id) => id,
      parentsOf: new Map(), conceptsOfArtifact: new Map(), conceptsOfDocument: new Map(),
    })
    expect(empty.artifactIds).toEqual([])

    const cyclic = buildOrder({
      ...INPUT,
      conceptIds: ['x', 'y'],
      parentsOf: new Map([['x', ['y']], ['y', ['x']]]),
      conceptsOfArtifact: new Map(),
      conceptsOfDocument: new Map(),
      artifactIds: [],
      documentIds: [],
    })
    // Both are placed exactly once despite having no root to walk from.
    expect([...cyclic.conceptRank.keys()].sort()).toEqual(['x', 'y'])
    expect(new Set(cyclic.conceptRank.values()).size).toBe(2)
  })
})

// The tier layout: which wrap slot each node gets, and how much gap precedes it.
//
// The rule under test is that A GAP IS SPACE, NOT A SLOT. The first version skipped a
// wrap index to leave its blank cell, so the gap took a node's place in the row — a tier
// that fitted across the canvas needed one cell more than there was room for and its last
// node wrapped onto a continuation row, which sits exactly where the NEXT DEPTH of the
// hierarchy sits. The real guide showed it: five depth-1 concepts, five columns, and
// Human-AI Interaction wrapped under Literacy & Reading as though it were beneath it.
describe('laying a tier out', () => {
  // Exactly the shape that broke: five nodes, five columns, a branch change in the
  // middle. Everything must stay on row 0.
  const FIVE = ['a', 'b', 'c', 'd', 'e']
  const branch = (id: string) => (id === 'd' || id === 'e' ? 1 : 0)

  it('never pushes a node onto a second row to make room for a gap', () => {
    const slots = layTier(FIVE, 5, branch)

    // Every node is still in row 0 — index < cols for all of them.
    expect(slots.map((s) => s.index)).toEqual([0, 1, 2, 3, 4])
    // …and the gap is carried as space in front of 'd', not as a skipped index.
    expect(slots.map((s) => s.gaps)).toEqual([0, 0, 0, 1, 1])
  })

  it('drops a gap that would fall at the start of a row', () => {
    // cols=3, so 'd' (the branch change) lands at column 0 of row 1. Nothing precedes it
    // there, so a gap would only indent the row.
    const slots = layTier(FIVE, 3, branch)
    expect(slots.map((s) => s.index)).toEqual([0, 1, 2, 3, 4])
    expect(slots.map((s) => s.gaps)).toEqual([0, 0, 0, 0, 0])
  })

  it('starts each row flush left rather than inheriting the row above\'s gaps', () => {
    // Branches change at 'b' (row 0) and again at 'e' (row 1, column 1).
    const ids = ['a', 'b', 'c', 'd', 'e', 'f']
    const b = (id: string) => ({ a: 0, b: 1, c: 1, d: 1, e: 2, f: 2 }[id] as number)
    const slots = layTier(ids, 3, b)

    // Row 0: a | gap | b c   → row 1: d, then a gap before e.
    expect(slots.map((s) => s.gaps)).toEqual([0, 1, 1, 0, 1, 1])
  })

  it('accumulates a gap per branch change within one row', () => {
    const slots = layTier(['a', 'b', 'c'], 5, (id) => ({ a: 0, b: 1, c: 2 }[id] as number))
    expect(slots.map((s) => s.gaps)).toEqual([0, 1, 2])
  })

  it('handles an empty tier', () => {
    expect(layTier([], 4, () => 0)).toEqual([])
  })
})
