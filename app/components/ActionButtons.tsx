"use client";

import { useState } from "react";
import { EmailSignup } from "./EmailSignup";
import { InlineGumdrop } from "./Gumdrop";

// The home page's bottom-right Subscribe button (the Guide's purple): only a button
// until clicked, then the signup form slides open above it. Contribute and Submit a
// Correction used to sit beside it; they were dropped for links on the About page
// (Allegra, 2026-12-01).

export function ActionButtons() {
  const [subscribing, setSubscribing] = useState(false);

  return (
    <div className="fg-actions">
      {/* grid-template-rows 0fr → 1fr: the form slides rather than pops. */}
      <div className={`fg-actions-form${subscribing ? " open" : ""}`} aria-hidden={!subscribing}>
        <div className="fg-actions-form-clip">
          <div className="fg-signup-small fg-actions-form-inner">
            {subscribing && <EmailSignup label="Get notified about new entries" />}
          </div>
        </div>
      </div>

      <div className="fg-actions-row">
        <InlineGumdrop />
        <button type="button" className="fg-action" aria-expanded={subscribing}
                style={{ "--btn": "var(--guide-purple)" } as React.CSSProperties}
                onClick={() => setSubscribing((s) => !s)}>
          {subscribing ? "Close" : "Subscribe"}
        </button>
      </div>
    </div>
  );
}
