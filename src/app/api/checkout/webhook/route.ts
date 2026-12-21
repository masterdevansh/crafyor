import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { jsonErr, jsonOk } from "@/lib/api-helpers";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  const sig = req.headers.get("x-razorpay-signature") || "";
  const rawBody = await req.text();

  if (!verifyRazorpayWebhookSignature(rawBody, sig)) {
    return jsonErr("Invalid webhook signature.", 401);
  }

  let event: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string } };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonErr("Invalid webhook JSON.");
  }

  const rzpOrderId = event.payload?.payment?.entity?.order_id;
  const rzpPaymentId = event.payload?.payment?.entity?.id;

  if (rzpOrderId && event.event === "payment.captured") {
    const db = await getDb();
    await db
      .update(orders)
      .set({
        paymentStatus: "paid",
        razorpayPaymentId: rzpPaymentId ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(orders.razorpayOrderId, rzpOrderId));
  } else if (rzpOrderId && event.event === "payment.failed") {
    const db = await getDb();
    await db
      .update(orders)
      .set({ paymentStatus: "failed", updatedAt: new Date() })
      .where(eq(orders.razorpayOrderId, rzpOrderId));
  }

  return jsonOk({ received: true });
}
