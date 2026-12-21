"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

export default function CartPage() {
  const {
    cart,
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

  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const res = await applyCoupon(code);
    setFeedback(res.message);
    if (res.ok) setCode("");
  };

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container">
        <div className="pb-10 border-b border-[#181818]/12">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            SHOPPING BAG
          </p>
          <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
            Review Your Order
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-editorial text-4xl text-[#181818]">Your shopping bag is empty.</p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 bg-[#181818] px-7 py-4 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D]"
            >
              Explore Collection
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-8 divide-y divide-[#181818]/12 border-t border-b border-[#181818]/12">
              {cart.map((item) => (
                <div key={item.id} className="py-6 flex gap-6 items-center">
                  <Link
                    href={`/products/${item.slug}`}
                    className="h-28 w-24 shrink-0 overflow-hidden bg-[#EFECE6]"
                  >
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-editorial text-2xl sm:text-3xl text-[#181818] hover:text-[#DF500D]"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#696969] mt-0.5">
                      {item.variantName}
                      {item.sizeLabel ? ` · ${item.sizeLabel}` : ""}
                    </p>
                    <p className="mt-2 font-spec text-xs text-[#696969]">
                      Unit: {formatINR(item.unitPriceInr)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-3">
                    <div className="inline-flex items-center border border-[#181818]/20 bg-[#FFFFFF]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="h-9 w-9 flex items-center justify-center"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-9 text-center font-spec text-xs">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="h-9 w-9 flex items-center justify-center"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-spec text-base text-[#181818]">
                        {formatINR(item.unitPriceInr * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label="Remove item"
                        className="text-[#696969] hover:text-[#DF500D]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 border border-[#181818]/15 bg-[#FFFFFF] p-7 space-y-6">
              <h2 className="font-editorial text-3xl text-[#181818]">Order Summary</h2>

              <form onSubmit={handleCoupon} className="space-y-2">
                <label className="block font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                  Promo / Studio Code (CRAFT10, STUDIO500)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="ENTER CODE"
                    className="flex-1 border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2.5 font-spec text-xs uppercase focus:border-[#181818] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="border border-[#181818] px-4 py-2.5 text-xs uppercase tracking-[0.14em] hover:bg-[#181818] hover:text-[#FFFFFF]"
                  >
                    Apply
                  </button>
                </div>
                {feedback && <p className="font-spec text-[11px] text-[#696969]">{feedback}</p>}
                {couponCode && (
                  <div className="flex items-center justify-between text-xs text-[#DF500D] font-spec pt-1">
                    <span>Applied: {couponCode}</span>
                    <button type="button" onClick={removeCoupon} className="underline">
                      Remove
                    </button>
                  </div>
                )}
              </form>

              <div className="space-y-2.5 border-t border-[#181818]/12 pt-4 text-sm">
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
                <div className="flex justify-between border-t border-[#181818]/12 pt-3 text-base font-medium">
                  <span>Total (incl. GST)</span>
                  <span className="font-spec text-xl">{formatINR(total)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="flex w-full items-center justify-center gap-2 bg-[#DF500D] py-4 text-xs uppercase tracking-[0.18em] font-medium text-[#FFFFFF] hover:bg-[#181818] transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
