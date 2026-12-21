import { NextRequest } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { sendOrderStatusEmail } from "@/lib/email";
import { getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["admin", "manager"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  const db = await getDb();
  const orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const itemsRows =
    orderRows.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderRows.map((o) => o.id)))
      : [];

  return jsonOk({
    orders: orderRows.map((o) => ({
      ...o,
      items: itemsRows.filter((i) => i.orderId === o.id),
    })),
  });
}

const patchOrderSchema = z.object({
  orderId: z.string().uuid(),
  orderStatus: z
    .enum([
      "Confirmed",
      "Preparing",
      "Dispatched from Rajkot",
      "Delivered",
      "Cancelled",
      "Refunded",
    ])
    .optional(),
  paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  trackingNumber: z.string().trim().max(80).nullable().optional(),
  courierName: z.string().trim().max(80).nullable().optional(),
  refundAmountInr: z.number().int().min(0).optional(),
  refundReason: z.string().trim().max(300).nullable().optional(),
  notifyCustomer: z.boolean().optional().default(true),
});

export async function PATCH(req: NextRequest) {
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

  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid order update.");

  const db = await getDb();
  const d = parsed.data;
  const existingRows = await db.select().from(orders).where(eq(orders.id, d.orderId)).limit(1);
  const existing = existingRows[0];
  if (!existing) return jsonErr("Order not found.", 404);

  if (d.refundAmountInr !== undefined && d.refundAmountInr > existing.totalInr) {
    return jsonErr("Refund amount cannot exceed order total.", 400);
  }

  const [updated] = await db
    .update(orders)
    .set({
      ...(d.orderStatus ? { orderStatus: d.orderStatus } : {}),
      ...(d.paymentStatus ? { paymentStatus: d.paymentStatus } : {}),
      ...(d.trackingNumber !== undefined
        ? { trackingNumber: d.trackingNumber ? sanitizeText(d.trackingNumber) : null }
        : {}),
      ...(d.courierName !== undefined
        ? { courierName: d.courierName ? sanitizeText(d.courierName) : null }
        : {}),
      ...(d.refundAmountInr !== undefined ? { refundAmountInr: d.refundAmountInr } : {}),
      ...(d.refundReason !== undefined
        ? { refundReason: d.refundReason ? sanitizeText(d.refundReason) : null }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(orders.id, d.orderId))
    .returning();

  if (d.notifyCustomer && (d.orderStatus || d.trackingNumber)) {
    await sendOrderStatusEmail({
      to: updated.email,
      customerName: updated.customerName,
      orderNumber: updated.orderNumber,
      orderStatus: updated.orderStatus,
      trackingNumber: updated.trackingNumber,
      courierName: updated.courierName,
    });
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: d.refundAmountInr ? "ORDER_REFUND_UPDATED" : "ORDER_STATUS_UPDATED",
    entityType: "order",
    entityId: updated.orderNumber,
    details: {
      orderStatus: updated.orderStatus,
      paymentStatus: updated.paymentStatus,
      trackingNumber: updated.trackingNumber,
      refundAmountInr: updated.refundAmountInr,
    },
    ipAddress: getClientIp(req),
  });

  return jsonOk({ order: updated });
}
