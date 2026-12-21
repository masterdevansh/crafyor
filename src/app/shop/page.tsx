"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

function ShopContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "All";
  const { products, categories, catalogLoading } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== "All") {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }
    if (sortBy === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [products, selectedCategory, sortBy, query]);

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-12 border-b border-[#181818]/12">
          <div className="lg:col-span-8">
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              CATALOGUE · ALL WORKSPACE OBJECTS
            </p>
            <h1 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.95] text-[#181818]">
              {selectedCategory === "All" ? "Shop All Essentials" : selectedCategory}
            </h1>
          </div>
          <div className="lg:col-span-4 flex items-end lg:justify-end">
            <p className="font-spec text-xs uppercase tracking-[0.14em] text-[#696969]">
              Showing {filtered.length} of {products.length} Objects · Prices in INR (₹)
            </p>
          </div>
        </div>

        <div className="py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#181818]/10">
          <div className="flex flex-wrap gap-2">
            {["All", ...categories.map((c) => c.name)].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "bg-[#181818] text-[#F8F6F2]"
                      : "border border-[#181818]/20 text-[#181818] hover:border-[#181818]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name..."
              className="border border-[#181818]/20 bg-[#FFFFFF] px-3.5 py-2 text-xs focus:border-[#181818] focus:outline-none"
            />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")}
              className="border border-[#181818]/20 bg-[#FFFFFF] px-3 py-2 text-xs font-spec focus:border-[#181818] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
            </select>
          </div>
        </div>

        {catalogLoading ? (
          <div className="py-24 text-center font-spec text-xs uppercase tracking-[0.16em] text-[#696969]">
            Loading studio catalogue...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-editorial text-4xl text-[#181818]">No matching products.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setQuery("");
              }}
              className="mt-5 border border-[#181818] px-6 py-3 text-xs uppercase tracking-[0.15em]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-14 max-w-5xl">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6F2] p-16 font-spec text-xs">Loading catalogue...</div>}>
      <ShopContent />
    </Suspense>
  );
}
