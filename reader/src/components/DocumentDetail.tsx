import { useState, useEffect } from 'react'
import { profile } from '../profile'
import { readReadable } from '../api'
import { renderMarkdown } from '../markdown'
import { ContributorChip } from './ContributorChip'
import type { Author } from '../readModel'
import type { Readable, ReadNode } from '../types'

// Pulled out of Viewer.tsx so SideCard.tsx can render it too — a document now opens
// IN the card (see the note at the top of SideCard.tsx), not in a pane only Viewer.tsx
// could reach. Nothing about the component changed in the move.

// A document, read: its metadata, its authors (each opens in a card), a link to
// the original, the curator's summary, the abstract, and — where `profile.fullText`,
// fetched on demand from the read surface — its full text. Three voices in one column,
// in that order: ours, the paper's own précis, then the paper. We store no full text,
// so this is re-fetched per open; a failure (paywall, block,
// link-rot) falls back to the abstract and the original link. The fetched text is
// UNSTYLED extraction, so it wears a disclaimer pointing at the real document.
//
// The PUBLISHED build has `fullText: false` and ends at the jade `Open full text ↗`
// button instead — re-fetching a publisher's text for every visitor to a public site
// is a different act from fetching it privately for oneself (profile.ts, TWO_VIEWERS.md).
//
// The curator's SUMMARY is markdown, rendered by the same markdown.tsx a remark's prose
// goes through — same dialect, same tokens, footnotes and citations included. It has to
// be: it's the guide's own writing in the guide's own voice, and a summary that couldn't
// hold a list or an emphasis while the remark beside it could would be one voice with
// two grammars. `linkLabel` is how a link inside it resolves — see its definition.
//
// The SAME two routers ArtifactDetail has, for the same reason: an author chip goes
// through `onOpen` (the reader is leaving for the person named), a CITATION goes through
// `onCite` into the column beside this one (mid-sentence, they've asked what a claim
// rests on, not to leave the page).
export function DocumentDetail({ doc, authors, concepts, onOpen, linkLabel, onCite }: {
  doc: ReadNode; authors: Author[]
  /** The concepts this document is `about` — what the guide has filed it under. Passed
   *  in rather than looked up here, because this component is handed its data and holds
   *  no `Model`; SideCard reads `model.conceptsOfDocument`. Empty is ordinary: a
   *  document reached through an author may not be labelled yet. */
  concepts: ReadNode[]
  onOpen: (id: string) => void
  linkLabel: (id: string) => string | null
  onCite: (id: string) => void
}) {
  const [readable, setReadable] = useState<Readable | null>(null)
  const [loading, setLoading] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // The guard lives INSIDE the effect, not around the hook: hooks can't be called
  // conditionally, and the state above is cheap and stays inert when nothing sets it.
  useEffect(() => {
    if (!profile.fullText) return
    setReadable(null); setFetchError(null); setLoading(true)
    let cancelled = false
    readReadable(doc.id)
      .then((r) => { if (!cancelled) setReadable(r) })
      .catch((e) => { if (!cancelled) setFetchError(String(e)) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [doc.id])

  const a = doc.attributes
  const url = a.canonical_url as string | undefined
  const oaPdf = a.oa_pdf_url as string | undefined
  // Where there's no fetch, the panel needs ONE unmistakable way out to the document
  // itself — and only one: the `.doc-detail-links` line is suppressed in that build, so
  // this button is not an addition to `Open original ↗` but a promotion of it.
  // Canonical URL is the human-readable one; the OA PDF stands in when a document has
  // only that.
  const fullTextUrl = url ?? oaPdf
  const meta = [a.publication, a.published_date].filter(Boolean).join(' · ')
  // A LIST since 2026-12-01, one per author, oldest first. The reader projection
  // (/api/read/graph, read-graph.json) gives each a byline handle: `author`.
  const summaries = ((a.summaries ?? []) as { text: string; author: string | null }[])
    .filter((s) => s.text?.trim())
  const abstract = (a.abstract ?? '') as string

  return (
    <div className="document-detail">
      <h2>{doc.label}</h2>
      {authors.length > 0 && (
        <p className="doc-detail-byline">
          {authors.map((au) => (
            <span key={au.id} className={`chip ${au.kind}`}>
              <button className="chip-label" onClick={() => onOpen(au.id)}>
                {au.label}
              </button>
            </span>
          ))}
        </p>
      )}
      {meta && <p className="muted doc-detail-meta">{meta}</p>}
      {/* The quiet way out, where the fetched text is about to render below and the
          links are a footnote to it. Where it ISN'T — the published build — these are
          PROMOTED into the single jade button at the foot of the panel rather than
          sitting beside it: two ways out to the same URL, one styled as a footnote and
          one as the panel's conclusion, reads as an oversight. */}
      {profile.fullText && (url || oaPdf) && (
        <p className="doc-detail-links">
          {url && <a href={url} target="_blank" rel="noreferrer">Open original ↗</a>}
          {oaPdf && <>{url ? ' · ' : ''}
            <a href={oaPdf} target="_blank" rel="noreferrer">Free PDF ↗</a></>}
        </p>
      )}
      {/* The curator's summary sits ABOVE the abstract and above the fetched text —
          the guide's own reading of the document comes first, then the document's own
          words. It's marked with a jade chip rather than the abstract's plain
          .field-label precisely because the two are different voices, and a reader has
          to be able to tell whose they're in without reading far enough to work it out. */}
      {/* One box per summary, each with its author's chip top left — the same box
          and chip as before, now carrying the real byline instead of a hardcoded
          "Allegra" (Allegra, 2026-12-01). A NAME, not a role. */}
      {summaries.map((s, i) => (
        <section key={i} className="doc-detail-summary">
          <ContributorChip handle={s.author} className="curator-summary" />
          <div className="md-body">{renderMarkdown(s.text, linkLabel, onCite)}</div>
        </section>
      ))}
      {abstract && (
        <section className="doc-detail-abstract">
          <h3 className="field-label">Abstract</h3>
          <p>{abstract}</p>
        </section>
      )}

      {profile.fullText ? (
        <>
          {loading && <p className="muted">Fetching readable text…</p>}
          {fetchError && <p className="error">Couldn’t load: {fetchError}</p>}
          {readable && !readable.ok && (
            <p className="muted">
              {abstract
                ? 'Full text unavailable — read the abstract above, or open the original.'
                : readable.reason}
            </p>
          )}
          {readable?.ok && (
            <article className="readable">
              <p className="readable-disclaimer muted">
                We fetch text when we can but we don’t bother with formatting — visit the URL
                for the real document!
              </p>
              {readable.title && <h3>{readable.title}</h3>}
              {readable.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </article>
          )}
        </>
      ) : fullTextUrl && (
        // An <a>, not a <button>: it navigates, so it has to be middle-clickable and
        // copyable. Which is also why .fulltext-button restates the jade `button` block
        // rather than inheriting it — an anchor can't pick up an element selector.
        <a className="fulltext-button" href={fullTextUrl} target="_blank" rel="noreferrer">
          Open full text ↗
        </a>
      )}
      {/* WHAT IT IS FILED UNDER, last. The card could say who wrote a document and where
          it appeared but not what the guide reads it as, which is the one thing here that
          is the guide's own judgment — and the `about` edges were already on the canvas,
          just not in words.

          AT THE FOOT, exactly where a remark's own concepts sit (ArtifactDetail), and
          wearing the same `chip subject concept`: it is the same statement in the same
          place, this text on these concepts. No "On:" lead-in — the chips are the guide's
          colour for a concept and say what they are by being it.

          Each opens that concept in this row, replacing the document: the ordinary
          card-stack move, `←` walks back. */}
      {concepts.length > 0 && (
        <p className="subjects doc-detail-subjects">
          {concepts.map((c) => (
            <span key={c.id} className="chip subject concept">
              <button className="chip-label" onClick={() => onOpen(c.id)}>
                {c.label}
              </button>
            </span>
          ))}
        </p>
      )}
    </div>
  )
}
