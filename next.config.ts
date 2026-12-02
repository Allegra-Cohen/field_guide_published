import type { NextConfig } from "next";

// A static export, like the blog: GitHub Pages serves the `out/` folder
// (.github/workflows/deploy.yml). No MDX here — this site has no posts.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
