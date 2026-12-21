"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, FileText, Package } from "lucide-react";
import { formatINR } from "@/data/catalog";

const TIMELINE_STEPS = [
  "Confirmed",
  "Preparing",
  "Dispatched from Rajkot",
  "Delivered",
] as const;

interface TrackedOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  email: string;
  shippingAddress: { line1: string; city: string; state: string; pincode: string };
  orderStatus: string;
  paymentStatus: string;
  trackingNumber: string | null;
  courierName: string | null;
  totalInr: number;
  items: Array<{
    productName: string;
    variantName: string;
    sizeLabel: string | null;
    quantity: number;
    unitPriceInr: number;
  }>;
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("id") || "");
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLookup = useCallback(async (ord: string, em: string) => {
    if (!ord.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const url = `/api/orders?orderNumber=${encodeURIComponent(ord.trim())}${
        em.trim() ? `&email=${encodeURIComponent(em.trim())}` : ""
      }`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const idParam = searchParams.get("id");
    const emailParam = searchParams.get("email") || "";
    if (idParam) {
      performLookup(idParam, emailParam);
    }
  }, [searchParams, performLookup]);

  const activeStageIndex = order
    ? TIMELINE_STEPS.indexOf(order.orderStatus as (typeof TIMELINE_STEPS)[number])
    : -1;

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container max-w-4xl">
        <div className="pb-10 border-b border-[#181818]/12">
          <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
            RAJKOT STUDIO DISPATCH
          </p>
          <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
            Order Tracking
          </h1>
          <p className="mt-3 text-sm text-[#696969]">
            Enter your CRAFYOR order reference and checkout email to verify status and download your GST invoice.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(orderNumber, email);
          }}
          className="mt-8 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            required
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order ID (e.g. CY-2026-12345)"
            className="sm:col-span-5 border border-[#181818]/25 bg-[#FFFFFF] px-4 py-3.5 font-spec text-sm uppercase focus:border-[#181818] focus:outline-none"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Checkout Email (if not signed in)"
            className="sm:col-span-4 border border-[#181818]/25 bg-[#FFFFFF] px-4 py-3.5 text-sm focus:border-[#181818] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-3 bg-[#181818] px-6 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
          >
            {loading ? "Checking..." : "Check Status"}
          </button>
        </form>

        {error && (
          <div className="mt-10 border border-[#181818]/12 bg-[#FFFFFF] p-8 text-center">
            <Package className="mx-auto h-7 w-7 text-[#696969]" />
            <p className="mt-3 font-editorial text-2xl">{error}</p>
          </div>
        )}

        {order && (
          <div className="mt-10 border border-[#181818]/15 bg-[#FFFFFF] p-7 sm:p-10 space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#181818]/12 pb-6">
              <div>
                <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#DF500D]">
                  {order.orderNumber}
                </p>
                <h2 className="mt-1 font-editorial text-3xl text-[#181818]">
                  Status: {order.orderStatus}
                </h2>
                <p className="mt-1 text-xs text-[#696969]">
                  Destination: {order.shippingAddress.line1}, {order.shippingAddress.city} —{" "}
                  {order.shippingAddress.pincode}
                </p>
                {order.trackingNumber && (
                  <p className="mt-1 font-spec text-xs text-[#181818]">
                    {order.courierName || "Courier"}: {order.trackingNumber}
                  </p>
                )}
              </div>
              <div className="text-right font-spec text-xs space-y-2">
                <p className="text-lg text-[#181818]">{formatINR(order.totalInr)}</p>
                <a
                  href={`/api/orders/${encodeURIComponent(order.orderNumber)}/invoice${
                    email ? `?email=${encodeURIComponent(email)}` : ""
                  }`}
                  className="inline-flex items-center gap-1.5 border border-[#181818] px-3 py-1.5 hover:bg-[#181818] hover:text-[#FFFFFF]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  GST Invoice PDF
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {TIMELINE_STEPS.map((step, idx) => {
                const completed = idx <= activeStageIndex;
                return (
                  <div
                    key={step}
                    className={`border p-4 ${
                      completed
                        ? "border-[#181818] bg-[#F8F6F2]"
                        : "border-[#181818]/12 opacity-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-spec text-[10px] text-[#696969]">0{idx + 1}</span>
                      {completed && <Check className="h-4 w-4 text-[#DF500D]" />}
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#181818]">{step}</p>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#181818]/12 pt-6 space-y-3">
              <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#696969]">
                Shipment Contents
              </p>
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>
                    {item.productName} — {item.variantName}
                    {item.sizeLabel ? ` (${item.sizeLabel})` : ""} × {item.quantity}
                  </span>
                  <span className="font-spec">{formatINR(item.unitPriceInr * item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6F2] p-16 font-spec text-xs">Loading tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
