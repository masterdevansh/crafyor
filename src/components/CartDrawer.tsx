"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, Trash2, X } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    discount,
    shipping,
    total,
    couponCode,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [codeInput, setCodeInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const freeShippingThreshold = 4999;
  const remainingForFree = Math.max(0, freeShippingThreshold - (subtotal - discount));
  const progressPct = Math.min(100, ((subtotal - discount) / freeShippingThreshold) * 100);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setApplying(true);
    const res = await applyCoupon(codeInput);
    setCouponFeedback(res.message);
    if (res.ok) setCodeInput("");
    setApplying(false);
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-[#181818]/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping Bag"
            className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-[#F8F6F2] text-[#181818] border-l border-[#181818]/15"
          >
            <div className="flex items-center justify-between border-b border-[#181818]/12 px-6 py-5 bg-[#FFFFFF]">
              <div>
                <h2 className="font-editorial text-2xl">Your Shopping Bag</h2>
                <p className="font-spec text-[11px] uppercase tracking-[0.14em] text-[#696969]">
                  {cart.reduce((s, i) => s + i.quantity, 0)} Items Selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="flex h-10 w-10 items-center justify-center text-[#181818] hover:text-[#DF500D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="border-b border-[#181818]/10 bg-[#FFFFFF] px-6 py-3.5">
                <p className="text-xs text-[#696969]">
                  {remainingForFree === 0 ? (
                    <span className="text-[#181818] font-medium">
                      Complimentary insured shipping across India unlocked.
                    </span>
                  ) : (
                    <>
                      Add <span className="font-spec text-[#181818]">{formatINR(remainingForFree)}</span>{" "}
                      more for complimentary pan-India shipping.
                    </>
                  )}
                </p>
                <div className="mt-2 h-1 w-full bg-[#181818]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#DF500D] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {cart.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="font-editorial text-3xl text-[#181818]">Your desk awaits.</p>
                  <p className="mt-2 text-sm text-[#696969] max-w-xs mx-auto">
                    Explore our writable Blueprint desk mats and precision Glide mouse pads.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 inline-flex items-center gap-2 bg-[#181818] px-6 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
                  >
                    Explore Collection
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex gap-4 border-b border-[#181818]/10 pb-6">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="h-24 w-20 shrink-0 overflow-hidden bg-[#EFECE6]"
                    >
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={() => setCartOpen(false)}
                            className="font-editorial text-xl text-[#181818] hover:text-[#DF500D]"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-[#696969]">
                            {item.variantName}
                            {item.sizeLabel ? ` · ${item.sizeLabel}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#696969] hover:text-[#DF500D]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#181818]/20 bg-[#FFFFFF]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 items-center justify-center hover:bg-[#F8F6F2]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center font-spec text-xs">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 items-center justify-center hover:bg-[#F8F6F2]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-spec text-sm text-[#181818]">
                          {formatINR(item.unitPriceInr * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#181818]/15 bg-[#FFFFFF] px-6 py-5 space-y-4">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Coupon (e.g. CRAFT10)"
                    className="flex-1 border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2 text-xs font-spec uppercase tracking-wider focus:border-[#181818] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="border border-[#181818] px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-[#181818] hover:text-[#FFFFFF] transition-colors"
                  >
                    {applying ? "..." : "Apply"}
                  </button>
                </form>
                {couponFeedback && (
                  <p className="font-spec text-[11px] text-[#696969]">{couponFeedback}</p>
                )}
                {couponCode && (
                  <div className="flex items-center justify-between text-xs text-[#DF500D] font-spec">
                    <span>Code: {couponCode}</span>
                    <button type="button" onClick={removeCoupon} className="underline">
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#696969]">
                    <span>Subtotal</span>
                    <span className="font-spec text-[#181818]">{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#DF500D]">
                      <span>Discount</span>
                      <span className="font-spec">−{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#696969]">
                    <span>Shipping</span>
                    <span className="font-spec text-[#181818]">
                      {shipping === 0 ? "Complimentary" : formatINR(shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#181818]/12 pt-2.5 text-base font-medium">
                    <span>Total (incl. GST)</span>
                    <span className="font-spec">{formatINR(total)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="flex items-center justify-center border border-[#181818] py-3.5 text-xs uppercase tracking-[0.15em] text-[#181818] hover:bg-[#F8F6F2] transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="flex items-center justify-center gap-2 bg-[#181818] py-3.5 text-xs uppercase tracking-[0.15em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
                  >
                    Checkout
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
