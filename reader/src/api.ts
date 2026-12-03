// The reader's two calls, and nothing else. This file was the curator app's whole API
// client (curation_mechanisms/ui/src/api.ts); when the reader moved here (2026-12-02) only
// the read surface came with it, so this public repo names no curator endpoint.
import type { Readable, ReadGraph } from './types'
import { profile } from './profile'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch('/api' + path, init)
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`${init?.method ?? 'GET'} ${path} → ${res.status} ${detail}`)
  }
  return res.json() as Promise<T>
}

// A file sitting beside the built viewer, not an endpoint. `BASE_URL` is Vite's
// `base` ('/field-guides/fgttfo/' in the blog build, '/' everywhere else), so this
// is absolute; a relative './read-graph.json' would resolve against the DOCUMENT's
// URL and miss if anyone ever landed on the directory without its trailing slash.
//
// `cache: 'no-cache'` (2026-12-02): the browser must ASK the server before reusing its
// copy. GitHub Pages sends `max-age=600`, so without this a returning reader kept the
// old graph for ten minutes after a publish, the new remark wasn't in it, and clicking
// "Read" on it bounced them back to the tree. Unchanged, the server answers 304 Not
// Modified: a few hundred bytes, not the whole graph again.
async function staticFile<T>(name: string): Promise<T> {
  const url = import.meta.env.BASE_URL + name
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`GET ${url} → ${res.status}`)
  return res.json() as Promise<T>
}

// ---------------------------------------------------------------------------
// The READ surface — the reader's two calls, and the ONLY two the published viewer
// may contain. Standalone named exports rather than methods on `api`, because
// `Viewer.tsx` imports these by name and Rollup cannot tree-shake properties off a
// referenced object literal: importing `api` shipped the path of every curator
// endpoint, `/admin/*` included, into the public bundle (PUBLIC_SURFACE_AUDIT.md §5).
// `api` still references them below, so no curator call site changes.
// ---------------------------------------------------------------------------

/** The reader's whole view: field nodes, PUBLIC artifacts, and the edges among them.
 *
 *  Where it comes from is `profile.graphSource` (TWO_VIEWERS.md): the guide asks its
 *  own API; the blog build reads the file `export_guide.py` wrote beside it, because
 *  the published viewer has no server at all. Same shape either way, so `Viewer.tsx`
 *  calls this without knowing which deployment it is. */
export const readGraph = (): Promise<ReadGraph> =>
  profile.graphSource === 'static'
    ? staticFile<ReadGraph>('read-graph.json')
    : req<ReadGraph>('/read/graph')

/** The reader's on-demand full text for a document — the same fetch the curator gets,
 *  but on the read surface so a reader never touches a curator route. Only ever called
 *  where `profile.fullText`; the blog build drops the fetch entirely. */
export const readReadable = (id: string) => req<Readable>(`/read/documents/${id}/readable`)
