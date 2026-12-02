// @vitest-environment jsdom
// Summaries are a list since 2026-12-01: one jade box per summary, each with its
// author's chip top left (Allegra's spec: same look as before, real byline).
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'

vi.mock('./api', () => ({ readReadable: () => new Promise(() => {}) }))
import { DocumentDetail } from './components/DocumentDetail'

afterEach(cleanup)

const doc = (summaries: unknown[]) => ({
  id: 'd1', type: 'document', label: 'A Paper',
  attributes: { summaries, abstract: 'Upstream words.' },
}) as never

const show = (summaries: unknown[]) => render(
  <DocumentDetail doc={doc(summaries)} authors={[]} concepts={[]}
                  onOpen={() => {}} linkLabel={() => null} onCite={() => {}} />).container

describe('document summaries', () => {
  it('renders one box per summary, each with its author chip first', () => {
    const c = show([
      { text: 'First take.', author: 'Allegra', added: '2026-01-01' },
      { text: 'Second take.', author: 'ann', added: '2026-12-01' },
    ])
    const boxes = [...c.querySelectorAll('.doc-detail-summary')]
    expect(boxes).toHaveLength(2)
    expect(boxes.map((b) => b.firstElementChild!.textContent)).toEqual(['Allegra', 'ann'])
    expect(boxes.map((b) => b.firstElementChild!.className)).toEqual(
      ['chip curator-summary', 'chip curator-summary'])
    expect(boxes[1].textContent).toContain('Second take.')
  })

  it('renders no box when there are no summaries, or only empty ones', () => {
    expect(show([]).querySelector('.doc-detail-summary')).toBeNull()
    expect(show([{ text: '  ', author: 'ann', added: '2026-12-01' }])
      .querySelector('.doc-detail-summary')).toBeNull()
  })
})
