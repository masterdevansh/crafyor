import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { wishlists } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getCurrentAuth } from "@/lib/auth";

export async function GET() {
  const auth = await getCurrentAuth();
  if (!auth) return jsonOk({ productIds: [] });

  const db = await getDb();
  const rows = await db
    .select({ productId: wishlists.productId })
    .from(wishlists)
    .where(eq(wishlists.userId, auth.user.id));

  return jsonOk({ productIds: rows.map((r) => r.productId) });
}

const toggleSchema = z.object({ productId: z.string().uuid() });

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonErr("Sign in to save items to your wishlist.", 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) return jsonErr("Invalid product ID.");

  const db = await getDb();
  const existing = await db
    .select()
    .from(wishlists)
    .where(and(eq(wishlists.userId, auth.user.id), eq(wishlists.productId, parsed.data.productId)))
    .limit(1);

  if (existing[0]) {
    await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
  } else {
    await db.insert(wishlists).values({
      userId: auth.user.id,
      productId: parsed.data.productId,
    });
  }

  const updated = await db
    .select({ productId: wishlists.productId })
    .from(wishlists)
    .where(eq(wishlists.userId, auth.user.id));

  return jsonOk({ productIds: updated.map((r) => r.productId) });
}
