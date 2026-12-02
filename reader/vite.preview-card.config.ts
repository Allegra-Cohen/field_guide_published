import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// THE LINK-PREVIEW CARD BUILD. `npm run build:preview-cards`.
//
// Produces a page that draws ONE remark's diagram at 1200×630 with its title underneath,
// so `make_preview_cards.mjs` can photograph it. See writeups/LINK_PREVIEWS.md.
//
// **THIS BUILD IS NEVER PUBLISHED.** `export_guide.py` copies `dist-viewer/` and only
// `dist-viewer/`; nothing here reaches the blog, and `ui/dist-preview-cards/` is in
// .gitignore. That is deliberate and it is Allegra's call — the mechanism that makes the
// pictures should not be public or discoverable. It also means this file is free of every
// constraint the published build carries: no profile alias, no curator-route audit, no
// argument about what may ship, because nothing here ships.
export default defineConfig({
  plugins: [react()],

  // Its own entry HTML, like the viewer's. The root rather than a `rollupOptions.input`
  // so the build emits a plain `index.html` the generator can serve from a directory.
  root: path.resolve(__dirname, 'preview-card'),

  // RELATIVE, unlike the viewer's absolute `/field-guide/read/`. This is served from the
  // root of a throwaway local server, not mounted inside a site — and `PreviewCard.tsx`
  // fetches `BASE_URL + 'read-graph.json'`, so the graph the generator copies in beside
  // the build is found without anyone configuring a path.
  base: './',

  build: {
    outDir: path.resolve(__dirname, 'dist-preview-cards'),
    emptyOutDir: true,
  },
})
