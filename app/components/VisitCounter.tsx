"use client";

import { useEffect } from "react";

/** The GoatCounter site: the blog's own (`seewhatuthink`), decided 2026-12-01 —
 *  one account for both sites. */
const SITE_CODE = "seewhatuthink";

/**
 * Counts one visit to the page it's mounted on, at GoatCounter. Renders nothing.
 * PORTED from the blog (blog/app/components/VisitCounter.tsx); same checks, see there
 * for the reasoning: nothing in development, nothing under Do Not Track / Global Privacy
 * Control, one script per document. GoatCounter sets no cookie and stores no IP or
 * User-Agent.
 *
 * Mounted on the splash page (`/`) and the guide (`/guide/`) only (Allegra,
 * 2026-12-01; the guide moved to /guide/ 2026-12-02), so the dashboard shows how many
 * click through from one to the other.
 *
 * ONE CHANGE FROM THE BLOG: the path is recorded WITH THE HOST
 * (`fieldguidetothinking.com/`), because this account also counts the blog, and a
 * bare `/` would be indistinguishable from the blog's home page in the dashboard.
 */
export function VisitCounter() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    // The built site previewed locally (`out/` served on localhost) is a production
    // build too, so NODE_ENV alone doesn't stop it counting.
    if (location.hostname !== "fieldguidetothinking.com") return;

    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    const dnt = nav.doNotTrack ?? (window as { doNotTrack?: string }).doNotTrack;
    if (dnt === "1" || dnt === "yes" || nav.globalPrivacyControl) return;

    if (document.querySelector("script[data-goatcounter]")) return;

    (window as { goatcounter?: object }).goatcounter = {
      path: (p: string) => location.host + p,
    };

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.setAttribute("data-goatcounter", `https://${SITE_CODE}.goatcounter.com/count`);
    document.body.appendChild(script);
  }, []);

  return null;
}
