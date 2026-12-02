// @vitest-environment jsdom
//
// The SAME `Viewer.tsx`, built with the blog's profile. There is no second viewer to
// test — there is one component reading `profile`, and this file pins that the blog's
// values actually change what it does (TWO_VIEWERS.md; PUBLISHING_PLAN.md §0).
//
// Its sibling `viewer.test.tsx` runs the real (guide) profile and must keep passing
// unchanged, because the guide's values ARE today's behaviour. If one of those breaks,
// the threading is wrong, not the test.
//
// Scope note: all SIX profile fields are asserted here — `graphSource` since Chunk B,
// `remarkListHref` since 2026-09-16.
//
// And this is not a substitute for looking: jsdom will happily call the jade button
// passing while its fill, padding and baseline are wrong. See the browser check in
// PUBLISHING_PLAN.md §8.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { installFakeServer, type FakeServer } from './testHarness'
import type { ReadGraph } from './types'

// The whole point of the file. Hoisted above the imports below it by vitest, so
// `Viewer.tsx`'s `import { profile } from '../profile'` resolves to this — the same
// substitution `vite.viewer.config.ts` will make with `resolve.alias`, by a different
// mechanism. Values kept in sync with `profile.blog.ts` by hand; they are six lines.
vi.mock('./profile', () => ({
  profile: {
    title: 'Field Guide to Thinking For Ourselves',
    curatorHref: null,
    remarkListHref: '/field-guide',
    graphSource: 'static',
    fullText: false,
  },
}))

// Imported after the mock declaration for readability; vitest hoists the mock anyway.
import Viewer from './components/Viewer'

class NoopObserver { observe() {} unobserve() {} disconnect() {} }
;(globalThis as any).ResizeObserver ??= NoopObserver
;(globalThis as any).DOMMatrixReadOnly ??= class { m22 = 1 }

// One concept and two documents about it: one with a canonical URL, one with only an
// open-access PDF — the fallback the button has to make.
const GRAPH: ReadGraph = {
  nodes: [
    { id: 'c-lit', type: 'concept', label: 'Literacy', attributes: {} },
    { id: 'd-cited', type: 'document', label: 'Cited Paper',
      attributes: { canonical_url: 'https://example.org/cited',
        oa_pdf_url: 'https://example.org/cited.pdf',
        summaries: [{ text: 'What the curator thinks this paper is for.', author: 'Allegra', added: '2026-01-01' }],
        abstract: 'What the authors say this paper is about.' } },
    { id: 'd-pdf', type: 'document', label: 'PDF Only',
      attributes: { oa_pdf_url: 'https://example.org/only.pdf' } },
  ],
  artifacts: [],
  edges: [
    { id: 'e-a1', source: 'd-cited', target: 'c-lit', type: 'about', attributes: {} },
    { id: 'e-a2', source: 'd-pdf', target: 'c-lit', type: 'about', attributes: {} },
  ],
}

// SideCard is now the ONE place anything but a remark opens — concept, document, person
// and organization alike. There is no longer a separate reader pane: `.viewer-detail-reader`
// was removed with the text-prioritized rebuild, and these tests looked for it until
// 2026-09-16, failing on a null container rather than on anything they meant to assert.
// A document opens INTO this same card, through DocumentDetail.
const panel = () => document.querySelector('.viewer-sidecard') as HTMLElement

/** Render the viewer with the Literacy concept open, by LINK (`?open=c-lit`), and wait
 *  for its card — which is also what waits for the graph to arrive.
 *
 *  These tests used to get there through the header search, which was switched off on
 *  2026-12-01. None of them is about how the concept was reached: they are about which
 *  requests a blog build makes, its header, and the document panel. `?open=` takes any
 *  node id, so it reaches a concept this artifact-less fixture never draws.
 */
async function renderWithLiteracy() {
  window.history.replaceState(null, '', '/?open=c-lit')
  render(<Viewer />)
  await waitFor(() => expect(panel()).toBeTruthy())
}

/** Open a document into the detail pane, the way a reader gets there. */
async function openDoc(label: string) {
  await renderWithLiteracy()
  fireEvent.click(within(panel()).getByText(label))
}

