// @vitest-environment jsdom
//
// WHERE THE SIDECARD OPENS WHEN THERE IS NO MARGIN TO OPEN IT IN.
//
// At full width a remark is prose with a margin beside it, and the card lives there.
// Below 1024px that margin is hidden — along with the diagram in it — and the card is
// rendered in the prose instead, directly under the paragraph whose link opened it, the
// way a footnote expands in place.
//
// BOTH COPIES ARE ALWAYS IN THE DOM; CSS picks one (`.tp-card-inline`, styles.css).
// That is the same shape MarginNote uses, and it is why these tests can assert the
// inline card's POSITION without a viewport: jsdom applies no media queries, so what is
// under test here is the anchoring, not the hiding. The hiding is one media query and
// has to be looked at in a browser — see the note at the bottom of this file.
//
// This is NOT blog-specific. The reading layout is the same component at the same
// breakpoint in both deployments, so this file runs the real profile rather than
// mocking one, and its sibling `viewerBlogProfile.test.tsx` covers what actually
// differs between the two.

import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { installFakeServer } from './testHarness'
import type { ReadGraph } from './types'
import Viewer from './components/Viewer'

class NoopObserver { observe() {} unobserve() {} disconnect() {} }
;(globalThis as any).ResizeObserver ??= NoopObserver
;(globalThis as any).DOMMatrixReadOnly ??= class { m22 = 1 }

// A remark whose body is FOUR blocks, with a node link in the third. The count and the
// position both matter: the whole question is whether the card lands under the block the
// link was in rather than at the top, the bottom, or inside the paragraph.
const GRAPH: ReadGraph = {
  nodes: [
    { id: 'c-lit', type: 'concept', label: 'Literacy',
      attributes: { description: 'What the curator thinks literacy is.' } },
  ],
  artifacts: [
    {
      id: 'a-1',
      label: 'A Remark With Four Blocks',
      body: [
        'First paragraph, with nothing in it.',
        '',
        'Second paragraph, also plain.',
        '',
        'Third paragraph, which mentions [literacy](node:c-lit) by name.',
        '',
        'Fourth paragraph, after the link.',
      ].join('\n'),
      author: 'Allegra',
      subjects: [{ id: 'c-lit', type: 'concept', label: 'Literacy' }],
      links: [],
      updated_at: '2026-09-16',
    } as any,
  ],
  edges: [],
}

const inlineCard = () =>
  document.querySelector('.tp-card-inline') as HTMLElement | null

/** The rendered blocks of the remark's body, in order. */
const blocks = () =>
  Array.from((document.querySelector('.md-body') as HTMLElement).children)

async function openRemark() {
  render(<Viewer />)
  fireEvent.click(await screen.findByText('A Remark With Four Blocks'))
}

describe('the SideCard, inline in the prose', () => {
  beforeEach(() => { installFakeServer({ readGraph: GRAPH }) })

  it('is absent until something is opened', async () => {
    await openRemark()
    expect(inlineCard()).toBeNull()
  })

  it('opens directly under the paragraph the link was in', async () => {
    await openRemark()
    fireEvent.click(screen.getByText('literacy'))

    const card = inlineCard()
    expect(card).not.toBeNull()

    // The assertion that matters: the card's own position among the body's children.
    // `renderMarkdown` returns one node per block and the card is spliced between two of
    // them, so "under the third paragraph" is literally "the element after it".
    const kids = blocks()
    const third = kids.find((el) => el.textContent?.startsWith('Third paragraph'))!
    expect(third.nextElementSibling).toBe(card)

    // And it really is the card, not an empty wrapper.
    expect(within(card!).getAllByText('Literacy').length).toBeGreaterThan(0)
  })

  it('offers no way back, only out', async () => {
    await openRemark()
    fireEvent.click(screen.getByText('literacy'))

    // `canGoBack={false}`: a trail is a laptop affordance. Inline there is one card and
    // the only way out is out, so a Back control would be a button to nowhere.
    expect(within(inlineCard()!).queryByLabelText('Back')).toBeNull()
  })

  it('leaves the prose exactly as it was when closed', async () => {
    await openRemark()
    const before = blocks().length

    fireEvent.click(screen.getByText('literacy'))
    expect(blocks().length).toBe(before + 1)

    fireEvent.click(within(inlineCard()!).getByLabelText(/close/i))
    expect(inlineCard()).toBeNull()
    expect(blocks().length).toBe(before)
  })
})

// NOT COVERED HERE, and deliberately: that the margin copy is hidden below 1024px and
// this one above it. jsdom evaluates no media queries, so a test asserting either would
// be asserting its own fixture. Both are one rule in styles.css and both have to be seen
// in a browser at a narrow width — along with the two things this file cannot judge at
// all: whether the card reads as an inserted object rather than a seam in the text, and
// whether 70vh is the right cap before its own body starts scrolling.
