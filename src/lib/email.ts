import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
  });
}

export async function sendEmail(payload: EmailPayload): Promise<{ delivered: boolean; mode: string }> {
  const from = process.env.SMTP_FROM || "CRAFYOR Studio <no-reply@crafyor.in>";
  const transporter = getTransporter();

  if (transporter) {
    await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return { delivered: true, mode: "smtp" };
  }

  // Local dev/test mail outbox log (never leaked to API responses)
  if (process.env.NODE_ENV !== "production") {
    const dataDir = path.resolve(process.cwd(), "data");
    fs.mkdirSync(dataDir, { recursive: true });
    const entry = `[${new Date().toISOString()}] TO=${payload.to} SUBJECT="${payload.subject}" BODY=${payload.text}\n`;
    fs.appendFileSync(path.join(dataDir, "mail-outbox.log"), entry);
  }
  return { delivered: false, mode: "outbox-log" };
}

export async function sendVerificationOtpEmail(to: string, name: string, otp: string) {
  return sendEmail({
    to,
    subject: "Verify your CRAFYOR account",
    text: `Hello ${name}, your CRAFYOR email verification code is ${otp}. It expires in 10 minutes.`,
    html: `<div style="font-family:sans-serif;background:#F8F6F2;padding:32px;color:#181818;">
      <p style="font-size:12px;letter-spacing:0.15em;color:#DF500D;">CRAFYOR · RAJKOT</p>
      <h1 style="font-size:26px;font-weight:400;">Verify your email address</h1>
      <p>Hello ${name}, enter this 6-digit code to activate your CRAFYOR account:</p>
      <p style="font-family:monospace;font-size:28px;letter-spacing:6px;background:#FFFFFF;padding:16px 24px;display:inline-block;border:1px solid #181818;">${otp}</p>
      <p style="font-size:12px;color:#696969;">This code expires in 10 minutes. Never share it with anyone.</p>
    </div>`,
  });
}

export async function sendPasswordResetEmail(to: string, name: string, otp: string) {
  return sendEmail({
    to,
    subject: "Reset your CRAFYOR password",
    text: `Hello ${name}, your CRAFYOR password reset code is ${otp}. It expires in 10 minutes.`,
    html: `<div style="font-family:sans-serif;background:#F8F6F2;padding:32px;color:#181818;">
      <p style="font-size:12px;letter-spacing:0.15em;color:#DF500D;">CRAFYOR · PASSWORD RESET</p>
      <h1 style="font-size:26px;font-weight:400;">Password reset code</h1>
      <p>Hello ${name}, enter this code on the Reset Password page:</p>
      <p style="font-family:monospace;font-size:28px;letter-spacing:6px;background:#FFFFFF;padding:16px 24px;display:inline-block;border:1px solid #181818;">${otp}</p>
      <p style="font-size:12px;color:#696969;">If you did not request this, ignore this email.</p>
    </div>`,
  });
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  totalInr: number;
  paymentMethod: string;
}) {
  return sendEmail({
    to: params.to,
    subject: `Order Confirmed — ${params.orderNumber} | CRAFYOR`,
    text: `Thank you ${params.customerName}. Your CRAFYOR order ${params.orderNumber} (₹${params.totalInr}, ${params.paymentMethod}) is confirmed.`,
    html: `<div style="font-family:sans-serif;background:#F8F6F2;padding:32px;color:#181818;">
      <p style="font-size:12px;letter-spacing:0.15em;color:#DF500D;">CRAFYOR STUDIO · RAJKOT</p>
      <h1 style="font-size:28px;font-weight:400;">Order ${params.orderNumber} Confirmed</h1>
      <p>Thank you, ${params.customerName}. We are preparing your workspace essentials at our Rajkot studio.</p>
      <p><strong>Payment Mode:</strong> ${params.paymentMethod}<br/><strong>Total:</strong> ₹${params.totalInr.toLocaleString("en-IN")}</p>
    </div>`,
  });
}

export async function sendOrderStatusEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  orderStatus: string;
  trackingNumber?: string | null;
  courierName?: string | null;
}) {
  const trackingLine = params.trackingNumber
    ? `Tracking: ${params.courierName || "Express Courier"} · ${params.trackingNumber}`
    : "";
  return sendEmail({
    to: params.to,
    subject: `Order Update (${params.orderStatus}) — ${params.orderNumber} | CRAFYOR`,
    text: `Hello ${params.customerName}, your CRAFYOR order ${params.orderNumber} status is now: ${params.orderStatus}. ${trackingLine}`,
    html: `<div style="font-family:sans-serif;background:#F8F6F2;padding:32px;color:#181818;">
      <p style="font-size:12px;letter-spacing:0.15em;color:#DF500D;">CRAFYOR DISPATCH UPDATE</p>
      <h1 style="font-size:26px;font-weight:400;">${params.orderNumber}: ${params.orderStatus}</h1>
      <p>Hello ${params.customerName}, your order has moved to <strong>${params.orderStatus}</strong>.</p>
      ${trackingLine ? `<p style="font-family:monospace;">${trackingLine}</p>` : ""}
    </div>`,
  });
}
