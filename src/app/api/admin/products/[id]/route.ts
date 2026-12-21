import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { products, productVariants } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { getClientIp, sanitizeText } from "@/lib/security";

const patchProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  subtitle: z.string().trim().min(2).max(120).optional(),
  basePriceInr: z.number().int().min(100).optional(),
  compareAtPriceInr: z.number().int().nullable().optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().uuid(),
        sku: z.string().trim().min(2).max(40).optional(),
        stock: z.number().int().min(0),
        lowStockThreshold: z.number().int().min(0).optional(),
        image: z.string().trim().optional(),
      })
    )
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Forbidden: Admin or Manager role required.", 403);

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid update.");

  const db = await getDb();
  const data = parsed.data;

  await db
    .update(products)
    .set({
      ...(data.name ? { name: sanitizeText(data.name) } : {}),
      ...(data.subtitle ? { subtitle: sanitizeText(data.subtitle) } : {}),
      ...(data.basePriceInr !== undefined ? { basePriceInr: data.basePriceInr } : {}),
      ...(data.compareAtPriceInr !== undefined
        ? { compareAtPriceInr: data.compareAtPriceInr }
        : {}),
      ...(data.published !== undefined ? { published: data.published } : {}),
      ...(data.featured !== undefined ? { featured: data.featured } : {}),
      ...(data.seoTitle !== undefined
        ? { seoTitle: data.seoTitle ? sanitizeText(data.seoTitle) : null }
        : {}),
      ...(data.seoDescription !== undefined
        ? { seoDescription: data.seoDescription ? sanitizeText(data.seoDescription) : null }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(products.id, id));

  if (data.variants) {
    for (const v of data.variants) {
      await db
        .update(productVariants)
        .set({
          stock: v.stock,
          ...(v.sku ? { sku: sanitizeText(v.sku).toUpperCase() } : {}),
          ...(v.lowStockThreshold !== undefined ? { lowStockThreshold: v.lowStockThreshold } : {}),
          ...(v.image ? { image: v.image } : {}),
        })
        .where(eq(productVariants.id, v.id));
    }
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "PRODUCT_UPDATED",
    entityType: "product",
    entityId: id,
    details: { fields: Object.keys(data) },
    ipAddress: getClientIp(req),
  });

  return jsonOk({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin"]);
  if (!auth) return jsonErr("Forbidden: Admin role required to delete products.", 403);

  const { id } = await context.params;
  const db = await getDb();
  await db.delete(products).where(eq(products.id, id));

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "PRODUCT_DELETED",
    entityType: "product",
    entityId: id,
    ipAddress: getClientIp(req),
  });

  return jsonOk({ ok: true });
}
