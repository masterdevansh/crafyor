import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { issueOtpToken } from "@/lib/auth";
import { sendVerificationOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { signupSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`signup:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonErr("Too many signup attempts. Try again shortly.", 429, {
      retryAfter: rl.retryAfterSec,
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON payload.");
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid input.");
  }

  const db = await getDb();
  const email = parsed.data.email;
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return jsonErr("An account with this email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const cleanName = sanitizeText(parsed.data.name);

  const [created] = await db
    .insert(users)
    .values({
      name: cleanName,
      email,
      phone: parsed.data.phone ? sanitizeText(parsed.data.phone) : null,
      passwordHash,
      role: "customer",
      isActive: true,
    })
    .returning({ id: users.id, email: users.email, name: users.name });

  const otp = await issueOtpToken(created.email, created.id, "email_verify", 10);
  await sendVerificationOtpEmail(created.email, created.name, otp);

  return jsonOk(
    {
      message: "Account created. Enter the 6-digit verification code sent to your email.",
      email: created.email,
      requiresVerification: true,
    },
    201
  );
}
