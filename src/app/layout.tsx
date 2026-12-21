import type { Metadata } from "next";
import { Instrument_Serif, Manrope, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { MotionProvider } from "@/components/MotionProvider";
import { Navbar } from "@/components/Navbar";
import { SearchOverlay } from "@/components/SearchOverlay";
import { CartDrawer } from "@/components/CartDrawer";
import { AuthModal } from "@/components/AuthModal";
import { Footer } from "@/components/Footer";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://crafyor.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CRAFYOR — Craft Your Space. | Desk Mats & Mouse Pads",
    template: "%s | CRAFYOR",
  },
  description:
    "Thoughtfully designed workspace essentials crafted in Rajkot, India. CRAFYOR Blueprint Writable Desk Mats and CRAFYOR Glide Mouse Pads.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "CRAFYOR",
    title: "CRAFYOR — Craft Your Space.",
    description:
      "Thoughtfully designed workspace essentials crafted in Rajkot, India. CRAFYOR Blueprint Writable Desk Mats and CRAFYOR Glide Mouse Pads.",
    images: [
      {
        url: "/images/editorial/hero-workspace.jpg",
        width: 1440,
        height: 810,
        alt: "CRAFYOR Workspace Essentials",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CRAFYOR — Craft Your Space.",
    description:
      "CRAFYOR Blueprint Writable Desk Mats and CRAFYOR Glide Mouse Pads crafted in Rajkot, India.",
    images: ["/images/editorial/hero-workspace.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${manrope.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#F8F6F2] text-[#181818]">
        <MotionProvider>
          <StoreProvider>
            <Navbar />
            <SearchOverlay />
            <CartDrawer />
            <AuthModal />
            <main className="flex-1">{children}</main>
            <Footer />
          </StoreProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
