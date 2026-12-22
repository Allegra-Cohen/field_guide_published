// The PUBLISHED viewer's values — at fieldguidetothinking.com/read/ since the site split
// (2026-12-01; before that www.seewhatuthink.com/field-guide/read/, and /field-guides/fgttfo/
// before that). Still called the "blog" profile, after where it first lived.
// See `profile.ts` for the type and the reasoning; TWO_VIEWERS.md for the design.
//
// This file is the complete answer to "what does the published viewer do differently?"
// Six fields, no diffing. Keep it that way: a seventh needs a reason, and a difference
// that isn't expressible here means the component needs reshaping, not forking.
//
// The sixth is `remarkListHref` (2026-09-16). Its reason: /field-guides on the blog now
// reproduces the guide's own list of remarks, so the viewer's copy of that list is not
// somewhere a blog reader should be sent back to. Typography was considered for a field
// on the same day and DELIBERATELY NOT ADDED — the reading layout went Lato in both
// builds instead. A difference is worth a field when the deployments genuinely differ;
// when they only happen to, make them the same.
//
// Selected by `vite.viewer.config.ts` (resolve.alias), never at runtime — the curator
// affordance and its URL must not ship inside the public bundle at all.
import type { Profile } from './profile'

export const profile: Profile = {
  // Not drawn anywhere. The blog's header is empty: the site around the guide already
  // says where you are, and the remark carries its own way back. Kept because it is what
  // this deployment IS, and the next thing that needs to name it (a document <title>, an
  // OG tag) should read it from here.
  title: 'Field Guide to Thinking For Ourselves',
  curatorHref: null,
  // The list is the published site's /articles/ (Allegra, 2026-12-22; was /guide/,
  // which now only redirects home; before that the site's `/`, and the blog's /field-guide).
  remarkListHref: '/articles/',
  graphSource: 'static',
  fullText: false,
  // The seventh (2026-12-02). Its reason: only the published site HAS a contributors
  // page, so only here can a byline chip go to its author.
  contributorsHref: '/contributors/',
  subscribe: true,
}
