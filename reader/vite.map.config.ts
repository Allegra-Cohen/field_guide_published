import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// THE MAP BUILD — the drawing + card for the site's /map/ (Allegra, 2026-12-22).
// `npm run build:map`, then commit public/map-app/. See howto.md "Update the map".
//
// Its own build rather than a Next component, for the same two reasons the reader has
// one: the card must get the PUBLISHED profile (no curator links, no full-text fetch),
// and this code must run on this folder's React, not the site's. Both come from the
// same alias as vite.viewer.config.ts (see its note on why it is a regex).
export default defineConfig({
  plugins: [react()],
  base: '/map-app/',
  resolve: {
    alias: [{ find: /^\.\.?\/profile$/, replacement: path.resolve(__dirname, 'src/profile.blog.ts') }],
  },
  build: {
    outDir: path.resolve(__dirname, '../public/map-app'),
    // NOT emptied: the folder also holds layout.json, which the map lab writes and
    // this build must never delete. Fixed file names, so each build overwrites the last
    // and app/map/page.tsx can name them.
    emptyOutDir: false,
    sourcemap: false,   // as vite.viewer.config.ts: never ship the source
    rollupOptions: {
      input: path.resolve(__dirname, 'src/map/map-main.tsx'),
      output: {
        entryFileNames: 'map.js',
        chunkFileNames: 'map-[name].js',
        assetFileNames: (a) => (a.names?.[0]?.endsWith('.css') ? 'map.css' : 'map-[name][extname]'),
      },
    },
  },
})
