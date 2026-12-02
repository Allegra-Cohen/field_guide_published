/** Site-wide constants shared by the root layout, page metadata and the sitemap. */

export const SITE_URL = "https://fieldguidetothinking.com";
export const SITE_NAME = "Field Guide to Thinking for Ourselves";
export const SITE_TITLE = "Field Guide to Thinking for Ourselves in the Age of AI";
export const SITE_DESCRIPTION =
  "Underneath fears about rogue AI, labor market collapse and gradual disempowerment, there's a deeper worry: As machines become more capable, will humans be able to keep thinking for ourselves? It's a complicated question, but the Field Guide to Thinking for Ourselves has answers. 100% human-written, on topics from education to collective intelligence.";

// The link-preview image for the site's own pages (home, About, Contributors): the logo
// on its cream background (publicity/guide_logo_background.png), with the cream
// extended sideways to 1200x630 so wide previews don't crop the head (2026-12-02).
// The posts under /read/ keep their own drawn diagram cards (export_guide.py).
// Next REPLACES `openGraph` wholesale when a page sets its own, so any page that does
// must spread this back in.
export const OG_IMAGE = {
  url: "/og-logo.png",
  width: 1200,
  height: 630,
  alt: "The Field Guide to Thinking for Ourselves logo",
};
