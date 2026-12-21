"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Heart, ShieldCheck, Truck } from "lucide-react";
import { Product, formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { Product360Viewer } from "@/components/Product360Viewer";
import { MagneticButton } from "@/components/MagneticButton";
import { ProductCard } from "@/components/ProductCard";

export function ProductDetailClient({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const { addToCart, wishlist, toggleWishlist, openAuthModal } = useStore();
  const [variantIdx, setVariantIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);

  const activeVariant = product.variants[variantIdx] ?? product.variants[0];
  const activeSize = product.sizes?.[sizeIdx];
  const finalPrice = product.price + (activeSize?.priceDelta ?? 0);
  const isWishlisted = wishlist.includes(product.id);
  const outOfStock = !activeVariant || activeVariant.stock <= 0;

  const galleryImages = [
    activeVariant.image,
    activeVariant.hoverImage,
    ...product.variants.flatMap((v) => [v.image, v.hoverImage]),
  ];

  const handleWishlist = async () => {
    const res = await toggleWishlist(product.id);
    if (res.requiresAuth) {
      openAuthModal("login");
    }
  };

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-12 md:py-20">
      <div className="crafyor-container">
        <nav className="mb-8 flex items-center gap-2 font-spec text-[11px] uppercase tracking-[0.14em] text-[#696969]">
          <Link href="/" className="hover:text-[#181818]">
            Home
          </Link>
          <span>/</span>
          <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-[#181818]">
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-[#181818]">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-7">
            <Product360Viewer images={galleryImages} productName={product.name} />
          </div>

          <div className="lg:col-span-5 space-y-8">
            <div className="border-b border-[#181818]/12 pb-6">
              <div className="flex items-center justify-between gap-4">
                <span className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#DF500D]">
                  {product.collection}
                </span>
                <span className="font-spec text-[11px] text-[#696969]">
                  {outOfStock
                    ? "OUT OF STOCK"
                    : `${activeVariant.stock} UNITS READY · SKU ${activeVariant.sku}`}
                </span>
              </div>

              <h1 className="mt-3 font-editorial text-5xl sm:text-6xl leading-[0.98] text-[#181818]">
                {product.name}
              </h1>
              <p className="mt-1 text-base text-[#696969]">{product.subtitle}</p>

              <p className="mt-5 font-spec text-2xl text-[#181818]">
                {formatINR(finalPrice)}
                <span className="ml-2 text-xs text-[#696969]">incl. all taxes (GST)</span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-[#181818]/85 leading-relaxed">
              {product.description}
            </p>

            <div>
              <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969] mb-3">
                Finish — <span className="text-[#181818]">{activeVariant.name}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                {product.variants.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantIdx(idx)}
                    className={`flex items-center gap-2.5 border px-4 py-2.5 text-xs transition-colors ${
                      idx === variantIdx
                        ? "border-[#181818] bg-[#FFFFFF] font-medium"
                        : "border-[#181818]/20 hover:border-[#181818]"
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: v.hex }}
                    />
                    <span>{v.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {product.sizes && (
              <div>
                <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969] mb-3">
                  Dimensions
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {product.sizes.map((sz, idx) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setSizeIdx(idx)}
                      className={`border px-4 py-3 text-left transition-colors ${
                        idx === sizeIdx
                          ? "border-[#181818] bg-[#FFFFFF]"
                          : "border-[#181818]/20 hover:border-[#181818]"
                      }`}
                    >
                      <p className="font-spec text-xs text-[#181818]">{sz.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#696969]">{sz.dimensions}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <MagneticButton
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product.id, activeVariant.id, activeSize?.id ?? null, 1)}
                className="flex-1 bg-[#181818] py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium text-[#F8F6F2] hover:bg-[#DF500D] disabled:opacity-40 transition-colors"
              >
                {outOfStock ? "Out of Stock" : `Add to Bag — ${formatINR(finalPrice)}`}
              </MagneticButton>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Toggle wishlist"
                className="flex w-14 items-center justify-center border border-[#181818]/25 bg-[#FFFFFF] hover:border-[#181818]"
              >
                <Heart
                  className="h-5 w-5"
                  fill={isWishlisted ? "#DF500D" : "none"}
                  stroke={isWishlisted ? "#DF500D" : "#181818"}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-[#181818]/12 py-4 text-xs text-[#696969]">
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-[#181818]" />
                <span>Free pan-India shipping above ₹4,999</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#181818]" />
                <span>1-year surface & edge warranty</span>
              </div>
            </div>

            <div>
              <h2 className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#696969] mb-3">
                Technical Specifications
              </h2>
              <dl className="divide-y divide-[#181818]/10 border-y border-[#181818]/10">
                {product.specs.map((sp) => (
                  <div key={sp.label} className="flex justify-between py-3 text-xs gap-4">
                    <dt className="font-spec text-[#696969]">{sp.label}</dt>
                    <dd className="text-right text-[#181818]">{sp.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div>
                <h3 className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969] mb-2.5">
                  Materials
                </h3>
                <ul className="space-y-1.5 text-xs text-[#181818]/85">
                  {product.materials.map((m) => (
                    <li key={m} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-[#DF500D] mt-0.5 shrink-0" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969] mb-2.5">
                  In the Box
                </h3>
                <ul className="space-y-1.5 text-xs text-[#181818]/85">
                  {product.inTheBox.map((b) => (
                    <li key={b}>· {b}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-24 pt-16 border-t border-[#181818]/12">
            <h2 className="font-editorial text-4xl text-[#181818] mb-10">
              Pair cleanly with your workspace
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-4xl">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
