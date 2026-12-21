import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";
import { jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin(["admin"]);
  if (!auth) return jsonErr("Forbidden: Admin role required.", 403);

  const db = await getDb();
  const logs = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  return jsonOk({ logs });
}
