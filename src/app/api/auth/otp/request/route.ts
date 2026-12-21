import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { issueOtpToken } from "@/lib/auth";
import {
  sendPasswordResetEmail,
  sendVerificationOtpEmail,
} from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { otpRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = otpRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid request.");
  }

  const { email, purpose } = parsed.data;
  const rl = checkRateLimit(`otp:${purpose}:${ip}:${email}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return jsonErr("Too many OTP requests. Please wait before trying again.", 429);
  }

  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];

  // Always return generic confirmation to avoid email enumeration
  if (user && user.isActive) {
    const code = await issueOtpToken(user.email, user.id, purpose, 10);
    if (purpose === "email_verify") {
      await sendVerificationOtpEmail(user.email, user.name, code);
    } else if (purpose === "password_reset") {
      await sendPasswordResetEmail(user.email, user.name, code);
    }
  }

  return jsonOk({
    message: "If an eligible account exists for this email, a 6-digit code has been sent.",
  });
}
