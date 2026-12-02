import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Author } from '../readModel'
import type { TextDiagram, ConceptBox } from '../textDiagram'
import type { Cell, OuterGeom, Placement } from '../diagramPack'
import {
  GEO, cellFor, childBlockH, columnsFor, innerOf, looseShapes, outerGeom, outerRows, outerSpan, pack,
  shapesForLeaf, spanPx,
} from '../diagramPack'

/** GEO's numbers, handed to the stylesheet, scaled. The packing arithmetic and the
 *  pixels the browser actually paints have to be the same numbers — writing them
 *  twice, once here and once in styles.css, is exactly the drift that bit
 *  --fg-note-col.
 *
 *  `scale` shrinks the WHOLE drawing evenly — cells, gaps, padding, dots and the
 *  label's type together — so that what comes out is the same arrangement at a
 *  smaller size, not a different arrangement. That is the whole point: the packing is
 *  worked out once at full size and never re-decided, which is what makes fitting
 *  converge (see the fit effect below). */
const geoVars = (scale: number) => ({
  '--tp-scale': `${scale}`,
  '--tp-gap': `${GEO.gap * scale}px`,
  '--tp-pad': `${GEO.pad * scale}px`,
  '--tp-border': `${GEO.border}px`,
  '--tp-dot': `${GEO.dot * scale}px`,
  '--tp-dot-gap': `${GEO.dotGap * scale}px`,
  '--tp-label-gap': `${GEO.labelGap * scale}px`,
} as CSSProperties)

// THE MARGIN DIAGRAM — the reader's canvas in the text-prioritized reading layout
// (TextPrioritized reading a remark; see Viewer.tsx for where this sits). Nothing here
// is drawn from the remark's prose — it comes entirely from `textDiagram.ts`'s read of
// the graph, the same way PolygonCanvas/QuiltCanvas draw from their own read of it.
//
// PLAIN HTML/CSS, not SVG. PolygonCanvas and QuiltCanvas are SVG specifically to dodge
// the WebKit blur bug (viewer-static-canvas: a `transform: scale()` zoom layer gets
// rasterised below an external display's resolution). Nothing here ever zooms or
// pans — so the bug this dodges doesn't apply and plain divs are simpler.
//
// THIN-LINE BOXES, DOTS COLORED PER TYPE — a box's outline is a darker shade of the
// concept orange (--type-concept-dark, styles.css), and a dot is filled with its own
// type's real color (--type-document/-person/-organization) — the SAME colors
// SideCard's badges and chips already use, so a dot and its card read as the same
// thing. Shape carries kind independent of color (circle = document, square =
// person/org).
//
// BOXES ARE PACKED, NOT WRAPPED. They used to be fixed squares in a wrapping flex row,
// which meant a box with more documents than fit simply clipped them (AI in education,
// 27 of them) and a long label ran off the edge (Gradual Disempowerment). They now sit
// on a real grid of square cells — three across, two when the margin is narrow — and a
// box that needs more room takes two cells or a 2x2 block. `diagramPack.ts` decides
// all of that; every measurement lives there, and reaches the CSS from here as inline
// values, so there is no second copy of a number to drift out of step.
//
// THE ONE THING THAT IS MEASURED, not computed: how tall a label turns out once it
// wraps. Dots are exact arithmetic (all one size, one gap), but text isn't, and
// guessing at it would mean either a clipped label or a hole under it. A hidden layer
// below renders each label at each width it might be used at, and the real layout runs
// off those heights.
//
// KNOWN LIMIT: a box nested inside an outer box always takes exactly one cell. Only
// top-level boxes grow. No published remark has a nested box with enough documents to
// need more; revisit if one does.

/** A round dot for a document, a square one for a person/org, colored by the exact
 *  kind (not just document-vs-not) so a person and an org read apart. Unlabeled —
 *  SideCard names it on click. */
