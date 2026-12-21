import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128)
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(80),
  email: emailSchema,
  phone: z.string().trim().min(8).max(20).optional().or(z.literal("")),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(128),
});

export const otpRequestSchema = z.object({
  email: emailSchema,
  purpose: z.enum(["email_verify", "password_reset"]),
});

export const otpVerifySchema = z.object({
  email: emailSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export const resetPasswordSchema = z.object({
  email: emailSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit reset code."),
  newPassword: passwordSchema,
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(32).default("Studio"),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20),
  line1: z.string().trim().min(4).max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit Indian PIN code."),
  isDefault: z.boolean().optional().default(false),
});

export const checkoutCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  email: emailSchema,
  phone: z.string().trim().min(8).max(20),
  shippingAddress: z.object({
    line1: z.string().trim().min(4).max(180),
    line2: z.string().trim().max(180).optional(),
    city: z.string().trim().min(2).max(60),
    state: z.string().trim().min(2).max(60),
    pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit Indian PIN code."),
  }),
  paymentMethod: z.enum(["UPI", "CARD", "COD"]),
  couponCode: z.string().trim().max(32).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid(),
        sizeId: z.string().uuid().optional().nullable(),
        quantity: z.number().int().min(1).max(25),
      })
    )
    .min(1, "Bag cannot be empty."),
});

export const razorpayVerifySchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  razorpayOrderId: z.string().trim().min(4),
  razorpayPaymentId: z.string().trim().min(4),
  razorpaySignature: z.string().trim().min(10),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  topic: z.string().trim().min(2).max(100),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(2000),
});