describe('the viewer built with the blog profile', () => {
  let server: FakeServer

  beforeEach(() => {
    server = installFakeServer({ readGraph: GRAPH })
  })
  afterEach(() => { window.history.replaceState(null, '', '/') })

  // The disclosure decision, and the only one of the five fields that gates CODE
  // rather than presentation: a public site must not re-fetch and re-display a
  // publisher's text to every visitor. Asserted on the REQUESTS, not on the screen —
  // "no full text rendered" would also pass if the fetch fired and merely failed.
  it('never asks the read surface for a document\'s full text', async () => {
    await openDoc('Cited Paper')

    // `findAll`, not `find`: an open document names itself TWICE inside the card — once
    // in the card header (`.sidecard-title`, the card's own identity) and once in the
    // document's <h2>. Both are correct, so the query has to admit both; this assertion
    // only needs "the document opened at all" before it goes on to check the requests.
    expect(await within(panel()).findAllByText('Cited Paper')).not.toHaveLength(0)
    expect(server.requests.map((r) => r.path).filter((p) => p.includes('readable')))
      .toEqual([])
    // None of the fetch's three transient states can appear either.
    expect(screen.queryByText('Fetching readable text…')).toBeNull()
    expect(document.querySelector('.readable')).toBeNull()
  })

  // `graphSource: 'static'`. The published viewer has no server to ask — it reads the
  // file `export_guide.py` wrote beside it. Asserted on the REQUEST, because a viewer
  // that renders the graph is not evidence of where the graph came from.
  it('reads the graph from the file beside it, never from the API', async () => {
    await renderWithLiteracy()

    const paths = server.requests.map((r) => r.path)
    expect(paths).toContain('/read-graph.json')
    expect(paths).not.toContain('/read/graph')
  })

  // In lieu of the fetch, one unmistakable way out to the document itself. An <a>,
  // so it can be middle-clicked and copied.
  it('ends the document panel in the jade Open full text button', async () => {
    await openDoc('Cited Paper')

    const button = await within(panel()).findByText(/Open full text/)
    expect(button.tagName).toBe('A')
    expect(button.getAttribute('href')).toBe('https://example.org/cited')
    expect(button.getAttribute('target')).toBe('_blank')
    // A PROMOTION of `Open original ↗`, not an addition to it: the quiet links line is
    // gone, so there is exactly one way out of the panel and it is this.
    expect(panel().querySelector('.doc-detail-links')).toBeNull()
    expect(within(panel()).queryByText(/Open original/)).toBeNull()
    expect(within(panel()).queryByText(/Free PDF/)).toBeNull()
    // It is the last thing in the panel — the way out sits after the reading, not
    // above it.
    const summary = within(panel()).getByText(/What the curator thinks/)
    expect(summary.compareDocumentPosition(button))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  // Canonical URL is the human-readable one, but plenty of documents have only the
  // open-access PDF, and a panel with no way out at all would be the worst case.
  it('falls back to the open-access PDF when there is no canonical URL', async () => {
    await openDoc('PDF Only')

    const button = await within(panel()).findByText(/Open full text/)
    expect(button.getAttribute('href')).toBe('https://example.org/only.pdf')
  })

  // The header, per PUBLISHING_PLAN.md §2b as amended 2026-09-16. Its guide-side mirror
  // — title `Field Guide`, toggle present, no eye — is in `viewer.test.tsx`, and the
  // pair is the point: one component, two headers, no fork.
  //
  // WHAT CHANGED, TWICE. The blog header first read as the guide's title with an eye
  // beside it; then (2026-09-16 morning) the eye alone, no words. It is now EMPTY on the
  // left — the eye is gone and `profile.homeLink` with it. The eye was 51px, the header
  // sizes to its tallest child, so it was pushing the reading column 51px down every
  // remark to carry a door the reader already had: "← Back to the Guide" at the top of
  // the remark, and the blog's own nav on the page around it.
  //
  // The guide-side mirror — title `Field Guide`, toggle present — is in `viewer.test.tsx`,
  // and the pair is the point: one component, two headers, no fork.
  //
  // AND NOW NO HEADER AT ALL (2026-12-01): search was the last thing in it, and search
  // is switched off. An empty bar would still cost the reading column its height.
  it('wears no header on the blog: no title, no search, no curator toggle', async () => {
    await renderWithLiteracy()

    expect(document.querySelector('.topbar')).toBeNull()
    expect(screen.queryByText('Field Guide to Thinking For Ourselves')).toBeNull()
    expect(screen.queryByLabelText('Search')).toBeNull()

    // The disclosure half: the curator app is not the public reader's, and its URL
    // must not ship in the bundle at all.
    expect(document.querySelector('.view-toggle')).toBeNull()
    expect(screen.queryByText('Viewer')).toBeNull()
  })

  // THE BLOG FETCHES ONLY WHAT IT DRAWS. Both parked drawings resolve to files
  // `export_guide.py` has never written, so before 2026-09-16 every visitor made two
  // requests that 404'd and the failure was printed at the top of whatever remark they
  // opened. Asserted as a whitelist rather than "no polygons": the rule is about what a
  // blog build is ALLOWED to ask for, so a future drawing added to the guide fails here
  // rather than shipping a third dead fetch.
  it('asks for the graph file and nothing else', async () => {
    await renderWithLiteracy()

    expect(server.requests.map((r) => r.path)).toEqual(['/read-graph.json'])
  })
})
