import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { createSession, issueOtpToken } from "@/lib/auth";
import { mergeGuestCartToUser } from "@/lib/cart-server";
import { sendVerificationOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON payload.");
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid credentials.");
  }

  const email = parsed.data.email;
  const rlIp = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
  const rlEmail = checkRateLimit(`login:email:${email}`, 8, 15 * 60 * 1000);
  if (!rlIp.allowed || !rlEmail.allowed) {
    return jsonErr("Too many sign-in attempts. Please wait before retrying.", 429);
  }

  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];

  if (!user || !user.isActive) {
    return jsonErr("Invalid email or password.", 401);
  }

  const passwordValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!passwordValid) {
    return jsonErr("Invalid email or password.", 401);
  }

  if (!user.emailVerifiedAt) {
    const otp = await issueOtpToken(user.email, user.id, "email_verify", 10);
    await sendVerificationOtpEmail(user.email, user.name, otp);
    return jsonErr("Please verify your email address before signing in. A new code has been sent.", 403, {
      requiresVerification: true,
      email: user.email,
    });
  }

  // Staff accounts must sign in via /admin/login with 2FA verification
  if (user.role !== "customer") {
    return jsonErr("Staff accounts must sign in through the Admin Portal.", 403);
  }

  await createSession(user.id, false, req);
  await mergeGuestCartToUser(user.id);

  return jsonOk({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      emailVerified: true,
      twoFactorEnabled: user.twoFactorEnabled,
    },
  });
}
