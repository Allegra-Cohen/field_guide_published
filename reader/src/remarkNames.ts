// THE GUIDE'S ARTICLES BY PUBLIC NAME. `remarkSlugs.json` maps name -> id (a
// hand-written file compiled into the bundle; see the `?open=` effect in Viewer.tsx for
// why it isn't a field in the payload). Moved here from Viewer.tsx (2026-12-22) so the
// concept card can link an article's page too.
import remarkSlugs from './remarkSlugs.json'
import { profile } from './profile'

export const REMARK_SLUGS: Record<string, string> = remarkSlugs

/** id -> name. Built once. Only one name can be the canonical one for a remark; if a
 *  remark has two (an old name kept alive beside a new one), the LAST entry wins, which
 *  is the same rule the blog's list uses when it builds its links. */
export const REMARK_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(REMARK_SLUGS).map(([name, id]) => [id, name]))

/** An article's own published page, `/read/<name>/`, or null where there is none: a
 *  remark with no name, or any build but the published one (`graphSource: 'static'`;
 *  the per-article folders exist only there, written by export_guide.py). A literal
 *  `/read/`, not Vite's BASE_URL, so it also works from the site's /map/ page, which is
 *  not a Vite build; it is the published reader's mount (vite.viewer.config.ts `base`). */
export function remarkPageHref(id: string): string | null {
  const name = REMARK_NAMES[id]
  return name && profile.graphSource === 'static' ? `/read/${name}/` : null
}
