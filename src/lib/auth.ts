import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, sessions, users, verificationTokens, type UserRole } from "@/db/schema";
import { generateOtpCode, generateSecureToken, getClientIp, hmacTokenHash } from "./security";

export const SESSION_COOKIE_NAME = "crafyor_sid";
export const GUEST_CART_COOKIE_NAME = "crafyor_cart_gid";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
}

function isSecureCookieContext(req?: NextRequest): boolean {
  if (req?.headers.get("x-forwarded-proto") === "https") return true;
  if (req?.nextUrl?.protocol === "https:") return true;
  return (process.env.NEXT_PUBLIC_SITE_URL || "").startsWith("https://");
}

export async function createSession(
  userId: string,
  twoFactorVerified: boolean,
  req?: NextRequest
): Promise<{ rawToken: string; expiresAt: Date }> {
  const db = await getDb();
  const rawToken = generateSecureToken(32);
  const tokenHash = hmacTokenHash(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await db.insert(sessions).values({
    userId,
    tokenHash,
    twoFactorVerified,
    expiresAt,
    ipAddress: req ? getClientIp(req) : null,
    userAgent: req ? req.headers.get("user-agent")?.slice(0, 250) ?? null : null,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieContext(req),
    path: "/",
    expires: expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const db = await getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, hmacTokenHash(rawToken)));
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentAuth(): Promise<{
  user: PublicUser;
  sessionId: string;
  twoFactorVerified: boolean;
} | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const db = await getDb();
  const now = new Date();
  const rows = await db
    .select({
      sessionId: sessions.id,
      twoFactorVerified: sessions.twoFactorVerified,
      user: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        emailVerifiedAt: users.emailVerifiedAt,
        twoFactorEnabled: users.twoFactorEnabled,
        isActive: users.isActive,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hmacTokenHash(rawToken)), gt(sessions.expiresAt, now)))
    .limit(1);

  const row = rows[0];
  if (!row || !row.user.isActive) return null;

  return {
    sessionId: row.sessionId,
    twoFactorVerified: row.twoFactorVerified,
    user: {
      id: row.user.id,
      name: row.user.name,
      email: row.user.email,
      phone: row.user.phone,
      role: row.user.role,
      emailVerified: Boolean(row.user.emailVerifiedAt),
      twoFactorEnabled: row.user.twoFactorEnabled,
    },
  };
}

export async function requireAdmin(
  allowedRoles: UserRole[] = ["admin", "manager", "editor"]
) {
  const auth = await getCurrentAuth();
  if (!auth) return null;
  if (!allowedRoles.includes(auth.user.role)) return null;
  if (auth.user.twoFactorEnabled && !auth.twoFactorVerified) return null;
  return auth;
}

export async function getOrCreateCartOwnerKey(): Promise<{ ownerKey: string; newGuestId?: string }> {
  const auth = await getCurrentAuth();
  if (auth) {
    return { ownerKey: `u:${auth.user.id}` };
  }
  const cookieStore = await cookies();
  let gid = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
  if (!gid) {
    gid = generateSecureToken(16);
    cookieStore.set(GUEST_CART_COOKIE_NAME, gid, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookieContext(),
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
    return { ownerKey: `g:${gid}`, newGuestId: gid };
  }
  return { ownerKey: `g:${gid}` };
}

export async function issueOtpToken(
  email: string,
  userId: string | null,
  type: "email_verify" | "password_reset",
  ttlMinutes = 10
): Promise<string> {
  const db = await getDb();
  const normalized = email.toLowerCase().trim();
  const code = generateOtpCode();
  const codeHash = hmacTokenHash(`${type}:${normalized}:${code}`);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  // Invalidate prior active tokens of same type/email
  await db
    .update(verificationTokens)
    .set({ consumedAt: new Date() })
    .where(
      and(
        eq(verificationTokens.email, normalized),
        eq(verificationTokens.type, type),
        isNull(verificationTokens.consumedAt)
      )
    );

  await db.insert(verificationTokens).values({
    userId,
    email: normalized,
    type,
    codeHash,
    expiresAt,
  });

  return code;
}

export async function consumeOtpToken(
  email: string,
  type: "email_verify" | "password_reset",
  code: string
): Promise<{ ok: boolean; error?: string; userId?: string | null }> {
  const db = await getDb();
  const normalized = email.toLowerCase().trim();
  const now = new Date();

  const rows = await db
    .select()
    .from(verificationTokens)
    .where(
      and(
        eq(verificationTokens.email, normalized),
        eq(verificationTokens.type, type),
        isNull(verificationTokens.consumedAt)
      )
    )
    .orderBy(desc(verificationTokens.createdAt))
    .limit(1);

  const token = rows[0];
  if (!token) return { ok: false, error: "Invalid or expired verification code." };
  if (token.expiresAt <= now) return { ok: false, error: "Verification code has expired." };
  if (token.attempts >= 5) {
    return { ok: false, error: "Too many incorrect attempts. Request a new code." };
  }

  const candidateHash = hmacTokenHash(`${type}:${normalized}:${code.trim()}`);
  if (candidateHash !== token.codeHash) {
    await db
      .update(verificationTokens)
      .set({ attempts: token.attempts + 1 })
      .where(eq(verificationTokens.id, token.id));
    return { ok: false, error: "Incorrect verification code." };
  }

  await db
    .update(verificationTokens)
    .set({ consumedAt: now })
    .where(eq(verificationTokens.id, token.id));

  return { ok: true, userId: token.userId };
}

export async function writeAuditLog(params: {
  actorUserId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  const db = await getDb();
  await db.insert(auditLogs).values({
    actorUserId: params.actorUserId,
    actorEmail: params.actorEmail,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    detailsJson: params.details ?? {},
    ipAddress: params.ipAddress ?? null,
  });
}
