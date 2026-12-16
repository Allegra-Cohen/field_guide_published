import {
  Fragment, useCallback, useEffect, useMemo, useRef, useState,
} from 'react'
// By NAME, never `{ api }`: the object literal can't be tree-shaken, so importing it
// would put every curator endpoint's path — `/admin/*` included — in the published
// bundle. See PUBLIC_SURFACE_AUDIT.md §5; these two are the reader's whole surface.
import { readGraph } from '../api'
import { profile } from '../profile'
import { buildModel, type Model } from '../readModel'
import { buildTextDiagram } from '../textDiagram'
import { renderMarkdown } from '../markdown'
import SideCard from './SideCard'
import TextPrioritized from './TextPrioritized'
import RemarkList from './RemarkList'
import { GuideLogo } from './GuideLogo'
import { ContributorChip } from './ContributorChip'
import { DrivableDrawing } from './DrivableDrawing'
import { Subscribe } from './Subscribe'
import { useReadTracking } from '../readTracking'
import gumdropUrl from '../assets/gumdrop_red.png'
import type { ReadArtifact, ReadGraph } from '../types'
// Name -> remark id, for readable `?open=` links. Hand-written, and the one place a
// remark's public name is decided; `export_guide.py` copies this same file to the blog
// so the two sides cannot drift. See the `?open=` effect below for why it is a compiled
// import rather than a field in the published payload.
import remarkSlugs from '../remarkSlugs.json'

const REMARK_SLUGS: Record<string, string> = remarkSlugs

/** id -> name. Built once. Only one name can be the canonical one for a remark; if a
 *  remark has two (an old name kept alive beside a new one), the LAST entry wins, which
 *  is the same rule the blog's list uses when it builds its links. */
const REMARK_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(REMARK_SLUGS).map(([name, id]) => [id, name]))

/** The remark named by the PATH, for the published build's per-remark folders:
 *  `/field-guide/read/the-neurorights/` → `the-neurorights`.
 *
 *  Those folders exist so that a shared link has its own `<meta>` tags — a crawler reads
 *  the HTML it is handed and never runs the JavaScript that would resolve `?open=`, so a
 *  preview can only vary per FILE. See writeups/LINK_PREVIEWS.md.
 *
 *  `BASE_URL` is where the viewer is mounted (`/field-guide/read/` published, `/` in dev),
 *  so stripping it is what makes this work in both without knowing the site's shape. */
function remarkNameFromPath(): string | null {
  const base = import.meta.env.BASE_URL
  const path = window.location.pathname
  if (!path.startsWith(base)) return null
  const rest = path.slice(base.length).replace(/^\/+|\/+$/g, '')
  // One segment only. Anything deeper is not a remark folder, and `index.html` is the
  // viewer's own entry rather than a name.
  return rest && !rest.includes('/') && rest !== 'index.html' ? rest : null
}

// The READER'S view of the guide — the other side of the line drawn in
// VIEWER_DESIGN.md. It reads one endpoint, `/api/read/graph` (the whole public
// projection), and shows a deliberately LEAN default that the reader expands into.
//
// TEXT-PRIORITIZED, as of this pass. The canvas used to be a drawing every remark
// shared (first GraphCanvas.tsx's node graph, then PolygonCanvas.tsx's nested outlines,
// then QuiltCanvas.tsx's quilt patterns) with the remark's own prose in a narrow pane
// beside it. Now a remark's TEXT is the main thing on screen — TextPrioritized.tsx
// draws a small thin-line diagram of just THAT remark's concepts/documents/people in
// the margin beside it, not a picture of the whole guide. The earlier whole-guide
// drawings' own fetch and layout (GraphCanvas/PolygonCanvas/QuiltCanvas/GraphCarousel/
// CanvasCards, and the `canvasLayout.ts`/`cardLayout.ts` they used) have moved to
// development/viz_lab/ui/ — superseded, kept there for history, not wired into this
// file at all.
//
// Nothing open → RemarkList.tsx, a plain list of remarks (styled after the blog's own
// post list). A remark open → TextPrioritized's reading layout: the remark's prose,
// its diagram, and SideCard.tsx fixed in the margin beside it.
//
// ONE PLACE ANYTHING BUT A REMARK OPENS: SideCard.tsx. A concept, a document, a person
// or an org — all four — used to split across a detail pane (documents) and a card row
// (the other three); now `open()` sends all four to the same card, and a document
// opening there reuses DocumentDetail.tsx rather than needing its own pane. The
// "cited document beside the prose" side panel this replaced is gone with it — a
// citation now opens the same way any other cross-link does.

