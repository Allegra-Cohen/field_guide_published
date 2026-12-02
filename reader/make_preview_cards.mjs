#!/usr/bin/env node
// Photograph one link-preview card per named remark.
//
//     node make_preview_cards.mjs            # after build:viewer and build:preview-cards
//
// Writes `dist-viewer/<name>/preview-card.png`, which `export_guide.py` then carries into
// the blog with the rest of the build. See writeups/LINK_PREVIEWS.md for why this is a
// browser and not a rendering library: the diagram lays itself out by measuring text in
// the DOM, so its geometry only exists once a real engine has drawn it.
//
// ORDER IS LOAD-BEARING, and circular-looking until you see why:
//
//     npm run build:viewer                 in field_guide_published/reader/
//     python3 export_guide.py --no-copy    (curation_mechanisms) writes read-graph.json into dist-viewer/
//     npm run build:preview-cards          in field_guide_published/reader/
//     node make_preview_cards.mjs          draws from that payload
//     python3 export_guide.py              writes the tags, checks, copies
//
// The cards are drawn FROM the payload the export writes, so the export runs twice — once
// to produce the graph, once to publish what was drawn from it. And `vite build` runs with
// `emptyOutDir`, so running `build:viewer` after this point DELETES every PNG. The full
// loop with its reasoning is writeups/REPUBLISH.md.
//
// PUBLISHED CARDS USUALLY AREN'T REDRAWN UNLESS ALLEGRA WANTS THEM TO BE (2026-12-02).
// A post's thumbnail is what it has looked like wherever it was shared, so a republish
// shouldn't quietly change it because the graph around the post grew. A remark that
// already has a card on the live site gets THAT card copied into the build; only remarks
// without one are drawn. To redraw on purpose:
//
//     node make_preview_cards.mjs --redraw the-neurorights            # one
//     node make_preview_cards.mjs --redraw the-neurorights,dyads      # several
//
// Either way every named remark ends up with a card in dist-viewer/, so export_guide.py's
// `check_cards` and its wholesale copy into the site are unchanged.

import { createServer } from 'node:http'
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CARDS = path.join(HERE, 'dist-preview-cards')
const VIEWER = path.join(HERE, 'dist-viewer')
const SLUGS = path.join(HERE, 'src', 'remarkSlugs.json')
// The live site's reader folder, where the published cards are: export_guide.py's
// DEFAULT_DEST. PUBLISHED_READ overrides it, as CHROME_PATH does Chrome's.
const PUBLISHED = process.env.PUBLISHED_READ
  ?? path.join(HERE, '..', 'public', 'read')

/** `--redraw a,b` and/or `--redraw a --redraw b` → the set of names to draw anyway. */
function redrawArg(argv) {
  const names = new Set()
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--redraw' && argv[i + 1]) {
      for (const n of argv[++i].split(',')) if (n.trim()) names.add(n.trim())
    } else {
      throw new Error(`unknown argument ${argv[i]} (the only option is --redraw <name>[,<name>…])`)
    }
  }
  return names
}

// The Chrome already on this machine — Allegra's call, and it saves a ~300MB Chromium
// download into node_modules for a step that runs a few times a month. The cost is that
// this path is a fact about her laptop rather than about the project, so it fails loudly
// and says what to do rather than throwing something about a missing executable.
const CHROME = process.env.CHROME_PATH
  ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

// 1200×630 is what every preview crops toward; deviceScaleFactor 2 so the result is sharp
// on the retina screens most of these links get opened on.
const WIDTH = 1200
const HEIGHT = 630
const SCALE = 2

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
                '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }

/** Serve `dist-preview-cards/` on an ephemeral port.
 *
 *  Not `file://`: the page fetches `read-graph.json`, and a fetch from a file:// origin is
 *  blocked. A throwaway server is the smallest thing that makes the page behave the way it
 *  will when the real one is drawn.
 */
