// The Guide's logo, top left of an open remark: the way back to the list of remarks.
// It replaces the "← Back to the Guide" text link (Allegra, 2026-12-01).
//
// THE HOVER BLOB IS PORTED from the blog (~/Documents/blog/app/
// components/HoverBlob.tsx): the same first blob path, the same 0.25 fill and 200ms
// fade, in the site's purple (#6e00b2, the mask's; was the blog's #7346cf). Only the blob is
// ported — the blog's hover label isn't, because nobody asked for a word here.
//
// Where it goes depends on the deployment, the same split `remarkListHref` makes
// everywhere else: on the blog a real <a> to the page holding the list (so it can be
// middle-clicked and copied); in the guide a button that clears the trail, because the
// list is right here.

import logoUrl from '../assets/guide_logo.png'

const BLOB_PATH =
  'M 100 10 C 140 5, 180 30, 185 70 C 190 110, 170 155, 140 175 C 110 195, 60 190, 35 165 C 10 140, 5 100, 15 65 C 25 30, 60 15, 100 10 Z'

export const BLOB_PURPLE = '#6e00b2'

export function GuideLogo({ href, onHome }: { href: string | null; onHome: () => void }) {
  const inner = (
    <>
      <svg className="guide-logo-blob" viewBox="0 0 200 200" preserveAspectRatio="none"
           aria-hidden="true" focusable="false">
        <path d={BLOB_PATH} fill={BLOB_PURPLE} fillOpacity={0.25} />
      </svg>
      <img className="guide-logo-img" src={logoUrl} alt="" />
    </>
  )
  return href
    ? <a className="guide-logo" href={href} aria-label="Back to the Guide">{inner}</a>
    : <button type="button" className="guide-logo" onClick={onHome}
              aria-label="Back to the Guide">{inner}</button>
}
