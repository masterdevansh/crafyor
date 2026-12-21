import { NextRequest } from "next/server";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { contactSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) return jsonErr("Too many messages sent. Please try again later.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid inquiry.");

  const db = await getDb();
  const [saved] = await db
    .insert(contactMessages)
    .values({
      name: sanitizeText(parsed.data.name),
      email: parsed.data.email,
      topic: sanitizeText(parsed.data.topic),
      message: sanitizeText(parsed.data.message),
      status: "open",
    })
    .returning({ id: contactMessages.id });

  return jsonOk({ ok: true, id: saved.id }, 201);
}
