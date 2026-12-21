import { NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { coupons } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  const db = await getDb();
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return jsonOk({ coupons: rows });
}

const createCouponSchema = z.object({
  code: z.string().trim().min(2).max(24).regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["percent", "flat"]),
  value: z.number().int().min(1),
  minOrderInr: z.number().int().min(0).default(0),
  label: z.string().trim().min(2).max(120),
  maxUses: z.number().int().min(1).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Forbidden.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = createCouponSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid coupon.");

  if (parsed.data.type === "percent" && parsed.data.value > 90) {
    return jsonErr("Percentage discount cannot exceed 90%.", 400);
  }

  const db = await getDb();
  const code = parsed.data.code.toUpperCase();
  const [created] = await db
    .insert(coupons)
    .values({
      code,
      type: parsed.data.type,
      value: parsed.data.value,
      minOrderInr: parsed.data.minOrderInr,
      label: sanitizeText(parsed.data.label),
      maxUses: parsed.data.maxUses ?? null,
      isActive: true,
    })
    .returning();

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "COUPON_CREATED",
    entityType: "coupon",
    entityId: created.code,
    ipAddress: getClientIp(req),
  });

  return jsonOk({ coupon: created }, 201);
}

export async function PATCH(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Forbidden.", 403);

  let body: { id?: string; isActive?: boolean };
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }
  if (!body.id || typeof body.isActive !== "boolean") return jsonErr("Invalid payload.");

  const db = await getDb();
  await db.update(coupons).set({ isActive: body.isActive }).where(eq(coupons.id, body.id));
  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "COUPON_TOGGLED",
    entityType: "coupon",
    entityId: body.id,
    details: { isActive: body.isActive },
    ipAddress: getClientIp(req),
  });
  return jsonOk({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin"]);
  if (!auth) return jsonErr("Forbidden.", 403);

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return jsonErr("Coupon id required.");

  const db = await getDb();
  await db.delete(coupons).where(eq(coupons.id, id));
  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "COUPON_DELETED",
    entityType: "coupon",
    entityId: id,
    ipAddress: getClientIp(req),
  });
  return jsonOk({ ok: true });
}
