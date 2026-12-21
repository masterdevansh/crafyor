"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { Product, formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

interface ProductCardProps {
  product: Product;
  className?: string;
}

export function ProductCard({ product, className = "" }: ProductCardProps) {
  const { wishlist, toggleWishlist, addToCart, openAuthModal } = useStore();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const activeVariant = product.variants[selectedVariantIdx] ?? product.variants[0];
  const isWishlisted = wishlist.includes(product.id);
  const outOfStock = !activeVariant || activeVariant.stock <= 0;

  const handleWishlist = async () => {
    const res = await toggleWishlist(product.id);
    if (res.requiresAuth) {
      openAuthModal("login");
    }
  };

  return (
    <article
      className={`group flex flex-col ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFECE6]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={activeVariant?.image}
            alt={`${product.name} — ${activeVariant?.name}`}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition-all duration-700 ease-out ${
              isHovered ? "opacity-0 scale-[1.02]" : "opacity-100 scale-100"
            }`}
          />
          <img
            src={activeVariant?.hoverImage || activeVariant?.image}
            alt={`${product.name} alternate view`}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out ${
              isHovered ? "opacity-100 scale-[1.03]" : "opacity-0 scale-100"
            }`}
          />
        </Link>

        {product.badge && (
          <span className="absolute top-4 left-4 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] font-spec bg-[#F8F6F2]/95 text-[#181818]">
            {product.badge}
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center bg-[#F8F6F2]/90 text-[#181818] transition-colors hover:bg-[#181818] hover:text-[#FFFFFF]"
        >
          <Heart
            className="h-4 w-4"
            fill={isWishlisted ? "#DF500D" : "none"}
            stroke={isWishlisted ? "#DF500D" : "currentColor"}
            strokeWidth={1.6}
          />
        </button>

        {outOfStock ? (
          <div className="absolute bottom-0 inset-x-0 bg-[#181818]/85 px-4 py-3 text-xs uppercase tracking-[0.14em] text-[#F8F6F2]">
            Out of Stock
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product.id, activeVariant.id)}
            className="absolute bottom-0 inset-x-0 flex items-center justify-between bg-[#181818]/92 px-4 py-3 text-xs uppercase tracking-[0.14em] text-[#F8F6F2] transition-all duration-300 md:translate-y-full md:group-hover:translate-y-0 hover:bg-[#DF500D]"
          >
            <span>Quick Add — {activeVariant.name}</span>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <Link
            href={`/products/${product.slug}`}
            className="block font-editorial text-[24px] leading-[1.15] text-[#181818] hover:text-[#DF500D] transition-colors"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 text-[13px] text-[#696969]">{product.subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-spec text-[14px] font-medium text-[#181818]">
            {formatINR(product.price)}
          </p>
          <p className="mt-0.5 font-spec text-[10px] uppercase tracking-[0.12em] text-[#696969]">
            {outOfStock ? "Sold out" : `${activeVariant.stock} in stock`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {product.variants.map((variant, idx) => {
          const active = idx === selectedVariantIdx;
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => setSelectedVariantIdx(idx)}
              aria-label={`Select colour ${variant.name}`}
              title={variant.name}
              className={`relative h-4 w-4 rounded-full transition-transform duration-300 ${
                active ? "scale-110 ring-1 ring-[#181818] ring-offset-2 ring-offset-[#F8F6F2]" : "opacity-75 hover:opacity-100"
              }`}
              style={{ backgroundColor: variant.hex }}
            />
          );
        })}
        <span className="ml-1 font-spec text-[11px] text-[#696969]">
          {activeVariant?.name}
        </span>
      </div>
    </article>
  );
}
