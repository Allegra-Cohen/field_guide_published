// THE MINIMAP: the whole map as made (side by side), shrunk to fit its box, as a
// picture beside /map/'s intro paragraph (Allegra, 2026-12-22). Not clickable, and
// hidden from screen readers: the real map is right below it.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReadGraph } from '../types'
import { buildModel } from './model'
import { mergeLayout, seedLayout, SEED_PAGE_W, type Layout } from './layout'
import { labelHeight } from './measure'
import { drawingSize, MapDrawing } from './MapDrawing'

export function MapMini({ graph, saved }: { graph: ReadGraph; saved: Layout }) {
  const model = useMemo(() => buildModel(graph as never), [graph])
  const layout = useMemo(() => mergeLayout(seedLayout(model.roots, labelHeight, SEED_PAGE_W), saved), [model, saved])
  const size = drawingSize(model, layout)
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const scale = w / size.width
  return (
    <div ref={box} className="map-mini" aria-hidden="true" style={{ height: size.height * scale }}>
      {w > 0 && (
        <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0', width: size.width }}>
          <MapDrawing model={model} layout={layout} selected={null} onOpen={() => {}} />
        </div>
      )}
    </div>
  )
}
