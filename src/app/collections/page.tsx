import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getProducts } from "@/lib/catalog-server";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections",
  description: "Explore CRAFYOR Blueprint Series and Craft Essentials collections.",
  alternates: { canonical: "/collections" },
};

const COLLECTION_STORIES = [
  {
    name: "Blueprint Series",
    tag: "01 / DRAFTING SURFACE",
    description:
      "Inspired by architectural drafting boards: perimeter white metric ruler ticks paired with a calm, completely blank writable centre.",
  },
  {
    name: "Craft Essentials",
    tag: "02 / PRECISION TRACKING",
    description:
      "Low-friction carbon micro-weave mouse pads grounded by natural cork-silicone grip for effortless daily control.",
  },
];

export default async function CollectionsPage() {
  const products = await getProducts(false);

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container">
        <div className="pb-14 border-b border-[#181818]/12 max-w-3xl">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            CRAFYOR COLLECTIONS
          </p>
          <h1 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.95] text-[#181818]">
            Two collections, one shared standard.
          </h1>
          <p className="mt-4 text-base text-[#696969] leading-relaxed">
            Our launch series focuses on the two foundational surfaces of your desk—writable architectural protection and precision mouse tracking.
          </p>
        </div>

        <div className="divide-y divide-[#181818]/12">
          {COLLECTION_STORIES.map((col) => {
            const items = products.filter((p) => p.collection === col.name);
            return (
              <section key={col.name} className="py-16 md:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
                  <div className="lg:col-span-5">
                    <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#DF500D]">
                      {col.tag}
                    </p>
                    <h2 className="mt-2 font-editorial text-4xl sm:text-5xl text-[#181818]">
                      {col.name}
                    </h2>
                  </div>
                  <div className="lg:col-span-7 flex flex-col justify-end">
                    <p className="text-sm sm:text-base text-[#696969] max-w-xl leading-relaxed">
                      {col.description}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-4xl">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-8 bg-[#181818] text-[#F8F6F2] p-10 md:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#DF500D]">
              CUSTOM WORKSPACE
            </p>
            <h3 className="mt-2 font-editorial text-4xl">Not sure which pieces fit together?</h3>
          </div>
          <Link
            href="/build-your-setup"
            className="bg-[#DF500D] px-7 py-4 text-xs uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#F8F6F2] hover:text-[#181818] transition-colors"
          >
            Launch Build Your Setup →
          </Link>
        </div>
      </div>
    </div>
  );
}
