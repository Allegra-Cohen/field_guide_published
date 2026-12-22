// THE READER'S OWN CARD on the map: SideCard and its model imported as-is from the
// reader (option 2a, Allegra 2026-12-21), with the reader's stylesheets (loaded by
// whoever mounts this: map-main.tsx on the site, the lab's main.tsx). Wrapped in the
// reader's `tp-card-floating`, so it is the reader's card exactly: size, lavender
// header, padding, type.
import { useCallback, useMemo, useState } from 'react'
import SideCard from '../components/SideCard'
import { buildModel as buildReadModel } from '../readModel'
import { remarkPageHref } from '../remarkNames'
import type { ReadGraph } from '../types'

/** The card's state, as the reader keeps it (Viewer.tsx): a stack of what's been
 *  opened, the last one showing. Opening the one already showing closes the card. An
 *  ARTICLE (a link in a description) opens its own page in a new tab instead. */
export function useCard(graph: ReadGraph) {
  const model = useMemo(() => buildReadModel(graph), [graph])
  const [stack, setStack] = useState<string[]>([])
  const open = useCallback((id: string) => {
    const page = remarkPageHref(id)
    if (page) { window.open(page, '_blank', 'noopener'); return }
    if (!model.nodeById.has(id)) return
    setStack((s) => (s.at(-1) === id ? [] : [...s, id]))
  }, [model])
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), [])
  const close = useCallback(() => setStack([]), [])
  const linkLabel = useCallback((id: string) =>
    model.nodeById.get(id)?.label ?? model.artifactById.get(id)?.label ?? null, [model])
  return { model, current: stack.at(-1) ?? null, open, back, close, linkLabel, canGoBack: stack.length > 1 }
}

export function Card({ card }: { card: ReturnType<typeof useCard> }) {
  if (!card.current) return null
  return (
    <div className="tp-card-floating">
      <SideCard id={card.current} model={card.model} canGoBack={card.canGoBack}
        onOpen={card.open} onBack={card.back} onClose={card.close}
        linkLabel={card.linkLabel} onCite={card.open} />
    </div>
  )
}
