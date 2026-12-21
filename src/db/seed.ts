import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb, closeDb, type AppDatabase } from "./index";
import {
  categories,
  coupons,
  journalPosts,
  products,
  productSizes,
  productVariants,
  siteSettings,
  users,
} from "./schema";

function loadEnvIfNeeded() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

export async function seedDatabase(dbArg?: AppDatabase) {
  loadEnvIfNeeded();
  const db = dbArg ?? (await getDb());

  // 1. Seed 2 Launch Categories (Desk Mats & Mouse Pads)
  const existingCats = await db.select().from(categories);
  let deskMatsId: string;
  let mousePadsId: string;

  const dmExisting = existingCats.find((c) => c.slug === "desk-mats");
  if (dmExisting) {
    deskMatsId = dmExisting.id;
  } else {
    const [dm] = await db
      .insert(categories)
      .values({
        slug: "desk-mats",
        name: "Desk Mats",
        countLabel: "01 / SIGNATURE",
        tagline: "Writable surfaces with white edge rulers and a blank centre.",
        image: "/images/products/blueprint-blue.jpg",
        aspect: "wide",
        sortOrder: 1,
        isActive: true,
        seoTitle: "Writable Desk Mats — CRAFYOR",
        seoDescription:
          "CRAFYOR Blueprint writable desk mats with white perimeter ruler markings and a completely blank matte centre.",
      })
      .returning();
    deskMatsId = dm.id;
  }

  const mpExisting = existingCats.find((c) => c.slug === "mouse-pads");
  if (mpExisting) {
    mousePadsId = mpExisting.id;
  } else {
    const [mp] = await db
      .insert(categories)
      .values({
        slug: "mouse-pads",
        name: "Mouse Pads",
        countLabel: "02 / PRECISION",
        tagline: "Low-friction carbon micro-weave tracking with cork grip.",
        image: "/images/products/glide-main.jpg",
        aspect: "square",
        sortOrder: 2,
        isActive: true,
        seoTitle: "Precision Mouse Pads — CRAFYOR",
        seoDescription:
          "CRAFYOR Glide carbon micro-weave mouse pads with natural cork-silicone grip.",
      })
      .returning();
    mousePadsId = mp.id;
  }

  // 2. Seed Launch Products: CRAFYOR Blueprint & CRAFYOR Glide
  const existingBp = await db
    .select()
    .from(products)
    .where(eq(products.slug, "crafyor-blueprint"));
  if (existingBp.length === 0) {
    const [bp] = await db
      .insert(products)
      .values({
        slug: "crafyor-blueprint",
        name: "CRAFYOR Blueprint",
        subtitle: "Writable Desk Mat",
        categoryId: deskMatsId,
        collection: "Blueprint Series",
        basePriceInr: 3490,
        shortDescription:
          "Matte dry-erase surface with crisp white millimeter ruler markings along all four edges and an uncluttered blank centre.",
        description:
          "Engineered for sketching ideas directly beside your keyboard and wiping them clean in seconds. The CRAFYOR Blueprint features precision white metric graduations framing an uninterrupted matte centre—giving designers, developers, gamers, and students space to think without visual noise.",
        materialsJson: [
          "Polymer-coated matte writable top layer",
          "3.2 mm high-density natural rubber cushion core",
          "Anti-fray micro-sealed perimeter edge",
        ],
        inTheBoxJson: [
          "CRAFYOR Blueprint Desk Mat",
          "Fine-tip liquid chalk marker (White)",
          "Microfibre dry-wipe cloth",
          "Numbered specification card",
        ],
        specsJson: [
          { label: "SURFACE", value: "Low-glare matte writable polymer" },
          { label: "CALIBRATION", value: "4-edge white mm/cm ruler ticks" },
          { label: "THICKNESS", value: "3.2 mm calibrated rebound" },
          { label: "TRACKING", value: "Optical & laser mouse compatible" },
          { label: "ORIGIN", value: "Designed in Rajkot, India" },
        ],
        badge: "Signature",
        featured: true,
        published: true,
        seoTitle: "CRAFYOR Blueprint Writable Desk Mat | Blue & Green",
        seoDescription:
          "Dry-erase writable desk mat with white ruler ticks on all four edges and a calm blank centre. Available in 800×330 mm and 900×400 mm.",
      })
      .returning();

    await db.insert(productVariants).values([
      {
        productId: bp.id,
        sku: "CY-BP-BLU",
        name: "Blueprint Blue",
        hex: "#1B3B6F",
        image: "/images/products/blueprint-blue.jpg",
        hoverImage: "/images/editorial/hero-workspace.jpg",
        stock: 18,
        lowStockThreshold: 5,
        sortOrder: 1,
      },
      {
        productId: bp.id,
        sku: "CY-BP-GRN",
        name: "Drafting Green",
        hex: "#214232",
        image: "/images/products/blueprint-green.jpg",
        hoverImage: "/images/setups/student-setup.jpg",
        stock: 14,
        lowStockThreshold: 5,
        sortOrder: 2,
      },
    ]);

    await db.insert(productSizes).values([
      {
        productId: bp.id,
        label: "800 × 330 mm",
        dimensions: "Compact Studio (800 × 330 × 3.2 mm)",
        priceDeltaInr: 0,
        sortOrder: 1,
      },
      {
        productId: bp.id,
        label: "900 × 400 mm",
        dimensions: "Full Workstation (900 × 400 × 3.2 mm)",
        priceDeltaInr: 500,
        sortOrder: 2,
      },
    ]);
  }

  const existingGl = await db
    .select()
    .from(products)
    .where(eq(products.slug, "crafyor-glide"));
  if (existingGl.length === 0) {
    const [gl] = await db
      .insert(products)
      .values({
        slug: "crafyor-glide",
        name: "CRAFYOR Glide",
        subtitle: "Mouse Pad",
        categoryId: mousePadsId,
        collection: "Craft Essentials",
        basePriceInr: 1890,
        shortDescription:
          "Tightly woven carbon micro-weave pad with natural cork-silicone grip and subtle burnt-orange index tab.",
        description:
          "Built for effortless micro-adjustments and long studio sessions. CRAFYOR Glide pairs a balanced speed-to-control textile weave with a grounded non-slip cork-silicone base that stays completely flat out of the box.",
        materialsJson: [
          "Tightly spun carbon micro-weave cloth",
          "Natural cork & silicone composite base",
          "Signature #DF500D woven edge index",
        ],
        inTheBoxJson: ["CRAFYOR Glide Mouse Pad", "Care & surface guide"],
        specsJson: [
          { label: "DIMENSIONS", value: "320 × 270 × 3.0 mm" },
          { label: "WEAVE", value: "Zero-drag balanced micro-knit" },
          { label: "BASE", value: "High-friction cork silicone" },
          { label: "STITCH", value: "Low-profile flush perimeter" },
          { label: "ORIGIN", value: "Designed in Rajkot, India" },
        ],
        badge: "Precision",
        featured: true,
        published: true,
        seoTitle: "CRAFYOR Glide Precision Mouse Pad | Carbon & Graphite",
        seoDescription:
          "Carbon micro-weave mouse pad with natural cork-silicone grip and burnt-orange index tab. Designed in Rajkot.",
      })
      .returning();

    await db.insert(productVariants).values([
      {
        productId: gl.id,
        sku: "CY-GL-CRB",
        name: "Carbon Black",
        hex: "#181818",
        image: "/images/products/glide-main.jpg",
        hoverImage: "/images/products/glide-alt.jpg",
        stock: 26,
        lowStockThreshold: 5,
        sortOrder: 1,
      },
      {
        productId: gl.id,
        sku: "CY-GL-GRP",
        name: "Graphite Grey",
        hex: "#696969",
        image: "/images/products/glide-alt.jpg",
        hoverImage: "/images/products/glide-main.jpg",
        stock: 9,
        lowStockThreshold: 5,
        sortOrder: 2,
      },
    ]);

    await db.insert(productSizes).values([
      {
        productId: gl.id,
        label: "320 × 270 mm",
        dimensions: "Standard Precision (320 × 270 × 3 mm)",
        priceDeltaInr: 0,
        sortOrder: 1,
      },
      {
        productId: gl.id,
        label: "420 × 340 mm",
        dimensions: "Studio Wide (420 × 340 × 3 mm)",
        priceDeltaInr: 400,
        sortOrder: 2,
      },
    ]);
  }

  // 3. Seed Coupons
  const seedCoupons = [
    {
      code: "CRAFT10",
      type: "percent" as const,
      value: 10,
      minOrderInr: 0,
      label: "10% off studio essentials",
      isActive: true,
    },
    {
      code: "STUDIO500",
      type: "flat" as const,
      value: 500,
      minOrderInr: 4000,
      label: "₹500 off orders above ₹4,000",
      isActive: true,
    },
    {
      code: "WELCOME15",
      type: "percent" as const,
      value: 15,
      minOrderInr: 3000,
      label: "15% welcome studio credit",
      isActive: true,
    },
  ];
  for (const c of seedCoupons) {
    const exists = await db.select().from(coupons).where(eq(coupons.code, c.code));
    if (exists.length === 0) {
      await db.insert(coupons).values(c);
    }
  }

  // 4. Seed Site Settings / Homepage CMS & SEO
  const existingSettings = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, "default"));
  if (existingSettings.length === 0) {
    await db.insert(siteSettings).values({
      id: "default",
      announcementText: "Complimentary insured pan-India shipping above ₹4,999 · Use CRAFT10",
      bannerActive: false,
      heroEyebrow: "DESIGNED IN RAJKOT · STUDIO WORKSPACE ESSENTIALS",
      heroTitle: "Craft Your Space.",
      heroSubtitle:
        "Thoughtfully designed essentials for the way you work, create and play.",
      heroImage: "/images/editorial/hero-workspace.jpg",
      philosophyHeading: "Every Detail Has a Purpose.",
      philosophyBody:
        "We strip away ornament until only tactile utility remains. Crisp white ruler ticks along the perimeter that leave the desk centre completely calm. A carbon micro-weave paired with natural cork that stays flat from day one.",
      storyHeading: "Designed in Rajkot. Made for Creators.",
      storyBody:
        "CRAFYOR began on a drafting table in Rajkot—a city celebrated for precision engineering and material craft. Founded by an industrial designer determined to elevate everyday Indian workspaces, we launch with two foundational desk surfaces—Blueprint and Glide—built for people who make things.",
      seoTitle: "CRAFYOR — Craft Your Space. | Desk Mats & Mouse Pads",
      seoDescription:
        "Thoughtfully designed workspace essentials crafted in Rajkot, India. CRAFYOR Blueprint Writable Desk Mats and CRAFYOR Glide Mouse Pads.",
    });
  }

  // 5. Seed Journal Posts
  const seedJournal = [
    {
      slug: "why-we-left-the-center-blank",
      title: "Why We Left the Centre Blank",
      category: "PRODUCT DESIGN",
      publishedDate: "November 2026",
      readTime: "4 min read",
      excerpt:
        "How stripping away mid-mat graphics created a calmer, writable workspace tool with perimeter metric precision.",
      image: "/images/products/blueprint-blue.jpg",
      bodyJson: [
        "Most desk mats shout for attention. They cover the entire work surface with heavy grids, busy patterns, or oversized logos that compete with your keyboard, sketchbook, and eyes.",
        "When designing the CRAFYOR Blueprint, we went back to classic architectural drafting boards. By placing crisp white millimeter and centimeter ticks exclusively along the four outer edges, the perimeter becomes a reference scale while the centre remains completely calm and uninterrupted.",
        "Even better, the matte polymer top layer accepts dry-erase and liquid chalk notes directly beside your laptop—letting you jot down dimensions, colour codes, or sprint tasks and wipe them clean when the day ends.",
      ],
      published: true,
    },
    {
      slug: "from-rajkot-workshops-to-modern-desks",
      title: "From Rajkot Craft to Your Everyday Desk",
      category: "OUR CRAFT",
      publishedDate: "October 2026",
      readTime: "5 min read",
      excerpt:
        "Why CRAFYOR began with two foundational workspace surfaces engineered in Rajkot for calm daily focus.",
      image: "/images/editorial/our-story-rajkot.jpg",
      bodyJson: [
        "Rajkot is known across India for precision tooling and material craft. Growing up surrounded by makers who obsess over tolerances taught us to start with fundamentals rather than clutter.",
        "For our launch, we focused all our prototyping energy into two everyday surfaces you touch for ten hours a day: the CRAFYOR Blueprint Writable Desk Mat and the CRAFYOR Glide Mouse Pad.",
        "By tuning matte polymer coatings, natural rubber rebound, cork-silicone grip, and crisp perimeter printing, we set out to make the foundation of your desk feel intentional before anything else is placed on top.",
      ],
      published: true,
    },
  ];
  for (const j of seedJournal) {
    const exists = await db.select().from(journalPosts).where(eq(journalPosts.slug, j.slug));
    if (exists.length === 0) {
      await db.insert(journalPosts).values(j);
    }
  }

  // 6. Seed Initial Admin Account (from env vars)
  const adminEmail = (process.env.ADMIN_SEED_EMAIL || "admin@crafyor.in").toLowerCase().trim();
  const adminPass = process.env.ADMIN_SEED_PASSWORD || "ChangeMe!Crafyor2026";
  const adminName = process.env.ADMIN_SEED_NAME || "CRAFYOR Studio Admin";
  const existingAdmin = await db.select().from(users).where(eq(users.email, adminEmail));
  if (existingAdmin.length === 0) {
    const passwordHash = await bcrypt.hash(adminPass, 12);
    await db.insert(users).values({
      name: adminName,
      email: adminEmail,
      passwordHash,
      emailVerifiedAt: new Date(),
      role: "admin",
      twoFactorEnabled: false,
      isActive: true,
    });
  }
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      console.log("CRAFYOR database seeded cleanly.");
      await closeDb();
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await closeDb();
      process.exit(1);
    });
}
