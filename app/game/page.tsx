import { MatchingGame } from "./MatchingGame";
import { GameGate } from "./GameGate";
import { VisitCounter } from "@/app/components/VisitCounter";

// The New Year's matching game (Allegra, 2026-12): eight pairs of drawings, each
// with a fact from the Guide's posts. Linked from the splash page while it runs
// (lib/seasonal.ts); always kept out of search engines, because it is temporary.
export const metadata = {
  title: "Happy New Year",
  alternates: { canonical: "/game/" },
  robots: { index: false, follow: false },
};

export default function NyePage() {
  return (
    <>
      <main className="page-frame pt-4 pb-8 lg:pt-8 lg:pb-12">
        <VisitCounter />
        <GameGate>
          <MatchingGame />
        </GameGate>
      </main>
    </>
  );
}
