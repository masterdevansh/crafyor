"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { InteractiveSetupScene } from "@/components/InteractiveSetupScene";
import { MagneticButton } from "@/components/MagneticButton";

export default function BuildYourSetupPage() {
  const { addToCart, products } = useStore();
  const [selections, setSelections] = useState<
    Record<string, { included: boolean; variantId: string; sizeId?: string }>
  >({});

  useEffect(() => {
    if (products.length === 0) return;
    setSelections((prev) => {
      const next = { ...prev };
      products.forEach((p) => {
        if (!next[p.id] && p.variants[0]) {
          next[p.id] = {
            included: true,
            variantId: p.variants[0].id,
            sizeId: p.sizes?.[0]?.id,
          };
        }
      });
      return next;
    });
  }, [products]);

  const toggleProduct = (id: string) => {
    setSelections((prev) => ({
      ...prev,
      [id]: { ...prev[id], included: !prev[id]?.included },
    }));
  };

  const updateVariant = (id: string, variantId: string) => {
    setSelections((prev) => ({
      ...prev,
      [id]: { ...prev[id], variantId },
    }));
  };

  const updateSize = (id: string, sizeId: string) => {
    setSelections((prev) => ({
      ...prev,
      [id]: { ...prev[id], sizeId },
    }));
  };

  const chosen = products.filter((p) => selections[p.id]?.included);
  const setupTotal = chosen.reduce((sum, p) => {
    const sel = selections[p.id];
    const sizeObj = p.sizes?.find((s) => s.id === sel?.sizeId);
    return sum + p.price + (sizeObj?.priceDelta ?? 0);
  }, 0);

  const handleAddBundle = async () => {
    for (const p of chosen) {
      const sel = selections[p.id];
      if (sel) await addToCart(p.id, sel.variantId, sel.sizeId, 1);
    }
  };

  return (
    <div className="bg-[#F8F6F2] min-h-screen">
      <div className="crafyor-container pt-16 pb-8">
        <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
          INTERACTIVE STUDIO CONFIGURATOR
        </p>
        <h1 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.95] text-[#181818]">
          Build Your Setup.
        </h1>
        <p className="mt-4 text-base text-[#696969] max-w-2xl leading-relaxed">
          Inspect hotspots on the desk below or pair your Blueprint Desk Mat and Glide Mouse Pad with your preferred finishes and dimensions. Apply code <span className="font-spec text-[#181818]">CRAFT10</span> in your bag for 10% off.
        </p>
      </div>

      <InteractiveSetupScene initialProducts={products} />

      <section className="py-20 bg-[#F8F6F2]">
        <div className="crafyor-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#181818]/12">
            <div>
              <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#DF500D]">
                MODULAR LAYER CONFIGURATOR
              </p>
              <h2 className="mt-2 font-editorial text-4xl text-[#181818]">
                Tailor Finishes & Dimensions
              </h2>
            </div>
            <p className="font-spec text-xs text-[#696969]">
              {chosen.length} OF {products.length} LAYERS SELECTED
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-5">
              {products.map((p) => {
                const sel = selections[p.id] ?? {
                  included: false,
                  variantId: p.variants[0]?.id,
                  sizeId: p.sizes?.[0]?.id,
                };
                const activeVariant =
                  p.variants.find((v) => v.id === sel.variantId) ?? p.variants[0];
                const sizeObj = p.sizes?.find((s) => s.id === sel.sizeId);
                const linePrice = p.price + (sizeObj?.priceDelta ?? 0);

                return (
                  <div
                    key={p.id}
                    className={`border p-5 sm:p-6 transition-colors ${
                      sel.included
                        ? "border-[#181818] bg-[#FFFFFF]"
                        : "border-[#181818]/12 bg-[#F8F6F2]/60"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => toggleProduct(p.id)}
                          aria-label={`Include ${p.name}`}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                            sel.included
                              ? "border-[#DF500D] bg-[#DF500D] text-[#FFFFFF]"
                              : "border-[#181818]/30 bg-[#FFFFFF]"
                          }`}
                        >
                          {sel.included && <Check className="h-4 w-4" />}
                        </button>
                        <div className="h-20 w-20 shrink-0 overflow-hidden bg-[#EFECE6]">
                          <img
                            src={activeVariant?.image}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                            {p.category}
                          </p>
                          <h3 className="font-editorial text-2xl text-[#181818]">{p.name}</h3>
                          <p className="text-xs text-[#696969]">{p.subtitle}</p>
                        </div>
                      </div>

                      <div className="font-spec text-base text-[#181818]">
                        {formatINR(linePrice)}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#181818]/10 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mr-1">
                          Finish:
                        </span>
                        {p.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => updateVariant(p.id, v.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border ${
                              sel.variantId === v.id
                                ? "border-[#181818] bg-[#F8F6F2] font-medium"
                                : "border-[#181818]/15 text-[#696969]"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: v.hex }}
                            />
                            {v.name}
                          </button>
                        ))}
                      </div>

                      {p.sizes && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mr-1">
                            Size:
                          </span>
                          {p.sizes.map((sz) => (
                            <button
                              key={sz.id}
                              type="button"
                              onClick={() => updateSize(p.id, sz.id)}
                              className={`px-3 py-1.5 font-spec text-[11px] border ${
                                sel.sizeId === sz.id
                                  ? "border-[#181818] bg-[#F8F6F2]"
                                  : "border-[#181818]/15 text-[#696969]"
                              }`}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 lg:sticky lg:top-28 border border-[#181818]/15 bg-[#FFFFFF] p-7 space-y-6">
              <div>
                <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#DF500D]">
                  YOUR SETUP SUMMARY
                </p>
                <h3 className="mt-2 font-editorial text-3xl text-[#181818]">
                  {chosen.length} Selected Objects
                </h3>
              </div>

              <div className="space-y-2.5 border-y border-[#181818]/12 py-4 text-sm">
                {chosen.length === 0 ? (
                  <p className="text-xs text-[#696969]">Select at least one workspace item.</p>
                ) : (
                  chosen.map((p) => {
                    const sel = selections[p.id];
                    const sz = p.sizes?.find((s) => s.id === sel?.sizeId);
                    const price = p.price + (sz?.priceDelta ?? 0);
                    return (
                      <div key={p.id} className="flex justify-between gap-2 text-xs">
                        <span className="text-[#181818]">
                          {p.name}
                          {sz ? ` (${sz.label})` : ""}
                        </span>
                        <span className="font-spec text-[#696969]">{formatINR(price)}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex justify-between items-baseline">
                <span className="text-sm text-[#696969]">Estimated Setup Total</span>
                <span className="font-spec text-2xl text-[#181818]">{formatINR(setupTotal)}</span>
              </div>

              <MagneticButton
                type="button"
                disabled={chosen.length === 0}
                onClick={handleAddBundle}
                className="w-full bg-[#DF500D] py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-40 transition-colors"
              >
                Add Complete Setup to Bag
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
