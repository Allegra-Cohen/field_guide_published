import type React from 'react'
import { useLayoutEffect, useRef } from 'react'
import { renderMarkdown } from '../markdown'
import { DocumentDetail } from './DocumentDetail'
import { remarkPageHref } from '../remarkNames'
import { ContributorChip } from './ContributorChip'
import type { Author, Model } from '../readModel'
import type { ReadNode } from '../types'

// THE CARD ROW — the bottom half of the reader's right-hand column, and the only place
// a concept, a document, a person or an organization opens.
//
// It holds ONE of them at a time. Clicking a second concept replaces the first and
// remembers it, so `←` walks back; clicking the one already showing puts the row away
// altogether. That is the whole of the rule, and it is enforced in Viewer.tsx, where the
// stack lives — this file renders whatever it is handed and reports the three buttons.
//
// DOCUMENTS OPEN HERE TOO, as of TextPrioritized.tsx — Viewer.tsx's `open()` used to
// send a document to its own reader pane; now every non-artifact type (concept,
// document, person, organization) is this one row, no exceptions. `DocumentDetail` is
// reused as-is (pulled out of Viewer.tsx into its own file for exactly this), not
// rebuilt as a second document view.
//
// It is the third thing to hold these lists. The bottom CAROUSEL (GraphCarousel.tsx)
// showed three side by side and evicted a fourth; the POP-OUT CARDS (CanvasCards.tsx)
// showed any number, floating on the drawing beside whatever was clicked. Both are
// parked. The cards lost because a reader chasing a name across four documents ended up
// managing a pile of windows on the canvas instead of reading; one slot in a fixed place
// is a row you never have to arrange.
//
// So there is NO POSITIONING HERE. No anchors, no collision solving, no measuring — the
// row is a flex child that fills the space the divider above it leaves. Everything
// `cardLayout.ts` existed for went away with the pop-outs.

/** The concepts a document is `about`, as nodes rather than ids, in the order the edges
 *  were read. Ids with no node are dropped rather than rendered as raw uuids: the payload
 *  is an allowlisted projection, so an edge can legitimately outlive the node at its far
 *  end (see `public_graph` in graph/services.py). */
function conceptsOf(model: Model, docId: string): ReadNode[] {
  return (model.conceptsOfDocument.get(docId) ?? [])
    .map((cid) => model.nodeById.get(cid))
    .filter((n): n is ReadNode => n !== undefined)
}

/** The card row. `canGoBack` and the two callbacks are the stack's, not this file's:
 *  it does not know how deep the trail is, only whether to draw the arrow. */
export default function SideCard({
  id, model, canGoBack, onOpen, onBack, onClose, linkLabel, onCite, style,
}: {
  id: string
  model: Model
  canGoBack: boolean
  onOpen: (id: string) => void
  onBack: () => void
  /** Shuts the ROW, not just this card — the stack goes with it. */
  onClose: () => void
  linkLabel: (id: string) => string | null
  onCite: (id: string) => void
  /** The height the divider above has been dragged to, as a `flex` shorthand — the row
   *  is the flex child, so it wears it rather than a wrapper being added to hold it.
   *  Undefined until the first drag, leaving the stylesheet's third of the column. */
  style?: React.CSSProperties
}) {
  const node = model.nodeById.get(id)
  const label = node?.label ?? id
  const isConcept = node?.type === 'concept'
  const isDocument = node?.type === 'document'

  // BACK TO THE TOP WHENEVER THE CARD CHANGES WHAT IT IS SHOWING. The body is one
  // scroll box reused for every concept, document and person, so without this you open
  // the next one already scrolled to wherever you had left the last one — halfway down
  // somebody else's abstract, with no sign that there is anything above.
  // `useLayoutEffect`, not `useEffect`: this has to happen before the new content is
  // painted, or the old scroll position shows for a frame.
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { body.current?.scrollTo({ top: 0 }) }, [id])

  return (
    <section className="viewer-sidecard" style={style}>
      <header className="sidecard-header">
        {/* Hidden, not disabled, at the bottom of the trail: a permanently dead arrow
            reads as something broken. The title shifts left when it goes, which is the
            honest signal that there is nowhere back to. */}
        {canGoBack && (
          <button className="sidecard-back" onClick={onBack} aria-label="Back">←</button>
        )}
        <span className={`type-badge ${node?.type}`}>{node?.type}</span>
        <span className="sidecard-title">{label}</span>
        {isConcept && <span className="muted sidecard-count">
          {(model.docsOfConcept.get(id) ?? []).length}</span>}
        <button className="sidecard-close" onClick={onClose}
          aria-label="Close">×</button>
      </header>
      <div className="sidecard-body" ref={body}>
        {isConcept
          ? <ConceptBody conceptId={id} model={model} onOpen={onOpen}
                          linkLabel={linkLabel} onCite={onCite} />
          : isDocument && node
          ? <DocumentDetail doc={node} authors={model.authorsOf.get(id) ?? []}
                             concepts={conceptsOf(model, id)}
                             onOpen={onOpen} linkLabel={linkLabel} onCite={onCite} />
          : <EntityBody entityId={id} model={model} onOpen={onOpen} />}
      </div>
    </section>
  )
}

