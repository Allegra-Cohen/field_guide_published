import type { Metadata } from "next";
import { Arvo, EB_Garamond } from "next/font/google";
import "./globals.css";
import { Masthead } from "@/app/components/Masthead";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, OG_IMAGE } from "@/lib/site";

// The site's two faces. next/font downloads them AT BUILD and serves them from this
// site, so a page load makes no request to Google.
// ARVO for headings, labels and buttons (Allegra, 2026-12-02; was the blog's Lato),
// EB GARAMOND for reading text and post titles. Arvo has 400 and 700; anything asking
// for 900 gets 700. The reader (reader/) bundles the same two from @fontsource.
const arvo = Arvo({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-arvo",
});

const garamond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-garamond",
});

// Analytics: only the home page counts visits (app/components/VisitCounter.tsx).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  icons: { icon: "/drawings/guide_logo.png" },
  authors: [{ name: "Allegra A. Beal Cohen" }],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${arvo.variable} ${garamond.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Masthead />
        {children}
      </body>
    </html>
  );
}
