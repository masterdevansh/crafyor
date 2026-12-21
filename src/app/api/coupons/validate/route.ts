import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { coupons } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";

const schema = z.object({
  code: z.string().trim().min(2).max(32),
  subtotalInr: z.number().nonnegative(),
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

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonErr("Invalid coupon request.");

  const code = parsed.data.code.toUpperCase();
  const db = await getDb();
  const rows = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  const coupon = rows[0];

  if (!coupon || !coupon.isActive) {
    return jsonErr("Coupon code not recognised or inactive.", 404);
  }
  if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
    return jsonErr("This coupon has expired.", 400);
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return jsonErr("This coupon has reached its redemption limit.", 400);
  }
  if (parsed.data.subtotalInr < coupon.minOrderInr) {
    return jsonErr(
      `Requires a minimum subtotal of ₹${coupon.minOrderInr.toLocaleString("en-IN")}.`,
      400
    );
  }

  const discountInr =
    coupon.type === "percent"
      ? Math.round((parsed.data.subtotalInr * coupon.value) / 100)
      : Math.min(parsed.data.subtotalInr, coupon.value);

  return jsonOk({
    code: coupon.code,
    label: coupon.label,
    discountInr,
  });
}
