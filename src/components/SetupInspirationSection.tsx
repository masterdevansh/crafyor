"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";
import { Product, WORKSPACE_SETUPS, WorkspaceSetup, formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { Reveal } from "./Reveal";

export function SetupInspirationSection({ initialProducts }: { initialProducts?: Product[] }) {
  const { addToCart, products: storeProducts } = useStore();
  const catalog = initialProducts && initialProducts.length > 0 ? initialProducts : storeProducts;

  const [activeSetup, setActiveSetup] = useState<WorkspaceSetup | null>(null);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  const openSetupDrawer = (setup: WorkspaceSetup) => {
    setActiveSetup(setup);
    setSelectedSlugs(setup.productSlugs);
  };

  const toggleItem = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const activeProducts = activeSetup
    ? catalog.filter((p) => activeSetup.productSlugs.includes(p.slug))
    : [];

  const bundleSubtotal = activeProducts
    .filter((p) => selectedSlugs.includes(p.slug))
    .reduce((sum, p) => sum + p.price, 0);

  return (
    <section className="py-24 md:py-32 bg-[#F8F6F2]">
      <div className="crafyor-container">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-14 border-b border-[#181818]/12">
            <div className="lg:col-span-7">
              <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
                06 / WORKSPACE INSPIRATION
              </p>
              <h2 className="mt-3 font-editorial text-4xl sm:text-5xl lg:text-6xl leading-[1.02] text-[#181818]">
                Four ways creators craft their desks.
              </h2>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-sm sm:text-base text-[#696969] leading-relaxed">
                Whether calibrating print proofs, shipping code at midnight, or sketching notes between lectures, explore setups tailored to your discipline.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {WORKSPACE_SETUPS.map((setup, idx) => (
            <Reveal key={setup.id} delay={idx * 0.06}>
              <article className="group flex flex-col h-full">
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EFECE6]">
                  <img
                    src={setup.image}
                    alt={`${setup.persona} workspace setup — ${setup.title}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute top-4 left-4 bg-[#F8F6F2]/95 px-3 py-1 font-spec text-[10px] uppercase tracking-[0.16em] text-[#181818]">
                    {setup.persona}
                  </span>
                </div>

                <div className="mt-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-3xl text-[#181818]">{setup.title}</h3>
                    <p className="mt-1 text-xs font-spec uppercase tracking-[0.12em] text-[#696969]">
                      {setup.subtitle}
                    </p>
                    <p className="mt-3 text-sm text-[#696969] leading-relaxed">
                      {setup.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSetupDrawer(setup)}
                    className="mt-6 inline-flex items-center justify-between w-full border border-[#181818] px-4 py-3 text-xs uppercase tracking-[0.16em] text-[#181818] hover:bg-[#181818] hover:text-[#F8F6F2] transition-colors"
                  >
                    <span>Shop This Setup</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {activeSetup && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveSetup(null)}
              className="fixed inset-0 bg-[#181818]/45 backdrop-blur-xs"
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-[#F8F6F2] text-[#181818]"
            >
              <div className="flex items-center justify-between border-b border-[#181818]/12 bg-[#FFFFFF] px-6 py-5">
                <div>
                  <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#DF500D]">
                    {activeSetup.persona} Setup
                  </p>
                  <h3 className="font-editorial text-2xl">{activeSetup.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSetup(null)}
                  aria-label="Close setup drawer"
                  className="flex h-9 w-9 items-center justify-center hover:text-[#DF500D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFECE6]">
                  <img
                    src={activeSetup.image}
                    alt={activeSetup.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="text-sm text-[#696969] leading-relaxed">{activeSetup.description}</p>

                <div className="space-y-3 pt-2">
                  <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969]">
                    Included Essentials
                  </p>
                  {activeProducts.map((p) => {
                    const checked = selectedSlugs.includes(p.slug);
                    return (
                      <div
                        key={p.id}
                        onClick={() => toggleItem(p.slug)}
                        className={`flex items-center gap-4 border p-3 cursor-pointer transition-colors ${
                          checked ? "border-[#181818] bg-[#FFFFFF]" : "border-[#181818]/15"
                        }`}
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden bg-[#F8F6F2]">
                          <img
                            src={p.variants[0]?.image}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-editorial text-xl text-[#181818]">{p.name}</p>
                          <p className="text-xs text-[#696969]">{p.subtitle}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-spec text-xs">{formatINR(p.price)}</p>
                          <span
                            className={`mt-1.5 inline-flex h-5 w-5 items-center justify-center border ${
                              checked
                                ? "border-[#DF500D] bg-[#DF500D] text-[#FFFFFF]"
                                : "border-[#181818]/30"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#181818]/15 bg-[#FFFFFF] px-6 py-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-[#696969]">
                    {selectedSlugs.length} items selected
                  </span>
                  <span className="font-spec text-lg">{formatINR(bundleSubtotal)}</span>
                </div>
                <button
                  type="button"
                  disabled={selectedSlugs.length === 0}
                  onClick={async () => {
                    for (const p of activeProducts.filter((x) => selectedSlugs.includes(x.slug))) {
                      if (p.variants[0]) await addToCart(p.id, p.variants[0].id);
                    }
                    setActiveSetup(null);
                  }}
                  className="w-full bg-[#DF500D] py-4 text-xs uppercase tracking-[0.16em] font-medium text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-40 transition-colors"
                >
                  Add Selected Setup to Bag
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
