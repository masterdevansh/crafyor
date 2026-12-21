"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { Product, SETUP_HOTSPOTS, formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { MagneticButton } from "./MagneticButton";

export function InteractiveSetupScene({ initialProducts }: { initialProducts?: Product[] }) {
  const { addToCart, products: storeProducts } = useStore();
  const catalog = initialProducts && initialProducts.length > 0 ? initialProducts : storeProducts;

  const [activeHotspotId, setActiveHotspotId] = useState(SETUP_HOTSPOTS[0].id);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([
    "crafyor-blueprint",
    "crafyor-glide",
  ]);

  const activeHotspot =
    SETUP_HOTSPOTS.find((h) => h.id === activeHotspotId) ?? SETUP_HOTSPOTS[0];
  const activeProduct = catalog.find((p) => p.slug === activeHotspot.productSlug);

  const toggleProductSelection = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const selectedProducts = catalog.filter((p) => selectedSlugs.includes(p.slug));
  const selectedTotal = selectedProducts.reduce((sum, p) => sum + p.price, 0);

  const handleAddSelected = async () => {
    for (const p of selectedProducts) {
      if (p.variants[0]) {
        await addToCart(p.id, p.variants[0].id);
      }
    }
  };

  return (
    <section className="py-24 md:py-32 bg-[#FFFFFF]">
      <div className="crafyor-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              04 / BUILD YOUR SETUP
            </p>
            <h2 className="mt-3 font-editorial text-4xl sm:text-5xl lg:text-6xl leading-[1.02] text-[#181818]">
              Explore every layer on the desk.
            </h2>
          </div>
          <Link
            href="/build-your-setup"
            className="text-xs uppercase tracking-[0.16em] text-[#181818] border-b border-[#181818] pb-1 hover:text-[#DF500D] hover:border-[#DF500D] transition-colors self-start"
          >
            Open Full Setup Studio →
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 relative overflow-hidden bg-[#F8F6F2]">
            <img
              src="/images/editorial/two-product-scene.jpg"
              alt="CRAFYOR Blueprint Desk Mat and Glide Mouse Pad setup with clickable hotspots"
              loading="lazy"
              decoding="async"
              className="w-full h-auto block object-cover"
            />

            {SETUP_HOTSPOTS.map((spot, idx) => {
              const isActive = spot.id === activeHotspot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveHotspotId(spot.id)}
                  aria-label={`Inspect ${spot.label}`}
                  style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full font-spec text-xs transition-all duration-300 ${
                    isActive
                      ? "bg-[#DF500D] text-[#FFFFFF] scale-115 shadow-lg ring-4 ring-[#DF500D]/25"
                      : "bg-[#181818]/90 text-[#F8F6F2] hover:bg-[#DF500D] hover:scale-110"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-4 border border-[#181818]/12 bg-[#F8F6F2] p-6 sm:p-7 space-y-6">
            {activeProduct && (
              <div className="border-b border-[#181818]/12 pb-6">
                <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#696969]">
                  Selected Hotspot
                </p>
                <div className="mt-3 flex gap-4 items-center">
                  <div className="h-20 w-20 shrink-0 overflow-hidden bg-[#FFFFFF]">
                    <img
                      src={activeProduct.variants[0]?.image}
                      alt={activeProduct.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${activeProduct.slug}`}
                      className="font-editorial text-2xl text-[#181818] hover:text-[#DF500D]"
                    >
                      {activeProduct.name}
                    </Link>
                    <p className="text-xs text-[#696969]">{activeProduct.subtitle}</p>
                    <p className="mt-1 font-spec text-sm text-[#181818]">
                      {formatINR(activeProduct.price)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#696969] leading-relaxed">
                  {activeProduct.shortDescription}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      activeProduct.variants[0] &&
                      addToCart(activeProduct.id, activeProduct.variants[0].id)
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#181818] py-2.5 px-3 text-[11px] uppercase tracking-[0.14em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Item
                  </button>
                  <Link
                    href={`/products/${activeProduct.slug}`}
                    className="border border-[#181818]/25 py-2.5 px-3 text-[11px] uppercase tracking-[0.14em] hover:border-[#181818]"
                  >
                    Specs
                  </Link>
                </div>
              </div>
            )}

            <div>
              <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#696969] mb-3">
                Customise Your Setup ({selectedSlugs.length} selected)
              </p>
              <div className="space-y-2">
                {SETUP_HOTSPOTS.map((spot) => {
                  const p = catalog.find((item) => item.slug === spot.productSlug);
                  if (!p) return null;
                  const checked = selectedSlugs.includes(p.slug);
                  return (
                    <div
                      key={spot.id}
                      onClick={() => {
                        setActiveHotspotId(spot.id);
                        toggleProductSelection(p.slug);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleProductSelection(p.slug);
                        }
                      }}
                      className={`flex items-center justify-between px-3 py-2.5 border cursor-pointer transition-colors ${
                        checked
                          ? "border-[#181818] bg-[#FFFFFF]"
                          : "border-transparent hover:bg-[#FFFFFF]/60"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-4 w-4 items-center justify-center border ${
                            checked
                              ? "border-[#DF500D] bg-[#DF500D] text-[#FFFFFF]"
                              : "border-[#181818]/30"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className="text-xs font-medium text-[#181818]">{p.name}</span>
                      </div>
                      <span className="font-spec text-xs text-[#696969]">
                        {formatINR(p.price)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 pt-4 border-t border-[#181818]/12 flex items-center justify-between">
                <span className="text-xs text-[#696969]">Setup Total</span>
                <span className="font-spec text-lg text-[#181818]">{formatINR(selectedTotal)}</span>
              </div>

              <MagneticButton
                type="button"
                disabled={selectedProducts.length === 0}
                onClick={handleAddSelected}
                className="mt-4 w-full bg-[#DF500D] py-3.5 px-5 text-xs uppercase tracking-[0.16em] font-medium text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-40 transition-colors"
              >
                Add Selected Setup to Bag
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
