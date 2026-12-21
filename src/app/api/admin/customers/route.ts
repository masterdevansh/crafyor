import { NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orders, users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  const db = await getDb();
  const [userRows, orderRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        emailVerifiedAt: users.emailVerifiedAt,
        twoFactorEnabled: users.twoFactorEnabled,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt)),
    db.select({ userId: orders.userId, totalInr: orders.totalInr, orderStatus: orders.orderStatus }).from(orders),
  ]);

  const enriched = userRows.map((u) => {
    const userOrders = orderRows.filter(
      (o) => o.userId === u.id && o.orderStatus !== "Cancelled" && o.orderStatus !== "Refunded"
    );
    return {
      ...u,
      ordersCount: userOrders.length,
      lifetimeSpendInr: userOrders.reduce((s, o) => s + o.totalInr, 0),
    };
  });

  return jsonOk({ users: enriched });
}

const patchUserSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["customer", "admin", "manager", "editor"]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin"]);
  if (!auth) return jsonErr("Forbidden: Only Admin role can modify user permissions.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) return jsonErr("Invalid user update.");

  if (parsed.data.userId === auth.user.id && parsed.data.isActive === false) {
    return jsonErr("You cannot deactivate your own admin account.", 400);
  }

  const db = await getDb();
  await db
    .update(users)
    .set({
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, parsed.data.userId));

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "USER_PERMISSIONS_UPDATED",
    entityType: "user",
    entityId: parsed.data.userId,
    details: { role: parsed.data.role, isActive: parsed.data.isActive },
    ipAddress: getClientIp(req),
  });

  return jsonOk({ ok: true });
}
