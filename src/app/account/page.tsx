"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, LogOut, Trash2 } from "lucide-react";
import { formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

interface AddressRow {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

interface AccountOrder {
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  totalInr: number;
  shippingAddress: { city: string };
  items: Array<{ productName: string; quantity: number }>;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, wishlist, logout, refreshAuth } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [newAddr, setNewAddr] = useState({
    label: "Studio",
    fullName: "",
    phone: "",
    line1: "",
    city: "",
    state: "Gujarat",
    pincode: "",
  });

  const loadAccountData = useCallback(async () => {
    const [addrRes, ordRes] = await Promise.all([
      fetch("/api/account/addresses"),
      fetch("/api/orders"),
    ]);
    if (addrRes.ok) setAddresses((await addrRes.json()).addresses || []);
    if (ordRes.ok) setOrders((await ordRes.json()).orders || []);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/account");
      return;
    }
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
      setNewAddr((prev) => ({ ...prev, fullName: user.name, phone: user.phone || "" }));
      loadAccountData();
    }
  }, [user, authLoading, router, loadAccountData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone }),
    });
    if (res.ok) {
      await refreshAuth();
      setSavedNotice("Profile updated.");
      setTimeout(() => setSavedNotice(null), 2500);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newAddr, isDefault: addresses.length === 0 }),
    });
    if (res.ok) {
      setNewAddr({
        label: "Studio",
        fullName: user?.name || "",
        phone: user?.phone || "",
        line1: "",
        city: "",
        state: "Gujarat",
        pincode: "",
      });
      loadAccountData();
    }
  };

  if (authLoading || !user) {
    return (
      <div className="bg-[#F8F6F2] min-h-screen flex items-center justify-center font-spec text-xs uppercase tracking-[0.16em]">
        Loading Account...
      </div>
    );
  }

  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container">
        <div className="pb-10 border-b border-[#181818]/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              STUDIO MEMBER
            </p>
            <h1 className="mt-3 font-editorial text-5xl sm:text-6xl text-[#181818]">
              {user.name}
            </h1>
            <p className="mt-1 font-spec text-xs text-[#696969]">{user.email}</p>
          </div>
          <div className="flex items-center gap-5 font-spec text-xs uppercase tracking-[0.14em]">
            <Link href="/wishlist" className="underline hover:text-[#DF500D]">
              Wishlist ({wishlist.length})
            </Link>
            <Link href="/track-order" className="underline hover:text-[#DF500D]">
              Track Order
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="inline-flex items-center gap-1.5 border border-[#181818] px-3.5 py-2 hover:bg-[#181818] hover:text-[#F8F6F2]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-[#FFFFFF] border border-[#181818]/12 p-7 space-y-5">
              <h2 className="font-editorial text-3xl text-[#181818]">Profile</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                    Name
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-[#181818] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
                >
                  Save Profile
                </button>
                {savedNotice && <p className="font-spec text-xs text-[#DF500D]">{savedNotice}</p>}
              </form>
            </div>

            <div className="bg-[#FFFFFF] border border-[#181818]/12 p-7 space-y-5">
              <h2 className="font-editorial text-3xl text-[#181818]">Saved Addresses</h2>
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className="border border-[#181818]/12 p-4 flex items-start justify-between text-xs"
                >
                  <div>
                    <p className="font-spec text-[#DF500D] uppercase">{a.label}</p>
                    <p className="mt-1 font-medium">{a.fullName}</p>
                    <p className="text-[#696969]">
                      {a.line1}, {a.city}, {a.state} — {a.pincode}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete address"
                    onClick={async () => {
                      await fetch(`/api/account/addresses?id=${encodeURIComponent(a.id)}`, {
                        method: "DELETE",
                      });
                      loadAccountData();
                    }}
                    className="text-[#696969] hover:text-[#DF500D]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              <form onSubmit={handleAddAddress} className="space-y-3 pt-2 border-t border-[#181818]/10">
                <p className="font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969]">
                  Add New Address
                </p>
                <input
                  required
                  placeholder="Label (Home / Studio)"
                  value={newAddr.label}
                  onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Street address"
                  value={newAddr.line1}
                  onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    className="border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="State"
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                    className="border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2 text-xs"
                  />
                  <input
                    required
                    maxLength={6}
                    placeholder="PIN"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                    className="border border-[#181818]/20 bg-[#F8F6F2] px-3 py-2 font-spec text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="border border-[#181818] px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-[#181818] hover:text-[#F8F6F2]"
                >
                  Save Address
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-editorial text-3xl text-[#181818]">Order History</h2>
            {orders.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-10 text-center space-y-3">
                <p className="font-editorial text-2xl">No orders yet.</p>
                <Link
                  href="/shop"
                  className="inline-block bg-[#181818] px-6 py-3 text-xs uppercase tracking-[0.14em] text-[#F8F6F2]"
                >
                  Shop Launch Essentials
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.orderNumber}
                    className="bg-[#FFFFFF] border border-[#181818]/12 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-spec text-xs text-[#DF500D]">{order.orderNumber}</p>
                      <p className="mt-1 font-editorial text-2xl text-[#181818]">
                        {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                      </p>
                      <p className="mt-1 text-xs text-[#696969]">
                        {order.orderStatus} · {order.paymentMethod} ({order.paymentStatus}) ·{" "}
                        {order.shippingAddress.city}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <span className="font-spec text-base">{formatINR(order.totalInr)}</span>
                      <div className="flex items-center gap-3">
                        <a
                          href={`/api/orders/${encodeURIComponent(order.orderNumber)}/invoice`}
                          className="inline-flex items-center gap-1 font-spec text-[11px] underline hover:text-[#DF500D]"
                        >
                          <FileText className="h-3 w-3" />
                          Invoice
                        </a>
                        <Link
                          href={`/track-order?id=${encodeURIComponent(order.orderNumber)}`}
                          className="text-xs uppercase tracking-[0.14em] underline hover:text-[#DF500D]"
                        >
                          Track →
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
