import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { emailSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`newsletter:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) return jsonErr("Too many requests.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = z.object({ email: emailSchema }).safeParse(body);
  if (!parsed.success) return jsonErr("Enter a valid email address.");

  const db = await getDb();
  const existing = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, parsed.data.email))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(newsletterSubscribers).values({ email: parsed.data.email });
  }

  return jsonOk({ ok: true });
}