function Dot({ id, kind, selected, onOpenCard }: {
  id: string; kind: 'document' | 'person' | 'organization'
  selected: ReadonlySet<string>; onOpenCard: (id: string) => void
}) {
  const kindClass = kind === 'document' ? 'tp-dot-doc'
    : kind === 'person' ? 'tp-dot-person' : 'tp-dot-organization'
  return (
    <button
      className={`tp-dot ${kindClass}${selected.has(id) ? ' tp-selected' : ''}`}
      // STOP HERE, don't let the click reach the box. The whole box is a target now
      // (see BoxView), and a dot sits inside one — without this, opening a document
      // would also open the concept holding it, and the second card would win.
      onClick={(e) => { e.stopPropagation(); onOpenCard(id) }}
      aria-label={kind}
    />
  )
}

function Dots({ box, className, style, selected, onOpenCard }: {
  box: ConceptBox; className: string; style?: CSSProperties
  selected: ReadonlySet<string>; onOpenCard: (id: string) => void
}) {
  return (
    <div className={className} style={style}>
      {box.docs.map((d) => (
        <Dot key={d} id={d} kind="document" selected={selected} onOpenCard={onOpenCard} />
      ))}
      {box.agents.map((a: Author) => (
        <Dot key={a.id} id={a.id} kind={a.kind} selected={selected} onOpenCard={onOpenCard} />
      ))}
    </div>
  )
}

// --- geometry, one walk of the tree ----------------------------------------

/** What a box's size works out to, before any label has been measured. `outer` is
 *  null for a box with nothing inside it. */
interface Frame {
  box: ConceptBox
  dots: number
  /** The box's own outside width in px, once its span is known. */
  boxW: number
  /** Grid columns this box covers. Top-level boxes only; 0 for a nested one, which
   *  isn't on the grid at all. */
  span: number
  outer: { g: OuterGeom; children: Frame[] } | null
}

const dotsIn = (box: ConceptBox) => box.docs.length + box.agents.length
const key = (id: string, width: number) => `${id}@${Math.round(width)}`

/** One box's geometry and its descendants'. `preferredChild` is the full cell size an
 *  outer box should try to keep its children at (null below the top level — see
 *  `outerGeom`). Every label width this subtree needs measuring at is pushed onto
 *  `widths` as it goes. */
function frameFor(
  box: ConceptBox, boxW: number, span: number, maxChildCols: number,
  preferredChild: number | null,
  widths: { id: string; label: string; width: number }[],
): Frame {
  const dots = dotsIn(box)
  if (box.children.length === 0) {
    widths.push({ id: box.id, label: box.label, width: innerOf(boxW) })
    return { box, dots, boxW, span, outer: null }
  }
  const g = outerGeom(box.children.length, dots, boxW, maxChildCols, preferredChild)
  widths.push({ id: box.id, label: box.label, width: g.innerW })
  const children = box.children.map(
    (c) => frameFor(c, g.childCell, 0, Math.min(c.children.length || 1, 3), null, widths))
  return { box, dots, boxW, span, outer: { g, children } }
}

// --- drawing ---------------------------------------------------------------

