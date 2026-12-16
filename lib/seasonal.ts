// SEASONAL GAMES (Allegra, 2026-12-16): short holiday games that run for a week or two.
//
// One entry per game. While a game is running, the splash page shows its starry button
// and /game/ plays it. Once it ends, the button disappears and /game/ says it has ended
// and offers the mailing list. Both are decided IN THE VISITOR'S BROWSER at load, by
// their own clock, so a game comes down on its end date without anyone redeploying.
//
// To add the next game: put it in app/game/, add an entry here, and point
// app/game/page.tsx at it. /game/ is always the current game's address.

export type SeasonalGame = {
  /** For your own reference; not shown. */
  id: string;
  /** The splash page button's text. */
  buttonLabel: string;
  /** First day it runs, YYYY-MM-DD, from midnight local time. */
  start: string;
  /** The day it is GONE, YYYY-MM-DD: it ends at midnight starting that day. */
  end: string;
};

export const SEASONAL_GAMES: SeasonalGame[] = [
  { id: "nye-2026", buttonLabel: "Play the New Year's game", start: "2026-12-01", end: "2027-01-02" },
];

/** Midnight at the start of `ymd`, in the visitor's own time zone. */
function localMidnight(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isRunning(game: SeasonalGame, now: Date): boolean {
  return now >= localMidnight(game.start) && now < localMidnight(game.end);
}

/** The game running at `now`, if any. */
export function currentGame(now: Date): SeasonalGame | null {
  return SEASONAL_GAMES.find((g) => isRunning(g, now)) ?? null;
}

/** Now — or, under `next dev` only, a pretend date from `?date=YYYY-MM-DD`, for
 *  previewing a game before it starts or after it ends. Browser only. */
export function clientNow(): Date {
  if (process.env.NODE_ENV === "development") {
    const pretend = new URLSearchParams(window.location.search).get("date");
    if (pretend && /^\d{4}-\d{2}-\d{2}$/.test(pretend)) return localMidnight(pretend);
  }
  return new Date();
}
