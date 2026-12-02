"use client";

import { useState } from "react";

// A contributor's picture, with its hover joke: PORTED from the blog's Headshot.tsx
// (the About page), generalised to any contributor's pair of pictures.
export function Headshot({ src, hoverSrc, alt }: { src: string; hoverSrc?: string; alt: string }) {
  const [silly, setSilly] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={silly && hoverSrc ? hoverSrc : src}
      alt={alt}
      className="fg-headshot drivable-target"
      style={{ cursor: hoverSrc ? "pointer" : undefined }}
      onMouseEnter={() => setSilly(true)}
      onMouseLeave={() => setSilly(false)}
    />
  );
}
