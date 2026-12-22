"use client";

// STARTS THE MAP every time /map/ opens (Allegra, 2026-12-22). The map is its own
// bundle (public/map-app/map.js, see reader/src/map/map-main.tsx). A <script> tag in
// the page ran only on a full page load, so arriving from another page by the menu
// showed nothing until a refresh. This loads the bundle once, then asks it to draw into
// #map-root / #map-mini on every visit, and takes it down when the page is left.
import { useEffect } from "react";

type FgMap = { mount: (root: HTMLElement, mini: HTMLElement | null, onReady?: () => void) => () => void };
declare global { interface Window { fgMap?: FgMap } }

const SRC = "/map-app/map.js";

function loadBundle(): Promise<FgMap> {
  if (window.fgMap) return Promise.resolve(window.fgMap);
  return new Promise((resolve) => {
    window.addEventListener("fgmap-ready", () => resolve(window.fgMap!), { once: true });
    if (!document.querySelector(`script[src="${SRC}"]`)) {
      const s = document.createElement("script");
      s.type = "module";
      s.src = SRC;
      document.body.appendChild(s);
    }
  });
}

export function MapMount() {
  useEffect(() => {
    let unmount: (() => void) | null = null;
    let left = false;
    loadBundle().then((m) => {
      const root = document.getElementById("map-root");
      if (left || !root) return;
      // The page keeps the intro and the map hidden (globals.css .map-page) until
      // both are drawn, then shows them at once: otherwise the paragraph appeared
      // alone, then jumped down when the minimap arrived beside it, a visible flash.
      const page = root.closest(".map-page");
      unmount = m.mount(root, document.getElementById("map-mini"),
        () => page?.setAttribute("data-ready", ""));
    });
    return () => { left = true; unmount?.(); };
  }, []);
  return null;
}
