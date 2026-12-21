import { NextRequest } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { jsonErr, jsonOk } from "@/lib/api-helpers";
import { getCurrentAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const orderNumberParam = req.nextUrl.searchParams.get("orderNumber")?.trim().toUpperCase();
  const emailParam = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const auth = await getCurrentAuth();
  const db = await getDb();

  if (orderNumberParam) {
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumberParam))
      .limit(1);
    const order = rows[0];
    if (!order) return jsonErr("Order not found.", 404);

    const isOwner = auth && order.userId && auth.user.id === order.userId;
    const isStaff = auth && auth.user.role !== "customer";
    const emailMatches = emailParam && order.email.toLowerCase() === emailParam;

    if (!isOwner && !isStaff && !emailMatches) {
      return jsonErr(
        "Enter the email address used at checkout to verify and view this order.",
        403
      );
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    return jsonOk({
      order: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        customerName: order.customerName,
        email: order.email,
        shippingAddress: order.shippingAddressJson,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        trackingNumber: order.trackingNumber,
        courierName: order.courierName,
        subtotalInr: order.subtotalInr,
        discountInr: order.discountInr,
        shippingInr: order.shippingInr,
        gstInr: order.gstInr,
        totalInr: order.totalInr,
        items,
      },
    });
  }

  if (!auth) {
    return jsonErr("Authentication required.", 401);
  }

  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, auth.user.id))
    .orderBy(desc(orders.createdAt));

  if (userOrders.length === 0) return jsonOk({ orders: [] });

  const itemsRows = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, userOrders.map((o) => o.id)));

  return jsonOk({
    orders: userOrders.map((o) => ({
      orderNumber: o.orderNumber,
      createdAt: o.createdAt,
      customerName: o.customerName,
      shippingAddress: o.shippingAddressJson,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      orderStatus: o.orderStatus,
      trackingNumber: o.trackingNumber,
      courierName: o.courierName,
      subtotalInr: o.subtotalInr,
      discountInr: o.discountInr,
      shippingInr: o.shippingInr,
      gstInr: o.gstInr,
      totalInr: o.totalInr,
      items: itemsRows.filter((i) => i.orderId === o.id),
    })),
  });
}
