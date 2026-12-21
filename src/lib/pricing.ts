import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { coupons, products, productSizes, productVariants } from "@/db/schema";

export interface RequestedCartItem {
  productId: string;
  variantId: string;
  sizeId?: string | null;
  quantity: number;
}

export interface VerifiedLineItem {
  productId: string;
  variantId: string;
  sizeId: string | null;
  sku: string;
  productName: string;
  variantName: string;
  sizeLabel: string | null;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export interface OrderPricingResult {
  items: VerifiedLineItem[];
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  gstInr: number;
  totalInr: number;
  appliedCoupon: string | null;
}

export async function validateAndPriceOrder(
  requestedItems: RequestedCartItem[],
  rawCouponCode?: string | null
): Promise<{ ok: true; data: OrderPricingResult } | { ok: false; error: string }> {
  if (!requestedItems || requestedItems.length === 0) {
    return { ok: false, error: "Your bag is empty." };
  }

  const db = await getDb();
  const productIds = Array.from(new Set(requestedItems.map((i) => i.productId)));
  const variantIds = Array.from(new Set(requestedItems.map((i) => i.variantId)));

  const [prodRows, varRows, sizeRows] = await Promise.all([
    db.select().from(products).where(and(inArray(products.id, productIds), eq(products.published, true))),
    db.select().from(productVariants).where(inArray(productVariants.id, variantIds)),
    db.select().from(productSizes).where(inArray(productSizes.productId, productIds)),
  ]);

  const prodMap = new Map(prodRows.map((p) => [p.id, p]));
  const varMap = new Map(varRows.map((v) => [v.id, v]));
  const sizeMap = new Map(sizeRows.map((s) => [s.id, s]));

  // Merge quantities per variant+size to enforce cumulative stock check
  const stockNeeded = new Map<string, number>();
  const verifiedItems: VerifiedLineItem[] = [];

  for (const reqItem of requestedItems) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 25) {
      return { ok: false, error: "Invalid item quantity requested." };
    }

    const prod = prodMap.get(reqItem.productId);
    const variant = varMap.get(reqItem.variantId);
    if (!prod || !variant || variant.productId !== prod.id) {
      return { ok: false, error: "One or more products in your bag are no longer available." };
    }

    const productSizeOptions = sizeRows.filter((s) => s.productId === prod.id);
    let selectedSize = reqItem.sizeId ? sizeMap.get(reqItem.sizeId) : undefined;
    if (!selectedSize && productSizeOptions.length > 0) {
      selectedSize = productSizeOptions[0];
    }
    if (selectedSize && selectedSize.productId !== prod.id) {
      return { ok: false, error: "Invalid size selection for product." };
    }

    const prevNeed = stockNeeded.get(variant.id) ?? 0;
    const totalNeed = prevNeed + qty;
    if (totalNeed > variant.stock) {
      return {
        ok: false,
        error: `Insufficient stock for ${prod.name} (${variant.name}). Only ${variant.stock} left.`,
      };
    }
    stockNeeded.set(variant.id, totalNeed);

    const unitPriceInr = prod.basePriceInr + (selectedSize?.priceDeltaInr ?? 0);
    verifiedItems.push({
      productId: prod.id,
      variantId: variant.id,
      sizeId: selectedSize?.id ?? null,
      sku: variant.sku,
      productName: prod.name,
      variantName: variant.name,
      sizeLabel: selectedSize?.label ?? null,
      quantity: qty,
      unitPriceInr,
      lineTotalInr: unitPriceInr * qty,
    });
  }

  const subtotalInr = verifiedItems.reduce((sum, i) => sum + i.lineTotalInr, 0);
  let discountInr = 0;
  let appliedCoupon: string | null = null;

  if (rawCouponCode && rawCouponCode.trim()) {
    const code = rawCouponCode.trim().toUpperCase();
    const couponRows = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
    const coupon = couponRows[0];
    const now = new Date();

    if (!coupon || !coupon.isActive) {
      return { ok: false, error: "Coupon code is invalid or inactive." };
    }
    if (coupon.expiresAt && coupon.expiresAt <= now) {
      return { ok: false, error: "Coupon code has expired." };
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      return { ok: false, error: "Coupon redemption limit reached." };
    }
    if (subtotalInr < coupon.minOrderInr) {
      return {
        ok: false,
        error: `Coupon ${code} requires a minimum order of ₹${coupon.minOrderInr.toLocaleString("en-IN")}.`,
      };
    }

    discountInr =
      coupon.type === "percent"
        ? Math.round((subtotalInr * coupon.value) / 100)
        : Math.min(subtotalInr, coupon.value);
    appliedCoupon = coupon.code;
  }

  const afterDiscount = Math.max(0, subtotalInr - discountInr);
  const shippingInr = afterDiscount >= 4999 || afterDiscount === 0 ? 0 : 199;
  const totalInr = afterDiscount + shippingInr;
  // Prices are inclusive of 18% GST
  const gstInr = Math.round(totalInr - totalInr / 1.18);

  return {
    ok: true,
    data: {
      items: verifiedItems,
      subtotalInr,
      discountInr,
      shippingInr,
      gstInr,
      totalInr,
      appliedCoupon,
    },
  };
}
