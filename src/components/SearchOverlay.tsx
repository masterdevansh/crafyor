"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

export function SearchOverlay() {
  const { searchOpen, setSearchOpen, categories, products } = useStore();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery("");
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && searchOpen) setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.subtitle.toLowerCase().includes(trimmed) ||
          p.category.toLowerCase().includes(trimmed) ||
          p.shortDescription.toLowerCase().includes(trimmed)
      )
    : products.slice(0, 4);

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[#181818]/40 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-[#F8F6F2] border-b border-[#181818]/15"
          >
            <div className="crafyor-container py-8 md:py-12">
              <div className="flex items-center gap-4 border-b border-[#181818] pb-4">
                <Search className="h-5 w-5 text-[#696969]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Blueprint desk mat or Glide mouse pad..."
                  className="w-full bg-transparent font-editorial text-2xl md:text-4xl text-[#181818] placeholder:text-[#696969]/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="flex h-10 w-10 items-center justify-center text-[#181818] hover:text-[#DF500D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-3">
                  <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969] mb-3">
                    Quick Categories
                  </p>
                  <div className="flex flex-wrap md:flex-col gap-2">
                    {categories.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/shop?category=${encodeURIComponent(c.name)}`}
                        onClick={() => setSearchOpen(false)}
                        className="text-sm text-[#181818] hover:text-[#DF500D] transition-colors"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-9">
                  <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969] mb-4">
                    {trimmed ? `${matches.length} Results` : "Launch Essentials"}
                  </p>
                  {matches.length === 0 ? (
                    <p className="text-sm text-[#696969] py-6">
                      No workspace accessories matched “{query}”. Try searching “Blueprint”, “Desk Mat”, or “Glide”.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl">
                      {matches.map((p) => (
                        <Link
                          key={p.id}
                          href={`/products/${p.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="group block"
                        >
                          <div className="aspect-[4/5] w-full overflow-hidden bg-[#EFECE6]">
                            <img
                              src={p.variants[0]?.image}
                              alt={p.name}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <p className="mt-2.5 font-editorial text-xl text-[#181818] group-hover:text-[#DF500D]">
                            {p.name}
                          </p>
                          <div className="flex items-center justify-between text-xs text-[#696969]">
                            <span>{p.subtitle}</span>
                            <span className="font-spec text-[#181818]">{formatINR(p.price)}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
