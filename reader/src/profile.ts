// WHICH DEPLOYMENT THIS IS. Design: TWO_VIEWERS.md; plan: PUBLISHING_PLAN.md §0.
//
// The reader's viewer ships twice — the guide's own, and a static build hosted on the
// blog — from ONE `Viewer.tsx`. The differences between them are DATA, not a diff:
// this file holds the guide's values, `profile.blog.ts` holds the blog's, and
// `vite.viewer.config.ts` aliases `./profile` → `./profile.blog` for the blog build.
// Anything not named here is shared by construction, so a change to the graph viz
// reaches both builds with nothing to merge and no chance of the Curator toggle
// reappearing in public.
//
// THE RULE: a difference must be expressible as a value in `Profile`. When one can't
// be, reshape the component until it can — never fork the file. Two copies of a
// component and the guarantee is gone.
//
// These are the guide's values, and they are exactly today's behaviour: threading the
// profile through must change nothing about how the guide's own reader looks or acts.
export type Profile = {
  /** Header title. */
  title: string
  /** The curator toggle — `null` on the blog, where there is no curator app. */
  curatorHref: string | null
  /**
   * The way OUT of the viewer, drawn in the header: the eye icon and, beside it,
   * `label` as visible words. `null` in the guide, which has nothing around it to
   * leave for.
   *
   * When this is set it REPLACES `title` in the header rather than sitting next to it.
   * The left of the header answers one question, and which question depends on the
   * deployment: inside the guide it says what this is, on the blog it says how to get
   * back. `label` is therefore read aloud as well as shown, so it must read as a
   * destination ("Back to See What U Think"), not as a name.
   */
  /**
   * Where "← Back to the Guide" goes when it is the first thing in the reading trail.
   *
   * `null` in the guide: there is nowhere else, so the button clears the trail and
   * `RemarkList` comes back. The blog sets `/field-guides`, because that page now IS
   * the list of remarks — same remarks, same order — which makes the viewer's own copy
   * redundant there and, more to the point, a dead end that loses the reader the page
   * they came from. See blog/app/field-guides/page.tsx.
   */
  remarkListHref: string | null
  /** Where the graph comes from. */
  graphSource: 'api' | 'static'
  /**
   * Whether opening a document re-fetches its full text from the read surface.
   *
   * The odd one out: the other four fields gate PRESENTATION, this one gates CODE.
   * The guide keeps the fetch — fetching a document privately for oneself is what the
   * curator app has always done. The blog drops it, because doing it publicly means
   * re-fetching and re-displaying publishers' text to every visitor, which is a
   * different act. Where this is false, the document panel ends in the jade
   * `Open full text ↗` button instead.
   */
  fullText: boolean
  /**
   * The contributors page, which a jade attribution chip (remark byline, summary
   * chip) links to as `<contributorsHref>#<handle, lowercased>`. Added 2026-12-02.
   *
   * `null` in the guide: the curator app has no contributors page, so the chips stay
   * plain labels. The published site has one (/contributors/), with an anchor per
   * contributor keyed by the same handle (lib/contributors.ts over there).
   */
  contributorsHref: string | null
  /**
   * The Subscribe button, top-right as on every page of the published site
   * (components/Subscribe.tsx). Added 2026-12-07. Off in the guide's own reader (the
   * curator app has no mailing list); on in the published build.
   */
  subscribe: boolean
}

export const profile: Profile = {
  title: 'Field Guide',
  curatorHref: '/',
  remarkListHref: null,
  graphSource: 'api',
  fullText: true,
  contributorsHref: null,
  subscribe: false,
}