function serve(dir) {
  const server = createServer(async (req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    const file = path.join(dir, rel === '/' ? 'index.html' : rel)
    if (!file.startsWith(dir)) { res.writeHead(403).end(); return }
    try {
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
      res.end(body)
    } catch { res.writeHead(404).end('not found') }
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }))
  })
}

async function main() {
  for (const [what, where] of [['the viewer build', VIEWER], ['the card build', CARDS]]) {
    if (!existsSync(where)) {
      console.error(`no ${what} at ${where}.\n` +
        'Run `npm run build:viewer` and `npm run build:preview-cards` first, in that order.')
      return 1
    }
  }
  if (!existsSync(CHROME)) {
    console.error(`no Chrome at ${CHROME}.\n` +
      'Set CHROME_PATH to your Chrome binary, or install Chrome.')
    return 1
  }

  // The card page reads the graph from beside itself; the authoritative copy is the one
  // the export just wrote into the viewer build, so the card is always drawn from exactly
  // the payload being published rather than from anything staler.
  const graph = path.join(VIEWER, 'read-graph.json')
  if (!existsSync(graph)) {
    console.error(`no ${graph}. Run \`python3 export_guide.py --no-copy\` first — it is ` +
      'what writes the payload the cards are drawn from.')
    return 1
  }
  await copyFile(graph, path.join(CARDS, 'read-graph.json'))

  const slugs = JSON.parse(await readFile(SLUGS, 'utf8'))
  const all = Object.keys(slugs)
  if (all.length === 0) { console.log('no named remarks — nothing to draw.'); return 0 }

  let redraw
  try { redraw = redrawArg(process.argv.slice(2)) } catch (e) { console.error(e.message); return 1 }
  const unknown = [...redraw].filter((n) => !all.includes(n))
  if (unknown.length) {
    console.error(`--redraw names no remark in remarkSlugs.json: ${unknown.join(', ')}`)
    return 1
  }

  // Keep every published card unless asked to redraw it.
  const names = []
  let kept = 0
  for (const name of all) {
    const live = path.join(PUBLISHED, name, 'preview-card.png')
    if (!redraw.has(name) && existsSync(live)) {
      const out = path.join(VIEWER, name)
      await mkdir(out, { recursive: true })
      await copyFile(live, path.join(out, 'preview-card.png'))
      console.log(`  ${name}/preview-card.png  (kept the published card)`)
      kept++
    } else {
      names.push(name)
    }
  }
  if (names.length === 0) { console.log(`${kept} published cards kept, none drawn.`); return 0 }

  const { server, port } = await serve(CARDS)
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--font-render-hinting=none'],
  })

  let failed = 0
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: SCALE })

    for (const name of names) {
      const url = `http://127.0.0.1:${port}/?name=${encodeURIComponent(name)}`
      await page.goto(url, { waitUntil: 'networkidle0' })

      // WAIT FOR THE PAGE TO SAY IT IS FINISHED, never for a timeout. `data-pc-ready`
      // goes to 1 only once the diagram has been built AND the webfonts have loaded —
      // and the fonts are what the diagram measured itself against, so a capture before
      // them is a picture of a layout that is about to change. See PreviewCard.tsx.
      await page.waitForSelector('.pc-card[data-pc-ready="1"]', { timeout: 15000 })

      const ok = await page.$eval('.pc-card', (el) => el.dataset.pcOk === '1')
      if (!ok) {
        console.error(`  ${name}: the card says it could not draw this remark — is the ` +
          'id in remarkSlugs.json still in the published graph?')
        failed++
        continue
      }

      const out = path.join(VIEWER, name)
      await mkdir(out, { recursive: true })
      const shot = await page.$('.pc-card')
      await writeFile(path.join(out, 'preview-card.png'), await shot.screenshot())
      console.log(`  ${name}/preview-card.png`)
    }
  } finally {
    await browser.close()
    server.close()
  }

  console.log(`${kept} published cards kept; ${names.length - failed} of ${names.length} drawn.`)
  return failed ? 1 : 0
}

process.exit(await main())
