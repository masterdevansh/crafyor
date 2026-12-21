import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, siteSettings } from "@/db/schema";
import { checkCsrf, jsonErr, jsonOk } from "@/lib/api-helpers";
import { requireAdmin, writeAuditLog } from "@/lib/auth";
import { getCategories, getSiteSettings } from "@/lib/catalog-server";
import { getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin(["admin", "editor", "manager"]);
  if (!auth) return jsonErr("Unauthorized.", 401);

  const [settings, cats] = await Promise.all([getSiteSettings(), getCategories(true)]);
  return jsonOk({ settings, categories: cats });
}

const cmsPatchSchema = z.object({
  settings: z
    .object({
      announcementText: z.string().max(240),
      bannerActive: z.boolean(),
      heroEyebrow: z.string().min(2).max(120),
      heroTitle: z.string().min(2).max(120),
      heroSubtitle: z.string().min(2).max(300),
      heroImage: z.string().min(1),
      philosophyHeading: z.string().min(2).max(140),
      philosophyBody: z.string().min(5).max(800),
      storyHeading: z.string().min(2).max(140),
      storyBody: z.string().min(5).max(800),
      seoTitle: z.string().min(2).max(160),
      seoDescription: z.string().min(5).max(320),
    })
    .optional(),
  category: z
    .object({
      id: z.string().uuid(),
      tagline: z.string().min(2).max(200),
      seoTitle: z.string().max(160).nullable().optional(),
      seoDescription: z.string().max(320).nullable().optional(),
    })
    .optional(),
});

export async function PATCH(req: NextRequest) {
  const csrf = checkCsrf(req);
  if (csrf) return csrf;

  const auth = await requireAdmin(["admin", "editor"]);
  if (!auth) return jsonErr("Forbidden: Admin or Editor role required.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonErr("Invalid JSON.");
  }

  const parsed = cmsPatchSchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.issues[0]?.message || "Invalid CMS update.");

  const db = await getDb();
  if (parsed.data.settings) {
    const s = parsed.data.settings;
    await db
      .update(siteSettings)
      .set({
        announcementText: sanitizeText(s.announcementText),
        bannerActive: s.bannerActive,
        heroEyebrow: sanitizeText(s.heroEyebrow),
        heroTitle: sanitizeText(s.heroTitle),
        heroSubtitle: sanitizeText(s.heroSubtitle),
        heroImage: s.heroImage,
        philosophyHeading: sanitizeText(s.philosophyHeading),
        philosophyBody: sanitizeText(s.philosophyBody),
        storyHeading: sanitizeText(s.storyHeading),
        storyBody: sanitizeText(s.storyBody),
        seoTitle: sanitizeText(s.seoTitle),
        seoDescription: sanitizeText(s.seoDescription),
        updatedAt: new Date(),
      })
      .where(eq(siteSettings.id, "default"));
  }

  if (parsed.data.category) {
    const c = parsed.data.category;
    await db
      .update(categories)
      .set({
        tagline: sanitizeText(c.tagline),
        ...(c.seoTitle !== undefined
          ? { seoTitle: c.seoTitle ? sanitizeText(c.seoTitle) : null }
          : {}),
        ...(c.seoDescription !== undefined
          ? { seoDescription: c.seoDescription ? sanitizeText(c.seoDescription) : null }
          : {}),
      })
      .where(eq(categories.id, c.id));
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    action: "CMS_CONTENT_UPDATED",
    entityType: "cms",
    ipAddress: getClientIp(req),
  });

  return jsonOk({ ok: true });
}