// --- the viewer ------------------------------------------------------------

export default function Viewer() {
  const [graph, setGraph] = useState<ReadGraph | null>(null)
  const [error, setError] = useState<string | null>(null)
  // The remark being read, as a HISTORY stack (top = current) — so a trail (a remark →
  // a link to another remark inside it → …) can be walked with Back. ARTIFACTS ONLY,
  // now: a document used to share this stack too (the old detail pane showed both); it
  // opens in SideCard's `cardStack` below instead, same as every other non-remark type.
  const [detail, setDetail] = useState<string[]>([])
  // SideCard's history, oldest first, LAST = showing: concepts, documents, people AND
  // orgs — every type but a remark itself. Empty means the card is not rendered at all,
  // which is why closing it is `[]` rather than a flag beside it.
  const [cardStack, setCardStack] = useState<string[]>([])
  // The prose block the open card was reached from, or null. Used ONLY below 1024px,
  // where the margin the card normally sits in is hidden and the card is rendered
  // inline under that block instead — see `open` and ArtifactDetail. A single number
  // rather than a field on `cardStack` because the inline version shows one card and
  // has no trail; see the note in `open`.
  const [inlineAnchor, setInlineAnchor] = useState<number | null>(null)

  useEffect(() => {
    readGraph().then(setGraph).catch((e) => setError(String(e)))
  }, [])

  const model = useMemo(() => (graph ? buildModel(graph) : null), [graph])

  const artifactIds = useMemo(
    () => new Set(graph?.artifacts.map((a) => a.id) ?? []), [graph])

  // The header search's flat index: every remark and every reachable node (the four
  // kinds a reader can open — concepts, documents, people, orgs). Built once per graph
  // so typing is a lookup, not a re-scan. Sources are left out — they have no surface
  // of their own, so a hit would have nowhere to go through `open`.
  const searchIndex = useMemo<SearchItem[]>(() => {
    if (!graph) return []
    const items: SearchItem[] = graph.artifacts.map(
      (a) => ({ id: a.id, type: 'artifact', label: a.label }))
    for (const n of graph.nodes)
      if (n.type === 'concept' || n.type === 'document'
        || n.type === 'person' || n.type === 'organization')
        items.push({ id: n.id, type: n.type, label: n.label })
    return items
  }, [graph])

  const detailCurrent = detail[detail.length - 1] ?? null

  // Which artifact the canvas's document tier belongs to: the topmost ARTIFACT in the
  // detail stack, deliberately not `detailCurrent`. Following a citation pushes the
  // document onto the stack, and keying the tier off the current entry would yank it
  // off the canvas at exactly the moment the reader is reading one of its documents.
  // Back and the empty-canvas click still clear the stack, and the tier with it.
  const tierArtifactId = useMemo(() => {
    for (let i = detail.length - 1; i >= 0; i--)
      if (artifactIds.has(detail[i])) return detail[i]
    return null
  }, [detail, artifactIds])

  // What that artifact's documents ARE: everything it cites, plus any document it
  // remarks on. Its CONCEPT subjects are not here — they already stand in tier 2, and a
  // second copy would draw the same concept twice on one canvas. Filtered to nodes the
  // read graph actually returned, so a citation that outlived its document's visibility
  // drops out rather than placing an empty box.
  //
  // NOTHING READS THIS TODAY. It is GraphCanvas's document tier, and GraphCanvas is
  // parked (see the note at the top of it). Kept, with `tierArtifactId` above it,
  // because reviving that canvas otherwise means deriving both again from scratch —
  // and this is the half with the rules in it. Delete both if the graph never returns.
  const tierDocIds = useMemo(() => {
    const art = graph?.artifacts.find((a) => a.id === tierArtifactId)
    if (!art || !model) return []
    const ids: string[] = []
    const seen = new Set<string>()
    for (const { id } of [...art.links, ...art.subjects]) {
      if (seen.has(id) || model.nodeById.get(id)?.type !== 'document') continue
      seen.add(id)
      ids.push(id)
    }
    return ids
  }, [graph, model, tierArtifactId])

  // Push a remark onto the reading trail, deduping a no-op re-open of the top so Back
  // never appears to stall on the first press.
  const openDetail = useCallback((id: string) =>
    setDetail((prev) => (prev[prev.length - 1] === id ? prev : [...prev, id])), [])
  const back = useCallback(() =>
    setDetail((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev)), [])
  // Clear the reading trail entirely — back to RemarkList. Wired to the header's own
  // title (see the topbar below): with the canvas gone there's no empty background left
  // to click, and a reader mid-remark needs SOME way back to the front door that isn't
  // pressing Back all the way down a long trail. The CARD GOES WITH IT: it was
  // centered in the margin beside the remark that's now gone, and staying open (now
  // floating) after that remark itself has closed reads as left behind, not preserved.
  const goHome = useCallback(() => { setDetail([]); setCardStack([]) }, [])

  // The card row's three moves. Opening the thing ALREADY SHOWING closes the row and
  // drops the trail with it — the second click on a shape is the reader putting it away,
  // and keeping a history they can no longer see would make `←` reopen a row they just
  // shut. Opening anything else pushes, so `←` walks back through the trail: a concept,
  // one of its authors, another paper of theirs.
  //
  // Only the TOP is compared, not the whole stack: a concept met twice on the way down a
  // trail is two stops on it, and collapsing them would make `←` skip.
  const openCard = useCallback((id: string) => setCardStack((prev) => (
    prev[prev.length - 1] === id ? [] : [...prev, id]
  )), [])
  const backCard = useCallback(() =>
    setCardStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev)), [])
  // Clears the anchor with the stack. Not strictly required — nothing reads the anchor
  // while no card is open — but leaving a stale block index behind means the NEXT card
  // opened from somewhere without a `from` (the diagram, a subject chip) would appear
  // under whatever paragraph the last one happened to come from.
  const closeCards = useCallback(() => {
    setCardStack([])
    setInlineAnchor(null)
  }, [])

  // The router every cross-link goes through, so a link doesn't have to know which
  // surface its target belongs to. Artifacts (remarks) are the reading trail; a
  // concept, a document, a person or an org — every other type — is SideCard, all four
  // the same way. A source has no surface of its own (it's rendered inline as a link
  // where it appears).
  //
  // ALSO WHAT `onCite` IS NOW. A citation inside the guide's own prose used to open a
  // document in its own column beside the text it was cited from, on the theory that
  // mid-sentence the reader hadn't asked to leave. That column is gone with the old
  // detail pane it sat beside — SideCard is the one place a document opens now, so a
  // citation opens the same way any other cross-link does. Every `onCite` prop below is
  // wired to this same function.
  //
  // It takes an id and nothing else. It used to take the spot on the canvas the click
  // came from, because a pop-out card had to be placed beside it; the card has one place
  // it can be, so where the click happened is no longer anybody's business.
  const open = useCallback((id: string, _paragraph?: number, from?: number) => {
    if (artifactIds.has(id)) { openDetail(id); return }
    const type = model?.nodeById.get(id)?.type
    if (type === 'document' || type === 'concept' || type === 'person'
      || type === 'organization') {
      // WHERE THE CARD GOES ON A NARROW SCREEN. `from` is the prose block the link was
      // in (markdown.tsx), and it is set only for links in a remark's body — a tap on
      // the diagram, on a subject chip, or on a link inside the card itself arrives
      // without one. Those keep whatever anchor is already set, so the card simply
      // replaces the one showing rather than leaping somewhere else on the page.
      //
      // `cardStack` is deliberately NOT involved. The trail is a laptop affordance;
      // inline there is one card, no back button, and so nothing here needs to know how
      // the reader got to it — which is what keeps this to one number.
      if (from !== undefined) setInlineAnchor(from)
      openCard(id)
    }
  }, [artifactIds, model, openDetail, openCard])

  // `?open=<id>` — a URL that lands on something specific instead of the front door,
  // so a blog post announcing a remark can link straight to it (PUBLISHING_PLAN.md §7).
  // It routes through `open`, so any node a reader can reach works: a remark opens the
  // reading trail, anything else opens in SideCard.
  //
  // Fires ONCE, on the first graph to arrive — hence the ref rather than a dependency
  // list. Without it, a re-render would re-open a panel the reader had just closed, and
  // `openCard` would make a concept flicker shut and open again.
  //
  // An id the graph doesn't contain is IGNORED, silently and deliberately: the ids are
  // UUIDs, so a link goes stale if the artifact is unpublished or the database is ever
  // rebuilt (§7). A stale link degrades to the guide's front door — never an error
  // message, never a blank pane, both of which would blame the reader for a link we
  // published. `open` already ignores unknown ids by construction (it looks the type up
  // and matches nothing), so this needs no check of its own.
  //
  // IT ALSO TAKES A NAME. `?open=the-neurorights` works as well as the uuid, resolved
  // through `remarkSlugs.json` — a hand-written map of name to id that ships compiled
  // into this bundle. A uuid in a link that gets published, pasted into a message and
  // clicked by a stranger reads like something you shouldn't click; a name says what it
  // opens. The uuid form still works and always will, so nothing already published dies.
  //
  // WHY THE MAP IS A FILE HERE RATHER THAN A FIELD IN THE PAYLOAD. `export_guide.py`
  // deliberately makes exactly one alteration to what it publishes (see `strip_payload`),
  // so that `read-graph.json` stays the endpoint's own answer and the republish diff has
  // something honest to compare against. A slug injected into every remark on the way out
  // would be a second alteration and a field no endpoint ever returned. Compiling the map
  // into the bundle instead also means no second network request, which is what
  // `viewerBlogProfile.test.tsx` pins: the blog asks for the graph file and nothing else.
  //
  // An unknown name falls through UNCHANGED and is then treated as an id — which no graph
  // holds, so it lands on the front door. That is the same degradation a stale uuid gets,
  // and deliberately so: a renamed remark is link rot of exactly the kind described above.
  //
  // The param stays in the URL. It costs nothing and keeps the address bar the thing
  // the reader can copy and send on.
  //
  // There used to be a second effect here scrolling the CANVAS to the deep-linked
  // shape. TextPrioritized's diagram is small and never overflows the margin the way
  // the old whole-guide drawing did, so there is nothing left to scroll to — the page's
  // own scroll (to wherever `open` landed) is the whole of it now.
  const deepLinked = useRef(false)
  const [deepLinkSettled, setDeepLinkSettled] = useState(false)
  useEffect(() => {
    if (!graph || deepLinked.current) return
    deepLinked.current = true
    // TWO WAYS IN, one canonical. `?open=` is the original and still works, so nothing
    // already published dies; the path form is what per-remark folders are addressed by
    // and the only one that can carry its own preview tags.
    const param = new URLSearchParams(window.location.search).get('open')
    const key = param ?? remarkNameFromPath()
    if (key) {
      const id = REMARK_SLUGS[key] ?? key
      open(id)

      // CANONICALISE, so the reader always copies the shareable address. Arriving by
      // `?open=` rewrites the bar to the folder form before anything is read. Without
      // this there really would be two URLs for one remark, and the one people happened
      // to paste would be the one with no preview.
      //
      // `replaceState`, not a redirect: nothing reloads and no history entry appears, so
      // Back still goes where the reader came from.
      //
      // Guarded on `graphSource`, because the folders are written by export_guide.py and
      // exist ONLY in the published build. In the guide's own viewer this would rewrite
      // to an address that 404s the moment anyone refreshed. The flag is statically
      // false there, so Rollup drops the branch entirely.
      const name = REMARK_NAMES[id]
      if (param && name && profile.graphSource === 'static') {
        window.history.replaceState(
          null, '', import.meta.env.BASE_URL + name + '/')
      }
    }
    // Says "the `?open=` question has been asked and answered", which is what the
    // effect below waits for. Both state updates land in the same render, so by the
    // time this is true a good link has already opened its remark.
    setDeepLinkSettled(true)
  }, [graph, open])

  // ON THE BLOG, THE VIEWER NEVER SHOWS ITS OWN REMARK LIST.
  //
  // `RemarkList` is what this renders with nothing open — the guide's front door. On
  // the blog that is a SECOND list of the same remarks, competing with the page that is
  // meant to be the reader's way in: /field-guide, which carries Allegra's notes about
  // each remark and is what every link on the site points at. A reader who reaches the
  // viewer's list has found a door nobody meant to leave open. It stays in the guide's
  // own deployment, where it is the only list there is and the curator's way around.
  //
  // `remarkListHref` is exactly the right condition: it is set precisely when a list
  // exists elsewhere and is authoritative. Where it is null there is nowhere to go and
  // RemarkList is correct.
  //
  // THREE WAYS TO END UP WITH NOTHING OPEN, and this covers all of them: a name that
  // doesn't resolve (a typo, or a remark unpublished since the link was written), no
  // `?open=` at all (someone shared the bare viewer URL), and clearing the reading
  // trail from inside.
  //
  // `replace`, not `assign`: the viewer should not become a step in the reader's back
  // history, or Back from the list would bounce them straight forward again.
  useEffect(() => {
    if (!graph || !deepLinkSettled || !profile.remarkListHref) return
    if (detailCurrent) return
    window.location.replace(profile.remarkListHref)
  }, [graph, deepLinkSettled, detailCurrent])

  // How a link inside the guide's prose resolves — ONE resolver for all of it: a
  // document's summary, a concept's description, a remark's body.
  //
  // It used to be three questions because a link could only be a citation, and a
  // remark carried its own `citations` list to check against. Now a link can point at
  // anything, and the honest scope is the same for every surface: the READ GRAPH. If
  // the reader can see the thing, the link works; if not, it doesn't. A remark asking
  // "is this one of mine" was never the right question anyway — prose cross-referencing
  // the guide is the guide cross-referencing itself.
  //
  // Returning null is what makes a link degrade to its plain anchor text rather than
  // going nowhere (markdown.tsx), and it covers every way a link goes bad at once: an
  // id the graph doesn't hold (a rebuilt database — the same link-rot `?open=` is
  // written to tolerate), a mangled id, and a target the reader may not see, which is
  // exactly what an unpublished remark is.
  const linkLabel = useCallback((id: string) => {
    const n = model?.nodeById.get(id)
    if (n) return n.label
    return model?.artifactById.get(id)?.label ?? null
  }, [model])

  const artifact = graph?.artifacts.find((a) => a.id === detailCurrent) ?? null
  // Reading depth for the open remark (readTracking.ts). By its public NAME, so the
  // dashboard reads `read/the-cognitives/time-03m`; a remark with no name in
  // remarkSlugs.json is not tracked. Sends nothing unless count.js loaded, which only
  // viewer/index.html does — so never in the curator, on localhost, or under DNT/GPC.
  const proseRef = useRef<HTMLElement | null>(null)
  useReadTracking(artifact ? REMARK_NAMES[artifact.id] ?? null : null, proseRef)
  // What SideCard is showing: the top of its stack. Null when the stack is empty, which
  // is also when the card isn't rendered at all.
  const cardId = cardStack[cardStack.length - 1] ?? null

  // This remark's own diagram — its concepts, documents and people, nested and grouped
  // by textDiagram.ts. Null with no remark open, same as `artifact`.
  const diagram = useMemo(
    () => (artifact && model) ? buildTextDiagram(artifact, model) : null,
    [artifact, model])

  // WHAT THE DIAGRAM MARKS: just SideCard's own top item. The remark itself is never a
  // shape ON the diagram (it draws that remark's SUBJECTS, not the remark), so there is
  // nothing for `detail`'s own top to mark here — TextPrioritized's `selected`,
  // QuiltCanvas's before it.
  const selected = useMemo(
    () => (cardId ? new Set([cardId]) : new Set<string>()),
    [cardId])

  return (
    <div className="reader">
      <div className="tp-page">
        {/* FULL WIDTH now, across the whole page — it used to be scoped to a left
            column (the canvas's own), back when the canvas and the detail pane were
            two side-by-side columns competing for width. That split is gone.

            Three of the header's parts are per-deployment, so all three read `profile`
            rather than being edited out for the blog (PUBLISHING_PLAN.md §2b). The
            guide's values reproduce exactly what this header was: `Field Guide`, no
            eye, toggle present.

            The EYE is the published viewer's only way back to the blog around it —
            `/field-guides/fgttfo/` is a page ON the blog, not OF it, so it doesn't
            inherit the site's nav (§3). It carries a title/aria-label because a bare
            drawing is a mystery glyph to a sighted reader and invisible to a screen
            reader. */}
        {/* NO HEADER ON THE BLOG (2026-12-01). Search was its last occupant there, and
            search is switched off for now (HeaderSearch below is kept, unrendered — one
            line to bring back). An empty header still costs the reading column its
            height, so where `remarkListHref` is set it isn't drawn at all. The guide's
            own deployment keeps its title and the Viewer toggle. */}
        {!profile.remarkListHref && (
        <header className="topbar">
          {/* THE NAME, or nothing at all.
              On the blog this slot is EMPTY. It used to hold an eye linking back to the
              blog's home — a 51px drawing that set the height of the header and pushed
              the whole reading column down the page for a link the reader already has
              twice over: "← Back to the Guide" sits at the top of the remark they are
              reading, and every page of the blog around it carries the site's own nav.
              A header is not free, and this one was charging the reading column for a
              duplicate. `remarkListHref` is the condition because it is precisely the
              "there is a site around this" flag — where it is set, the site does the
              navigating.

              Where it is NOT set — the guide's own deployment, which has no site around
              it — the header carries the title, and once a remark is open that title is
              a BUTTON: the only way back to RemarkList that isn't pressing Back down a
              whole trail. Plain text at the front door, where it would go nowhere. */}
          {profile.remarkListHref ? null : artifact ? (
            <button className="topbar-home-link" onClick={goHome}>{profile.title}</button>
          ) : (
            <strong>{profile.title}</strong>
          )}{' '}
          {profile.curatorHref && (
            <span className="muted">
              · <a className="view-toggle" href={profile.curatorHref}>Viewer</a>
            </span>
          )}
        </header>
        )}

        {error && <p className="error">{error}</p>}

        {artifact && diagram ? (
          <div className={`tp-layout${profile.subscribe ? ' tp-with-subscribe' : ''}`}>
            <div className="tp-reading-col">
              {/* The Guide's logo, top of the left (footnote) column: the way back to
                  the remark list. Replaces "← Back to the Guide" (2026-12-01). */}
              <div className="tp-logo-cell">
                <GuideLogo href={profile.remarkListHref} onHome={goHome} />
                {/* Subscribe, top-right as on the rest of the site (Subscribe.tsx). In
                    the logo's row: on narrow screens it sits level with the logo, at the
                    right, and scrolls away with the text; wide, it is pinned over the
                    margin column instead (viewer.css). */}
                {profile.subscribe && <Subscribe />}
              </div>
              <article className="tp-prose" ref={proseRef}>
                {/* Always ONE of these while a remark is open, not just once the trail
                    is two deep — clicking the header title was the only way back to
                    RemarkList otherwise, and that affordance isn't obvious on its own. */}
                {/* At the start of the trail, `remarkListHref` decides whether this
                    LEAVES. On the blog it is a real link to /field-guides — the page
                    that holds the same list — so it navigates, and must stay an <a> to
                    be middle-clickable and copyable. In the guide it stays a button that
                    clears the trail, because RemarkList is right here. */}
                {/* The start of the trail has no text link any more — the logo in the
                    left column is the way back to the Guide. Deeper in, `← Back` still
                    walks the trail. */}
                {detail.length > 1 && (
                  <button className="detail-back" onClick={back} aria-label="Back">← Back</button>
                )}
                <ArtifactDetail artifact={artifact} onOpen={open} onCite={open}
                                linkLabel={linkLabel}
                                inlineAnchor={inlineAnchor}
                                inlineCard={cardId && model ? (
                                  // The SAME card as the margin's, mounted in the prose.
                                  // `canGoBack` is false and Back closes: inline there is
                                  // no trail to walk — full exploration is a laptop
                                  // affordance — so the only way out is out.
                                  <div className="tp-card-inline">
                                    <SideCard id={cardId} model={model} canGoBack={false}
                                      onOpen={open} onBack={closeCards} onClose={closeCards}
                                      linkLabel={linkLabel} onCite={open} />
                                  </div>
                                ) : null} />
              </article>
            </div>
            {/* The margin: the diagram, and — fixed-size, centred under it, not
                draggable — SideCard when something on it is open. */}
            <aside className="tp-margin-col">
              <TextPrioritized diagram={diagram} selected={selected} onOpenCard={open} />
              {cardId && model && (
                <SideCard id={cardId} model={model} canGoBack={cardStack.length > 1}
                  onOpen={open} onBack={backCard} onClose={closeCards}
                  linkLabel={linkLabel} onCite={open} />
              )}
            </aside>
            {/* The blog's "mischief" gumdrop (red here), parked in the lower left under
                the footnote column. Wide screens only, as on the blog: below 1024px
                there is no left column to park it in. See DrivableDrawing.tsx. */}
            <div className="tp-gumdrop">
              <DrivableDrawing src={gumdropUrl} size="50px"
                initialLeft="calc(var(--tp-gutter) + 6px)" initialBottom="1.6rem"
                label="mischief" labelColor="#a53f2a" />
            </div>
          </div>
        ) : profile.remarkListHref ? null : (
          // Nothing rather than RemarkList wherever a list lives elsewhere — see the
          // effect above, which is already navigating away. Rendering the list here too
          // would flash the thing we are leaving, for one frame, on the way out.
          <main className="tp-list-col">
            {graph && <RemarkList artifacts={graph.artifacts} onOpen={open} />}
          </main>
        )}

        {/* SideCard again, this time FLOATING — the front door has no margin column to
            centre it in, so a concept/document/person/org opened from the list (via
            search, say) gets the fixed viewport corner instead. Same card, same stack;
            only the CSS wrapper differs by mode. */}
        {!artifact && cardId && model && (
          <div className="tp-card-floating">
            <SideCard id={cardId} model={model} canGoBack={cardStack.length > 1}
              onOpen={open} onBack={backCard} onClose={closeCards}
              linkLabel={linkLabel} onCite={open} />
          </div>
        )}
      </div>
    </div>
  )
}

