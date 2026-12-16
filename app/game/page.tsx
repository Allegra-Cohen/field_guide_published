import { Sidebar } from "@/app/components/Sidebar";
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
    <div className="grid grid-cols-1 lg:grid-cols-[var(--left-col)_minmax(0,1fr)] min-h-screen">
      <Sidebar />
      <main className="py-6 px-4 lg:py-10 lg:px-8">
        <VisitCounter />
        <GameGate>
          <MatchingGame />
        </GameGate>
      </main>
    </div>
  );
}
