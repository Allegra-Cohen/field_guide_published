// THE SHARED STYLESHEETS FIRST, in the reader's order (styles.css, then viewer.css), so
// the card's own previewCard.css — pulled in by PreviewCard.tsx below — comes after them
// and its overrides win. viewer.css holds the diagram's rules (.tp-box, .tp-dots, …),
// split out of styles.css for the reader; without it the card drew boxes and dots as
// flat unstyled pills (found 2026-12-02, the first card drawn since that split).
import './base.css'
import './styles.css'
import './viewer.css'
// The title's face, bundled like the reader's (never fetched from Google).
import '@fontsource/arvo/latin-700.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import PreviewCard from './PreviewCard'

// The link-preview card's entry — its own file for the same reason `viewer-main.tsx` is
// its own file: whatever this imports is what gets packaged, and this must pull in the
// diagram and nothing else. See PreviewCard.tsx.
//
// NOT StrictMode, deliberately, and this is the one place that matters. StrictMode
// double-invokes effects in development; the diagram measures its labels in an effect and
// re-lays itself from the result, and the generator screenshots the moment the card says
// it is ready. A second pass firing after that signal is a photograph of a page that was
// still moving. The reader's build keeps StrictMode — there, nothing is holding a camera.
ReactDOM.createRoot(document.getElementById('root')!).render(<PreviewCard />)
