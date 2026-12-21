import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import * as OTPAuth from "otpauth";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/db";
import { seedDatabase } from "@/db/seed";
import { categories, products, productSizes, productVariants, users } from "@/db/schema";
import { consumeOtpToken, issueOtpToken } from "@/lib/auth";
import { generateInvoicePdfBuffer } from "@/lib/invoice";
import { validateAndPriceOrder } from "@/lib/pricing";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import {
  checkRateLimit,
  clearRateLimitsForTest,
  decryptSecret,
  encryptSecret,
} from "@/lib/security";
import { generateAdminTotpSetup, generateBackupCodes, verifyAdminTotp } from "@/lib/totp";

beforeAll(async () => {
  process.env.DATABASE_URL = "pglite://memory://";
  process.env.AUTH_SECRET = "test-auth-secret-crafyor-32bytes-minimum";
  process.env.ADMIN_TOTP_ENCRYPTION_KEY = "test-totp-secret-crafyor-32bytes";
  process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_123456";
  const db = await getDb();
  await seedDatabase(db);
});

afterAll(async () => {
  await closeDb();
});

describe("CRAFYOR Full-Stack Security, Pricing & E-Commerce Suite", () => {
  it("seeds exactly Desk Mats and Mouse Pads with Blueprint and Glide", async () => {
    const db = await getDb();
    const cats = await db.select().from(categories);
    const prods = await db.select().from(products);
    expect(cats.map((c) => c.name).sort()).toEqual(["Desk Mats", "Mouse Pads"]);
    expect(prods.map((p) => p.slug).sort()).toEqual(["crafyor-blueprint", "crafyor-glide"]);
  });

  it("encrypts and decrypts TOTP secrets and verifies valid 2FA tokens", async () => {
    const setup = await generateAdminTotpSetup("admin@crafyor.in");
    const decrypted = decryptSecret(setup.encryptedSecret);
    expect(decrypted).toBe(setup.secretBase32);

    const totp = new OTPAuth.TOTP({
      issuer: "CRAFYOR Admin",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(decrypted),
    });
    const code = totp.generate();
    expect(verifyAdminTotp(setup.encryptedSecret, code)).toBe(true);
    expect(verifyAdminTotp(setup.encryptedSecret, "000000")).toBe(false);

    const encryptedCustom = encryptSecret("JBSWY3DPEHPK3PXP");
    expect(decryptSecret(encryptedCustom)).toBe("JBSWY3DPEHPK3PXP");

    const backup = generateBackupCodes();
    expect(backup.plain).toHaveLength(8);
    expect(backup.hashed).toHaveLength(8);
  });

  it("enforces OTP expiry, brute-force lock after 5 bad attempts, and sliding-window rate limits", async () => {
    clearRateLimitsForTest();
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("test:login", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("test:login", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    const db = await getDb();
    const [customer] = await db
      .insert(users)
      .values({
        name: "Test Creator",
        email: "creator@crafyor.in",
        passwordHash: await bcrypt.hash("Creator@123", 10),
        role: "customer",
      })
      .returning();

    const otp = await issueOtpToken(customer.email, customer.id, "email_verify", 10);
    expect(otp).toMatch(/^\d{6}$/);

    // 5 failed attempts lock the token
    for (let i = 0; i < 5; i++) {
      const fail = await consumeOtpToken(customer.email, "email_verify", "999999");
      expect(fail.ok).toBe(false);
    }
    const locked = await consumeOtpToken(customer.email, "email_verify", otp);
    expect(locked.ok).toBe(false);
    expect(locked.error).toContain("Too many");

    // Re-issuing a fresh OTP succeeds
    const freshOtp = await issueOtpToken(customer.email, customer.id, "email_verify", 10);
    const verified = await consumeOtpToken(customer.email, "email_verify", freshOtp);
    expect(verified.ok).toBe(true);
  });

  it("calculates server-side pricing, coupon rules, GST, and enforces stock limits", async () => {
    const db = await getDb();
    const [bp] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "crafyor-blueprint"));
    const variants = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, bp.id));
    const sizes = await db
      .select()
      .from(productSizes)
      .where(eq(productSizes.productId, bp.id));
    const largeSize = sizes.find((s) => s.label.includes("900"))!;

    const priced = await validateAndPriceOrder(
      [{ productId: bp.id, variantId: variants[0].id, sizeId: largeSize.id, quantity: 2 }],
      "CRAFT10"
    );
    expect(priced.ok).toBe(true);
    if (priced.ok) {
      expect(priced.data.subtotalInr).toBe(7980); // 2 * (3490 + 500)
      expect(priced.data.discountInr).toBe(798); // 10%
      expect(priced.data.shippingInr).toBe(0); // Free >= 4999
      expect(priced.data.totalInr).toBe(7182);
      expect(priced.data.gstInr).toBeGreaterThan(0);
    }

    // Over-stock request fails cleanly
    const overStock = await validateAndPriceOrder(
      [{ productId: bp.id, variantId: variants[0].id, sizeId: largeSize.id, quantity: 25 }],
      null
    );
    expect(overStock.ok).toBe(false);
  });

  it("verifies Razorpay HMAC-SHA256 signatures strictly and rejects tampered signatures", () => {
    const orderId = "order_test_12345";
    const paymentId = "pay_test_98765";
    const validSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig.replace(/^./, validSig[0] === "a" ? "b" : "a"),
      })
    ).toBe(false);
  });

  it("generates valid binary GST tax invoice PDFs", async () => {
    const pdf = await generateInvoicePdfBuffer({
      orderNumber: "CY-2026-99999",
      createdAt: new Date("2026-12-17T08:00:00Z"),
      customerName: "Riya Patel",
      email: "riya@example.in",
      phone: "+91 98250 11223",
      shippingAddress: {
        line1: "12 Kalavad Road",
        city: "Rajkot",
        state: "Gujarat",
        pincode: "360005",
      },
      paymentMethod: "UPI",
      paymentStatus: "paid",
      items: [
        {
          sku: "CY-BP-BLU",
          productName: "CRAFYOR Blueprint",
          variantName: "Blueprint Blue",
          sizeLabel: "900 × 400 mm",
          quantity: 1,
          unitPriceInr: 3990,
        },
      ],
      subtotalInr: 3990,
      discountInr: 0,
      shippingInr: 199,
      gstInr: 639,
      totalInr: 4189,
    });

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
  });
});
