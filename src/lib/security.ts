import crypto from "node:crypto";
import type { NextRequest } from "next/server";

function getAuthSecret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET environment variable must be set in production.");
  }
  return s || "dev-only-crafyor-auth-secret-change-in-prod";
}

function getTotpEncryptionKey(): Buffer {
  const raw =
    process.env.ADMIN_TOTP_ENCRYPTION_KEY ||
    "dev-only-crafyor-totp-key-32bytes-minimum-padding";
  return crypto.createHash("sha256").update(raw).digest();
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function hmacTokenHash(value: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(value).digest("hex");
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function encryptSecret(plaintext: string): string {
  const key = getTotpEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

export function decryptSecret(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(".");
  if (!ivHex || !tagHex || !dataHex) throw new Error("Invalid encrypted secret");
  const key = getTotpEncryptionKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function sanitizeText(input: string): string {
  return input.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export function assertSameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const host = req.headers.get("host");
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL).host
    : null;

  const checkHost = (rawUrl: string | null) => {
    if (!rawUrl) return false;
    try {
      const parsed = new URL(rawUrl);
      return parsed.host === host || (configuredOrigin !== null && parsed.host === configuredOrigin);
    } catch {
      return false;
    }
  };

  if (origin) return checkHost(origin);
  if (referer) return checkHost(referer);

  // Allow non-browser / server-to-server automated API calls only if Origin/Referer omitted in dev/test
  return process.env.NODE_ENV !== "production";
}

// Sliding-window in-memory rate limiter (per-process; pair with Redis/Upstash in multi-instance prod)
type Bucket = number[];
const rateStore = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = (rateStore.get(key) || []).filter((ts) => ts > cutoff);

  if (existing.length >= limit) {
    const oldest = existing[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateStore.set(key, existing);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  existing.push(now);
  rateStore.set(key, existing);
  return { allowed: true, retryAfterSec: 0, remaining: limit - existing.length };
}

export function clearRateLimitsForTest() {
  rateStore.clear();
}
