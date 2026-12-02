import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// THE BLOG BUILD — the published viewer at
// www.seewhatuthink.com/field-guides/fgttfo/. `npm run build:viewer`.
//
// Same source as the guide's reader, down to the file: what makes this build the
// blog's rather than the guide's is the ALIAS below and nothing else (TWO_VIEWERS.md).
// Everything after it is mechanical. `vite.config.ts` — the curator build — is
// untouched by all of this; there `./profile` resolves normally, to the guide's values.
export default defineConfig({
  plugins: [react()],

  // The entry is `viewer/index.html`, whose only import is `Viewer` — see
  // `src/viewer-main.tsx` for why that isn't `main.tsx`. It's the ROOT rather than a
  // `rollupOptions.input` so the build emits `dist-viewer/index.html`: the published
  // URL is a directory, and `…/fgttfo/viewer.html` would be a permanent wart on it.
  root: path.resolve(__dirname, 'viewer'),

  // Absolute: the field guide's own site (fieldguidetothinking.com, repo
  // `field_guide_published`) serves the reader at /read/. Was `/field-guide/read/` on the
  // blog until the site split (2026-12-01). Every emitted asset URL, and
  // `read-graph.json` in `api.ts`, hangs off this — and it MUST agree with PUBLIC_PATH in
  // pipeline/publishing/export_guide.py.
  base: '/read/',

  resolve: {
    // THE ONE LINE. A REGEX, not the string `'./profile'` that PUBLISHING_PLAN.md §3
    // and TWO_VIEWERS.md both write: a Vite string alias matches the specifier AS
    // AUTHORED, and the two importers author it differently — `Viewer.tsx` lives in
    // `components/` so it writes `'../profile'`, `api.ts` lives in `src/` so it writes
    // `'./profile'`. One string key cannot match both, and the failure is SILENT: the
    // build would quietly keep the guide's profile, curator toggle and all. Hence the
    // `view-toggle` grep in the verification steps — it is what catches a no-op here.
    alias: [{
      find: /^\.\.?\/profile$/,
      replacement: path.resolve(__dirname, 'src/profile.blog.ts'),
    }],
  },

  build: {
    outDir: path.resolve(__dirname, 'dist-viewer'),
    emptyOutDir: true,   // outDir is outside root, so Vite asks before clearing it
    // Already Vite's default. Pinned so an unrelated config edit can't flip it on:
    // a source map ships the original TypeScript, comments and all, into a public
    // repo whose history is permanent (PUBLIC_SURFACE_AUDIT.md §5).
    sourcemap: false,
  },
})