// --- what the row holds ----------------------------------------------------
//
// COPIED from the pop-out cards, which copied them from the carousel, and shared with
// neither: both of those files are parked and frozen, and a shared component would mean
// every change here had to be weighed against two panels nobody can see.

// A concept: what it IS, then its `about` documents, listed.
//
// The description is the guide's own statement of what the concept covers, which is
// exactly what a reader needs in order to read the list under it. It's public by
// allowlist (PUBLIC_NODE_ATTRS in graph/types.py), unlike the `semantic_query`,
// `keywords` and `criteria` beside it — and unlike `semantic_query`, it drives no
// search, which is what frees it to quote a source and CITE it.
//
// So it is markdown, through the same markdown.tsx a summary and a remark go through,
// and a citation in it resolves exactly as one in a summary does — against the guide's
// own live nodes (`linkLabel`), degrading to plain anchor text for anything a reader
// can't see. One dialect for the guide's writing wherever it appears.
//
// A concept may not have a description, so it's conditional rather than an empty
// preamble block.
function ConceptBody({ conceptId, model, onOpen, linkLabel, onCite }: {
  conceptId: string; model: Model; onOpen: (id: string) => void
  linkLabel: (id: string) => string | null
  onCite: (id: string) => void
}) {
  const description = (model.nodeById.get(conceptId)?.attributes.description ?? '') as string
  const docIds = model.docsOfConcept.get(conceptId) ?? []
  // THE GUIDE'S OWN ARTICLES FIRST (Allegra, 2026-12-22): the articles about this
  // concept, above its documents. A row opens the article through the same `onOpen`
  // router as everything else (the reader opens it in place; the site's map goes to its
  // page). With none, the card is exactly as before: no labels, just the documents.
  const remarkIds = model.remarksAbout.get(conceptId) ?? []
  return (
    <>
      {/* A div, not a <p>: renderMarkdown returns block elements, and a paragraph
          cannot legally hold them. */}
      {description && (
        <div className="concept-description md-body">
          {renderMarkdown(description, linkLabel, onCite)}
        </div>
      )}
      {remarkIds.length > 0 && (
        <>
          <div className="concept-guide">
          <div className="concept-list-label">In the Guide</div>
          {remarkIds.map((rid) => (
            <RemarkRow key={rid} id={rid} label={model.artifactById.get(rid)?.label ?? rid}
              author={model.artifactById.get(rid)?.author ?? null} onOpen={onOpen} />
          ))}
          </div>
          <div className="concept-list-label">Documents</div>
        </>
      )}
      {docIds.length === 0
        ? <p className="muted sidecard-empty">No documents.</p>
        : docIds.map((did) => (
          <DocRow key={did} doc={model.nodeById.get(did)} docId={did}
            authors={model.authorsOf.get(did) ?? []} onOpen={onOpen} />
        ))}
    </>
  )
}