// --- header search ---------------------------------------------------------

// One entry the search can offer: a remark or a node, carrying the `type` that both
// the badge and `open`'s routing read off.
interface SearchItem { id: string; type: string; label: string }

const MAX_HITS = 8

// Rank the index against a query. A label that STARTS with the query beats one that
// merely contains it; among equals the shorter label wins (the query is a bigger
// fraction of it), then alphabetical. Capped — a header dropdown isn't a results page.
function rankMatches(items: SearchItem[], query: string): SearchItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const scored: { item: SearchItem; score: number }[] = []
  for (const item of items) {
    const at = item.label.toLowerCase().indexOf(q)
    if (at < 0) continue
    scored.push({ item, score: at === 0 ? 0 : 1 })
  }
  scored.sort((a, b) =>
    a.score - b.score
    || a.item.label.length - b.item.label.length
    || a.item.label.localeCompare(b.item.label))
  return scored.slice(0, MAX_HITS).map((s) => s.item)
}

// The header search: a magnifying-glass that expands into an input suggesting any node
// or remark as you type. It owns NO routing — a chosen hit is handed to `onOpen`, the
// same `open` every cross-link goes through: a remark lands in the reading trail,
// anything else opens in SideCard. Kind is shown with the curator's own `type-badge`,
// so "what kind of thing is this" reads the same on both sides of the line.
function HeaderSearch({ items, onOpen }: {
  items: SearchItem[]; onOpen: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)   // the keyboard-highlighted hit
  const boxRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const hits = useMemo(() => rankMatches(items, query), [items, query])
  useEffect(() => { setActive(0) }, [query])   // a new query re-highlights the top hit

  // Collapse and clear — the shared exit for Escape, click-outside, and choosing a hit.
  const collapse = useCallback(() => { setExpanded(false); setQuery('') }, [])

  // A click anywhere outside the box dismisses it, like the panels' own affordances.
  useEffect(() => {
    if (!expanded) return
    const onDown = (e: MouseEvent) => {
      // `Node` here is React Flow's (imported above), so the DOM node type is qualified.
      if (boxRef.current && !boxRef.current.contains(e.target as globalThis.Node)) collapse()
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [expanded, collapse])

  const choose = (id: string) => { onOpen(id); collapse() }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { collapse(); return }
    if (hits.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % hits.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + hits.length) % hits.length) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(hits[active].id) }
  }

  if (!expanded) {
    return (
      // An inline SVG, not the 🔍 emoji: an emoji renders in the platform's colour
      // font, so it ignored every colour token, sat off the text baseline, and looked
      // like a different typeface from everything beside it. `currentColor` keeps
      // this one in step with the button's own colour.
      <button className="viewer-search-toggle" aria-label="Search"
        onClick={() => { setExpanded(true); requestAnimationFrame(() => inputRef.current?.focus()) }}>
        <svg className="icon-search" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <line x1="10.4" y1="10.4" x2="14" y2="14" stroke="currentColor"
            strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    )
  }

  return (
    <div className="viewer-search" ref={boxRef}>
      <input
        ref={inputRef}
        className="viewer-search-input"
        value={query}
        placeholder="Search the guide…"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {query.trim() && (
        <ul className="viewer-search-results">
          {hits.map((h, i) => (
            <li key={h.id}>
              <button className={i === active ? 'active' : ''}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(h.id)}>
                <span className={`type-badge ${h.type}`}>{h.type}</span>
                <span className="viewer-search-label">{h.label}</span>
              </button>
            </li>
          ))}
          {hits.length === 0 &&
            <li className="no-match muted">Nothing matches “{query.trim()}”.</li>}
        </ul>
      )}
    </div>
  )
}

