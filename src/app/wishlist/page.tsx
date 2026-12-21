"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { wishlist, products, user, authLoading, openAuthModal } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container">
        <div className="pb-12 border-b border-[#181818]/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              SAVED ESSENTIALS
            </p>
            <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
              Your Wishlist
            </h1>
          </div>
          <p className="font-spec text-xs text-[#696969]">
            {savedProducts.length} ITEMS SAVED
          </p>
        </div>

        {!authLoading && !user ? (
          <div className="py-24 text-center space-y-4">
            <p className="font-editorial text-4xl text-[#181818]">
              Sign in to view and sync your wishlist.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal("login", { redirectTo: "/wishlist" })}
              className="inline-block bg-[#181818] px-7 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D]"
            >
              Sign In →
            </button>
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-editorial text-4xl text-[#181818]">Nothing saved yet.</p>
            <p className="mt-2 text-sm text-[#696969]">
              Tap the heart icon on any CRAFYOR product to bookmark it for your desk.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-block bg-[#181818] px-7 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D]"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-4xl">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
