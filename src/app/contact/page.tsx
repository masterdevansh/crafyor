"use client";

import React, { useState } from "react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Product Specification Inquiry");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send inquiry.");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            CONTACT CRAFYOR
          </p>
          <h1 className="font-editorial text-5xl sm:text-6xl leading-[0.96] text-[#181818]">
            Speak directly with our Rajkot studio.
          </h1>
          <p className="text-sm sm:text-base text-[#696969] leading-relaxed">
            Whether you need custom studio outfitting for your team, dimension guidance for your desk, or order assistance, we reply within one business day.
          </p>

          <div className="border-t border-[#181818]/12 pt-6 space-y-4 text-sm">
            <div>
              <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                DESIGN STUDIO & DISPATCH
              </p>
              <p className="mt-1">150 Feet Ring Road, Rajkot 360005, Gujarat, India</p>
            </div>
            <div>
              <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                SUPPORT EMAIL
              </p>
              <p className="mt-1 font-spec">hello@crafyor.in</p>
            </div>
            <div>
              <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                STUDIO HOURS
              </p>
              <p className="mt-1">Monday – Saturday, 10:00 AM – 6:30 PM IST</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#181818]/12 p-8 sm:p-10">
          {sent ? (
            <div className="py-12 space-y-3">
              <p className="font-spec text-xs uppercase tracking-[0.16em] text-[#DF500D]">
                MESSAGE RECEIVED
              </p>
              <h2 className="font-editorial text-4xl text-[#181818]">
                Thank you for reaching out.
              </h2>
              <p className="text-sm text-[#696969]">
                Our studio team in Rajkot has logged your message and will respond shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="border border-[#DF500D] bg-[#DF500D]/8 px-4 py-3 text-xs text-[#DF500D]">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                    Your Name
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                >
                  <option>Product Specification Inquiry</option>
                  <option>Order Status / Shipping</option>
                  <option>Studio & Corporate Team Bulk Orders</option>
                  <option>Warranty & Care</option>
                </select>
              </div>
              <div>
                <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                  Message
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#181818] px-8 py-4 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] disabled:opacity-50 transition-colors"
              >
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
