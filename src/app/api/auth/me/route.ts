import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { getCurrentAuth } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";

export async function GET() {
  const auth = await getCurrentAuth();
  if (!auth) return jsonOk({ user: null });
  return jsonOk({ user: auth.user, twoFactorVerified: auth.twoFactorVerified });
}

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20).optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErr(parsed.error.issues[0]?.message || "Invalid profile input.");
  }

  const db = await getDb();
  const [updated] = await db
    .update(users)
    .set({
      name: sanitizeText(parsed.data.name),
      phone: parsed.data.phone ? sanitizeText(parsed.data.phone) : null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, auth.user.id))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
    });

  return jsonOk({ user: { ...updated, emailVerified: auth.user.emailVerified } });
}
