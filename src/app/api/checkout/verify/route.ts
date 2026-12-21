import { NextRequest } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { cartItems, coupons, orderItems, orders, productVariants } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getOrCreateCartOwnerKey } from "@/lib/auth";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { razorpayVerifySchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON payload.");
  }

  const parsed = razorpayVerifySchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr("Invalid payment verification payload.");
  }

  const validSig = verifyRazorpayPaymentSignature({
    razorpayOrderId: parsed.data.razorpayOrderId,
    razorpayPaymentId: parsed.data.razorpayPaymentId,
    razorpaySignature: parsed.data.razorpaySignature,
  });

  if (!validSig) {
    return jsonErr("Razorpay signature verification failed.", 400);
  }

  const db = await getDb();
  const { ownerKey } = await getOrCreateCartOwnerKey();

  try {
    const finalized = await db.transaction(async (tx) => {
      const orderRows = await tx
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.orderNumber, parsed.data.orderNumber),
            eq(orders.razorpayOrderId, parsed.data.razorpayOrderId)
          )
        )
        .limit(1);

      const order = orderRows[0];
      if (!order) throw new Error("Order not found.");
      if (order.paymentStatus === "paid") return order;

      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      for (const item of items) {
        if (!item.variantId) continue;
        const updated = await tx
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
          .where(
            and(
              eq(productVariants.id, item.variantId),
              gte(productVariants.stock, item.quantity)
            )
          )
          .returning({ id: productVariants.id });
        if (updated.length === 0) {
          throw new Error(`Stock depleted for ${item.productName}. Please contact support for refund.`);
        }
      }

      if (order.couponCode) {
        await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.code, order.couponCode));
      }

      const [updatedOrder] = await tx
        .update(orders)
        .set({
          paymentStatus: "paid",
          razorpayPaymentId: parsed.data.razorpayPaymentId,
          razorpaySignature: parsed.data.razorpaySignature,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id))
        .returning();

      await tx.delete(cartItems).where(eq(cartItems.ownerKey, ownerKey));
      return updatedOrder;
    });

    await sendOrderConfirmationEmail({
      to: finalized.email,
      customerName: finalized.customerName,
      orderNumber: finalized.orderNumber,
      totalInr: finalized.totalInr,
      paymentMethod: finalized.paymentMethod,
    });

    return jsonOk({
      verified: true,
      orderNumber: finalized.orderNumber,
      paymentStatus: finalized.paymentStatus,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Payment verification failed.";
    return jsonErr(msg, 400);
  }
}
