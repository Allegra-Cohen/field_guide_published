// PORTED VERBATIM from the blog: ~/Documents/blog/app/components/Footnote.tsx
// See the note at the top of MarginNote.tsx for what the port did and didn't change.

import { MarginNote } from './MarginNote'

export function Footnote({ children }: { children: React.ReactNode }) {
  return <MarginNote variant="footnote">{children}</MarginNote>
}
