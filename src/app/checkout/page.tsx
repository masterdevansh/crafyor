"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { CheckCircle2, CreditCard, FileText, Lock, Smartphone, Truck } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

const INDIAN_STATES = [
  "Gujarat",
  "Maharashtra",
  "Karnataka",
  "Delhi NCR",
  "Tamil Nadu",
  "Telangana",
  "Rajasthan",
  "West Bengal",
  "Kerala",
  "Uttar Pradesh",
];

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
}

export default function CheckoutPage() {
  const { cart, subtotal, discount, shipping, total, couponCode, user, refreshCart } = useStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Gujarat");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "COD">("COD");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    orderNumber: string;
    totalInr: number;
    paymentMethod: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName((v) => v || user.name);
    setEmail((v) => v || user.email);
    setPhone((v) => v || user.phone || "");
    fetch("/api/account/addresses")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.addresses?.length) {
          setSavedAddresses(d.addresses);
          const def = d.addresses[0];
          setFullName(def.fullName);
          setPhone(def.phone);
          setLine1(def.line1);
          setCity(def.city);
          setStateName(def.state);
          setPincode(def.pincode);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fullName,
          email,
          phone,
          shippingAddress: { line1, city, state: stateName, pincode },
          paymentMethod,
          couponCode,
          items: cart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            sizeId: i.sizeId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to initiate order.");
        return;
      }

      if (data.mode === "COD") {
        await refreshCart();
        setConfirmed({
          orderNumber: data.orderNumber,
          totalInr: data.totalInr,
          paymentMethod: "Cash on Delivery (COD)",
          email,
        });
        return;
      }

      // Razorpay Checkout flow (UPI & Cards)
      if (!window.Razorpay) {
        setError("Razorpay checkout script failed to load. Please refresh or choose COD.");
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: "CRAFYOR Studio",
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: { name: fullName, email, contact: phone },
        theme: { color: "#DF500D" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderNumber: data.orderNumber,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          const vData = await verifyRes.json();
          if (verifyRes.ok && vData.verified) {
            await refreshCart();
            setConfirmed({
              orderNumber: data.orderNumber,
              totalInr: data.totalInr,
              paymentMethod,
              email,
            });
          } else {
            setError(vData.error || "Payment verification failed.");
          }
        },
      });
      rzp.open();
    } catch {
      setError("Network error during checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="bg-[#F8F6F2] min-h-screen py-20">
        <div className="crafyor-container max-w-2xl">
          <div className="border border-[#181818]/15 bg-[#FFFFFF] p-8 sm:p-12 space-y-6">
            <div className="flex items-center gap-3 text-[#DF500D]">
              <CheckCircle2 className="h-7 w-7" />
              <span className="font-spec text-xs uppercase tracking-[0.18em]">Order Confirmed</span>
            </div>
            <h1 className="font-editorial text-5xl text-[#181818]">
              Thank you, {fullName}.
            </h1>
            <p className="text-sm text-[#696969] leading-relaxed">
              Your order has been logged at our Rajkot dispatch studio and a confirmation email has been sent to {confirmed.email}.
            </p>

            <div className="border-y border-[#181818]/12 py-5 space-y-2 font-spec text-xs">
              <div className="flex justify-between">
                <span className="text-[#696969]">ORDER REFERENCE</span>
                <span className="text-[#181818] font-medium">{confirmed.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#696969]">PAYMENT MODE</span>
                <span>{confirmed.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#696969]">TOTAL (INCL. GST)</span>
                <span>{formatINR(confirmed.totalInr)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={`/track-order?id=${encodeURIComponent(confirmed.orderNumber)}&email=${encodeURIComponent(confirmed.email)}`}
                className="bg-[#181818] px-6 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
              >
                Track Order →
              </Link>
              <a
                href={`/api/orders/${encodeURIComponent(confirmed.orderNumber)}/invoice?email=${encodeURIComponent(confirmed.email)}`}
                className="inline-flex items-center gap-2 border border-[#181818] px-6 py-3.5 text-xs uppercase tracking-[0.16em] hover:bg-[#181818] hover:text-[#F8F6F2] transition-colors"
              >
                <FileText className="h-4 w-4" />
                Download GST Invoice (PDF)
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="crafyor-container">
        <div className="pb-10 border-b border-[#181818]/12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              SECURE CHECKOUT · INR (₹)
            </p>
            <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
              Complete Your Order
            </h1>
          </div>
          <span className="inline-flex items-center gap-2 font-spec text-xs text-[#696969]">
            <Lock className="h-3.5 w-3.5" />
            SERVER-VERIFIED PRICING & RAZORPAY HMAC
          </span>
        </div>

        {error && (
          <div className="mt-6 border border-[#DF500D] bg-[#FFFFFF] px-5 py-4 text-xs text-[#DF500D]">
            {error}
          </div>
        )}

        {cart.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-editorial text-3xl">Your bag is empty.</p>
            <Link
              href="/shop"
              className="mt-5 inline-block bg-[#181818] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#F8F6F2]"
            >
              Return to Shop
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 space-y-10">
              {savedAddresses.length > 0 && (
                <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6 space-y-3">
                  <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                    Use Saved Address
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setFullName(addr.fullName);
                          setPhone(addr.phone);
                          setLine1(addr.line1);
                          setCity(addr.city);
                          setStateName(addr.state);
                          setPincode(addr.pincode);
                        }}
                        className="border border-[#181818]/20 px-3.5 py-2 text-xs hover:border-[#DF500D]"
                      >
                        {addr.label} — {addr.city} ({addr.pincode})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-7 space-y-5">
                <h2 className="font-editorial text-3xl text-[#181818]">1. Delivery Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                      Full Name
                    </label>
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                      Email Address
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                      Mobile Number (+91)
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                      PIN Code
                    </label>
                    <input
                      required
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 font-spec text-sm focus:border-[#181818] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                    Street Address / Studio / Apartment
                  </label>
                  <input
                    required
                    type="text"
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                      City
                    </label>
                    <input
                      required
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                      State
                    </label>
                    <select
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-7 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-3xl text-[#181818]">2. Payment Method</h2>
                  <span className="font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969]">
                    Razorpay + COD
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("UPI")}
                    className={`flex flex-col items-start gap-2 border p-4 text-left transition-colors ${
                      paymentMethod === "UPI" ? "border-[#DF500D] bg-[#F8F6F2]" : "border-[#181818]/15"
                    }`}
                  >
                    <Smartphone className="h-4 w-4 text-[#DF500D]" />
                    <div>
                      <p className="text-xs font-medium">UPI / QR</p>
                      <p className="text-[11px] text-[#696969]">GPay, PhonePe, BHIM</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CARD")}
                    className={`flex flex-col items-start gap-2 border p-4 text-left transition-colors ${
                      paymentMethod === "CARD" ? "border-[#DF500D] bg-[#F8F6F2]" : "border-[#181818]/15"
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-[#181818]" />
                    <div>
                      <p className="text-xs font-medium">Cards</p>
                      <p className="text-[11px] text-[#696969]">Visa, Mastercard, RuPay</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`flex flex-col items-start gap-2 border p-4 text-left transition-colors ${
                      paymentMethod === "COD" ? "border-[#DF500D] bg-[#F8F6F2]" : "border-[#181818]/15"
                    }`}
                  >
                    <Truck className="h-4 w-4 text-[#181818]" />
                    <div>
                      <p className="text-xs font-medium">Cash on Delivery</p>
                      <p className="text-[11px] text-[#696969]">Pay via UPI/cash at door</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#181818]/12 p-7 space-y-6 lg:sticky lg:top-28">
              <h2 className="font-editorial text-3xl text-[#181818]">Bag Summary</h2>
              <div className="space-y-4 divide-y divide-[#181818]/10">
                {cart.map((item) => (
                  <div key={item.id} className="pt-4 first:pt-0 flex items-center gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-12 object-cover bg-[#EFECE6]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-editorial text-xl text-[#181818]">{item.name}</p>
                      <p className="text-xs text-[#696969]">
                        {item.variantName} {item.sizeLabel ? `· ${item.sizeLabel}` : ""} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-spec text-xs">
                      {formatINR(item.unitPriceInr * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#181818]/12 pt-4 text-sm">
                <div className="flex justify-between text-[#696969]">
                  <span>Subtotal</span>
                  <span className="font-spec text-[#181818]">{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#DF500D]">
                    <span>Coupon Savings</span>
                    <span className="font-spec">−{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#696969]">
                  <span>Insured Courier</span>
                  <span className="font-spec text-[#181818]">
                    {shipping === 0 ? "Complimentary" : formatINR(shipping)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#181818]/12 pt-3 text-base font-medium">
                  <span>Payable Total</span>
                  <span className="font-spec text-xl">{formatINR(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#DF500D] py-4 text-xs uppercase tracking-[0.18em] font-medium text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? "Processing..."
                  : paymentMethod === "COD"
                  ? `Confirm COD Order · ${formatINR(total)}`
                  : `Pay with Razorpay · ${formatINR(total)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
