import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { cartItems, coupons, orderItems, orders, productVariants } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getCurrentAuth, getOrCreateCartOwnerKey } from "@/lib/auth";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { validateAndPriceOrder } from "@/lib/pricing";
import {
  createRazorpayOrder,
  getRazorpayPublicKeyId,
  isRazorpayConfigured,
} from "@/lib/razorpay";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { checkoutCreateSchema } from "@/lib/validation";

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(10000, 99999);
  return `CY-${year}-${suffix}`;
}

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`checkout:${ip}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonErr("Too many checkout attempts. Please wait a moment.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON payload.");
  }

  const parsed = checkoutCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid checkout details.");
  }

  const data = parsed.data;
  if ((data.paymentMethod === "UPI" || data.paymentMethod === "CARD") && !isRazorpayConfigured()) {
    return jsonErr(
      "Online UPI/Card payments require RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment. Please select Cash on Delivery (COD) or configure Razorpay keys.",
      503
    );
  }

  const priced = await validateAndPriceOrder(data.items, data.couponCode);
  if (!priced.ok) {
    return jsonErr(priced.error, 400);
  }

  const auth = await getCurrentAuth();
  const { ownerKey } = await getOrCreateCartOwnerKey();
  const db = await getDb();
  const orderNumber = generateOrderNumber();

  if (data.paymentMethod === "COD") {
    try {
      const createdOrder = await db.transaction(async (tx) => {
        for (const item of priced.data.items) {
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
            throw new Error(`Insufficient stock for ${item.productName} (${item.variantName}).`);
          }
        }

        if (priced.data.appliedCoupon) {
          await tx
            .update(coupons)
            .set({ usedCount: sql`${coupons.usedCount} + 1` })
            .where(eq(coupons.code, priced.data.appliedCoupon));
        }

        const [orderRow] = await tx
          .insert(orders)
          .values({
            orderNumber,
            userId: auth?.user.id ?? null,
            customerName: sanitizeText(data.customerName),
            email: data.email,
            phone: sanitizeText(data.phone),
            shippingAddressJson: {
              line1: sanitizeText(data.shippingAddress.line1),
              line2: data.shippingAddress.line2 ? sanitizeText(data.shippingAddress.line2) : undefined,
              city: sanitizeText(data.shippingAddress.city),
              state: sanitizeText(data.shippingAddress.state),
              pincode: data.shippingAddress.pincode,
            },
            paymentMethod: "COD",
            paymentStatus: "pending",
            orderStatus: "Confirmed",
            couponCode: priced.data.appliedCoupon,
            subtotalInr: priced.data.subtotalInr,
            discountInr: priced.data.discountInr,
            shippingInr: priced.data.shippingInr,
            gstInr: priced.data.gstInr,
            totalInr: priced.data.totalInr,
          })
          .returning();

        await tx.insert(orderItems).values(
          priced.data.items.map((item) => ({
            orderId: orderRow.id,
            productId: item.productId,
            variantId: item.variantId,
            sku: item.sku,
            productName: item.productName,
            variantName: item.variantName,
            sizeLabel: item.sizeLabel,
            quantity: item.quantity,
            unitPriceInr: item.unitPriceInr,
          }))
        );

        await tx.delete(cartItems).where(eq(cartItems.ownerKey, ownerKey));
        return orderRow;
      });

      await sendOrderConfirmationEmail({
        to: createdOrder.email,
        customerName: createdOrder.customerName,
        orderNumber: createdOrder.orderNumber,
        totalInr: createdOrder.totalInr,
        paymentMethod: "Cash on Delivery (COD)",
      });

      return jsonOk(
        {
          mode: "COD",
          orderNumber: createdOrder.orderNumber,
          totalInr: createdOrder.totalInr,
        },
        201
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to complete COD order.";
      return jsonErr(msg, 409);
    }
  }

  // Razorpay UPI / Card Order Creation
  const rzpOrder = await createRazorpayOrder({
    amountInr: priced.data.totalInr,
    receipt: orderNumber,
    notes: {
      orderNumber,
      customerEmail: data.email,
      method: data.paymentMethod,
    },
  });

  const [pendingOrder] = await db
    .insert(orders)
    .values({
      orderNumber,
      userId: auth?.user.id ?? null,
      customerName: sanitizeText(data.customerName),
      email: data.email,
      phone: sanitizeText(data.phone),
      shippingAddressJson: {
        line1: sanitizeText(data.shippingAddress.line1),
        line2: data.shippingAddress.line2 ? sanitizeText(data.shippingAddress.line2) : undefined,
        city: sanitizeText(data.shippingAddress.city),
        state: sanitizeText(data.shippingAddress.state),
        pincode: data.shippingAddress.pincode,
      },
      paymentMethod: data.paymentMethod,
      paymentStatus: "pending",
      orderStatus: "Confirmed",
      razorpayOrderId: rzpOrder.id,
      couponCode: priced.data.appliedCoupon,
      subtotalInr: priced.data.subtotalInr,
      discountInr: priced.data.discountInr,
      shippingInr: priced.data.shippingInr,
      gstInr: priced.data.gstInr,
      totalInr: priced.data.totalInr,
    })
    .returning();

  await db.insert(orderItems).values(
    priced.data.items.map((item) => ({
      orderId: pendingOrder.id,
      productId: item.productId,
      variantId: item.variantId,
      sku: item.sku,
      productName: item.productName,
      variantName: item.variantName,
      sizeLabel: item.sizeLabel,
      quantity: item.quantity,
      unitPriceInr: item.unitPriceInr,
    }))
  );

  return jsonOk(
    {
      mode: "RAZORPAY",
      orderNumber: pendingOrder.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amountPaise: priced.data.totalInr * 100,
      currency: "INR",
      keyId: getRazorpayPublicKeyId(),
      totalInr: priced.data.totalInr,
    },
    201
  );
}
