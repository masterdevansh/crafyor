import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { consumeOtpToken } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid reset request.");
  }

  const res = await consumeOtpToken(parsed.data.email, "password_reset", parsed.data.code);
  if (!res.ok) return jsonErr(res.error || "Invalid or expired reset code.", 400);

  const db = await getDb();
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);

  const [updated] = await db
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.email, parsed.data.email))
    .returning({ id: users.id });

  if (!updated) return jsonErr("Account not found.", 404);

  // Invalidate all prior sessions on password reset
  await db.delete(sessions).where(eq(sessions.userId, updated.id));

  return jsonOk({ ok: true, message: "Password updated. You can now sign in." });
}
