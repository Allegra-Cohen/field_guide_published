"use client";

import Link from "next/link";
import { Stars, fixedStars } from "./Stars";
import { useCurrentGame } from "./useCurrentGame";

// The splash page's button to the current seasonal game: midnight blue like the game's
// winner screen, with its twinkling stars and a slow pulsing glow. Shown only while a
// game is running (lib/seasonal.ts). It sits ABOVE the triangle, in the page's flow
// (Allegra, 2026-12-16), so it is built into the page whenever the site is built during
// a game — otherwise the drawings would jump down when it appeared. The visitor's own
// clock still decides on load: after the end date it is taken out.

// Fixed, not random, so the button looks the same on every visit.
const STARS = fixedStars(22, 7);

export function GameButton() {
  const game = useCurrentGame("build date");
  if (!game) return null;

  return (
    <Link href="/game/" className="game-button">
      <Stars stars={STARS} />
      <span className="game-button-label">{game.buttonLabel}</span>
    </Link>
  );
}
