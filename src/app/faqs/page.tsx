"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "What markers work best on the CRAFYOR Blueprint Writable Desk Mat?",
    a: "Every Blueprint mat includes a fine-tip liquid chalk marker and microfibre cloth. Standard dry-erase whiteboard markers and water-soluble chalk pens wipe clean without ghosting.",
  },
  {
    q: "Does the Blueprint desk mat support optical and laser mice cleanly?",
    a: "Yes. The matte polymer coating is micro-textured to provide accurate sensor tracking while remaining smooth enough for daily sketching and note-taking.",
  },
  {
    q: "Where are CRAFYOR products designed and dispatched from?",
    a: "All CRAFYOR products are designed in Rajkot, Gujarat, India. Orders ship directly from our Rajkot dispatch studio via insured express couriers across India.",
  },
  {
    q: "Which payment options are supported at checkout?",
    a: "We support UPI (Google Pay, PhonePe, BHIM), Visa/Mastercard/RuPay credit & debit cards via Razorpay, as well as Cash on Delivery (COD) for eligible pin codes.",
  },
  {
    q: "Can I get a GST tax invoice for studio or business purchases?",
    a: "Yes. All listed INR (₹) prices include applicable GST, and you can request a GST-compliant invoice by replying to your order confirmation with your GSTIN.",
  },
];

export default function FaqsPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container max-w-3xl">
        <div className="pb-12 border-b border-[#181818]/12">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            FREQUENTLY ASKED QUESTIONS
          </p>
          <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
            Clarity on craft & care.
          </h1>
        </div>

        <div className="divide-y divide-[#181818]/12 border-b border-[#181818]/12">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="py-6">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="font-editorial text-2xl sm:text-3xl text-[#181818]">
                    {item.q}
                  </span>
                  {isOpen ? (
                    <Minus className="h-4 w-4 shrink-0 text-[#DF500D]" />
                  ) : (
                    <Plus className="h-4 w-4 shrink-0 text-[#181818]" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-4 text-sm sm:text-base text-[#696969] leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
