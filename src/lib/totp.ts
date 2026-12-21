import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import { decryptSecret, encryptSecret, generateSecureToken, hmacTokenHash } from "./security";

export async function generateAdminTotpSetup(email: string) {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: "CRAFYOR Admin",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });
  const uri = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(uri, {
    color: { dark: "#181818", light: "#F8F6F2" },
    width: 240,
    margin: 2,
  });

  return {
    secretBase32: secret.base32,
    encryptedSecret: encryptSecret(secret.base32),
    uri,
    qrDataUrl,
  };
}

export function verifyAdminTotp(encryptedSecret: string, code: string): boolean {
  try {
    const base32 = decryptSecret(encryptedSecret);
    const totp = new OTPAuth.TOTP({
      issuer: "CRAFYOR Admin",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(base32),
    });
    const delta = totp.validate({ token: code.replace(/\s+/g, ""), window: 1 });
    return delta !== null;
  } catch {
    return false;
  }
}

export function generateBackupCodes(): { plain: string[]; hashed: string[] } {
  const plain: string[] = [];
  const hashed: string[] = [];
  for (let i = 0; i < 8; i++) {
    const raw = generateSecureToken(4).toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plain.push(formatted);
    hashed.push(hmacTokenHash(formatted));
  }
  return { plain, hashed };
}
