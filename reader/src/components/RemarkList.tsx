import type { ReadArtifact } from '../types'

// THE FRONT DOOR — what TextPrioritized's reading layout shows when nothing is open:
// a plain list of remarks, one line each, styled after the blog's own "Writing" list
// (blog/app/page.tsx) rather than invented — title in the body serif, nothing else. No
// cards, no borders, no thumbnails, no date; that restraint is the blog's own choice
// here, not a placeholder waiting for more.
//
// OLDEST FIRST. `updated_at` — the graph's only timestamp on a remark (ReadArtifact has
// no separate "published" field; the curator editor dropped a date field entirely, see
// artifact-remark-model) — is what orders it, same caveat as before about what that
// timestamp actually means, just no longer shown.

export default function RemarkList({ artifacts, onOpen }: {
  artifacts: ReadArtifact[]
  onOpen: (id: string) => void
}) {
  const sorted = [...artifacts].sort((a, b) => a.updated_at.localeCompare(b.updated_at))
  return (
    <ul className="tp-remark-list">
      {sorted.map((a) => (
        <li key={a.id}>
          <button className="tp-remark-row" onClick={() => onOpen(a.id)}>
            <span className="tp-remark-title">{a.label}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
