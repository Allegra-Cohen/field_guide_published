'use client'
// PORTED from the guide's reader (curation_mechanisms/ui/src/components/DrivableDrawing.tsx),
// itself a port of the blog's (blog/app/components/DrivableDrawing.tsx): the "mischief"
// gumdrop. Behaviour unchanged. Changed for this site: 'use client'; the fonts are the
// Next font variables (layout.tsx); HIT_SELECTOR names this site's elements.

import { useState, useEffect, useCallback, useRef } from 'react'

const SPEED = 6 // pixels per frame

// Elements the mischief mouse can knock down: "basically everything should be
// smackable" (Allegra, 2026-12-21). The page's text and pictures, and the masthead
// piece by piece (logo, both title lines, tagline, each menu link, the game button,
// Subscribe); the gold bar itself stays up so the links fall out of it. Each piece
// falls on its own, so nothing listed here should contain another listed thing.
const HIT_SELECTOR = [
  'main p', 'main h1', 'main h2', 'main h3', 'main li',
  '.front-thumb', '.front-latest-title', '.front-box',
  '.masthead-logo', '.masthead-title-main', '.masthead-title-sub', '.masthead-tagline',
  '.masthead-menu-item', '.game-button', '.masthead-subscribe',
  '.drivable-target',
].join(', ')

const COLLISION_PADDING = -35 // negative = rects must overlap by this many px before triggering

function rectsOverlapWithPadding(a: DOMRect, b: DOMRect): boolean {
  return (
    a.left < b.right + COLLISION_PADDING &&
    a.right > b.left - COLLISION_PADDING &&
    a.top < b.bottom + COLLISION_PADDING &&
    a.bottom > b.top - COLLISION_PADDING
  )
}

function applyFall(el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const fallDistance = window.innerHeight - rect.bottom
  const rotation = (Math.random() - 0.5) * 30
  el.style.transition = 'transform 1.2s cubic-bezier(0.55, 0, 1, 0.45)'
  el.style.transform = `translateY(${fallDistance}px) rotate(${rotation}deg)`
}

/** What the gumdrop is for, in words (see the blog's copy for why a sentence). Same
 *  colour as the label under it — red, to match the red gumdrop (Allegra, 2026-12-01);
 *  the blog's is green because its gumdrop is. */
function DriveHint({ visible, color }: { visible: boolean; color: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '110%',
        left: '50%',
        transform: 'translateX(-50%)',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.3s',
        pointerEvents: 'none',
        fontFamily: 'var(--font-arvo), sans-serif',
        fontSize: '0.6875rem',
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color,
      }}
    >
      click to drive with arrow keys
    </div>
  )
}

/** The drawing's name, under it. */
function DrawingLabel({ label, color }: { label: string; color: string }) {
  return (
    <span
      style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        fontFamily: 'var(--font-garamond), Garamond, "Times New Roman", serif',
        fontSize: '0.75rem',
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color,
        pointerEvents: 'none',
      }}
    >
      {label}
    </span>
  )
}

const IMG_STYLE = { width: '100%', height: '100%', objectFit: 'contain', display: 'block' } as const

export function DrivableDrawing({
  src,
  size,
  initialLeft,
  initialBottom,
  label,
  labelColor = '#4b830d',
}: {
  src: string
  size: string
  initialLeft: string
  initialBottom: string
  label?: string
  labelColor?: string
}) {
  const [active, setActive] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [hintVisible, setHintVisible] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const keysDown = useRef<Set<string>>(new Set())
  const fallenEls = useRef<Set<Element>>(new Set())
  const frameRef = useRef<number>(0)
  const elRef = useRef<HTMLDivElement>(null)
  const drivableRef = useRef<HTMLDivElement>(null)

  // On first click, snapshot the current CSS position into pixel coords
  const handleClick = useCallback(() => {
    if (!active && pos === null && elRef.current) {
      const rect = elRef.current.getBoundingClientRect()
      setPos({ x: rect.left, y: rect.top })
    }
    setActive((a) => !a)
  }, [active, pos])

  // The hint lingers 5s after the cursor leaves, like a footnote's margin note.
  useEffect(() => {
    if (hovered) {
      if (hintTimer.current) clearTimeout(hintTimer.current)
      setHintVisible(true)
    } else if (hintVisible) {
      hintTimer.current = setTimeout(() => setHintVisible(false), 5000)
    }
    return () => {
      if (hintTimer.current) clearTimeout(hintTimer.current)
    }
  }, [hovered, hintVisible])

  useEffect(() => {
    if (!active) return
    const keys = keysDown.current
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        keys.add(e.key)
      }
      if (e.key === 'Escape') setActive(false)
    }
    const onUp = (e: KeyboardEvent) => { keys.delete(e.key) }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      keys.clear()
    }
  }, [active])

  // Animation loop
  useEffect(() => {
    if (!active || pos === null) return

    const tick = () => {
      const keys = keysDown.current
      setPos((p) => {
        if (!p) return p
        let { x, y } = p
        if (keys.has('ArrowLeft')) x -= SPEED
        if (keys.has('ArrowRight')) x += SPEED
        if (keys.has('ArrowUp')) y -= SPEED
        if (keys.has('ArrowDown')) y += SPEED

        // Wrap around screen edges
        const w = window.innerWidth
        const h = window.innerHeight
        if (x < -80) x = w
        if (x > w) x = -80
        if (y < -80) y = h
        if (y > h) y = -80

        return { x, y }
      })

      // Collision detection
      if (drivableRef.current) {
        const gRect = drivableRef.current.getBoundingClientRect()
        document.querySelectorAll(HIT_SELECTOR).forEach((el) => {
          if (fallenEls.current.has(el)) return
          if (el === drivableRef.current || drivableRef.current?.contains(el)) return
          const elRect = el.getBoundingClientRect()
          if (elRect.width === 0 && elRect.height === 0) return
          if (rectsOverlapWithPadding(gRect, elRect)) {
            fallenEls.current.add(el)
            applyFall(el as HTMLElement)
          }
        })
      }

      frameRef.current = requestAnimationFrame(tick)
    }

    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current)
  }, [active, pos])

  // Before activation: CSS positioning
  if (pos === null) {
    return (
      <div
        ref={elRef}
        style={{
          position: 'absolute',
          left: initialLeft,
          bottom: initialBottom,
          width: size,
          height: size,
          pointerEvents: 'auto',
          cursor: 'pointer',
        }}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <DriveHint visible={hintVisible} color={labelColor} />
        <img src={src} alt="" style={IMG_STYLE} />
        {label && <DrawingLabel label={label} color={labelColor} />}
      </div>
    )
  }

  // After activation: fixed pixel positioning
  return (
    <div
      ref={drivableRef}
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        width: size,
        height: size,
        pointerEvents: 'auto',
        cursor: active ? 'grab' : 'pointer',
        zIndex: 10,
      }}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {!active && <DriveHint visible={hintVisible} color={labelColor} />}
      <img src={src} alt="" style={IMG_STYLE} />
      {label && !active && <DrawingLabel label={label} color={labelColor} />}
    </div>
  )
}
