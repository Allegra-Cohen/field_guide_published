"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./nye.module.css";
import { Stars, randomStars } from "@/app/components/Stars";

// One entry per pair: the drawing's file name in public/games/nye/ (made by
// games/NYE/make_web_images.sh) and its fact. *word* renders as italics.
const PAIRS = [
  { id: "bugs_bunny", fact: "In a 2002 study on false memories, researchers convinced participants that they had met Bugs Bunny at Disneyland as children...which isn't possible, because Bugs Bunny is a Warner Brothers' character!" },
  { id: "engelbart", fact: "In 1968, Douglas Engelbart did the Mother of All Demos, introducing the computer mouse, windows, hypertext and word processing." },
  { id: "google_effect", fact: "Sparrow et al.'s 2011 study found the \"Google effect\": When people know they can find information later, they remember *where* to find it, not what it is." },
  { id: "fish", fact: "Contrary to popular belief, goldfish have pretty good memories and can even learn games!" },
  { id: "fascination", fact: "Being in nature can cause \"soft fascination,\" a restorative state of effortless attention." },
  { id: "phone", fact: "Ward et al.'s 2017 study found that simply being in the same room as your phone can drain your attentional resources." },
  { id: "smile", fact: "In a 2026 study, researchers found that AI-edited photos led to higher false memories in participants *and* higher confidence...even when participants were warned that they would see filtered photos." },
  { id: "dawn", fact: "Homer and other bards used formulaic compositions like \"rosy-fingered dawn\" to keep epic poems memorized." },
];

const art = (name: string) => `/games/nye/${name}.webp`;
const MISMATCH_MS = 900;
const GAP = 8;
const MAX_CARD = 170;

type Card = { id: string; up: boolean; matched: boolean };

function shuffledDeck(): Card[] {
  const deck = PAIRS.flatMap((p) => [p.id, p.id]).map((id) => ({ id, up: false, matched: false }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// "*word*" → <em>word</em>, everything else as plain text.
function FactText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part,
      )}
    </>
  );
}

