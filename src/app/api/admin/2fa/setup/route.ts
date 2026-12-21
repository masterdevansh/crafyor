import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";
import {
  generateAdminTotpSetup,
  generateBackupCodes,
  verifyAdminTotp,
} from "@/lib/totp";

export async function GET() {
  const auth = await requireAdmin(["admin", "manager", "editor"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  const setup = await generateAdminTotpSetup(auth.user.email);
  return jsonOk({
    qrDataUrl: setup.qrDataUrl,
    manualSecret: setup.secretBase32,
    pendingToken: setup.encryptedSecret,
    enabled: auth.user.twoFactorEnabled,
  });
}

const enableSchema = z.object({
  pendingToken: z.string().min(16),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
});

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin", "manager", "editor"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = enableSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid 2FA setup.");

  const valid = verifyAdminTotp(parsed.data.pendingToken, parsed.data.code);
  if (!valid) {
    return jsonErr("Code did not match your authenticator app. Please try again.", 400);
  }

  const backup = generateBackupCodes();
  const db = await getDb();

  await db
    .update(users)
    .set({
      twoFactorEnabled: true,
      twoFactorSecretEncrypted: parsed.data.pendingToken,
      backupCodesJson: backup.hashed,
      updatedAt: new Date(),
    })
    .where(eq(users.id, auth.user.id));

  await db
    .update(sessions)
    .set({ twoFactorVerified: true })
    .where(eq(sessions.id, auth.sessionId));

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "ADMIN_2FA_ENABLED",
    entityType: "user",
    entityId: auth.user.id,
    ipAddress: getClientIp(req),
  });

  return jsonOk({
    enabled: true,
    backupCodes: backup.plain,
  });
}
