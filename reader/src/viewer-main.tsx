import React from 'react'
import ReactDOM from 'react-dom/client'
import Viewer from './components/Viewer'

// THE READING TYPE, BUNDLED — the exact faces viewer/index.html used to fetch from
// fonts.googleapis.com, in the exact weights (EB Garamond 400/600 and 400 italic, Arvo
// 400/700 — Lato until 2026-12-02) that styles.css asks for by family name.
//
// Self-hosted because the old <link> sent every reader's IP address to Google before a
// word of the guide rendered, which is a heavier disclosure than anything else on the
// site — the blog's own pages have bundled their fonts since they were built (next/font
// in app/layout.tsx). Vite emits these into assets/ beside the JS, so they are served
// from seewhatuthink.com like everything else here.
//
// Latin subsets only: the guide is in English and the full packages carry Cyrillic,
// Greek and Vietnamese at every weight. Imported HERE rather than in styles.css, which
// the curator loads too — its UI stays on --reader-font-sans and has no use for these.
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-400-italic.css'
import '@fontsource/eb-garamond/latin-600.css'
import '@fontsource/eb-garamond/latin-700.css'   // section headings (.md-h1/.md-h2), as the blog
// Arvo: the site's heading face (Allegra, 2026-12-02; was Lato), as in app/layout.tsx.
import '@fontsource/arvo/latin-400.css'
import '@fontsource/arvo/latin-700.css'

import './base.css'
import './styles.css'
// Viewer-exclusive CSS, split out of styles.css so the curator build (main.tsx)
// never has to load it — see viewer.css's own header for the split's reasoning.
import './viewer.css'

// The PUBLISHED viewer's entry point — the whole program, for the build that goes on
// the blog (`vite.viewer.config.ts`, PUBLISHING_PLAN.md §3).
//
// Its own file rather than `main.tsx` with a flag, and this is the point of it:
// `main.tsx` imports `App` and every curator panel so it can switch between them at
// runtime, which would put the entire curator app inside the public bundle whether or
// not any URL reached it. Here `Viewer` is the only import, so it is the only thing
// packaged.
//
// The guide's own reader is unaffected: it still opens as `?view=viewer` through
// `main.tsx`, which is what makes the toggle in the curator header work.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Viewer />
  </React.StrictMode>,
)
