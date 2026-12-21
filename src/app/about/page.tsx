import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="bg-[#F8F6F2] text-[#181818]">
      {/* Hero */}
      <section className="py-20 md:py-28 border-b border-[#181818]/12">
        <div className="crafyor-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-8">
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              OUR STORY · RAJKOT, GUJARAT
            </p>
            <h1 className="mt-4 font-editorial text-5xl sm:text-7xl lg:text-8xl leading-[0.94] text-[#181818]">
              Designed in Rajkot. Made for Creators.
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="text-base text-[#696969] leading-relaxed">
              CRAFYOR is an Indian workspace accessories brand founded by an industrial designer who wanted everyday desks to feel calm, tactile, and thoughtfully built.
            </p>
          </div>
        </div>
      </section>

      {/* Studio Photography & Narrative */}
      <section className="py-20 md:py-28">
        <div className="crafyor-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE6]">
              <img
                src="/images/editorial/our-story-rajkot.jpg"
                alt="CRAFYOR design materials and precision finishing"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#181818]">
              Why Rajkot?
            </h2>
            <p className="text-base text-[#696969] leading-relaxed">
              Rajkot has quietly powered India’s precision engineering ecosystem for generations. Working directly with local material specialists and surface printers, CRAFYOR prototypes and refines every product alongside the makers who build them.
            </p>
            <p className="text-base text-[#696969] leading-relaxed">
              For our launch, we focused purely on the two surfaces every creator touches for hours each day: the CRAFYOR Blueprint Writable Desk Mat with white perimeter ruler markings and a blank centre, and the CRAFYOR Glide Mouse Pad crafted with carbon micro-weave and natural cork grip.
            </p>
          </div>
        </div>
      </section>

      {/* Design Philosophy Pillars */}
      <section className="py-20 md:py-28 bg-[#181818] text-[#F8F6F2]">
        <div className="crafyor-container">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            DESIGN PHILOSOPHY
          </p>
          <h2 className="mt-3 font-editorial text-5xl sm:text-6xl">
            Every Detail Has a Purpose.
          </h2>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#F8F6F2]/15 pt-12">
            <div>
              <p className="font-spec text-xs text-[#DF500D]">01 / BLANK CENTRE</p>
              <h3 className="mt-3 font-editorial text-3xl">Visual Quiet</h3>
              <p className="mt-3 text-sm text-[#F8F6F2]/75 leading-relaxed">
                Your mind already holds enough complexity. We keep ruler markings on the outer edges so your keyboard, mouse, and notes meet a calm, unobstructed centre.
              </p>
            </div>
            <div>
              <p className="font-spec text-xs text-[#DF500D]">02 / SURFACE GRIP</p>
              <h3 className="mt-3 font-editorial text-3xl">Grounded Presence</h3>
              <p className="mt-3 text-sm text-[#F8F6F2]/75 leading-relaxed">
                High-density natural rubber and cork-silicone bases lay flat out of the box and stay anchored through rapid mouse movement.
              </p>
            </div>
            <div>
              <p className="font-spec text-xs text-[#DF500D]">03 / WRITABLE CRAFT</p>
              <h3 className="mt-3 font-editorial text-3xl">Made to Evolve</h3>
              <p className="mt-3 text-sm text-[#F8F6F2]/75 leading-relaxed">
                Dry-erase writable matte surfaces and anti-fray micro-sealed perimeters keep your desk functional through years of projects.
              </p>
            </div>
          </div>

          <div className="mt-14">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#DF500D] px-7 py-4 text-xs uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#F8F6F2] hover:text-[#181818] transition-colors"
            >
              <span>Explore the Collection</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
