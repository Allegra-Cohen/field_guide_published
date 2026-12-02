import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildModel } from './readModel'
import { buildTextDiagram } from './textDiagram'
import TextPrioritized from './components/TextPrioritized'
import remarkSlugs from './remarkSlugs.json'
import type { ReadGraph } from './types'
import './previewCard.css'

/* ── The link-preview card ─────────────────────────────────────────────────────
 * One remark's diagram, drawn landscape, with its title underneath: the picture a
 * crawler shows when somebody pastes a remark's link. Rendered at 1200×630 and
 * screenshotted by `make_preview_cards.mjs`; never served to anybody.
 *
 * IT IS ITS OWN VITE BUILD (`vite.preview-card.config.ts` → `dist-preview-cards/`), and
 * that build is never copied to the blog. Allegra's call, and not on aesthetic grounds:
 * this mechanism should not be public or discoverable. The published bundle gains nothing
 * from it and never learns it exists.
 *
 * WHY A BROWSER AT ALL, when the input is just JSON: `TextPrioritized` sizes the diagram
 * by measuring laid-out text in the DOM. There is no way to compute the geometry in Node
 * without reimplementing the layout against substituted font metrics — which would
 * produce a thumbnail that quietly disagrees with what readers see, worse than having
 * none. So the picture is made by the real component in a real browser; only the frame
 * around it differs from the reader's margin.
 *
 * The graph is fetched DIRECTLY rather than through `api.ts`, whose `readGraph` branches
 * on `profile.graphSource` and would drag the whole profile/alias machinery into a build
 * that has no opinion about deployments. One fetch, one file, no indirection.
 */

const SLUGS: Record<string, string> = remarkSlugs

/** Remarks drawn WIDE on their card: name → boxes across. The reader's diagram is at
 *  most three across (`columnsFor`), which on a tall remark leaves a narrow drawing
 *  marooned in a landscape card. Per remark, chosen by Allegra by looking; a remark not
 *  listed keeps the reader's rule. A stopgap — see writeups/LINK_PREVIEWS.md.
 *
 *  `in-theory-dyads`'s `4` REMOVED 2026-10-20: tuned by eye for the old subjects-UNION-
 *  links box set (8 top-level boxes). Round 8 (TEXT_PRIORITIZED_WIRING.md) cut boxes to
 *  subjects only, and the remark's subject count has kept changing since — a hand-pinned
 *  column count silently stopped matching the actual box count and started clipping
 *  boxes off both edges of the frame instead of just mis-centering them. Back to the
 *  reader's own rule until it's a settled remark worth a fresh look-and-tune pass. */
const WIDE: Record<string, number> = {}

/** Top-level concept boxes left OFF a remark's card: name → concept ids. The card only —
 *  the remark and its diagram in the reader keep them. Allegra's call, per remark.
 *
 *  `in-theory-dyads`'s three ids REMOVED 2026-10-20, same reason as `WIDE` above: they
 *  named concepts that only became boxes under the old subjects-UNION-links rule and
 *  aren't among its current subjects, so they'd been a no-op for a while already. */
const OMIT: Record<string, string[]> = {}

/** Remarks whose card leaves off the loose dots — documents and people attached to the
 *  remark with no concept box to sit in. The card only, as with OMIT. */
const NO_LOOSE = new Set(['in-theory-dyads'])

/** Top-level boxes pulled UP on a remark's card to sit one gap under whatever is above
 *  them: name → concept ids. The grid rounds an outer box up to whole rows, so a box
 *  under one can sit far below it; this closes that gap, on the card only. Done with a
 *  negative margin rather than a transform so the grid's own height shrinks with it and
 *  the scale below is measured from the drawing as it ends up.
 *
 *  `in-theory-dyads`'s entry REMOVED 2026-10-20, same reason as `WIDE`/`OMIT` above: the
 *  lifted concept isn't currently a subject, so isn't currently a box. */
const LIFT: Record<string, string[]> = {}

/** Pull each lifted box up to one row-gap below the nearest box above it in the same
 *  columns. Measured in the DOM, at scale 1, before the enlargement is worked out. */
function liftBoxes(grid: HTMLElement, labels: string[]) {
  const gap = parseFloat(getComputedStyle(grid).rowGap) || 0
  const boxes = Array.from(grid.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.classList.contains('tp-box'))
  const labelOf = (el: HTMLElement) =>
    el.querySelector(':scope > .tp-box-label')?.textContent ?? ''
  for (const label of labels) {
    const box = boxes.find((el) => labelOf(el) === label)
    if (!box) continue
    const r = box.getBoundingClientRect()
    let above = -Infinity
    for (const other of boxes) {
      if (other === box) continue
      const o = other.getBoundingClientRect()
      if (o.right <= r.left || o.left >= r.right || o.bottom > r.top) continue
      above = Math.max(above, o.bottom)
    }
    if (above === -Infinity) continue
    const by = r.top - (above + gap)
    if (by > 0) box.style.marginTop = `${-by}px`
  }
}

