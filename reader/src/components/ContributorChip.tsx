import { profile } from '../profile'

// The jade attribution chip — a remark's byline, a summary's author — naming a
// contributor by their `users.handle`. Where the deployment has a contributors page
// (`profile.contributorsHref`, the published site only), the chip is a link to that
// contributor's spot on it: `/contributors/#allegra`, highlighted in gold on arrival
// (globals.css `.fg-contributor:target` over there). Elsewhere it stays a plain label.
// Allegra, 2026-12-02.
export function ContributorChip({ handle, className }: {
  handle: string | null
  /** Which site it sits in: `curator-byline` or `curator-summary` (viewer.css). */
  className: string
}) {
  const name = handle ?? 'Unknown'
  if (handle && profile.contributorsHref) {
    return (
      <a className={`chip ${className} chip-link`}
         href={`${profile.contributorsHref}#${handle.toLowerCase()}`}>
        {name}
      </a>
    )
  }
  return <span className={`chip ${className}`}>{name}</span>
}
