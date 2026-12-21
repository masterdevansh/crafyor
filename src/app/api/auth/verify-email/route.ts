import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { consumeOtpToken, createSession } from "@/lib/auth";
import { mergeGuestCartToUser } from "@/lib/cart-server";
import { otpVerifySchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = otpVerifySchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid input.");
  }

  const res = await consumeOtpToken(parsed.data.email, "email_verify", parsed.data.code);
  if (!res.ok) return jsonErr(res.error || "Verification failed.", 400);

  const db = await getDb();
  const [user] = await db
    .update(users)
    .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
    .where(eq(users.email, parsed.data.email))
    .returning();

  if (!user) return jsonErr("User not found.", 404);

  if (user.role === "customer") {
    await createSession(user.id, false, req);
    await mergeGuestCartToUser(user.id);
  }

  return jsonOk({
    verified: true,
    message: "Email verified successfully.",
  });
}
