import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { seedDatabase } from "@/db/seed";
import {
  categories,
  journalPosts,
  products,
  productSizes,
  productVariants,
  siteSettings,
} from "@/db/schema";

export interface StorefrontVariant {
  id: string;
  sku: string;
  name: string;
  hex: string;
  image: string;
  hoverImage: string;
  stock: number;
  lowStockThreshold: number;
}

export interface StorefrontSize {
  id: string;
  label: string;
  dimensions: string;
  priceDelta: number;
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  categorySlug: string;
  collection: string;
  price: number;
  compareAtPrice?: number | null;
  shortDescription: string;
  description: string;
  materials: string[];
  inTheBox: string[];
  variants: StorefrontVariant[];
  sizes?: StorefrontSize[];
  specs: Array<{ label: string; value: string }>;
  featured: boolean;
  published: boolean;
  badge?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface StorefrontCategory {
  id: string;
  slug: string;
  name: string;
  countLabel: string;
  tagline: string;
  image: string;
  aspect: "tall" | "wide" | "square";
  seoTitle?: string | null;
  seoDescription?: string | null;
}

let seedCheckPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded() {
  if (!seedCheckPromise) {
    seedCheckPromise = (async () => {
      const db = await getDb();
      const cats = await db.select().from(categories).limit(1);
      if (cats.length === 0) {
        await seedDatabase(db);
      }
    })();
  }
  await seedCheckPromise;
}

export async function getCategories(includeInactive = false): Promise<StorefrontCategory[]> {
  await ensureDatabaseSeeded();
  const db = await getDb();
  const rows = await db
    .select()
    .from(categories)
    .orderBy(asc(categories.sortOrder));
  return rows
    .filter((c) => includeInactive || c.isActive)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      countLabel: c.countLabel,
      tagline: c.tagline,
      image: c.image,
      aspect: c.aspect,
      seoTitle: c.seoTitle,
      seoDescription: c.seoDescription,
    }));
}

export async function getProducts(includeUnpublished = false): Promise<StorefrontProduct[]> {
  await ensureDatabaseSeeded();
  const db = await getDb();
  const [catRows, prodRows, varRows, sizeRows] = await Promise.all([
    db.select().from(categories),
    db.select().from(products),
    db.select().from(productVariants).orderBy(asc(productVariants.sortOrder)),
    db.select().from(productSizes).orderBy(asc(productSizes.sortOrder)),
  ]);

  const catMap = new Map(catRows.map((c) => [c.id, c]));

  return prodRows
    .filter((p) => includeUnpublished || p.published)
    .map((p) => {
      const cat = catMap.get(p.categoryId);
      const variants = varRows
        .filter((v) => v.productId === p.id)
        .map((v) => ({
          id: v.id,
          sku: v.sku,
          name: v.name,
          hex: v.hex,
          image: v.image,
          hoverImage: v.hoverImage,
          stock: v.stock,
          lowStockThreshold: v.lowStockThreshold,
        }));
      const sizes = sizeRows
        .filter((s) => s.productId === p.id)
        .map((s) => ({
          id: s.id,
          label: s.label,
          dimensions: s.dimensions,
          priceDelta: s.priceDeltaInr,
        }));

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        subtitle: p.subtitle,
        category: cat?.name || "Desk Mats",
        categorySlug: cat?.slug || "desk-mats",
        collection: p.collection,
        price: p.basePriceInr,
        compareAtPrice: p.compareAtPriceInr,
        shortDescription: p.shortDescription,
        description: p.description,
        materials: p.materialsJson,
        inTheBox: p.inTheBoxJson,
        variants,
        sizes: sizes.length > 0 ? sizes : undefined,
        specs: p.specsJson,
        featured: p.featured,
        published: p.published,
        badge: p.badge,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
      };
    });
}

export async function getProductBySlug(slug: string): Promise<StorefrontProduct | null> {
  const all = await getProducts(false);
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getSiteSettings() {
  await ensureDatabaseSeeded();
  const db = await getDb();
  const rows = await db.select().from(siteSettings).where(eq(siteSettings.id, "default")).limit(1);
  return rows[0] ?? null;
}

export async function getJournalPosts(includeDrafts = false) {
  await ensureDatabaseSeeded();
  const db = await getDb();
  const rows = await db.select().from(journalPosts);
  return rows.filter((j) => includeDrafts || j.published);
}
