import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { createSession, writeAuditLog } from "@/lib/auth";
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
    return jsonErr("Invalid JSON.");
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid input.");

  const email = parsed.data.email;
  const rl = checkRateLimit(`admin-login:${ip}:${email}`, 6, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonErr("Too many admin login attempts. Account locked temporarily.", 429);
  }

  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];

  if (!user || !user.isActive || user.role === "customer") {
    return jsonErr("Invalid administrator credentials.", 401);
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    await writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "ADMIN_LOGIN_FAILED",
      entityType: "auth",
      ipAddress: ip,
    });
    return jsonErr("Invalid administrator credentials.", 401);
  }

  // If 2FA is enabled, session starts with twoFactorVerified = false until /api/admin/2fa/verify
  const needs2fa = user.twoFactorEnabled;
  await createSession(user.id, !needs2fa, req);

  await writeAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: needs2fa ? "ADMIN_LOGIN_PENDING_2FA" : "ADMIN_LOGIN_SUCCESS",
    entityType: "auth",
    ipAddress: ip,
  });

  return jsonOk({
    requires2fa: needs2fa,
    twoFactorConfigured: user.twoFactorEnabled,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
}
