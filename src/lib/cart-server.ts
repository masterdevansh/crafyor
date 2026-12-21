import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cartItems, products, productSizes, productVariants } from "@/db/schema";
import { GUEST_CART_COOKIE_NAME } from "./auth";

export async function mergeGuestCartToUser(userId: string) {
  const cookieStore = await cookies();
  const gid = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
  if (!gid) return;

  const db = await getDb();
  const guestOwner = `g:${gid}`;
  const userOwner = `u:${userId}`;

  const guestRows = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.ownerKey, guestOwner));

  if (guestRows.length === 0) return;

  const userRows = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.ownerKey, userOwner));

  for (const gRow of guestRows) {
    const match = userRows.find(
      (u) =>
        u.productId === gRow.productId &&
        u.variantId === gRow.variantId &&
        (u.sizeId ?? null) === (gRow.sizeId ?? null)
    );
    if (match) {
      await db
        .update(cartItems)
        .set({ quantity: match.quantity + gRow.quantity, updatedAt: new Date() })
        .where(eq(cartItems.id, match.id));
    } else {
      await db
        .update(cartItems)
        .set({ ownerKey: userOwner, updatedAt: new Date() })
        .where(eq(cartItems.id, gRow.id));
    }
  }

  await db.delete(cartItems).where(eq(cartItems.ownerKey, guestOwner));
  cookieStore.delete(GUEST_CART_COOKIE_NAME);
}

export async function loadHydratedCart(ownerKey: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: cartItems.id,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      sizeId: cartItems.sizeId,
      quantity: cartItems.quantity,
      slug: products.slug,
      name: products.name,
      subtitle: products.subtitle,
      basePriceInr: products.basePriceInr,
      published: products.published,
      variantName: productVariants.name,
      variantHex: productVariants.hex,
      variantImage: productVariants.image,
      stock: productVariants.stock,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(and(eq(cartItems.ownerKey, ownerKey), eq(products.published, true)));

  const sizeIds = rows.map((r) => r.sizeId).filter((x): x is string => Boolean(x));
  const sizeRows =
    sizeIds.length > 0 ? await db.select().from(productSizes) : [];
  const sizeMap = new Map(sizeRows.map((s) => [s.id, s]));

  return rows.map((r) => {
    const sizeObj = r.sizeId ? sizeMap.get(r.sizeId) : undefined;
    const unitPriceInr = r.basePriceInr + (sizeObj?.priceDeltaInr ?? 0);
    return {
      id: r.id,
      productId: r.productId,
      variantId: r.variantId,
      sizeId: r.sizeId,
      quantity: Math.min(r.quantity, Math.max(1, r.stock)),
      slug: r.slug,
      name: r.name,
      subtitle: r.subtitle,
      variantName: r.variantName,
      variantHex: r.variantHex,
      image: r.variantImage,
      sizeLabel: sizeObj?.label ?? null,
      unitPriceInr,
      stock: r.stock,
    };
  });
}