// A person or an org: the field relations we hold on them. A PERSON gets their
// organizations (a person's membership is worth showing); an ORG doesn't (its members
// change often enough that a stale list would mislead — see VIEWER_DESIGN.md). Both get
// where they WRITE (sources, as outbound links — a source has no surface of its own) and
// their DOCUMENT CREDITS (rows that open in the detail pane).
function EntityBody({ entityId, model, onOpen }: {
  entityId: string; model: Model; onOpen: (id: string) => void
}) {
  const node = model.nodeById.get(entityId)
  const isPerson = node?.type === 'person'
  const orgIds = model.memberOf.get(entityId) ?? []
  const sourceIds = model.writesAt.get(entityId) ?? []
  const docIds = model.docsByAuthor.get(entityId) ?? []
  return (
    <div className="entity-body">
      {isPerson && orgIds.length > 0 && (
        <div className="entity-group">
          <div className="entity-group-label">Organizations</div>
          <div className="entity-chips">
            {orgIds.map((oid) => (
              <span key={oid} className="chip organization">
                <button className="chip-label" onClick={() => onOpen(oid)}>
                  {model.nodeById.get(oid)?.label ?? oid}
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
      {sourceIds.length > 0 && (
        <div className="entity-group">
          <div className="entity-group-label">Writes at</div>
          <div className="entity-sources">
            {sourceIds.map((sid) => {
              const s = model.nodeById.get(sid)
              const href = (s?.attributes.url ?? s?.attributes.homepage) as string | undefined
              return href
                ? <a key={sid} className="entity-source" href={String(href)}
                    target="_blank" rel="noreferrer">{s?.label ?? sid}</a>
                : <span key={sid} className="entity-source">{s?.label ?? sid}</span>
            })}
          </div>
        </div>
      )}
      <div className="entity-group">
        <div className="entity-group-label">Document credits</div>
        {docIds.length === 0
          ? <p className="muted sidecard-empty">No documents.</p>
          : docIds.map((did) => (
            <DocRow key={did} doc={model.nodeById.get(did)} docId={did}
              authors={model.authorsOf.get(did) ?? []} onOpen={onOpen} />
          ))}
      </div>
    </div>
  )
}

// One of the Guide's own articles in a concept card (Allegra, 2026-12-22): a row like a
// document's, its title and the author's jade contributor chip. The row opens the
// article's own page in a NEW TAB, so the reader keeps their place; where there is no
// page (an unnamed article, the curator's own viewer) it opens in place through
// `onOpen`. The chip is its own link (to the Contributors page) and keeps its click.
// No date: the graph only knows when the article was last EDITED, which isn't the date
// a reader would expect.
function RemarkRow({ id, label, author, onOpen }: {
  id: string; label: string; author: string | null; onOpen: (id: string) => void
}) {
  const go = () => {
    const href = remarkPageHref(id)
    if (href) window.open(href, '_blank', 'noopener')
    else onOpen(id)
  }
  return (
    <div className="doc-row remark-row" role="link" tabIndex={0}
      onClick={go} onKeyDown={(e) => { if (e.key === 'Enter') go() }}>
      <div className="doc-row-title">{label}</div>
      {author && (
        <div className="doc-row-authors" onClick={(e) => e.stopPropagation()}>
          <ContributorChip handle={author} className="curator-byline" />
        </div>
      )}
    </div>
  )
}

// One row: title, a muted publication · date line, and the document's authors as
// buttons. The row opens the document (a readable → the reader above); an author button
// opens that person (a browsing list → this row, replacing what's in it). Both go
// through the `open` router, so the row doesn't decide the surface; stopPropagation
// keeps the author click off the row.
function DocRow({ doc, docId, authors, onOpen }: {
  doc: ReadNode | undefined
  docId: string
  authors: Author[]
  onOpen: (id: string) => void
}) {
  const a = doc?.attributes ?? {}
  const meta = [a.publication, a.published_date].filter(Boolean).join(' · ')
  return (
    <div className="doc-row" role="button" tabIndex={0}
      onClick={() => onOpen(docId)}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(docId) }}>
      <div className="doc-row-title">{doc?.label ?? docId}</div>
      {meta && <div className="muted doc-row-meta">{meta}</div>}
      {authors.length > 0 && (
        <div className="doc-row-authors">
          {authors.map((au) => (
            <span key={au.id} className={`chip ${au.kind}`}>
              <button className="chip-label"
                onClick={(e) => { e.stopPropagation(); onOpen(au.id) }}>
                {au.label}
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
