import { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { products, productSizes, productVariants } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { getProducts } from "@/lib/catalog-server";
import { getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["admin", "manager", "editor"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  const all = await getProducts(true);
  return jsonOk({ products: all });
}

const createProductSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().min(2).max(120),
  categoryId: z.string().uuid(),
  collection: z.string().trim().min(2).max(80),
  basePriceInr: z.number().int().min(100),
  compareAtPriceInr: z.number().int().nullable().optional(),
  shortDescription: z.string().trim().min(5).max(500),
  description: z.string().trim().min(10).max(4000),
  badge: z.string().trim().max(40).nullable().optional(),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  variants: z
    .array(
      z.object({
        sku: z.string().trim().min(2).max(40),
        name: z.string().trim().min(1).max(60),
        hex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/),
        image: z.string().trim().min(1),
        hoverImage: z.string().trim().min(1),
        stock: z.number().int().min(0),
        lowStockThreshold: z.number().int().min(0).default(5),
      })
    )
    .min(1),
  sizes: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        dimensions: z.string().trim().min(1),
        priceDeltaInr: z.number().int().min(0),
      })
    )
    .optional(),
});

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Forbidden: Admin or Manager role required.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid product data.");

  const db = await getDb();
  const data = parsed.data;

  const [created] = await db
    .insert(products)
    .values({
      slug: data.slug,
      name: sanitizeText(data.name),
      subtitle: sanitizeText(data.subtitle),
      categoryId: data.categoryId,
      collection: sanitizeText(data.collection),
      basePriceInr: data.basePriceInr,
      compareAtPriceInr: data.compareAtPriceInr ?? null,
      shortDescription: sanitizeText(data.shortDescription),
      description: sanitizeText(data.description),
      badge: data.badge ? sanitizeText(data.badge) : null,
      featured: data.featured,
      published: data.published,
      seoTitle: data.seoTitle ? sanitizeText(data.seoTitle) : null,
      seoDescription: data.seoDescription ? sanitizeText(data.seoDescription) : null,
    })
    .returning();

  await db.insert(productVariants).values(
    data.variants.map((v, idx) => ({
      productId: created.id,
      sku: sanitizeText(v.sku).toUpperCase(),
      name: sanitizeText(v.name),
      hex: v.hex,
      image: v.image,
      hoverImage: v.hoverImage,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      sortOrder: idx + 1,
    }))
  );

  if (data.sizes && data.sizes.length > 0) {
    await db.insert(productSizes).values(
      data.sizes.map((s, idx) => ({
        productId: created.id,
        label: sanitizeText(s.label),
        dimensions: sanitizeText(s.dimensions),
        priceDeltaInr: s.priceDeltaInr,
        sortOrder: idx + 1,
      }))
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "PRODUCT_CREATED",
    entityType: "product",
    entityId: created.id,
    details: { slug: created.slug, name: created.name },
    ipAddress: getClientIp(req),
  });

  return jsonOk({ product: created }, 201);
}