// The end: midnight blue with twinkling stars, the New Year logo (a link back to the
// guide) and the note. Covers the whole window, sidebar included. Only ever rendered in
// the browser, after a win, so random star positions can't upset hydration.
function Finale() {
  const [stars] = useState(() => randomStars(90));
  // The logo stays invisible until the browser has fully decoded it, then fades in.
  // Safari drew a rectangle where the logo would be while it was still loading
  // (2026-12-16) — under the glow, which is drawn before the picture is ready.
  const [logoReady, setLogoReady] = useState(false);
  return (
    <div className={styles.finale} role="dialog" aria-label="Happy New Year from the Guide">
      <Stars stars={stars} />
      <Link href="/" className={styles.finaleLogoLink} aria-label="Back to the Guide"
         style={{ opacity: logoReady ? 1 : 0, transition: "opacity 0.4s ease, transform 0.25s ease, filter 0.25s ease" }}>
        {/* width/height: the file's own size, so its box is right before it loads. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("nye_logo")} alt="" className={styles.finaleLogo}
             width={1024} height={1683}
             onLoad={(e) => { e.currentTarget.decode().catch(() => {}).finally(() => setLogoReady(true)); }} />
      </Link>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("note")} alt="Happy New Year!" className={styles.finaleNote} />
      <p className={styles.finaleFrom}>...from the Guide</p>
    </div>
  );
}

export function MatchingGame() {
  // Shuffled in the browser on every visit. The static build shuffles too, but its
  // order never shows: face-down cards all look alike, and a card's drawing is only
  // put in the page once it's turned up, so the built HTML and the browser's agree.
  const [deck, setDeck] = useState<Card[]>(shuffledDeck);
  const [mistakes, setMistakes] = useState(0);
  const [fact, setFact] = useState<{ id: string; last: boolean } | null>(null);
  const [won, setWon] = useState(false);
  const [cardSize, setCardSize] = useState(76);

  // Turn state lives in refs: it changes mid-click and never needs its own render.
  const first = useRef<number | null>(null);
  const mismatch = useRef<[number, number] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const seen = useRef(new Set<number>()); // positions the player has seen face-up

  const boardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Preload the art so first flips don't show a blank face.
    ["back_of_card", ...PAIRS.map((p) => p.id), "nye_logo", "note"].forEach((n) => {
      new Image().src = art(n);
    });
    return () => clearTimeout(timer.current);
  }, []);

  // The largest square card that fits 4 across and 4 down in the space left on screen.
  useLayoutEffect(() => {
    function fit() {
      const board = boardRef.current;
      if (!board) return;
      const top = board.getBoundingClientRect().top + window.scrollY;
      const availW = board.parentElement!.clientWidth;
      const availH = window.innerHeight - top - 16;
      const size = Math.floor(Math.min((availW - 3 * GAP) / 4, (availH - 3 * GAP) / 4, MAX_CARD));
      setCardSize(Math.max(size, 56));
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (fact) closeRef.current?.focus();
  }, [fact]);

  // Local preview only: /game/#finale jumps straight to the end screen. `next dev` only;
  // the published build never does this.
  useEffect(() => {
    if (process.env.NODE_ENV === "development" && window.location.hash === "#finale") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- dev-only shortcut
      setWon(true);
    }
  }, []);

  const flipBackNow = useCallback(() => {
    const pair = mismatch.current;
    if (!pair) return;
    clearTimeout(timer.current);
    mismatch.current = null;
    setDeck((d) => d.map((c, i) => (pair.includes(i) ? { ...c, up: false } : c)));
  }, []);

  function onCardClick(pos: number) {
    const card = deck[pos];

    if (card.matched) { setFact({ id: card.id, last: false }); return; }
    // Tapping during a mismatch flips the pair back right away instead of waiting.
    if (mismatch.current) { flipBackNow(); return; }
    if (first.current === pos) return;

    const next = deck.map((c, i) => (i === pos ? { ...c, up: true } : c));

    if (first.current === null) {
      first.current = pos;
      setDeck(next);
      return;
    }

    const a = first.current;
    const b = pos;
    first.current = null;

    if (deck[a].id === deck[b].id) {
      next[a] = { ...next[a], matched: true };
      next[b] = { ...next[b], matched: true };
      setDeck(next);
      seen.current.add(a).add(b);
      const last = next.every((c) => c.matched);
      setTimeout(() => setFact({ id: deck[a].id, last }), 450);
      return;
    }

    // A mistake: the first card's partner had already been seen before this turn and
    // the player didn't go to it. If the first card was new, the second flip is an
    // honest guess and doesn't count.
    const partner = deck.findIndex((c, i) => i !== a && c.id === deck[a].id);
    if (seen.current.has(partner)) setMistakes((m) => m + 1);
    seen.current.add(a).add(b);

    setDeck(next);
    mismatch.current = [a, b];
    timer.current = setTimeout(flipBackNow, MISMATCH_MS);
  }

  function closeFact() {
    const wasLast = fact?.last;
    setFact(null);
    if (wasLast) setWon(true);
  }

  useEffect(() => {
    if (!fact) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeFact(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (won) return <Finale />;

  const shownFact = fact && PAIRS.find((p) => p.id === fact.id)!;

  return (
    <div className={styles.game}>
      <div className={styles.header} style={{ width: cardSize * 4 + GAP * 3 }}>
        <h1 className={styles.title}>Match the pairs</h1>
        <p className={styles.stats} aria-live="polite">
          Mistakes: <b>{mistakes}</b>
        </p>
      </div>

      <div
        ref={boardRef}
        className={styles.board}
        style={{ gridTemplateColumns: `repeat(4, ${cardSize}px)`, gap: GAP }}
        aria-label="Cards"
      >
        {deck.map((card, pos) => (
          <button
            key={pos}
            className={`${styles.card} ${card.up ? styles.up : ""} ${card.matched ? styles.matched : ""}`}
            style={{ width: cardSize, height: cardSize }}
            onClick={() => onCardClick(pos)}
            aria-label={card.up ? card.id.replace(/_/g, " ") : "Face-down card"}
          >
            <span className={styles.inner}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.back} src={art("back_of_card")} alt="" draggable={false} />
              {(card.up || card.matched) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.front} src={art(card.id)} alt="" draggable={false} />
              )}
            </span>
          </button>
        ))}
      </div>

      {shownFact && (
        <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && closeFact()}>
          <div className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="nye-fact">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art(shownFact.id)} alt="" className={styles.panelArt} />
            <p id="nye-fact" className={styles.factText}><FactText text={shownFact.fact} /></p>
            <button ref={closeRef} className={styles.btn} onClick={closeFact}>
              {fact.last ? "Finish" : "Keep going"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
