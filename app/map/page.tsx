// THE MAP: the whole Guide as boxes and dots, arranged by hand in the map lab
// (development/map_lab). The drawing and its card are a separate bundle,
// public/map-app/ (reader/src/map/, `npm run build:map`), started by MapMount;
// see that build's config for why it isn't a component here. Updating: howto.md.
import { MapMount } from "./MapMount";

export const metadata = {
  title: "Map",
  description: "The whole Field Guide at a glance: every topic a box, every document a dot.",
  alternates: { canonical: "/map/" },
};

export default function MapPage() {
  return (
    <main className="page-frame map-page pt-4 pb-8 lg:pt-8 lg:pb-12">
      <h1 className="sr-only">Map</h1>
      {/* The intro: the whole map as a small picture (drawn by the bundle into
          #map-mini, left alone by hydration like #map-root), and how to read it. */}
      <section className="map-intro">
        <div id="map-mini" dangerouslySetInnerHTML={{ __html: "" }} suppressHydrationWarning />
        <p className="map-intro-wide">
          This is a map of the Guide! The boxes are concepts that we&rsquo;ve written
          about; the yellow dots are resources that our contributors have cited, like
          journal papers and blogs. Click around and explore. Our contributors have left
          comments and summaries on some of the resources. You can also look at the
          authors of documents (e.g., paper authors). If the Guide has an article that
          involves a concept, it will be listed at the top. Have fun!
        </p>
        {/* Phones (Allegra, 2026-12-22): this text instead, ABOVE the picture, and no
            clickable map (globals.css). */}
        <p className="map-intro-phone">
          This is a map of the Guide! The boxes are concepts we&rsquo;ve written about;
          the yellow dots are resources that our contributors have cited, like journal
          papers and blogs. The map is best viewed on a laptop, so we&rsquo;ve put the big
          picture (ha) below and invite you to click around when you&rsquo;re back on a
          bigger screen.
        </p>
      </section>
      <link rel="stylesheet" href="/map-app/map.css" precedence="default" />
      {/* The bundle draws in here, so the site's own React must leave its contents
          alone. Empty `dangerouslySetInnerHTML` is how to say so: hydration doesn't
          reconcile the children of such an element. Without it, whichever finished
          second, the bundle or the page's hydration, decided whether the map survived. */}
      <div id="map-root" dangerouslySetInnerHTML={{ __html: "" }} suppressHydrationWarning />
      <MapMount />
    </main>
  );
}
