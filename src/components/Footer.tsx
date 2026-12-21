"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const { categories } = useStore();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Unable to subscribe.");
        return;
      }
      setSubscribed(true);
      setEmail("");
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#DF500D] text-[#181818] pt-16 md:pt-24 pb-8">
      <div className="crafyor-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-[#181818]/20">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-4">
                <BrandLogo size="sm" tone="dark-bg" href="" />
                <span className="font-spec text-xs uppercase tracking-[0.18em] text-[#F8F6F2]">
                  Craft Your Space
                </span>
              </div>
              <h2 className="mt-6 font-editorial text-4xl md:text-5xl leading-[1.05] text-[#F8F6F2]">
                Notes from the Rajkot studio.
              </h2>
              <p className="mt-3 text-sm md:text-base text-[#181818]/90 max-w-md leading-relaxed">
                Receive dispatch notes on limited hardware runs, Blueprint mat editions, and workspace essays.
              </p>
            </div>

            <form onSubmit={handleSubscribe} className="mt-8 max-w-md">
              {subscribed ? (
                <div className="border border-[#F8F6F2]/50 bg-[#181818] px-5 py-4 text-sm text-[#F8F6F2]">
                  You are on the list. Thank you for joining the CRAFYOR studio journal.
                </div>
              ) : (
                <>
                  <div className="flex border-b border-[#181818] pb-2">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      aria-label="Email address for newsletter"
                      className="w-full bg-transparent text-sm text-[#F8F6F2] placeholder:text-[#181818]/70 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="shrink-0 inline-flex items-center gap-1.5 bg-[#181818] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#F8F6F2] hover:bg-[#F8F6F2] hover:text-[#181818] transition-colors"
                    >
                      {submitting ? "..." : "Subscribe"}
                    </button>
                  </div>
                  {error && <p className="mt-2 text-xs text-[#F8F6F2]">{error}</p>}
                </>
              )}
            </form>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 lg:pl-12">
            <div>
              <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#F8F6F2]/85 mb-4">
                Categories
              </p>
              <ul className="space-y-2.5 text-sm">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/shop?category=${encodeURIComponent(c.name)}`}
                      className="text-[#181818] hover:text-[#F8F6F2] transition-colors"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#F8F6F2]/85 mb-4">
                Support
              </p>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/track-order" className="hover:text-[#F8F6F2] transition-colors">
                    Order Tracking
                  </Link>
                </li>
                <li>
                  <Link href="/shipping-returns" className="hover:text-[#F8F6F2] transition-colors">
                    Shipping & Returns
                  </Link>
                </li>
                <li>
                  <Link href="/faqs" className="hover:text-[#F8F6F2] transition-colors">
                    FAQs
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-[#F8F6F2] transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="hover:text-[#F8F6F2] transition-colors">
                    Customer Account
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-[#F8F6F2]/85 mb-4">
                Studio & Legal
              </p>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/about" className="hover:text-[#F8F6F2] transition-colors">
                    About CRAFYOR
                  </Link>
                </li>
                <li>
                  <Link href="/journal" className="hover:text-[#F8F6F2] transition-colors">
                    Journal
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="hover:text-[#F8F6F2] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[#F8F6F2] transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>

              <div className="mt-6 pt-4 border-t border-[#181818]/15 space-y-2 text-sm">
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between hover:text-[#F8F6F2] transition-colors"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://pinterest.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between hover:text-[#F8F6F2] transition-colors"
                >
                  <span>Pinterest</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between hover:text-[#F8F6F2] transition-colors"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-10 pb-8 overflow-hidden">
          <img
            src="/images/crafyor-wordmark-ivory.svg"
            alt="CRAFYOR"
            className="w-full max-w-[1320px] mx-auto h-auto block select-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#181818]/20 pt-6 font-spec text-[11px] uppercase tracking-[0.14em] text-[#181818]">
          <span>© 2026 CRAFYOR STUDIO — RAJKOT, INDIA</span>
          <span>DESIGNED FOR CREATORS</span>
        </div>
      </div>
    </footer>
  );
}
