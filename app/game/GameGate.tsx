"use client";

import type { ReactNode } from "react";
import { EmailSignup } from "@/app/components/EmailSignup";
import { useCurrentGame } from "@/app/components/useCurrentGame";

// /game/ plays the current seasonal game while one is running, and otherwise says the
// game has ended and offers the mailing list (Allegra's wording, 2026-12-16). Decided in
// the browser by the visitor's own clock (lib/seasonal.ts); nothing shows until then, so
// a late visitor never glimpses a game that has ended.

export function GameGate({ children }: { children: ReactNode }) {
  const game = useCurrentGame();

  if (game === undefined) return null;
  if (game) return <>{children}</>;
  return (
    // At the top, centred across the space beside the sidebar, with the space a page's
    // heading gets above it (about/page.tsx's h1 margin) (Allegra, 2026-12-16).
    // Centring inside the form is globals.css `.game-ended`, so the shared EmailSignup
    // is left as it is elsewhere.
    <div className="game-ended flex justify-center" style={{ marginTop: "clamp(0.5rem, 1.5vw, 2rem)" }}>
      <div className="max-w-md">
        <EmailSignup label="This game has ended. Subscribe to our mailing list to hear about the next one!" />
      </div>
    </div>
  );
}
