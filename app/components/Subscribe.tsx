"use client";

import { useEffect, useRef, useState } from "react";
import { EmailSignup } from "./EmailSignup";

// SUBSCRIBE, IN ONE PLACE ON EVERY PAGE (Allegra, 2026-12-07): a purple button at the
// page's top-right corner, phones included. It scrolls away with the page rather than
// floating over the text. It opens the signup form just under it. It replaces the Guide page's bottom-right button and the About page's form
// column. The post pages (the reader, a separate build) have their own copy of the
// button that looks the same: reader/src/components/Subscribe.tsx.
//
// Rendered at the end of the masthead menu (Masthead.tsx), next to Map (2026-12-21).

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);
  return ref;
}

/** The form, sliding open (grid rows 0fr → 1fr) under whatever opened it. */
function Dropdown({ open }: { open: boolean }) {
  return (
    <div className={`fg-actions-form${open ? " open" : ""}`} aria-hidden={!open}>
      <div className="fg-actions-form-clip">
        <div className="fg-signup-small fg-actions-form-inner">
          {open && <EmailSignup label="Get notified about new entries" />}
        </div>
      </div>
    </div>
  );
}

/** The button in the top-right corner. `className` places it for the page's
 *  phone/desktop switch (Sidebar.tsx). */
export function SubscribeCorner({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  return (
    <div ref={ref} className={`fg-subscribe-corner ${className}`}>
      <button type="button" className="fg-action" aria-expanded={open}
              onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Subscribe"}
      </button>
      <Dropdown open={open} />
    </div>
  );
}
