"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { label: "Collections", href: "/collections" },
  { label: "Our Story", href: "/about" },
  { label: "Journal", href: "/journal" },
];

export function Navbar() {
  const pathname = usePathname();
  const { cartCount, wishlist, setCartOpen, setSearchOpen, openAuthModal, categories, products, user } =
    useStore();
  const [scrolled, setScrolled] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  const activeCategory = categories[activeCategoryIdx] ?? categories[0];
  const categoryProducts = activeCategory
    ? products.filter((p) => p.category === activeCategory.name).slice(0, 2)
    : [];

  return (
    <header
      onMouseLeave={() => setMegaMenuOpen(false)}
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled || megaMenuOpen || mobileMenuOpen
          ? "bg-[#FFFFFF]/96 backdrop-blur-md border-b border-[#181818]/10 shadow-[0_1px_0_rgba(24,24,24,0.06)]"
          : "bg-[#F8F6F2]/90 backdrop-blur-sm border-b border-[#181818]/6"
      }`}
    >
      <div className="crafyor-container grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] h-[68px] md:h-[78px] items-center gap-4">
        {/* Left Zone */}
        <div className="flex items-center gap-3 justify-self-start">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 -ml-1.5 items-center justify-center text-[#181818] hover:text-[#DF500D] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <BrandLogo size="md" tone="light-bg" />
        </div>

        {/* Center Zone */}
        <nav
          className="hidden md:flex items-center justify-self-center gap-8 lg:gap-10"
          aria-label="Primary Navigation"
        >
          <div
            onMouseEnter={() => setMegaMenuOpen(true)}
            className="relative flex items-center"
          >
            <Link
              href="/shop"
              onClick={() => setMegaMenuOpen(false)}
              className={`group relative inline-flex items-center gap-1.5 py-2 text-[12px] font-medium uppercase tracking-[0.16em] transition-colors ${
                pathname.startsWith("/shop") || megaMenuOpen
                  ? "text-[#DF500D]"
                  : "text-[#181818] hover:text-[#DF500D]"
              }`}
            >
              <span>Shop</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  megaMenuOpen ? "rotate-180 text-[#DF500D]" : ""
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 h-[1.5px] bg-[#DF500D] transition-all duration-200 ${
                  pathname.startsWith("/shop") || megaMenuOpen ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </Link>
          </div>

          {NAV_LINKS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={() => setMegaMenuOpen(false)}
                className={`group relative py-2 text-[12px] font-medium uppercase tracking-[0.16em] transition-colors whitespace-nowrap ${
                  active ? "text-[#DF500D]" : "text-[#181818] hover:text-[#DF500D]"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`absolute bottom-0 left-0 h-[1.5px] bg-[#DF500D] transition-all duration-200 ${
                    active ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right Zone */}
        <div className="flex items-center justify-self-end gap-1 sm:gap-3 lg:gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products"
            className="inline-flex h-9 items-center gap-1.5 px-2 text-[#181818] hover:text-[#DF500D] transition-colors"
          >
            <Search className="h-[17px] w-[17px]" strokeWidth={1.6} />
            <span className="hidden xl:inline text-[11px] font-medium uppercase tracking-[0.14em]">
              Search
            </span>
          </button>

          <Link
            href="/wishlist"
            aria-label={`Wishlist (${wishlist.length})`}
            className="relative hidden sm:inline-flex h-9 items-center justify-center px-2 text-[#181818] hover:text-[#DF500D] transition-colors"
          >
            <Heart className="h-[17px] w-[17px]" strokeWidth={1.6} />
            {wishlist.length > 0 && (
              <span className="ml-1 font-spec text-[10px] text-[#696969]">{wishlist.length}</span>
            )}
          </Link>

          {user ? (
            <Link
              href="/account"
              aria-label="Customer Account"
              className="inline-flex h-9 items-center gap-1.5 px-2 text-[#181818] hover:text-[#DF500D] transition-colors"
            >
              <User className="h-[17px] w-[17px]" strokeWidth={1.6} />
              <span className="hidden xl:inline text-[11px] font-medium uppercase tracking-[0.14em]">
                {user.name.split(" ")[0]}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              aria-label="Sign In"
              className="inline-flex h-9 items-center gap-1.5 px-2 text-[#181818] hover:text-[#DF500D] transition-colors"
            >
              <User className="h-[17px] w-[17px]" strokeWidth={1.6} />
              <span className="hidden xl:inline text-[11px] font-medium uppercase tracking-[0.14em]">
                Sign In
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="inline-flex h-9 items-center gap-2 bg-[#181818] px-3 sm:px-4 text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span className="hidden sm:inline text-[11px] font-medium uppercase tracking-[0.14em]">
              Bag
            </span>
            <span className="font-spec text-[11px] border-l border-[#F8F6F2]/25 pl-2">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Interactive Product Category Mega Menu */}
      <AnimatePresence>
        {megaMenuOpen && activeCategory && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:block border-t border-[#181818]/10 bg-[#FFFFFF] shadow-[0_24px_48px_-12px_rgba(24,24,24,0.12)]"
          >
            <div className="crafyor-container py-9 grid grid-cols-12 gap-8">
              <div className="col-span-4 border-r border-[#181818]/10 pr-8">
                <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#696969] mb-3.5">
                  Explore Categories
                </p>
                <ul className="space-y-1">
                  {categories.map((cat, idx) => {
                    const isFocused = idx === activeCategoryIdx;
                    return (
                      <li key={cat.slug}>
                        <Link
                          href={`/shop?category=${encodeURIComponent(cat.name)}`}
                          onMouseEnter={() => setActiveCategoryIdx(idx)}
                          onClick={() => setMegaMenuOpen(false)}
                          className={`group flex items-center justify-between py-1.5 px-2.5 -mx-2.5 text-[14px] transition-colors ${
                            isFocused
                              ? "bg-[#F8F6F2] text-[#DF500D] font-medium"
                              : "text-[#181818] hover:text-[#DF500D]"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span className="font-spec text-[10px] text-[#696969]">
                              0{idx + 1}
                            </span>
                            <span>{cat.name}</span>
                          </span>
                          <ArrowUpRight
                            className={`h-3.5 w-3.5 transition-opacity ${
                              isFocused ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                            }`}
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-6 pt-5 border-t border-[#181818]/10 flex items-center justify-between gap-4">
                  <Link
                    href="/shop"
                    onClick={() => setMegaMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] font-medium text-[#181818] hover:text-[#DF500D]"
                  >
                    <span>Shop All</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/build-your-setup"
                    onClick={() => setMegaMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] font-medium text-[#DF500D] hover:text-[#181818]"
                  >
                    <span>Build Your Setup</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="col-span-4 flex flex-col justify-between">
                <div>
                  <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#DF500D]">
                    {activeCategory.countLabel}
                  </p>
                  <h3 className="mt-1.5 font-editorial text-3xl text-[#181818]">
                    {activeCategory.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#696969] leading-relaxed">
                    {activeCategory.tagline}
                  </p>
                </div>
                <Link
                  href={`/shop?category=${encodeURIComponent(activeCategory.name)}`}
                  onClick={() => setMegaMenuOpen(false)}
                  className="mt-5 aspect-[16/10] w-full overflow-hidden bg-[#F8F6F2] block"
                >
                  <img
                    src={activeCategory.image}
                    alt={activeCategory.name}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </Link>
              </div>

              <div className="col-span-4 pl-2">
                <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#696969] mb-3.5">
                  Featured in {activeCategory.name}
                </p>
                <div className="space-y-3.5">
                  {categoryProducts.map((product) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      onClick={() => setMegaMenuOpen(false)}
                      className="group flex items-center gap-4 border border-[#181818]/10 bg-[#F8F6F2]/50 p-3 hover:border-[#DF500D] hover:bg-[#F8F6F2] transition-colors"
                    >
                      <div className="h-20 w-18 shrink-0 overflow-hidden bg-[#EFECE6]">
                        <img
                          src={product.variants[0]?.image}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-editorial text-xl text-[#181818] group-hover:text-[#DF500D] transition-colors">
                          {product.name}
                        </p>
                        <p className="text-xs text-[#696969] truncate">{product.subtitle}</p>
                        <p className="mt-1.5 font-spec text-xs text-[#181818]">
                          {formatINR(product.price)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden overflow-hidden border-t border-[#181818]/10 bg-[#FFFFFF]"
          >
            <div className="px-6 py-6 space-y-6">
              <div className="space-y-2.5">
                <Link href="/shop" className="block font-editorial text-3xl text-[#181818]">
                  Shop All
                </Link>
                <Link href="/collections" className="block font-editorial text-3xl text-[#181818]">
                  Collections
                </Link>
                <Link href="/build-your-setup" className="block font-editorial text-3xl text-[#DF500D]">
                  Build Your Setup
                </Link>
                <Link href="/about" className="block font-editorial text-3xl text-[#181818]">
                  Our Story
                </Link>
                <Link href="/journal" className="block font-editorial text-3xl text-[#181818]">
                  Journal
                </Link>
              </div>
              <div className="pt-4 border-t border-[#181818]/10 grid grid-cols-2 gap-2.5 text-xs uppercase tracking-[0.12em]">
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/shop?category=${encodeURIComponent(c.name)}`}
                    className="py-1.5 text-[#696969] hover:text-[#181818]"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
              <div className="pt-4 border-t border-[#181818]/10 flex items-center justify-between text-xs uppercase tracking-[0.14em]">
                <Link href="/wishlist">Wishlist ({wishlist.length})</Link>
                <Link href="/track-order">Track Order</Link>
                {user ? (
                  <Link href="/account">Account</Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal("login");
                    }}
                    className="uppercase tracking-[0.14em]"
                  >
                    Sign In
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
