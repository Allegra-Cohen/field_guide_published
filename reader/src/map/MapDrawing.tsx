// THE MAP'S DRAWING: every concept a box, every document a dot, each box where
// layout.json puts it. Shared by the site's /map/ (MapView.tsx, look and click) and
// the private map lab (development/map_lab, which adds dragging through `edit`), so
// the map is drawn by one piece of code (Allegra, 2026-12-22).
import type React from 'react'
import { GEO } from '../diagramPack'
import type { MapBox, MapModel } from './model'
import { bottomBand, dotRows, FRAME, inside, overlaps, U, type Layout } from './layout'
import { LABEL_LINE, labelHeight } from './measure'

/** The lab's extras: drag handles and the overlap / doesn't-fit warnings. */
export interface EditHooks {
  start: (id: string, mode: 'move' | 'resize') => (e: React.PointerEvent) => void
}

export interface DrawingProps {
  model: MapModel
  layout: Layout
  /** The id open in the card (a concept or a document), or null. */
  selected: string | null
  /** A box or a dot was clicked: open it. */
  onOpen: (id: string) => void
  edit?: EditHooks
}

/** The drawing's size in px, from the top-level boxes. */
export function drawingSize(model: MapModel, layout: Layout) {
  return {
    width: Math.max(...model.roots.map((r) => layout[r.id].x + layout[r.id].w)) * U,
    height: Math.max(...model.roots.map((r) => layout[r.id].y + layout[r.id].h)) * U,
  }
}

export function MapDrawing({ model, layout, selected, onOpen, edit }: DrawingProps) {
  const { width, height } = drawingSize(model, layout)
  return (
    <div className="map-drawing" style={{ width, height }}>
      {model.roots.map((b) => (
        <Box key={b.id} box={b} siblings={model.roots} layout={layout}
          selected={selected} onOpen={onOpen} edit={edit} />
      ))}
    </div>
  )
}

function Box({ box, siblings, layout, selected, onOpen, edit }: {
  box: MapBox; siblings: MapBox[]; layout: Layout
  selected: string | null; onOpen: (id: string) => void; edit?: EditHooks
}) {
  const r = layout[box.id]
  const area = inside(box, r, labelHeight)
  // Warnings only while arranging: red overlaps a sibling, orange a sub-concept no
  // longer fits (the label grew when the box was narrowed).
  const clash = edit && siblings.some((s) => s !== box && overlaps(r, layout[s.id]))
  const crowded = edit && box.children.some((c) => {
    const k = layout[c.id]
    return k.x < area.x0 || k.y < area.y0 || k.x + k.w > area.x1 || k.y + k.h > area.y1
  })
  const rows = dotRows(box, r.w)
  const open = (id: string) => (e: React.MouseEvent) => { e.stopPropagation(); onOpen(id) }
  return (
    <div className={`map-box${clash ? ' clash' : ''}${crowded ? ' crowded' : ''}${selected === box.id ? ' selected' : ''}`}
      style={{ left: r.x * U, top: r.y * U, width: r.w * U, height: r.h * U, borderWidth: GEO.border }}
      onPointerDown={edit?.start(box.id, 'move')} onClick={open(box.id)}>
      <div className="map-label" style={{ left: FRAME, top: FRAME, width: r.w * U - 2 * FRAME, lineHeight: `${LABEL_LINE}px` }}>
        {box.label}
      </div>
      {box.children.map((c) => (
        <Box key={c.id} box={c} siblings={box.children} layout={layout}
          selected={selected} onOpen={onOpen} edit={edit} />
      ))}
      {box.docs.length > 0 && (
        // One dot per unit, in the band along the bottom (layout.ts).
        <div className="map-dots" style={{ left: U, top: (r.h - bottomBand(box, r.w)) * U, width: (r.w - 2) * U, height: rows * U }}>
          {box.docs.map((d) => (
            <button key={d.id} type="button" aria-label={d.label} title={d.label}
              className={`map-dot${selected === d.id ? ' selected' : ''}`}
              onPointerDown={(e) => e.stopPropagation()} onClick={open(d.id)}
              style={{ width: GEO.dot, height: GEO.dot, margin: GEO.dotGap / 2 }} />
          ))}
        </div>
      )}
      {edit && <div className="map-resize" onPointerDown={edit.start(box.id, 'resize')} />}
    </div>
  )
}

