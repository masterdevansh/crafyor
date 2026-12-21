import { NextRequest } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { cartItems, productSizes, productVariants } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getOrCreateCartOwnerKey } from "@/lib/auth";
import { loadHydratedCart } from "@/lib/cart-server";

export async function GET() {
  const { ownerKey } = await getOrCreateCartOwnerKey();
  const items = await loadHydratedCart(ownerKey);
  return jsonOk({ items });
}

const addCartSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  sizeId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().min(1).max(25).default(1),
});

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = addCartSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid cart payload.");

  const db = await getDb();
  const varRows = await db
    .select()
    .from(productVariants)
    .where(
      and(
        eq(productVariants.id, parsed.data.variantId),
        eq(productVariants.productId, parsed.data.productId)
      )
    )
    .limit(1);
  const variant = varRows[0];
  if (!variant || variant.stock <= 0) {
    return jsonErr("Selected finish is currently out of stock.", 400);
  }

  let sizeId: string | null = parsed.data.sizeId ?? null;
  if (!sizeId) {
    const defaultSizes = await db
      .select()
      .from(productSizes)
      .where(eq(productSizes.productId, parsed.data.productId))
      .limit(1);
    sizeId = defaultSizes[0]?.id ?? null;
  }

  const { ownerKey } = await getOrCreateCartOwnerKey();
  const existing = await db
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.ownerKey, ownerKey),
        eq(cartItems.productId, parsed.data.productId),
        eq(cartItems.variantId, parsed.data.variantId),
        sizeId ? eq(cartItems.sizeId, sizeId) : isNull(cartItems.sizeId)
      )
    )
    .limit(1);

  if (existing[0]) {
    const nextQty = Math.min(variant.stock, existing[0].quantity + parsed.data.quantity);
    await db
      .update(cartItems)
      .set({ quantity: nextQty, updatedAt: new Date() })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({
      ownerKey,
      productId: parsed.data.productId,
      variantId: parsed.data.variantId,
      sizeId,
      quantity: Math.min(variant.stock, parsed.data.quantity),
    });
  }

  const items = await loadHydratedCart(ownerKey);
  return jsonOk({ items }, 201);
}

const patchCartSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().int().min(0).max(25),
});

export async function PATCH(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = patchCartSchema.safeParse(body);
  if (!parsed.success) return jsonErr("Invalid update payload.");

  const { ownerKey } = await getOrCreateCartOwnerKey();
  const db = await getDb();

  if (parsed.data.quantity === 0) {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, parsed.data.itemId), eq(cartItems.ownerKey, ownerKey)));
  } else {
    const rows = await db
      .select({ item: cartItems, stock: productVariants.stock })
      .from(cartItems)
      .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
      .where(and(eq(cartItems.id, parsed.data.itemId), eq(cartItems.ownerKey, ownerKey)))
      .limit(1);

    if (rows[0]) {
      const capped = Math.min(rows[0].stock, parsed.data.quantity);
      await db
        .update(cartItems)
        .set({ quantity: capped, updatedAt: new Date() })
        .where(eq(cartItems.id, parsed.data.itemId));
    }
  }

  const items = await loadHydratedCart(ownerKey);
  return jsonOk({ items });
}

export async function DELETE(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const { ownerKey } = await getOrCreateCartOwnerKey();
  const db = await getDb();
  const itemId = req.nextUrl.searchParams.get("itemId");

  if (itemId) {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.ownerKey, ownerKey)));
  } else {
    await db.delete(cartItems).where(eq(cartItems.ownerKey, ownerKey));
  }

  const items = await loadHydratedCart(ownerKey);
  return jsonOk({ items });
}
