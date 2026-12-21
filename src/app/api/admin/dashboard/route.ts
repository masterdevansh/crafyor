import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, orders, products, productVariants, users } from "@/db/schema";
import { jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin(["admin", "manager", "editor"]);
  if (!auth) return jsonErr("Admin authentication and 2FA required.", 401);

  const db = await getDb();
  const [allOrders, allVariants, allProducts, customerRows, recentLogs] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(productVariants),
    db.select().from(products),
    db.select({ id: users.id }).from(users).where(eq(users.role, "customer")),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(15),
  ]);

  const prodMap = new Map(allProducts.map((p) => [p.id, p]));
  const totalRevenueInr = allOrders
    .filter((o) => o.orderStatus !== "Cancelled" && o.orderStatus !== "Refunded")
    .reduce((sum, o) => sum + o.totalInr, 0);

  const lowStockAlerts = allVariants
    .filter((v) => v.stock <= v.lowStockThreshold)
    .map((v) => ({
      variantId: v.id,
      sku: v.sku,
      productName: prodMap.get(v.productId)?.name || "Product",
      variantName: v.name,
      stock: v.stock,
      threshold: v.lowStockThreshold,
    }));

  const totalInventoryUnits = allVariants.reduce((sum, v) => sum + v.stock, 0);

  return jsonOk({
    metrics: {
      totalRevenueInr,
      totalOrders: allOrders.length,
      pendingDispatch: allOrders.filter(
        (o) => o.orderStatus === "Confirmed" || o.orderStatus === "Preparing"
      ).length,
      totalCustomers: customerRows.length,
      totalInventoryUnits,
      lowStockCount: lowStockAlerts.length,
    },
    lowStockAlerts,
    recentOrders: allOrders.slice(0, 8),
    recentAuditLogs: recentLogs,
  });
}
