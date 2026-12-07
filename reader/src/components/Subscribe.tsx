import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

// SUBSCRIBE ON THE POST PAGES (Allegra, 2026-12-07). The published site has Subscribe
// in the window's top-right corner on every page (field_guide_published:
// app/components/Subscribe.tsx); this is the post pages' copy, built to look the same:
// the purple button pinned to the window's top-right corner at every size, and the
// signup form dropping under it. Shown only where
// `profile.subscribe` is set (the published build).
//
// The form is the site's EmailSignup, ported: the SAME Google Form and fields, so it
// is one mailing list; same honeypot and too-fast check. Keep the two in step.

const FORM_ACTION =
  'https://docs.google.com/forms/d/e/1FAIpQLScxUSLf62PzDs24u30WPmKwrTuRAf1_WDlGSmeJzZu5dNIQZA/formResponse'
const EMAIL_FIELD = 'entry.1193661868'
const NAME_FIELD = 'entry.493226534'

function SignupForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [mountedAt] = useState(() => Date.now())

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    // Honeypot filled, or filled implausibly fast: fake success, submit nothing.
    if (website !== '' || Date.now() - mountedAt < 1500) {
      e.preventDefault()
      setSubmitted(true)
      return
    }
    setTimeout(() => setSubmitted(true), 500) // let it post into the iframe first
  }

  if (submitted) {
    return <div className="tp-subscribe-thanks">Wow, thanks! I'll ping you when there's something new to read.</div>
  }
  return (
    <>
      <iframe name="tp-subscribe-iframe" title="signup" style={{ display: 'none' }} tabIndex={-1} />
      <form action={FORM_ACTION} method="POST" target="tp-subscribe-iframe" onSubmit={handleSubmit}
            className="tp-subscribe-form">
        <label htmlFor="tp-subscribe-email" className="tp-subscribe-label">Get notified about new entries</label>
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 0, height: 0, overflow: 'hidden' }}>
          <label htmlFor="tp-subscribe-website">Website</label>
          <input id="tp-subscribe-website" name="website" type="text" tabIndex={-1} autoComplete="off"
                 value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        <input name={NAME_FIELD} type="text" placeholder="Your name" className="tp-subscribe-input"
               value={name} onChange={(e) => setName(e.target.value)} />
        <input id="tp-subscribe-email" name={EMAIL_FIELD} type="email" required placeholder="you@example.com"
               className="tp-subscribe-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" className="tp-subscribe-submit">Subscribe</button>
      </form>
    </>
  )
}

export function Subscribe() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <div ref={ref} className="tp-subscribe">
      <button type="button" className="tp-subscribe-button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? 'Close' : 'Subscribe'}
      </button>
      <div className={`tp-subscribe-drop${open ? ' open' : ''}`} aria-hidden={!open}>
        <div className="tp-subscribe-clip">
          <div className="tp-subscribe-box">{open && <SignupForm />}</div>
        </div>
      </div>
    </div>
  )
}
