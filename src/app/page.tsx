import React from "react";
import type { Metadata } from "next";
import { getCategories, getProducts, getSiteSettings } from "@/lib/catalog-server";
import { HomeClient } from "@/components/HomeClient";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  if (!settings) return {};
  return {
    title: settings.seoTitle,
    description: settings.seoDescription,
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [categories, products, settings] = await Promise.all([
    getCategories(false),
    getProducts(false),
    getSiteSettings(),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://crafyor.in";

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "CRAFYOR",
          url: siteUrl,
          logo: `${siteUrl}/images/crafyor-logo.jpg`,
          description: "Thoughtfully designed workspace accessories crafted in Rajkot, India.",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Rajkot",
            addressRegion: "Gujarat",
            addressCountry: "IN",
          },
        }}
      />
      <HomeClient
        categories={categories}
        products={products}
        settings={
          settings ?? {
            announcementText: "",
            bannerActive: false,
            heroEyebrow: "DESIGNED IN RAJKOT · STUDIO WORKSPACE ESSENTIALS",
            heroTitle: "Craft Your Space.",
            heroSubtitle:
              "Thoughtfully designed essentials for the way you work, create and play.",
            heroImage: "/images/editorial/hero-workspace.jpg",
            philosophyHeading: "Every Detail Has a Purpose.",
            philosophyBody:
              "We strip away ornament until only tactile utility remains.",
            storyHeading: "Designed in Rajkot. Made for Creators.",
            storyBody:
              "CRAFYOR began on a drafting table in Rajkot—founded to elevate everyday Indian workspaces.",
          }
        }
      />
    </>
  );
}
