import React from "react";

export default function ShippingReturnsPage() {
  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container max-w-3xl space-y-10">
        <div className="pb-8 border-b border-[#181818]/12">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            DISPATCH & CARE
          </p>
          <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
            Shipping & Returns
          </h1>
        </div>

        <section className="space-y-3">
          <h2 className="font-editorial text-3xl text-[#181818]">Pan-India Dispatch</h2>
          <p className="text-sm sm:text-base text-[#696969] leading-relaxed">
            Orders are inspected, packed in protective corrugated kraft sleeves, and dispatched from Rajkot within 1–2 business days. Delivery typically takes 2–4 days for metro cities and 4–6 days across other serviceable PIN codes.
          </p>
          <p className="font-spec text-xs text-[#181818]">
            COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹4,999 · FLAT ₹199 BELOW ₹4,999
          </p>
        </section>

        <section className="space-y-3 border-t border-[#181818]/12 pt-8">
          <h2 className="font-editorial text-3xl text-[#181818]">14-Day Studio Return Policy</h2>
          <p className="text-sm sm:text-base text-[#696969] leading-relaxed">
            If a size or finish does not suit your desk setup, unused items in original packaging may be returned or exchanged within 14 days of delivery. Reverse pickup is arranged across major Indian cities.
          </p>
        </section>

        <section className="space-y-3 border-t border-[#181818]/12 pt-8">
          <h2 className="font-editorial text-3xl text-[#181818]">1-Year Craft Warranty</h2>
          <p className="text-sm sm:text-base text-[#696969] leading-relaxed">
            Every Blueprint desk mat and Glide mouse pad carries a 1-year warranty against manufacturing defects in materials, edge sealing, or printing.
          </p>
        </section>
      </div>
    </div>
  );
}
