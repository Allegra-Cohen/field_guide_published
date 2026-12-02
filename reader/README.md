# The reader

The Field Guide's reader: the app served at [fieldguidetothinking.com/read/](https://fieldguidetothinking.com/read/),
plus the link-preview cards. It is its own small Vite app; the site around it is Next.

It reads one file, `read-graph.json`, written beside the build by the graph export
(which lives with the database, in a separate private repo). Moved here from that repo
on 2026-12-02.

```sh
npm ci
npm test
npm run build:viewer          # → dist-viewer/  (base /read/)
npm run build:preview-cards   # → dist-preview-cards/
node make_preview_cards.mjs   # photographs one card per named remark
```

The export copies `dist-viewer/` into `../public/read/`; nothing here writes to
`public/` directly.

**It is built around the remark, not the ontology.** The front door is a plain list of
the curator's remarks, oldest first. Open one and you get its prose, full width, with
everything else arranged around it:

```
┌─────────────────────────────────────────────────┬──────────────────┐
│  ← All remarks                                  │ ┌────┐┌────┐┌───┐│ ← the diagram:
│                                                 │ │Cog ││Cog ││Cog││   this remark's
│  What Words Are We Using?: The "Cognitives"     │ │agen││lib ││sov││   concepts, and
│  ALLEGRA                                        │ │ ●● ││ ●● ││●● ││   what's in them
│                                                 │ └────┘└────┘└───┘│
│     Lots of people are talking about human      │                  │
│ ¹   cognition in the context of AI…and we're    ├──────────────────┤
│ ↑   all using different terms! Klein and Klein  │ CONCEPT  Human…  │ ← the SideCard:
│ │   define cognitive sovereignty as "…"         │                  │   whatever you
│ │                                               │ The capacity of  │   just clicked
│ └── footnotes float in the LEFT gutter          │ a person to…     │
│                                                 │                  │
│  ↕ only this column scrolls                     │ (stays put)      │
└─────────────────────────────────────────────────┴──────────────────┘
```

**The drawing in the margin is of that remark, not of the whole guide.** A box is a
concept the remark touches — either one it's formally about or one its prose links to.
A box inside a box is a sub-concept of it. A dot is a thing: a **circle** is a
document, a **square** is a person or an organization, each in its own colour.
Documents the remark cites that belong to no concept sit loose beside the boxes,
undrawn-around on purpose — nothing claims them.

Boxes sit on a grid of squares, three across, two when the window is narrow. A box
with more documents than fit takes two cells or a 2×2 block. Nothing in the drawing
ever scrolls: on a short window the whole thing gets drawn smaller instead. The rules
behind all of that, and why, are in
`DIAGRAM_PACKING_PLAN.md` (in the private curation_mechanisms repo).

**Clicking anything opens the SideCard** — a concept, a document, a person, an
organization, all in the one card, which keeps a back-stack as you follow one to
another. It's the only place anything but a remark opens. The diagram and the card are
pinned: the text scrolls underneath them, they don't move. No scrollbar is drawn
anywhere in the reader, though the text and the card still scroll normally.

| Piece | File | What it does |
|---|---|---|
| Shell | `src/components/Viewer.tsx` | routing, header, what's open |
| Front door | `src/components/RemarkList.tsx` | the list of remarks |
| Reading layout | `src/components/TextPrioritized.tsx` | the margin diagram |
| What's in which box | `src/textDiagram.ts` | reads the graph |
| How big, and where | `src/diagramPack.ts` | sizes and packs the boxes |
| The card | `src/components/SideCard.tsx` | concept / document / person / org |
| Footnotes | `src/components/MarginNote.tsx`, `Footnote.tsx` | ported from the blog, mirrored |
