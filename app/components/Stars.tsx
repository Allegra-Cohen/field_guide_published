import styles from "./Stars.module.css";

// Twinkling stars: the night sky of the game's winner screen, and of the splash page's
// game button. One component so the two can't drift apart (Allegra, 2026-12-16).

export type Star = { left: number; top: number; size: number; delay: number; duration: number };

/** Random stars. Browser-only callers (the winner screen, shown only after a win):
 *  anything server-rendered must use `fixedStars`, or the positions differ between the
 *  server's HTML and the browser's and the stars jump on load. */
export function randomStars(count: number): Star[] {
  return Array.from({ length: count }, () => ({
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: 1 + Math.random() * 2.5,
    delay: Math.random() * 4,
    duration: 2 + Math.random() * 3,
  }));
}

/** Stars that look random but are the same on every render, from `seed`. Safe to
 *  server-render. (mulberry32, a tiny standard seeded generator.) */
export function fixedStars(count: number, seed = 1): Star[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    left: rand() * 100,
    top: rand() * 100,
    size: 1 + rand() * 2.5,
    delay: rand() * 4,
    duration: 2 + rand() * 3,
  }));
}

/** The stars, absolutely positioned over whatever positioned box contains them. */
export function Stars({ stars }: { stars: Star[] }) {
  return (
    <div className={styles.sky} aria-hidden="true">
      {stars.map((s, i) => (
        <span
          key={i}
          className={styles.star}
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