function BoxView({ frame, style, labelH, px, selected, onOpenCard }: {
  frame: Frame; style: CSSProperties; labelH: (id: string, width: number) => number
  /** Turns an unscaled size into the size actually drawn. */
  px: (n: number) => string
  selected: ReadonlySet<string>; onOpenCard: (id: string) => void
}) {
  const { box, outer } = frame
  /* THE WHOLE BOX OPENS THE CONCEPT, not just its name. The box is what reads as the
   * object on the page — the outline is its edge — so the outline, the padding and the
   * empty space are all part of the target; only the name was clickable before, which
   * asked for a hit on a few words.
   *
   * INNERMOST WINS, which is what `stopPropagation` buys. A box can hold child boxes
   * and dots, each opening something of its own, and all of them are inside this
   * element: without stopping, clicking a child would open the child AND every
   * ancestor box on the way up. Each of the three handlers — here, the label, the dot —
   * stops the click where it was aimed, so a nested box's own empty space opens that
   * box and its parent's empty space opens the parent.
   *
   * NOT A <button>: this element contains buttons (the label, the dots), and a button
   * inside a button is invalid HTML that browsers resolve however they like. The label
   * stays a real button, so it is still the keyboard's way in and the click it dispatches
   * on Enter runs the same handler; this div is a mouse target on top of that, not a
   * replacement for it.
   */
  return (
    <div className={`tp-box${selected.has(box.id) ? ' tp-selected' : ''}`} style={style}
         onClick={(e) => { e.stopPropagation(); onOpenCard(box.id) }}>
      <button className="tp-box-label"
              onClick={(e) => { e.stopPropagation(); onOpenCard(box.id) }}>
        {box.label}
      </button>
      {outer ? (
        // An outer box's own dots are a COLUMN DOWN THE RIGHT of the boxes inside it,
        // centred top to bottom — not a row crushed underneath them, which is where
        // they used to land. The strip is a sibling of the inner grid, so the two
        // never overlap however many dots there are.
        // UNLESS THEY DON'T FIT beside the boxes (`belowRows`, diagramPack.ts
        // outerGeom): then they wrap in full-width rows underneath instead.
        <div className={`tp-outer-inner${outer.g.belowRows > 0 ? ' tp-dots-below' : ''}`}>
          <div className="tp-subgrid" style={{
            gridTemplateColumns: `repeat(${outer.g.childCols}, ${px(outer.g.childCell)})`,
            gridAutoRows: px(outer.g.childCell),
          }}>
            {outer.children.map((c) => (
              <BoxView key={c.box.id} frame={c} style={{}} labelH={labelH} px={px}
                       selected={selected} onOpenCard={onOpenCard} />
            ))}
          </div>
          {frame.dots > 0 && (
            <Dots box={box}
                  className={outer.g.belowRows > 0 ? 'tp-dots tp-below' : 'tp-dots tp-strip'}
                  style={outer.g.belowRows > 0 ? {} : {
                    width: px(outer.g.stripW),
                    height: px(childBlockH(outer.children.length, outer.g.childCols, outer.g.childCell)),
                  }}
                  selected={selected} onOpenCard={onOpenCard} />
          )}
        </div>
      ) : frame.dots > 0 && (
        <Dots box={box} className="tp-dots" selected={selected} onOpenCard={onOpenCard} />
      )}
    </div>
  )
}

const gridArea = (p: Placement): CSSProperties => ({
  gridColumn: `${p.x + 1} / span ${p.w}`,
  gridRow: `${p.y + 1} / span ${p.h}`,
})

// --- the legend ------------------------------------------------------------
//
// A BOX AND A DOT, NAMED, under the drawing: the reader is told what the two shapes are
// and left to click. It replaces two labelled arrows that pointed into the diagram —
// they could be aimed correctly and still read as clutter, because every position they
// could take was already occupied by the drawing (see `.tp-diagram`'s strip in
// styles.css for why there is no room around it).
//
// The swatches are the real thing at legend size, not a drawing of it: same cream fill
// and terra cotta border as `.tp-box`, same sun yellow as `.tp-dot-doc`, all from the
// same custom properties, so a change to either shape's colour reaches here too.
//
// SINGULAR — "concept", "document" — because each swatch is one of them.
//
// It goes away on the first click in the diagram, like the arrows it replaces: it is
// there to get a reader started, and once they have clicked they know. Nothing persists
// it, so it comes back for the next visitor and for this one tomorrow.
function DiagramLegend({ hostRef, version }: {
  hostRef: React.RefObject<HTMLDivElement | null>
  version: string
}) {
  const [at, setAt] = useState<{ top: number; left: number } | null>(null)

  // UNDER THE LAST BOX AND FLUSH WITH ITS LEFT EDGE. Both come from the drawing itself,
  // neither from this element: the grid is `width: max-content; margin: 0 auto`, so it
  // is CENTRED whenever the column is wider than the cells need, and a legend pinned to
  // the host's own left edge sat a few pixels outside the boxes it was explaining. The
  // vertical half matters for the same kind of reason — the fit loop only shrinks the
  // drawing when it overflows, so on a short remark a legend pinned to the bottom would
  // float far below the thing it explains.
  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) { setAt(null); return }
    const h = host.clientHeight
    if (h === 0) { setAt(null); return }
    const hostRect = host.getBoundingClientRect()
    let bottom = 0, left = Infinity
    for (const el of Array.from(host.querySelectorAll('.tp-box, .tp-dot'))) {
      const r = el.getBoundingClientRect()
      if (r.height === 0) continue
      bottom = Math.max(bottom, r.bottom - hostRect.top)
      left = Math.min(left, r.left - hostRect.left)
    }
    if (bottom === 0) { setAt(null); return }
    setAt({ top: Math.min(h - LEGEND_H + GAP, bottom + GAP), left: Math.max(0, left) })
  }, [hostRef, version])

  if (at === null) return null

  return (
    <div className="tp-legend" style={at} aria-hidden="true">
      <span className="tp-legend-row">
        <span className="tp-legend-box" />concept
      </span>
      <span className="tp-legend-row">
        <span className="tp-legend-dot" />document
      </span>
    </div>
  )
}

