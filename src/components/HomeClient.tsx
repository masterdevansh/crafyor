"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { CategoryItem, Product } from "@/data/catalog";
import { Reveal } from "@/components/Reveal";
import { ProductCard } from "@/components/ProductCard";
import { BlueprintShowcase } from "@/components/BlueprintShowcase";
import { InteractiveSetupScene } from "@/components/InteractiveSetupScene";
import { SetupInspirationSection } from "@/components/SetupInspirationSection";

interface SiteSettingsData {
  announcementText: string;
  bannerActive: boolean;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  philosophyHeading: string;
  philosophyBody: string;
  storyHeading: string;
  storyBody: string;
}

export function HomeClient({
  categories,
  products,
  settings,
}: {
  categories: CategoryItem[];
  products: Product[];
  settings: SiteSettingsData;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);

  const featuredProducts = products.filter((p) => p.featured);
  const blueprintProduct = products.find((p) => p.slug === "crafyor-blueprint") ?? null;

  const scrollCarousel = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: dir === "left" ? -380 : 380,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="bg-[#F8F6F2] text-[#181818]">
      {settings.bannerActive && settings.announcementText && (
        <div className="bg-[#181818] text-[#F8F6F2] text-center py-2.5 px-4 font-spec text-[11px] uppercase tracking-[0.16em]">
          {settings.announcementText}
        </div>
      )}

      {/* HERO SECTION */}
      <section
        ref={heroRef}
        className="relative min-h-[88vh] lg:min-h-[92vh] w-full overflow-hidden flex items-end"
      >
        <motion.div
          style={prefersReduced ? undefined : { y: heroImageY }}
          className="absolute inset-0 -top-8 bottom-0"
        >
          <img
            src={settings.heroImage}
            alt="Sunlit modern oak desk featuring CRAFYOR Blueprint writable desk mat"
            fetchPriority="high"
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#181818]/78 via-[#181818]/22 to-transparent"
          />
        </motion.div>

        <motion.div
          style={prefersReduced ? undefined : { y: heroTextY }}
          className="relative z-10 crafyor-container pb-14 sm:pb-20 pt-32"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <p className="font-spec text-[11px] uppercase tracking-[0.22em] text-[#F8F6F2]/85 mb-4">
                {settings.heroEyebrow}
              </p>
              <h1 className="font-editorial text-[58px] sm:text-[84px] lg:text-[112px] leading-[0.9] text-[#F8F6F2] tracking-[-0.03em]">
                {settings.heroTitle}
              </h1>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <p className="text-base sm:text-lg text-[#F8F6F2]/90 leading-relaxed font-normal">
                {settings.heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2.5 bg-[#DF500D] px-7 py-4 text-xs font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#F8F6F2] hover:text-[#181818] transition-colors"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 border-b border-[#F8F6F2]/80 pb-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F8F6F2] hover:text-[#DF500D] hover:border-[#DF500D] transition-colors"
                >
                  <span>Discover Our Story</span>
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SHOP BY CATEGORY */}
      <section className="py-24 md:py-32 bg-[#F8F6F2]">
        <div className="crafyor-container">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-14 border-b border-[#181818]/12">
              <div className="lg:col-span-7">
                <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
                  01 / SHOP BY CATEGORY
                </p>
                <h2 className="mt-3 font-editorial text-4xl sm:text-5xl lg:text-6xl leading-[1.02] text-[#181818]">
                  Architectural tools for every surface.
                </h2>
              </div>
              <div className="lg:col-span-5 flex items-end justify-between gap-4">
                <p className="text-sm sm:text-base text-[#696969] leading-relaxed">
                  Two foundational surfaces engineered from low-glare writable polymers, natural cork, and carbon micro-weave.
                </p>
                <Link
                  href="/shop"
                  className="shrink-0 text-xs uppercase tracking-[0.16em] border-b border-[#181818] pb-1 hover:text-[#DF500D] hover:border-[#DF500D]"
                >
                  Shop Both →
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-6">
            {categories.map((cat, idx) => {
              const colSpan =
                idx === 0
                  ? "md:col-span-7 aspect-[16/10]"
                  : "md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[420px]";

              return (
                <Reveal key={cat.slug} delay={idx * 0.04} className={colSpan}>
                  <Link
                    href={`/shop?category=${encodeURIComponent(cat.name)}`}
                    className="group relative block h-full w-full overflow-hidden bg-[#EFECE6]"
                  >
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#181818]/75 via-[#181818]/10 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4 text-[#F8F6F2]">
                      <div>
                        <p className="font-spec text-[10px] uppercase tracking-[0.18em] text-[#F8F6F2]/75">
                          {cat.countLabel}
                        </p>
                        <h3 className="mt-1 font-editorial text-3xl sm:text-4xl leading-none">
                          {cat.name}
                        </h3>
                        <p className="mt-1.5 text-xs text-[#F8F6F2]/80 hidden sm:block">
                          {cat.tagline}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#F8F6F2]/40 text-[#F8F6F2] group-hover:bg-[#DF500D] group-hover:border-[#DF500D] transition-colors">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SIGNATURE PRODUCT */}
      <BlueprintShowcase initialProduct={blueprintProduct} />

      {/* FEATURED PRODUCTS */}
      <section className="py-24 md:py-32 bg-[#F8F6F2]">
        <div className="crafyor-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-12">
            <div>
              <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
                03 / FEATURED COLLECTION
              </p>
              <h2 className="mt-3 font-editorial text-4xl sm:text-5xl lg:text-6xl leading-[1.02] text-[#181818]">
                Essentials in daily rotation.
              </h2>
            </div>

            {featuredProducts.length > 2 ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollCarousel("left")}
                  aria-label="Scroll products left"
                  className="flex h-11 w-11 items-center justify-center border border-[#181818]/25 text-[#181818] hover:border-[#181818] hover:bg-[#181818] hover:text-[#F8F6F2] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel("right")}
                  aria-label="Scroll products right"
                  className="flex h-11 w-11 items-center justify-center border border-[#181818]/25 text-[#181818] hover:border-[#181818] hover:bg-[#181818] hover:text-[#F8F6F2] transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.16em] text-[#181818] border-b border-[#181818] pb-1 hover:text-[#DF500D] hover:border-[#DF500D] transition-colors self-start"
              >
                Shop Launch Collection →
              </Link>
            )}
          </div>

          <div
            ref={carouselRef}
            className={
              featuredProducts.length > 2
                ? "flex gap-7 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4"
                : "grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 pb-4"
            }
          >
            {featuredProducts.map((product) => (
              <div
                key={product.id}
                className={
                  featuredProducts.length > 2
                    ? "w-[80vw] sm:w-[310px] lg:w-[340px] shrink-0 snap-start"
                    : "w-full"
                }
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BUILD YOUR SETUP */}
      <InteractiveSetupScene initialProducts={products} />

      {/* DESIGN PHILOSOPHY */}
      <section className="py-24 md:py-36 bg-[#F8F6F2] border-t border-[#181818]/10">
        <div className="crafyor-container grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <Reveal>
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE6]">
                <img
                  src="/images/editorial/philosophy-material.jpg"
                  alt="Macro detail of CRAFYOR charcoal textile weave and burnt-orange edge stitch"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-6 space-y-8">
            <Reveal delay={0.1}>
              <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
                05 / DESIGN PHILOSOPHY
              </p>
              <h2 className="mt-4 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.96] text-[#181818]">
                {settings.philosophyHeading}
              </h2>
              <p className="mt-6 text-base sm:text-lg text-[#696969] leading-relaxed max-w-xl">
                {settings.philosophyBody}
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-[#181818]/12">
                <div>
                  <p className="font-spec text-xs uppercase tracking-[0.14em] text-[#181818]">
                    01 · Honest Materials
                  </p>
                  <p className="mt-2 text-sm text-[#696969] leading-relaxed">
                    Low-glare matte writable polymers, natural rubber cores, carbon micro-weave textiles, and high-friction cork bases.
                  </p>
                </div>
                <div>
                  <p className="font-spec text-xs uppercase tracking-[0.14em] text-[#181818]">
                    02 · Blank-Centre Clarity
                  </p>
                  <p className="mt-2 text-sm text-[#696969] leading-relaxed">
                    Perimeter ruler ticks provide quick reference without cluttering the visual plane beneath your keyboard and hands.
                  </p>
                </div>
                <div>
                  <p className="font-spec text-xs uppercase tracking-[0.14em] text-[#181818]">
                    03 · Precision Tracking
                  </p>
                  <p className="mt-2 text-sm text-[#696969] leading-relaxed">
                    Calibrated surface friction tuned for both modern optical/laser mouse sensors and fluid stylus or chalk sketching.
                  </p>
                </div>
                <div>
                  <p className="font-spec text-xs uppercase tracking-[0.14em] text-[#181818]">
                    04 · Built for Everyday Use
                  </p>
                  <p className="mt-2 text-sm text-[#696969] leading-relaxed">
                    Dry-wipe writable coatings and anti-fray micro-sealed edges built to endure daily studio sessions.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* WORKSPACE INSPIRATION */}
      <SetupInspirationSection initialProducts={products} />

      {/* OUR STORY */}
      <section className="py-24 md:py-36 bg-[#FFFFFF] border-t border-[#181818]/10">
        <div className="crafyor-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 space-y-6">
            <Reveal>
              <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
                07 / OUR STORY
              </p>
              <h2 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.98] text-[#181818]">
                {settings.storyHeading}
              </h2>
              <p className="mt-6 text-base sm:text-lg text-[#696969] leading-relaxed max-w-xl">
                {settings.storyBody}
              </p>
              <div className="pt-4 flex flex-wrap items-center gap-6">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 bg-[#181818] px-7 py-4 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
                >
                  Read Our Full Story
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/journal"
                  className="text-xs uppercase tracking-[0.16em] border-b border-[#181818] pb-1 hover:text-[#DF500D] hover:border-[#DF500D]"
                >
                  Explore Studio Journal →
                </Link>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <Reveal delay={0.1}>
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F8F6F2]">
                <img
                  src="/images/editorial/our-story-rajkot.jpg"
                  alt="CRAFYOR design prototyping materials in Rajkot studio"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