/** How far the diagram may be blown up. The frame is the real limit — this only stops a
 *  remark that touches two concepts from having those two boxes fill a 1200px card like a
 *  poster. Raise it if the small diagrams look timid; nothing else depends on it. */
const MAX_SCALE = 3

/** Nothing is selected on a card: `selected` drives the reader's highlight of whatever is
 *  open in the SideCard, and a card has no SideCard and nobody to click it. */
const NOTHING: ReadonlySet<string> = new Set()
const noop = () => {}

export default function PreviewCard() {
  const [graph, setGraph] = useState<ReadGraph | null>(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scale, setScale] = useState<number | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  const name = new URLSearchParams(window.location.search).get('name') ?? ''

  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'read-graph.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setGraph)
      .catch((e) => setError(`could not read the graph: ${e.message}`))
    // The fonts decide the measurements — see preview-card/index.html. This resolves
    // once they are actually available, not once the <link> has been parsed.
    document.fonts.ready.then(() => setFontsReady(true))
  }, [])

  const model = useMemo(() => (graph ? buildModel(graph) : null), [graph])
  const artifact = useMemo(() => {
    const id = SLUGS[name]
    return graph?.artifacts.find((a) => a.id === id) ?? null
  }, [graph, name])
  const diagram = useMemo(() => {
    if (!artifact || !model) return null
    const full = buildTextDiagram(artifact, model)
    const omit = new Set(OMIT[name] ?? [])
    const trimmed = { ...full, roots: full.roots.filter((b) => !omit.has(b.id)) }
    return NO_LOOSE.has(name) ? { ...trimmed, looseDocs: [], looseAgents: [] } : trimmed
  }, [artifact, model, name])
  const liftLabels = useMemo(() => {
    const ids = new Set(LIFT[name] ?? [])
    return (diagram?.roots ?? []).filter((b) => ids.has(b.id)).map((b) => b.label)
  }, [diagram, name])

  /* BLOW THE DIAGRAM UP TO FILL THE CARD.
   *
   * `TextPrioritized` draws at its natural size and centres: `.tp-roots` is
   * `width: max-content; margin: 0 auto`, and the component's own `fit` factor only ever
   * SHRINKS — `Math.max(0.25, …)`, never above 1 — because in the reader it exists to
   * squeeze a big diagram into a narrow margin. Nothing in it grows to fill space, so in
   * a 1200px card it just sat there small, marooned in the middle. Handing `.tp-diagram`
   * `width: 100%` changed nothing, because the grid inside is content-sized.
   *
   * So the enlargement happens here, from measurement: read the grid's natural size and
   * the room it has, and scale by whichever dimension runs out first. A CSS transform
   * rather than bigger units, because every size inside the diagram is derived from the
   * component's own geometry — reaching in to change them would be reimplementing its
   * layout, and a transform scales the labels with the boxes, which is what keeps the
   * proportions the reader sees.
   *
   * MEASURED, NOT GUESSED: how big a diagram is depends on how many concepts and
   * documents the remark touches, so it differs per card and cannot be a constant.
   */
  // `grid` sits inside `.pc-scale`, which already carries whatever scale was last
  // committed — so `getBoundingClientRect()` on a RECOMMIT (the grid resized again
  // after the first scale landed) reads the diagram through its own prior stretch,
  // not its true size. Caught red-handed on this remark (2026-10-29): first reading
  // 380×250 (right, and the scale it produced matched a sibling remark's), second
  // reading 690.3×488.7 — and 690.3 is exactly 380 times the first scale. The second
  // commit then divided the room by a reading that was already multiplied by the
  // scale it was trying to replace, so it landed on a scale smaller than the
  // diagram actually needed, and the picture sat undersized with slack above and
  // below it instead of filling the frame. `appliedRef` holds whatever scale is
  // currently painted so every reading can be divided back to the true, untransformed
  // size before the next one is computed from it.
  const appliedRef = useRef(1)
  useEffect(() => { appliedRef.current = scale ?? 1 }, [scale])

  // Reads the grid's current natural size and the room it has, or null if either isn't
  // real yet, and commits a scale from them. Guarding only `nat` used to be a bug that
  // erased the diagram completely: a frame measured before flex layout settles has
  // height 0, the scale comes out 0, `transform: scale(0)` renders nothing — and because
  // a scale of 0 is still a number, the card reported itself READY and the generator
  // dutifully photographed an empty card. A wrong size would have been visible; zero
  // was not.
  const commitScale = useCallback(() => {
    const frame = frameRef.current
    const grid = frame?.querySelector('.tp-roots') as HTMLElement | null
    if (!frame || !grid) return false
    if (liftLabels.length) liftBoxes(grid, liftLabels)
    const room = frame.getBoundingClientRect()
    const raw = grid.getBoundingClientRect()
    const applied = appliedRef.current
    const nat = { width: raw.width / applied, height: raw.height / applied }
    if (!nat.width || !nat.height || !room.width || !room.height) return false
    setScale(Math.min(room.width / nat.width, room.height / nat.height, MAX_SCALE))
    return true
  }, [liftLabels])

  // NON-ZERO ISN'T DONE, AND NEITHER IS "WAITED LONG ENOUGH" (2026-10-20). A grid
  // mid-layout — label heights default to 0 until a hidden pass in `TextPrioritized`
  // measures the real ones, which can change which shape a box's own content fits — can
  // report a real, non-zero size that still isn't its final one. Caught red-handed on
  // "Are the Kids All Right? AI and Education": `.tp-roots` measured 380×139 and grew to
  // its real 380×250 well after. A scale locked in from the 139 reading was too big for
  // the content that actually showed up, and the diagram overflowed the frame, losing
  // its top row of labels to the crop.
  //
  // Two fixes tried first — requiring N consecutive identical animation-frame readings,
  // then a flat wall-clock delay before trusting one — both still locked onto the wrong
  // size: however long the wrong reading was given to prove itself, it just came back
  // "confidently wrong" within that window instead of "still settling." Neither bounds
  // the real unknown, which is WHEN the grid's size next changes, not how many frames or
  // milliseconds something has already held.
  //
  // The actual fix: stop guessing when it's done and ASK — a `ResizeObserver` on
  // `.tp-roots` itself, same tool `TextPrioritized` already uses for its own width, fires
  // on every real size change no matter how late, and a short debounce (`QUIET_MS`)
  // commits a scale only once it's gone quiet. `ready` only has to flip true once, but
  // `scale` keeps getting recommitted on every further change the observer reports, so a
  // late one isn't missed just because the card already called itself ready.
  const QUIET_MS = 200

  useEffect(() => {
    if (!diagram || !fontsReady) return
    const frame = frameRef.current
    if (!frame) return
    let live = true
    let tries = 0
    let quietTimer: ReturnType<typeof setTimeout> | undefined
    let observer: ResizeObserver | undefined
    const scheduleCommit = () => {
      clearTimeout(quietTimer)
      quietTimer = setTimeout(() => { if (live) commitScale() }, QUIET_MS)
    }
    // `.tp-roots` doesn't exist until `TextPrioritized`'s first pass, so find it first —
    // ONE retry loop, only for "has it appeared at all," bounded so a genuine failure
    // (no grid ever rendered, e.g. an empty diagram) still ends.
    const waitForGrid = () => {
      if (!live) return
      const grid = frame.querySelector('.tp-roots')
      if (grid) {
        observer = new ResizeObserver(scheduleCommit)
        observer.observe(grid)
        scheduleCommit()   // it may already be sitting at its final size
        return
      }
      if (++tries > 120) {           // ~2 seconds at 60fps with nothing there at all —
        setScale(1)                  // give up and let the generator photograph the
        return                       // unscaled diagram rather than nothing.
      }
      requestAnimationFrame(waitForGrid)
    }
    requestAnimationFrame(waitForGrid)
    return () => { live = false; clearTimeout(quietTimer); observer?.disconnect() }
  }, [diagram, fontsReady, commitScale])

  // THE SIGNAL THE GENERATOR WAITS FOR. It has to mean "the picture is finished", not
  // "React has mounted": the diagram measures its labels and re-lays itself, and the
  // fonts those measurements depend on arrive whenever they arrive. Screenshotting early
  // yields a card that is subtly the wrong shape, which is the kind of wrong nobody
  // notices until it is published. `ok` is false for an unknown name, which the
  // generator reports rather than capturing a blank.
  // `scale !== null` is part of it: the enlargement is a second render, and a capture
  // between the diagram appearing and it being scaled would photograph the small version.
  const ready = Boolean(diagram) && fontsReady && scale !== null
  const ok = Boolean(artifact)

  if (error || (graph && !artifact)) {
    return (
      <div className="pc-card" data-pc-ready="1" data-pc-ok="0">
        <p className="pc-error">{error ?? `no remark named "${name}"`}</p>
      </div>
    )
  }

  return (
    <div className="pc-card"
         data-pc-ready={ready ? '1' : '0'}
         data-pc-ok={ok ? '1' : '0'}>
      <div className="pc-diagram" ref={frameRef}>
        {diagram && (
          <div className="pc-scale"
               style={{ transform: `scale(${scale ?? 1})` }}>
            <TextPrioritized diagram={diagram} selected={NOTHING} onOpenCard={noop}
                             columns={WIDE[name]} />
          </div>
        )}
      </div>
      <h1 className="pc-title">{artifact?.label}</h1>
    </div>
  )
}
