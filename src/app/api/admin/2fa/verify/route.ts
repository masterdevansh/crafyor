import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getCurrentAuth, writeAuditLog } from "@/lib/auth";
import { checkRateLimit, getClientIp, hmacTokenHash } from "@/lib/security";
import { verifyAdminTotp } from "@/lib/totp";

const verifySchema = z.object({
  code: z.string().trim().min(6).max(16),
});

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await getCurrentAuth();
  if (!auth || auth.user.role === "customer") {
    return jsonErr("Admin session required.", 401);
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-2fa:${auth.user.id}`, 8, 10 * 60 * 1000);
  if (!rl.allowed) return jsonErr("Too many 2FA attempts.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) return jsonErr("Enter a valid 6-digit authenticator or backup code.");

  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.id, auth.user.id)).limit(1);
  const user = rows[0];
  if (!user || !user.twoFactorSecretEncrypted) {
    return jsonErr("2FA is not configured for this account.", 400);
  }

  const cleanCode = parsed.data.code.trim().toUpperCase();
  let ok = verifyAdminTotp(user.twoFactorSecretEncrypted, cleanCode);
  let usedBackup = false;

  if (!ok && user.backupCodesJson && user.backupCodesJson.length > 0) {
    const hash = hmacTokenHash(cleanCode);
    if (user.backupCodesJson.includes(hash)) {
      ok = true;
      usedBackup = true;
      const remaining = user.backupCodesJson.filter((c) => c !== hash);
      await db
        .update(users)
        .set({ backupCodesJson: remaining, updatedAt: new Date() })
        .where(eq(users.id, user.id));
    }
  }

  if (!ok) {
    await writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "ADMIN_2FA_FAILED",
      entityType: "auth",
      ipAddress: ip,
    });
    return jsonErr("Invalid authenticator code.", 401);
  }

  await db
    .update(sessions)
    .set({ twoFactorVerified: true })
    .where(eq(sessions.id, auth.sessionId));

  await writeAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: usedBackup ? "ADMIN_2FA_BACKUP_USED" : "ADMIN_2FA_VERIFIED",
    entityType: "auth",
    ipAddress: ip,
  });

  return jsonOk({ verified: true });
}
