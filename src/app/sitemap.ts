import type { MetadataRoute } from "next";
import { getCategories, getJournalPosts, getProducts } from "@/lib/catalog-server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://crafyor.in";

  const [products, categories, journal] = await Promise.all([
    getProducts(false),
    getCategories(false),
    getJournalPosts(false),
  ]);

  const staticRoutes = [
    "",
    "/shop",
    "/collections",
    "/build-your-setup",
    "/about",
    "/journal",
    "/contact",
    "/faqs",
    "/shipping-returns",
    "/privacy-policy",
    "/terms",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1.0 : 0.7,
  }));

  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${baseUrl}/shop?category=${encodeURIComponent(c.name)}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const journalRoutes = journal.map((j) => ({
    url: `${baseUrl}/journal/${j.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...productRoutes, ...categoryRoutes, ...journalRoutes];
}
