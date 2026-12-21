import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { addresses } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getCurrentAuth } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";
import { addressSchema } from "@/lib/validation";

export async function GET() {
  const auth = await getCurrentAuth();
  if (!auth) return jsonErr("Authentication required.", 401);

  const db = await getDb();
  const rows = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, auth.user.id))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));

  return jsonOk({ addresses: rows });
}

export async function POST(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await getCurrentAuth();
  if (!auth) return jsonErr("Authentication required.", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid address.");
  }

  const db = await getDb();
  if (parsed.data.isDefault) {
    await db
      .update(addresses)
      .set({ isDefault: false })
      .where(eq(addresses.userId, auth.user.id));
  }

  const [created] = await db
    .insert(addresses)
    .values({
      userId: auth.user.id,
      label: sanitizeText(parsed.data.label),
      fullName: sanitizeText(parsed.data.fullName),
      phone: sanitizeText(parsed.data.phone),
      line1: sanitizeText(parsed.data.line1),
      line2: parsed.data.line2 ? sanitizeText(parsed.data.line2) : null,
      city: sanitizeText(parsed.data.city),
      state: sanitizeText(parsed.data.state),
      pincode: parsed.data.pincode,
      isDefault: parsed.data.isDefault,
    })
    .returning();

  return jsonOk({ address: created }, 201);
}

export async function DELETE(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await getCurrentAuth();
  if (!auth) return jsonErr("Authentication required.", 401);

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return jsonErr("Address id required.");

  const db = await getDb();
  await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, auth.user.id)));

  return jsonOk({ ok: true });
}
