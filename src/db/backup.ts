import fs from "node:fs";
import path from "node:path";
import { getDb, closeDb } from "./index";
import {
  addresses,
  auditLogs,
  categories,
  contactMessages,
  coupons,
  journalPosts,
  newsletterSubscribers,
  orderItems,
  orders,
  products,
  productSizes,
  productVariants,
  siteSettings,
  users,
} from "./schema";

async function main() {
  const db = await getDb();
  const backupDir = path.resolve(process.cwd(), "backups");
  fs.mkdirSync(backupDir, { recursive: true });

  const snapshot = {
    createdAt: new Date().toISOString(),
    categories: await db.select().from(categories),
    products: await db.select().from(products),
    productVariants: await db.select().from(productVariants),
    productSizes: await db.select().from(productSizes),
    coupons: await db.select().from(coupons),
    orders: await db.select().from(orders),
    orderItems: await db.select().from(orderItems),
    siteSettings: await db.select().from(siteSettings),
    journalPosts: await db.select().from(journalPosts),
    newsletterSubscribers: await db.select().from(newsletterSubscribers),
    contactMessages: await db.select().from(contactMessages),
    auditLogs: await db.select().from(auditLogs),
    usersCount: (await db.select({ id: users.id, email: users.email, role: users.role }).from(users)),
    addressesCount: (await db.select().from(addresses)).length,
  };

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = path.join(backupDir, `crafyor-backup-${stamp}.json`);
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2));
  console.log(`Backup written to ${outPath}`);
  await closeDb();
}

main().catch(async (err) => {
  console.error("Backup failed:", err);
  await closeDb();
  process.exit(1);
});