// --- the detail pane -------------------------------------------------------

// A published remark, read: its prose as MARKDOWN (see markdown.tsx — the same dialect
// the blog's posts are written in, citations and `<Footnote>` included, rendered here
// with the 'margin' footnote variant since `.tp-prose` has a real margin to float
// them into), the nodes it's about, and the byline.
//
// `onOpen` and `onCite` are BOTH `open` now (Viewer.tsx passes the same function for
// each) — kept as two separate props because they answer two different questions in
// the prose (a subject chip vs. an inline citation), even though routing them
// differently is no longer a thing this app does. See the note at `open`'s definition.
//
// `linkLabel` is the guide-wide resolver, passed in rather than derived from this
// remark's own list: a link can point at anything now, and "is this one of mine" was
// the wrong question — see the note at its definition.
function ArtifactDetail({ artifact, onOpen, onCite, linkLabel, inlineCard, inlineAnchor }:
  { artifact: ReadArtifact
    onOpen: (id: string) => void
    onCite: (id: string, paragraph?: number, from?: number) => void
    linkLabel: (id: string) => string | null
    /** The SideCard, to be planted in the prose rather than in the margin. Rendered at
     *  EVERY width and hidden above 1024px by CSS — the same two-copies-one-query shape
     *  MarginNote uses, and for the same reason: choosing in JS would mean a breakpoint
     *  in state, a resize listener, and a server/client mismatch on first paint. */
    inlineCard?: React.ReactNode
    /** Which block it goes under. Null when nothing is open, or when the card was
     *  reached from somewhere that isn't the prose. */
    inlineAnchor?: number | null }) {
  return (
    <div className="artifact-detail">
      <h2>{artifact.label}</h2>
      {/* The same jade attribution chip the document panel wears, for the same reason:
          one idiom for "these are the guide's own words", not two.
          The name is `artifact.author`, which is the author's `users.handle`. It was a
          hard-coded "Allegra" until 2026-11-30, while the curator's handle was the
          literal 'curator'; the row is now renamed and every lookup goes through
          `graph.db.CURATOR_HANDLE`, so the data carries the real name. */}
      {artifact.author && (
        <p className="byline"><ContributorChip handle={artifact.author} className="curator-byline" /></p>
      )}
      {/* The blocks, with the card planted after one of them. `renderMarkdown` returns
          ONE NODE PER BLOCK, in order, which is what makes this a splice rather than a
          rewrite of the renderer: the card goes between two of its nodes, and the prose
          above and below is untouched.

          Under the block, never inside it — a card cannot open mid-sentence, and the
          paragraph is the smallest unit you can interrupt without reflowing the line you
          are reading. That is also exactly how the footnotes beside it behave. */}
      <div className="md-body">
        {renderMarkdown(artifact.body, linkLabel, onCite, 'margin').map((block, i) => (
          <Fragment key={i}>
            {block}
            {inlineCard && i === inlineAnchor && inlineCard}
          </Fragment>
        ))}
      </div>

      {artifact.subjects.length > 0 && (
        <p className="subjects">
          On:{' '}
          {artifact.subjects.map((s) => (
            <span key={s.id} className={`chip subject ${s.type}`}>
              <button className="chip-label" onClick={() => onOpen(s.id)}>
                {s.label}
              </button>
            </span>
          ))}
        </p>
      )}
    </div>
  )
}

