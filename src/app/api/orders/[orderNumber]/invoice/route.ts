import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { jsonErr } from "@/lib/api-helpers";
import { getCurrentAuth } from "@/lib/auth";
import { generateInvoicePdfBuffer } from "@/lib/invoice";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const normalizedOrder = orderNumber.trim().toUpperCase();
  const emailParam = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const auth = await getCurrentAuth();

  const db = await getDb();
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, normalizedOrder))
    .limit(1);
  const order = rows[0];
  if (!order) return jsonErr("Order not found.", 404);

  const isOwner = auth && order.userId && auth.user.id === order.userId;
  const isStaff = auth && auth.user.role !== "customer";
  const emailMatches = emailParam && order.email.toLowerCase() === emailParam;

  if (!isOwner && !isStaff && !emailMatches) {
    return jsonErr("Unauthorized to download this invoice.", 403);
  }

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));

  const pdfBuffer = await generateInvoicePdfBuffer({
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    customerName: order.customerName,
    email: order.email,
    phone: order.phone,
    shippingAddress: order.shippingAddressJson,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    items,
    subtotalInr: order.subtotalInr,
    discountInr: order.discountInr,
    shippingInr: order.shippingInr,
    gstInr: order.gstInr,
    totalInr: order.totalInr,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="CRAFYOR-Invoice-${order.orderNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
