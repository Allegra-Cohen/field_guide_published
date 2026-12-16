import { useSyncExternalStore } from "react";
import { clientNow, currentGame, type SeasonalGame } from "@/lib/seasonal";

const noSubscribe = () => () => {};

/** The seasonal game running now, by the visitor's clock, read once per page load.
 *
 *  What the SERVER-BUILT page holds before the browser checks:
 *  - `"unknown"` (default): `undefined`, so the caller can show nothing until it knows.
 *  - `"build date"`: the game running when the site was built. For things in the page's
 *    flow (the splash button), so they're there from the first paint and nothing below
 *    jumps; after the end date the browser then takes them out on load. */
export function useCurrentGame(
  serverGuess: "unknown" | "build date" = "unknown",
): SeasonalGame | null | undefined {
  return useSyncExternalStore(
    noSubscribe,
    () => currentGame(clientNow()),
    () => (serverGuess === "build date" ? currentGame(new Date()) : undefined),
  );
}
