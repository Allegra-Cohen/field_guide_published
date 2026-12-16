// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { createElement, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import {
  ActiveClock, IDLE_MS, SCROLL_STEPS, TIME_THRESHOLDS_S,
  newlyCrossed, scrollDepthPct, scrollEventPath, timeEventPath, timeLabel,
  useReadTracking,
} from './readTracking'

describe('labels', () => {
  it('pads minutes so the dashboard sorts them in order', () => {
    expect(TIME_THRESHOLDS_S.map(timeLabel)).toEqual(
      ['15s', '30s', '01m', '02m', '03m', '05m', '08m', '12m', '15m', '18m', '20m', '25m'])
  })
  it('names events under the remark', () => {
    expect(timeEventPath('the-cognitives', 180)).toBe('read/the-cognitives/time-03m')
    expect(scrollEventPath('the-cognitives', 75)).toBe('read/the-cognitives/scroll-75')
  })
})

describe('newlyCrossed', () => {
  it('returns every threshold passed and not yet sent', () => {
    expect(newlyCrossed(SCROLL_STEPS, new Set([25]), 80)).toEqual([50, 75])
    expect(newlyCrossed(SCROLL_STEPS, new Set(), 10)).toEqual([])
  })
})

describe('scrollDepthPct', () => {
  it('measures how far the viewport bottom has travelled down the text', () => {
    expect(scrollDepthPct(0, 2000, 500)).toBe(25)
    expect(scrollDepthPct(-1500, 2000, 500)).toBe(100)
  })
  it('clamps, and a text shorter than the screen is 100 at once', () => {
    expect(scrollDepthPct(900, 2000, 500)).toBe(0)
    expect(scrollDepthPct(100, 300, 800)).toBe(100)
    expect(scrollDepthPct(0, 0, 800)).toBe(0)
  })
})

describe('ActiveClock', () => {
  it('counts time while visible and active', () => {
    const c = new ActiveClock(0)
    expect(c.tick(30_000)).toBe(30)
  })
  it('stops counting IDLE_MS after the last activity', () => {
    const c = new ActiveClock(0)
    expect(c.tick(IDLE_MS + 60_000)).toBe(IDLE_MS / 1000)
  })
  it('resumes on activity, without counting the idle gap', () => {
    const c = new ActiveClock(0)
    c.tick(10 * 60_000)              // 2 min counted, 8 idle
    c.activity(10 * 60_000)
    expect(c.tick(11 * 60_000)).toBe(180)
  })
  it('does not count while the tab is hidden', () => {
    const c = new ActiveClock(0)
    c.setVisible(false, 10_000)
    c.tick(70_000)
    c.setVisible(true, 70_000)
    expect(c.tick(80_000)).toBe(20)
  })
})

describe('useReadTracking', () => {
  afterEach(() => {
    vi.useRealTimers()
    delete (window as { goatcounter?: unknown }).goatcounter
    document.body.innerHTML = ''
  })

  function mount(slug: string | null) {
    function Probe({ s }: { s: string | null }) {
      const ref = useRef<HTMLElement | null>(null)
      useReadTracking(s, ref)
      return createElement('article', { ref })
    }
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    act(() => root.render(createElement(Probe, { s: slug })))
    return {
      rerender: (s: string | null) => act(() => root.render(createElement(Probe, { s }))),
      unmount: () => act(() => root.unmount()),
    }
  }

  it('sends time events once each, and waits for count.js before sending', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const m = mount('dyads')
    act(() => { vi.advanceTimersByTime(20_000) })   // 15s crossed, count.js not loaded

    const sent: string[] = []
    ;(window as { goatcounter?: object }).goatcounter = {
      count: (o: { path: string; event?: boolean }) => { expect(o.event).toBe(true); sent.push(o.path) },
    }
    act(() => { vi.advanceTimersByTime(45_000) })
    const times = sent.filter((p) => p.includes('/time-'))
    expect(times).toEqual(['read/dyads/time-15s', 'read/dyads/time-30s', 'read/dyads/time-01m'])

    // A new remark starts its own clock and thresholds.
    m.rerender('memory')
    act(() => { vi.advanceTimersByTime(16_000) })
    expect(sent.filter((p) => p.startsWith('read/memory/time-'))).toEqual(['read/memory/time-15s'])
    m.unmount()
  })

  it('tracks nothing without a slug', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
    const sent: string[] = []
    ;(window as { goatcounter?: object }).goatcounter = { count: (o: { path: string }) => sent.push(o.path) }
    const m = mount(null)
    act(() => { vi.advanceTimersByTime(60_000) })
    expect(sent).toEqual([])
    m.unmount()
  })
})
