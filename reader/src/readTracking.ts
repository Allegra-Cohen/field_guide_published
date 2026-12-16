// READING DEPTH — how far into a remark people get, and for how long they actually read.
//
// Sends GoatCounter EVENTS (counts only; GoatCounter cannot store a number), one per
// threshold crossed, at most once per remark per page load:
//
//   read/<slug>/scroll-25 … scroll-100   how much of the text has been on screen
//   read/<slug>/time-15s … time-25m      active reading time passed
//
// The dashboard then says e.g. "12 visitors passed 3 minutes on designing-for-attention".
// Expected reading time is NOT computed here: it is worked out in the analysis from each
// remark's word count, so the reading speed can change later (denser remarks read
// slower) without touching what was recorded. Thresholds chosen by Allegra, 2026-12-15.
//
// ACTIVE TIME runs only while the tab is visible, and pauses once there has been no
// scroll, pointer, touch or key activity for IDLE_MS — a tab left open is not reading.
//
// PRIVACY: this sends nothing on its own. It calls `window.goatcounter.count`, which
// exists only once count.js has loaded, and viewer/index.html loads count.js only when
// the reader has not asked not to be counted (Do Not Track / Global Privacy Control)
// and the host is not localhost. The curator never loads it at all. Until it loads,
// events wait in a queue; if it never loads, they are never sent.

import { useEffect, useRef, type RefObject } from 'react'

/** Active-reading thresholds, in seconds. */
export const TIME_THRESHOLDS_S = [
  15, 30, 60, 120, 180, 300, 480, 720, 900, 1080, 1200, 1500,
] as const

/** Scroll-depth thresholds, in percent of the remark's text. */
export const SCROLL_STEPS = [25, 50, 75, 100] as const

/** No activity for this long and the clock stops until there is some. */
export const IDLE_MS = 2 * 60 * 1000

/** `15s`, `30s`, `01m` … `25m` — zero-padded so the dashboard sorts them in order. */
export function timeLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}m`
}

export function timeEventPath(slug: string, seconds: number): string {
  return `read/${slug}/time-${timeLabel(seconds)}`
}

export function scrollEventPath(slug: string, pct: number): string {
  return `read/${slug}/scroll-${pct}`
}

/** The thresholds at or below `value` that are not in `done` yet, in order. */
export function newlyCrossed(
  thresholds: readonly number[], done: ReadonlySet<number>, value: number,
): number[] {
  return thresholds.filter((t) => t <= value && !done.has(t))
}

/**
 * Percent of the text that has been on screen: how far the bottom of the viewport has
 * travelled down the text block. Measured from bounding rects, so it holds whichever
 * element is doing the scrolling (the reading column on a laptop, the page elsewhere).
 * A remark shorter than the screen reads 100 at once — the time events tell a glance
 * from a read.
 */
export function scrollDepthPct(textTop: number, textHeight: number, viewportBottom: number): number {
  if (textHeight <= 0) return 0
  const seen = (viewportBottom - textTop) / textHeight
  return Math.max(0, Math.min(100, seen * 100))
}

/**
 * Active reading time. Time between ticks counts only while visible, and only up to
 * IDLE_MS after the last activity. `now` is passed in so tests can drive it.
 */
export class ActiveClock {
  private activeMs = 0
  private lastTick: number
  private lastActivity: number
  private visible: boolean

  constructor(now: number, visible = true, private idleMs = IDLE_MS) {
    this.lastTick = now
    this.lastActivity = now
    this.visible = visible
  }

  /** Advance to `now`; returns total active seconds. */
  tick(now: number): number {
    if (this.visible) {
      const countUntil = Math.min(now, this.lastActivity + this.idleMs)
      if (countUntil > this.lastTick) this.activeMs += countUntil - this.lastTick
    }
    this.lastTick = now
    return this.seconds()
  }

  activity(now: number): void {
    this.tick(now)
    this.lastActivity = now
  }

  setVisible(visible: boolean, now: number): void {
    this.tick(now)
    this.visible = visible
    // Coming back to the tab is itself activity: the reader is looking again.
    if (visible) this.lastActivity = now
  }

  seconds(): number {
    return this.activeMs / 1000
  }
}

type GoatCounter = { count?: (o: { path: string; title?: string; event?: boolean }) => void }

const TICK_MS = 1000
const ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/**
 * Tracks the remark `slug` while it is open. A new slug (moving to another remark inside
 * the viewer) starts a fresh clock and fresh thresholds. `textRef` is the remark's text
 * block (`.tp-prose`). `null` slug tracks nothing (the remark list, a non-remark page).
 */
export function useReadTracking(slug: string | null, textRef: RefObject<HTMLElement | null>): void {
  // Survives slug changes: events still waiting for count.js are not dropped.
  const queue = useRef<string[]>([])

  useEffect(() => {
    if (!slug) return
    const now = () => performance.now()
    const clock = new ActiveClock(now(), document.visibilityState === 'visible')
    const timeDone = new Set<number>()
    const scrollDone = new Set<number>()

    const flush = () => {
      const gc = (window as { goatcounter?: GoatCounter }).goatcounter
      if (!gc?.count) return
      while (queue.current.length) {
        const path = queue.current.shift()!
        gc.count({ path, title: path, event: true })
      }
    }
    const send = (path: string) => { queue.current.push(path); flush() }

    const checkScroll = () => {
      const el = textRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const pct = scrollDepthPct(r.top, r.height, window.innerHeight)
      for (const t of newlyCrossed(SCROLL_STEPS, scrollDone, pct)) {
        scrollDone.add(t)
        send(scrollEventPath(slug, t))
      }
    }
    const checkTime = () => {
      const s = clock.tick(now())
      for (const t of newlyCrossed(TIME_THRESHOLDS_S, timeDone, s)) {
        timeDone.add(t)
        send(timeEventPath(slug, t))
      }
    }

    const onActivity = () => clock.activity(now())
    const onScroll = () => { onActivity(); checkScroll() }
    const onVisibility = () => clock.setVisible(document.visibilityState === 'visible', now())

    // Capture phase on the document catches every element's scroll, whichever scrolls.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    for (const e of ACTIVITY_EVENTS) window.addEventListener(e, onActivity, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    const timer = window.setInterval(() => { checkTime(); checkScroll(); flush() }, TICK_MS)

    return () => {
      checkTime()
      window.clearInterval(timer)
      document.removeEventListener('scroll', onScroll, { capture: true })
      for (const e of ACTIVITY_EVENTS) window.removeEventListener(e, onActivity)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [slug, textRef])
}
