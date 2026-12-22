// THE SITE'S /map/ (app/map/page.tsx mounts this through map-main.tsx): the whole
// Guide as boxes and dots, arranged as Allegra left it in the map lab, and the
// reader's card on click. Look-and-click only; arranging happens in the lab.
//
// THREE WIDTHS (Allegra, 2026-12-22). The text is already small, so the map is kept as
// near full size as possible, and the card never sits on top of it:
//   side     the arrangement as made, card in its own column on the right, the map
//            scaled down no further than MIN_SCALE to fit
//   stacked  the arrangement's columns stacked (layout.ts `stackColumns`), card column
//            beside, the map scaled down no further than MIN_SCALE to fit
//   narrow   stacked and scaled to the width; the card floats over it from the
//            bottom (the reader's own floating card)
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReadGraph } from '../types'
import { buildModel } from './model'
import { mergeLayout, seedLayout, SEED_PAGE_W, stackColumns, type Layout } from './layout'
import { labelHeight } from './measure'
import { drawingSize, MapDrawing } from './MapDrawing'
import { Card, useCard } from './Card'

/** The card column: the card's width + the 24px gap before it. MUST MATCH map.css
 *  .map-card-col. In px: the reader's card is 23rem at the READER's 16px rem (368px);
 *  the site's rem is 20px, which would make the same card 460px and the map ~80%. */
const CARD_COL = 368 + 24
/** How far the map may shrink before the card gives up its column. */
const MIN_SCALE = 0.9

export function MapView({ graph, saved }: { graph: ReadGraph; saved: Layout }) {
  const model = useMemo(() => buildModel(graph as never), [graph])
  // Allegra's arrangement; a concept she hasn't placed yet (added since) falls back to
  // the automatic one.
  const layout = useMemo(() => mergeLayout(seedLayout(model.roots, labelHeight, SEED_PAGE_W), saved), [model, saved])
  const stacked = useMemo(() => stackColumns(model.roots, layout), [model, layout])
  const card = useCard(graph)

  const full = drawingSize(model, layout)
  const tall = drawingSize(model, stacked)
  const frame = useRef<HTMLDivElement>(null)
  const [frameW, setFrameW] = useState(0)
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const ro = new ResizeObserver(() => setFrameW(el.clientWidth))
    ro.observe(el)
    setFrameW(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const room = frameW - CARD_COL
  // Her arrangement whenever it fits at MIN_SCALE or better (a big monitor); stacking
  // only when it wouldn't. Same floor for both, so neither ever drops below it.
  const mode = room >= full.width * MIN_SCALE ? 'side'
    : room >= tall.width * MIN_SCALE ? 'stacked' : 'narrow'
  const shown = mode === 'side' ? layout : stacked
  const size = mode === 'side' ? full : tall
  const scale = Math.min(1, (mode === 'narrow' ? frameW : room) / size.width)

  return (
    <div ref={frame} className={`map-frame map-${mode}`}>
      {frameW > 0 && (
        <>
          <div className="map-scaled" style={{ width: size.width * scale, height: size.height * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0', width: size.width }}>
              <MapDrawing model={model} layout={shown} selected={card.current} onOpen={card.open} />
            </div>
          </div>
          {mode === 'narrow'
            ? <Card card={card} />
            : <aside className="map-card-col"><Card card={card} /></aside>}
        </>
      )}
    </div>
  )
}