/** The whole strip `.tp-diagram` reserves at its bottom (`padding-bottom` there): the
 *  two legend rows plus `GAP` of air above them. Restated rather than measured — the fit
 *  loop reads the padding, so the two have to agree, and a measured value would arrive a
 *  frame late. Change one, change the other. */
const LEGEND_H = 40

/** Air between the drawing's last row and the legend under it. Enough that the legend
 *  reads as a note about the drawing rather than another row of it. */
const GAP = 12


export default function TextPrioritized({ diagram, selected, onOpenCard, columns }: {
  diagram: TextDiagram
  /** Concept, document, person and org ids currently open in the SideCard — same
   *  convention PolygonCanvas/QuiltCanvas use for `selected`. */
  selected: ReadonlySet<string>
  onOpenCard: (id: string) => void
  /** Overrides `columnsFor` — for the link-preview card ONLY (PreviewCard.tsx), where a
   *  tall remark is drawn wide to fill a landscape card. Omitted everywhere in the
   *  reader, which keeps its two-or-three rule. */
  columns?: number
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [room, setRoom] = useState(0)
  const [fit, setFit] = useState(1)
  const [labels, setLabels] = useState<ReadonlyMap<string, number>>(new Map())
  // The explainer, until the first click in the drawing. Not persisted anywhere: it is
  // per mount, so a reader who opens a second remark in the same sitting keeps their
  // dismissal (this component stays mounted, the diagram inside it changes) and one
  // arriving fresh tomorrow is told again.
  const [dismissed, setDismissed] = useState(false)

  // The real width of the margin, not a guess at it — everything else is derived
  // from this one number. The margin column's own height is watched too, but only as
  // a signal that the window changed shape: it is the parent, so nothing the diagram
  // does can alter it, and there is no loop.
  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const near = (a: number, b: number) => Math.abs(a - b) < 0.5
    const onDiagram = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width
      setWidth((prev) => (near(prev, w) ? prev : w))
    })
    onDiagram.observe(el)
    const parent = el.parentElement
    const onColumn = parent && new ResizeObserver(([entry]) => {
      const h = entry.contentRect.height
      setRoom((prev) => (near(prev, h) ? prev : h))
    })
    if (parent && onColumn) onColumn.observe(parent)
    return () => { onDiagram.disconnect(); onColumn?.disconnect() }
  }, [])

  const cols = width > 0 ? (columns ?? columnsFor(width)) : 0
  // EVERY SIZE BELOW IS UNSCALED. The whole arrangement — which box takes how many
  // cells, what goes where — is worked out at full size and never re-decided; `fit`
  // is applied only when it is drawn. That separation is what makes fitting
  // terminate: at one point this scaled the cell BEFORE the packing, so smaller cells
  // meant boxes needed more of them, which made the drawing taller, which shrank it
  // again. It ran away completely on a 1000x600 window.
  const cell = width > 0 ? cellFor(width, cols) : 0
  const px = (n: number) => `${n * fit}px`

  // PASS ONE — sizes that don't depend on any text, plus the list of labels that have
  // to be measured before pass two can finish.
  const { frames, widths, looseCount } = useMemo(() => {
    const widths: { id: string; label: string; width: number }[] = []
    if (cell <= 0) return { frames: [] as Frame[], widths, looseCount: 0 }
    const frames = diagram.roots.map((box) => {
      if (box.children.length === 0) {
        // A plain box may end up one or two cells wide, and its label wraps
        // differently at each, so both have to be measured.
        widths.push({ id: box.id, label: box.label, width: innerOf(spanPx(1, cell)) })
        widths.push({ id: box.id, label: box.label, width: innerOf(spanPx(2, cell)) })
        return { box, dots: dotsIn(box), boxW: spanPx(1, cell), span: 1, outer: null } as Frame
      }
      const span = outerSpan(box.children.length, dotsIn(box) > 0, cols)
      const maxChildCols = Math.max(1, cols - (dotsIn(box) > 0 ? 1 : 0))
      return frameFor(box, spanPx(span, cell), span, maxChildCols, cell, widths)
    })
    // One label can be needed at the same width twice (two plain boxes, one column
    // each). Measuring it twice is harmless but duplicate React keys aren't.
    const seen = new Set<string>()
    const unique = widths.filter((w) => {
      const k = key(w.id, w.width)
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
    return {
      frames,
      widths: unique,
      looseCount: diagram.looseDocs.length + diagram.looseAgents.length,
    }
  }, [diagram, cell, cols])

  // The hidden pass. Runs after every render and bails out when nothing moved, so it
  // can't loop.
  useLayoutEffect(() => {
    const root = measureRef.current
    if (!root) return
    const next = new Map<string, number>()
    for (const el of root.querySelectorAll<HTMLElement>('[data-mk]'))
      next.set(el.dataset.mk!, el.getBoundingClientRect().height)
    setLabels((prev) => {
      if (prev.size === next.size
        && [...next].every(([k, v]) => Math.abs((prev.get(k) ?? -1) - v) < 0.5)) return prev
      return next
    })
  })

  const labelH = useMemo(() => (id: string, w: number) => labels.get(key(id, w)) ?? 0,
    [labels])

  // PASS TWO — how many cells each box takes, and where it lands.
  const layout = useMemo(() => {
    if (cell <= 0 || labels.size === 0) return null
    const options: Cell[][] = frames.map((f) => {
      if (!f.outer) {
        return shapesForLeaf(f.dots, cell, cols,
          (c) => labelH(f.box.id, innerOf(spanPx(c, cell))))
      }
      const rows = outerRows(f.outer.g, f.box.children.length,
        labelH(f.box.id, f.outer.g.innerW), cell)
      return [{ cols: f.span, rows }]
    })
    if (looseCount > 0) options.push(looseShapes(looseCount, cell, cols))
    return pack(options, cols)
  }, [frames, looseCount, cell, cols, labels, labelH])

  // ROW HEIGHTS, WRITTEN OUT RATHER THAN ALL ONE SIZE. A row holding a plain box has
  // to be exactly one cell tall, or the box stops being square. A row holding only an
  // outer box does NOT: an outer box's height is whatever its contents come to, and
  // rounding it up to whole cells left a visible band of empty space under it (the
  // Cognitives box is 253px tall in a 346px reservation). Those rows size to fit
  // instead, so the diagram ends where the drawing ends. LOOSE DOTS are the same case
  // as an outer box, not a plain one — they have no outline to keep square, so forcing
  // their row to a full cell (fixed 2026-10-20) left a whole box-height of empty space
  // under one shallow line of dots.
  const rowSizes = useMemo(() => {
    if (!layout) return undefined
    const isPlain = [...frames.map((f) => !f.outer), ...(looseCount > 0 ? [false] : [])]
    const rows = layout.reduce((n, p) => Math.max(n, p.y + p.h), 0)
    const fixed = new Array<boolean>(rows).fill(false)
    layout.forEach((p, i) => {
      if (!isPlain[i]) return
      for (let r = p.y; r < p.y + p.h; r++) fixed[r] = true
    })
    return fixed.map((f) => (f ? px(cell) : 'auto')).join(' ')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, frames, looseCount, cell, fit])

  // FIT THE DRAWING TO THE ROOM IT HAS. On a short window the diagram comes out
  // taller than the space left beside the text. The boxes get SMALLER until it fits —
  // the diagram itself never scrolls (styles.css sets `overflow: hidden` on it, which
  // still reports `scrollHeight`, so this can see the overflow it has to remove).
  //
  // This is a feedback loop, and it is fenced in three ways so it can't run away:
  // it only ever SHRINKS within one window shape, it stops after a fixed number of
  // steps, and it resets to full size the moment the window, the remark, or the
  // SideCard's presence changes. `scrollHeight` vs `clientHeight` is read only when
  // the flex box has already been squeezed, which is exactly when clientHeight IS the
  // room available.
  //
  // The step cap is generous (and the floor low) BECAUSE there is no scrollbar to
  // fall back on any more: running out of steps now means a clipped box rather than a
  // scrollable one. Shrinking can occasionally make a box need an extra cell, which
  // makes the drawing taller again, so convergence isn't guaranteed in one go —
  // checked down to a 1000x600 window on all three remarks, where it settles in two.
  const steps = useRef(0)
  const shape = useRef('')
  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host || !layout) return
    // Sibling count is how the SideCard opening and closing gets noticed: it is the
    // other child of the margin column, and it changes how much room is left.
    const now = [Math.round(width), Math.round(room), looseCount,
      host.parentElement?.childElementCount ?? 0,
      ...diagram.roots.map((r) => r.id)].join('|')
    if (shape.current !== now) {
      shape.current = now
      steps.current = 0
      if (fit !== 1) { setFit(1); return }
    }
    if (steps.current >= 8) return
    if (host.scrollHeight <= host.clientHeight) return
    steps.current += 1
    // Always a real step, never exactly the ratio: landing dead on the boundary left
    // a box's bottom border sitting on the clip edge and shaved it off by one pixel.
    setFit((f) => Math.max(0.25,
      f * Math.min(host.clientHeight / host.scrollHeight, 0.97)))
  })

  return (
    // `onClickCapture`, not `onClick`: every box and dot inside stops its own click so
    // the innermost target wins (see BoxView), which means a plain handler here would
    // never see the clicks that matter most. Capture runs on the way down, before any
    // of them, so "clicked anywhere in the diagram" means what it says.
    <div className="tp-diagram" ref={hostRef} style={geoVars(fit)}
         onClickCapture={() => { if (!dismissed) setDismissed(true) }}>
      {layout && (
        <div className="tp-roots" style={{
          gridTemplateColumns: `repeat(${cols}, ${px(cell)})`,
          gridTemplateRows: rowSizes,
        }}>
          {frames.map((f, i) => (
            <BoxView key={f.box.id} frame={f} labelH={labelH} px={px}
                     style={{
                       ...gridArea(layout[i]),
                       // An outer box is as tall as its contents make it; the rest of
                       // the rows it reserves stay empty rather than stretching it.
                       ...(f.outer ? { alignSelf: 'start' } : {}),
                     }}
                     selected={selected} onOpenCard={onOpenCard} />
          ))}
          {looseCount > 0 && (
            // Subjects this remark holds directly rather than through a concept box —
            // see textDiagram.ts's own note on `looseDocs`/`looseAgents`. No wrapping
            // box: there's nothing that CLAIMS these, which is exactly the point of
            // drawing them here instead of silently folding them into one that
            // doesn't. Wraps like a box's own dots (`looseShapes` in diagramPack.ts
            // already chose whichever of 1x1/wide/tall/2x2 fits in fewest rows), in
            // the next free cell, beside the last box.
            <div className="tp-dots tp-loose" style={gridArea(layout[frames.length])}>
              {diagram.looseDocs.map((d) => (
                <Dot key={d} id={d} kind="document" selected={selected} onOpenCard={onOpenCard} />
              ))}
              {diagram.looseAgents.map((a) => (
                <Dot key={a.id} id={a.id} kind={a.kind} selected={selected} onOpenCard={onOpenCard} />
              ))}
            </div>
          )}
        </div>
      )}
      {/* AFTER the boxes, so it is measured against a drawing that has been laid out,
          and painted over them. `shape.current` is the fit loop's own summary of
          everything that moves something — width, room, the remark's boxes — and `fit`
          is what it settled on, so between them they are exactly when to re-measure. */}
      {!dismissed && layout && (
        <DiagramLegend hostRef={hostRef} version={`${shape.current}@${fit}`} />
      )}
      {/* The measuring layer: every label at every width it might be drawn at, laid
          out for real but invisible and out of the flow. Same element and class as the
          real thing, so the height that comes back is the height it will have. */}
      <div className="tp-measure" ref={measureRef} aria-hidden="true">
        {widths.map((w) => (
          <button key={key(w.id, w.width)} data-mk={key(w.id, w.width)} tabIndex={-1}
                  className="tp-box-label" style={{ width: `${w.width}px` }}>
            {w.label}
          </button>
        ))}
      </div>
    </div>
  )
}
