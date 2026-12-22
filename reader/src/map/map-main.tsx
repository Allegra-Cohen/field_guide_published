// ENTRY for the site's /map/ bundle (`npm run build:map` → public/map-app/map.js +
// map.css). A separate Vite build, like the reader's, so the card gets the published
// profile and one React (Allegra, 2026-12-22, option A). See howto.md "Update the map".
//
// IT DOESN'T DRAW ON ITS OWN. The site moves between pages without reloading, so a
// script that drew when it loaded drew only the first time: come to /map/ from another
// page and nothing appeared until a refresh. Instead it offers `window.fgMap.mount`,
// which the page's MapMount (app/map/MapMount.tsx) calls every time /map/ opens, and
// whose return value takes the map down again when the page goes.
import React from 'react'
import ReactDOM from 'react-dom/client'
import '../styles.css'
import '../viewer.css'
import './map.css'
import { MapView } from './MapView'
import { MapMini } from './MapMini'

// Both fetched, not bundled: the graph is the one the reader publishes (so the map is
// current whenever the guide is republished), and the arrangement is the file the
// map lab saves (so re-arranging needs no rebuild). Fetched once per visit.
const get = (url: string) => fetch(url, { cache: 'no-cache' }).then((r) => {
  if (!r.ok) throw new Error(`GET ${url} → ${r.status}`)
  return r.json()
})
let data: Promise<[unknown, { boxes?: Record<string, never> }]> | null = null

/** Draws the map into `root` and the minimap into `mini`; calls `onReady` once both
 *  drawings are in the page, so the page can reveal them together. */
function mount(root: HTMLElement, mini: HTMLElement | null, onReady?: () => void): () => void {
  data ??= Promise.all([get('/read/read-graph.json'), get('/map-app/layout.json')])
  let gone = false
  const roots: ReactDOM.Root[] = []
  data.then(([graph, saved]) => {
    if (gone) return
    const r = ReactDOM.createRoot(root)
    r.render(<React.StrictMode><MapView graph={graph as never} saved={saved.boxes ?? {}} /></React.StrictMode>)
    roots.push(r)
    if (mini) {
      const m = ReactDOM.createRoot(mini)
      m.render(<MapMini graph={graph as never} saved={saved.boxes ?? {}} />)
      roots.push(m)
    }
    // Ready = both drawings are in the page. Checked each frame rather than assumed
    // after a fixed wait: the minimap draws on its SECOND render (it has to measure
    // its width first), and when that lands isn't ours to predict.
    // A box the page doesn't show (display: none: the clickable map on phones, which
    // get only the picture) never draws, having no width to measure, so it isn't waited for.
    const drawn = (el: HTMLElement | null) =>
      !el || el.getClientRects().length === 0 || !!el.querySelector('.map-drawing')
    const check = () => {
      if (gone) return
      if (drawn(root) && drawn(mini)) requestAnimationFrame(() => onReady?.())
      else requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  })
  return () => { gone = true; roots.forEach((r) => r.unmount()) }
}

declare global { interface Window { fgMap?: { mount: typeof mount } } }
window.fgMap = { mount }
window.dispatchEvent(new Event('fgmap-ready'))
