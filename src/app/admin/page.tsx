"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";

type Tab = "overview" | "products" | "orders" | "customers" | "coupons" | "cms" | "security";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "editor";
  twoFactorEnabled: boolean;
}

interface DashboardPayload {
  metrics: {
    totalRevenueInr: number;
    totalOrders: number;
    pendingDispatch: number;
    totalCustomers: number;
    totalInventoryUnits: number;
    lowStockCount: number;
  };
  lowStockAlerts: Array<{
    variantId: string;
    sku: string;
    productName: string;
    variantName: string;
    stock: number;
    threshold: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    totalInr: number;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
  }>;
}

interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  collection: string;
  price: number;
  compareAtPrice?: number | null;
  published: boolean;
  featured: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    hex: string;
    image: string;
    stock: number;
    lowStockThreshold: number;
  }>;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  totalInr: number;
  trackingNumber: string | null;
  courierName: string | null;
  refundAmountInr: number;
  refundReason: string | null;
  createdAt: string;
  items: Array<{ productName: string; variantName: string; quantity: number }>;
}

interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  ordersCount: number;
  lifetimeSpendInr: number;
}

interface CouponRow {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrderInr: number;
  label: string;
  usedCount: number;
  isActive: boolean;
}

interface CmsState {
  settings: {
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
    seoTitle: string;
    seoDescription: string;
  };
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    tagline: string;
    seoTitle: string | null;
    seoDescription: string | null;
  }>;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [authUser, setAuthUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [productsList, setProductsList] = useState<AdminProduct[]>([]);
  const [ordersList, setOrdersList] = useState<AdminOrder[]>([]);
  const [customersList, setCustomersList] = useState<AdminCustomerRow[]>([]);
  const [couponsList, setCouponsList] = useState<CouponRow[]>([]);
  const [cms, setCms] = useState<CmsState | null>(null);
  const [auditLogsList, setAuditLogsList] = useState<DashboardPayload["recentAuditLogs"]>([]);

  // New Product Modal/Form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    slug: "",
    name: "",
    subtitle: "",
    categoryId: "",
    collection: "Craft Essentials",
    basePriceInr: 2490,
    shortDescription: "",
    description: "",
    sku: "",
    variantName: "Carbon Black",
    hex: "#181818",
    image: "/images/products/glide-main.jpg",
    stock: 15,
  });

  // New Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    type: "percent" as "percent" | "flat",
    value: 10,
    minOrderInr: 0,
    label: "",
  });

  // 2FA Setup State
  const [totpSetup, setTotpSetup] = useState<{
    qrDataUrl: string;
    manualSecret: string;
    pendingToken: string;
    enabled: boolean;
  } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/auth/me");
      const me = await meRes.json();
      if (!me.user || me.user.role === "customer" || (me.user.twoFactorEnabled && !me.twoFactorVerified)) {
        router.replace("/admin/login");
        return;
      }
      setAuthUser(me.user);

      const dashRes = await fetch("/api/admin/dashboard");
      if (dashRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setDashboard(await dashRes.json());

      const [prodRes, cmsRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/cms"),
      ]);
      if (prodRes.ok) {
        const pd = await prodRes.json();
        setProductsList(pd.products || []);
      }
      if (cmsRes.ok) {
        const cd = await cmsRes.json();
        setCms(cd);
        if (cd.categories?.[0]?.id) {
          setNewProd((prev) => ({ ...prev, categoryId: prev.categoryId || cd.categories[0].id }));
        }
      }

      if (me.user.role === "admin" || me.user.role === "manager") {
        const [ordRes, custRes, coupRes] = await Promise.all([
          fetch("/api/admin/orders"),
          fetch("/api/admin/customers"),
          fetch("/api/admin/coupons"),
        ]);
        if (ordRes.ok) setOrdersList((await ordRes.json()).orders || []);
        if (custRes.ok) setCustomersList((await custRes.json()).users || []);
        if (coupRes.ok) setCouponsList((await coupRes.json()).coupons || []);
      }

      if (me.user.role === "admin") {
        const logRes = await fetch("/api/admin/audit-logs");
        if (logRes.ok) setAuditLogsList((await logRes.json()).logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const handleSaveProduct = async (p: AdminProduct) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        basePriceInr: Number(p.price),
        compareAtPriceInr: p.compareAtPrice ? Number(p.compareAtPrice) : null,
        published: p.published,
        featured: p.featured,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        variants: p.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          stock: Number(v.stock),
          lowStockThreshold: Number(v.lowStockThreshold),
          image: v.image,
        })),
      }),
    });
    if (res.ok) {
      flash(`Saved ${p.name}.`);
      loadAll();
    } else {
      flash((await res.json()).error || "Failed to save product.");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: newProd.slug,
        name: newProd.name,
        subtitle: newProd.subtitle,
        categoryId: newProd.categoryId,
        collection: newProd.collection,
        basePriceInr: Number(newProd.basePriceInr),
        shortDescription: newProd.shortDescription,
        description: newProd.description,
        featured: true,
        published: true,
        variants: [
          {
            sku: newProd.sku,
            name: newProd.variantName,
            hex: newProd.hex,
            image: newProd.image,
            hoverImage: newProd.image,
            stock: Number(newProd.stock),
          },
        ],
      }),
    });
    const d = await res.json();
    if (res.ok) {
      flash("Product created.");
      setShowNewProduct(false);
      loadAll();
    } else {
      flash(d.error || "Unable to create product.");
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" permanently?`)) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash(`Deleted ${name}.`);
      loadAll();
    }
  };

  const handleUpdateOrder = async (o: AdminOrder) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: o.id,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        courierName: o.courierName,
        trackingNumber: o.trackingNumber,
        refundAmountInr: Number(o.refundAmountInr || 0),
        refundReason: o.refundReason,
      }),
    });
    if (res.ok) {
      flash(`Updated ${o.orderNumber} & notified customer.`);
      loadAll();
    } else {
      flash((await res.json()).error || "Failed to update order.");
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newCoupon,
        value: Number(newCoupon.value),
        minOrderInr: Number(newCoupon.minOrderInr),
      }),
    });
    if (res.ok) {
      flash("Coupon created.");
      setNewCoupon({ code: "", type: "percent", value: 10, minOrderInr: 0, label: "" });
      loadAll();
    } else {
      flash((await res.json()).error || "Failed to create coupon.");
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cms) return;
    const res = await fetch("/api/admin/cms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: cms.settings }),
    });
    if (res.ok) flash("Homepage CMS & SEO saved.");
    else flash((await res.json()).error || "Failed to save CMS.");
  };

  const startTotpSetup = async () => {
    const res = await fetch("/api/admin/2fa/setup");
    if (res.ok) setTotpSetup(await res.json());
  };

  const confirmTotpSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpSetup) return;
    const res = await fetch("/api/admin/2fa/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pendingToken: totpSetup.pendingToken,
        code: totpVerifyCode,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setBackupCodes(d.backupCodes);
      setTotpSetup(null);
      setTotpVerifyCode("");
      flash("2FA enabled! Save your backup codes safely.");
      loadAll();
    } else {
      flash(d.error || "2FA verification failed.");
    }
  };

  if (loading && !dashboard) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center font-spec text-xs uppercase tracking-[0.18em]">
        Loading CRAFYOR Admin...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#181818] py-10 md:py-14">
      <div className="crafyor-container space-y-8">
        {/* Top Admin Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#181818]/15 pb-6">
          <div>
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              CRAFYOR OPERATIONS · ROLE: {authUser?.role.toUpperCase()}
            </p>
            <h1 className="mt-1 font-editorial text-4xl sm:text-5xl">Studio Admin Console</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!authUser?.twoFactorEnabled && (
              <button
                type="button"
                onClick={() => {
                  setTab("security");
                  startTotpSetup();
                }}
                className="inline-flex items-center gap-1.5 border border-[#DF500D] bg-[#DF500D]/10 px-4 py-2 font-spec text-[11px] uppercase tracking-[0.12em] text-[#DF500D]"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Enable 2FA Recommended
              </button>
            )}
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 border border-[#181818]/25 bg-[#FFFFFF] px-3.5 py-2 font-spec text-xs hover:border-[#181818]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 bg-[#181818] px-4 py-2 font-spec text-xs uppercase tracking-[0.12em] text-[#F8F6F2] hover:bg-[#DF500D]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>

        {notice && (
          <div className="border border-[#181818] bg-[#FFFFFF] px-5 py-3 font-spec text-xs text-[#DF500D]">
            {notice}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#181818]/12 pb-4">
          {(
            [
              ["overview", "Overview"],
              ["products", "Products & Stock"],
              ["orders", "Orders & Refunds"],
              ["customers", "Customers & Roles"],
              ["coupons", "Coupons"],
              ["cms", "Homepage & SEO"],
              ["security", "2FA & Audit Logs"],
            ] as Array<[Tab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition-colors ${
                tab === id
                  ? "bg-[#181818] text-[#F8F6F2]"
                  : "border border-[#181818]/20 bg-[#FFFFFF] hover:border-[#181818]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && dashboard && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6">
                <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                  REVENUE (ACTIVE)
                </p>
                <p className="mt-2 font-editorial text-4xl">
                  {formatINR(dashboard.metrics.totalRevenueInr)}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6">
                <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                  TOTAL ORDERS
                </p>
                <p className="mt-2 font-editorial text-4xl">{dashboard.metrics.totalOrders}</p>
                <p className="mt-1 font-spec text-[11px] text-[#DF500D]">
                  {dashboard.metrics.pendingDispatch} pending dispatch
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6">
                <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                  CUSTOMERS
                </p>
                <p className="mt-2 font-editorial text-4xl">{dashboard.metrics.totalCustomers}</p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6">
                <p className="font-spec text-[10px] uppercase tracking-[0.16em] text-[#696969]">
                  INVENTORY UNITS
                </p>
                <p className="mt-2 font-editorial text-4xl">
                  {dashboard.metrics.totalInventoryUnits}
                </p>
                <p className="mt-1 font-spec text-[11px] text-[#696969]">
                  {dashboard.metrics.lowStockCount} low-stock alerts
                </p>
              </div>
            </div>

            {dashboard.lowStockAlerts.length > 0 && (
              <div className="border border-[#DF500D] bg-[#FFFFFF] p-6 space-y-3">
                <p className="font-spec text-xs uppercase tracking-[0.16em] text-[#DF500D]">
                  Low-Stock Inventory Alerts
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dashboard.lowStockAlerts.map((a) => (
                    <div key={a.variantId} className="border border-[#181818]/10 p-3 text-xs flex justify-between">
                      <span>
                        <strong>{a.productName}</strong> ({a.variantName} · {a.sku})
                      </span>
                      <span className="font-spec text-[#DF500D]">{a.stock} left</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6 space-y-4">
                <h2 className="font-editorial text-2xl">Recent Orders</h2>
                {dashboard.recentOrders.length === 0 ? (
                  <p className="text-xs text-[#696969]">No orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-[#181818]/10 text-xs">
                    {dashboard.recentOrders.map((o) => (
                      <div key={o.id} className="py-3 flex justify-between">
                        <div>
                          <p className="font-spec text-[#DF500D]">{o.orderNumber}</p>
                          <p>{o.customerName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-spec">{formatINR(o.totalInr)}</p>
                          <p className="text-[#696969]">{o.orderStatus}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-6 space-y-4">
                <h2 className="font-editorial text-2xl">Recent Audit Activity</h2>
                <div className="divide-y divide-[#181818]/10 text-xs">
                  {dashboard.recentAuditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex justify-between gap-4">
                      <div>
                        <span className="font-spec text-[#181818]">{log.action}</span>
                        <p className="text-[#696969]">{log.actorEmail}</p>
                      </div>
                      <span className="font-spec text-[10px] text-[#696969]">
                        {new Date(log.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {tab === "products" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-editorial text-3xl">Products, Variants & SKUs</h2>
              <button
                type="button"
                onClick={() => setShowNewProduct((v) => !v)}
                className="inline-flex items-center gap-2 bg-[#DF500D] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#FFFFFF]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Product
              </button>
            </div>

            {showNewProduct && (
              <form
                onSubmit={handleCreateProduct}
                className="bg-[#FFFFFF] border border-[#181818] p-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <input
                  required
                  placeholder="Slug (e.g. crafyor-blueprint-pro)"
                  value={newProd.slug}
                  onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs font-spec"
                />
                <input
                  required
                  placeholder="Product Name"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Subtitle"
                  value={newProd.subtitle}
                  onChange={(e) => setNewProd({ ...newProd, subtitle: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs"
                />
                <select
                  value={newProd.categoryId}
                  onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs"
                >
                  {cms?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  placeholder="Base Price (INR)"
                  value={newProd.basePriceInr}
                  onChange={(e) => setNewProd({ ...newProd, basePriceInr: Number(e.target.value) })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs font-spec"
                />
                <input
                  required
                  placeholder="Initial SKU (e.g. CY-MP-01)"
                  value={newProd.sku}
                  onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs font-spec"
                />
                <input
                  required
                  placeholder="Variant Name"
                  value={newProd.variantName}
                  onChange={(e) => setNewProd({ ...newProd, variantName: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  placeholder="Stock"
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs font-spec"
                />
                <input
                  required
                  placeholder="Image path"
                  value={newProd.image}
                  onChange={(e) => setNewProd({ ...newProd, image: e.target.value })}
                  className="border border-[#181818]/20 px-3 py-2 text-xs font-spec"
                />
                <input
                  required
                  placeholder="Short description"
                  value={newProd.shortDescription}
                  onChange={(e) => setNewProd({ ...newProd, shortDescription: e.target.value })}
                  className="sm:col-span-3 border border-[#181818]/20 px-3 py-2 text-xs"
                />
                <textarea
                  required
                  placeholder="Full description"
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="sm:col-span-3 border border-[#181818]/20 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="bg-[#181818] py-2.5 text-xs uppercase tracking-[0.14em] text-[#F8F6F2]"
                >
                  Save New Product
                </button>
              </form>
            )}

            <div className="space-y-6">
              {productsList.map((prod, idx) => (
                <div key={prod.id} className="bg-[#FFFFFF] border border-[#181818]/15 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#181818]/10 pb-4">
                    <div>
                      <p className="font-spec text-[10px] text-[#DF500D]">
                        {prod.category} · /{prod.slug}
                      </p>
                      <h3 className="font-editorial text-3xl">{prod.name}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={prod.published}
                          onChange={(e) => {
                            const copy = [...productsList];
                            copy[idx].published = e.target.checked;
                            setProductsList(copy);
                          }}
                        />
                        Published
                      </label>
                      <label className="text-xs font-spec">
                        INR ₹
                        <input
                          type="number"
                          value={prod.price}
                          onChange={(e) => {
                            const copy = [...productsList];
                            copy[idx].price = Number(e.target.value);
                            setProductsList(copy);
                          }}
                          className="ml-2 w-24 border border-[#181818]/25 px-2 py-1"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSaveProduct(prod)}
                        className="bg-[#181818] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#F8F6F2] hover:bg-[#DF500D]"
                      >
                        Save Changes
                      </button>
                      {authUser?.role === "admin" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod.id, prod.name)}
                          className="border border-[#181818]/25 px-3 py-2 text-xs text-[#696969] hover:text-[#DF500D]"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {prod.variants.map((v, vIdx) => (
                      <div key={v.id} className="border border-[#181818]/12 p-4 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: v.hex }} />
                            {v.name}
                          </span>
                          <span className="font-spec text-[#696969]">{v.sku}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <label>
                            Stock
                            <input
                              type="number"
                              value={v.stock}
                              onChange={(e) => {
                                const copy = [...productsList];
                                copy[idx].variants[vIdx].stock = Number(e.target.value);
                                setProductsList(copy);
                              }}
                              className="mt-1 w-full border border-[#181818]/20 px-2 py-1 font-spec"
                            />
                          </label>
                          <label>
                            Low-Stock Alert
                            <input
                              type="number"
                              value={v.lowStockThreshold}
                              onChange={(e) => {
                                const copy = [...productsList];
                                copy[idx].variants[vIdx].lowStockThreshold = Number(e.target.value);
                                setProductsList(copy);
                              }}
                              className="mt-1 w-full border border-[#181818]/20 px-2 py-1 font-spec"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-4">
            <h2 className="font-editorial text-3xl flex items-center gap-2">
              <Package className="h-6 w-6 text-[#DF500D]" />
              Orders, Shipping & Refunds
            </h2>
            {ordersList.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#181818]/12 p-10 text-center text-sm text-[#696969]">
                No orders placed yet.
              </div>
            ) : (
              ordersList.map((o, idx) => (
                <div key={o.id} className="bg-[#FFFFFF] border border-[#181818]/15 p-6 space-y-4">
                  <div className="flex flex-wrap justify-between gap-4 border-b border-[#181818]/10 pb-3">
                    <div>
                      <p className="font-spec text-xs text-[#DF500D]">{o.orderNumber}</p>
                      <p className="font-editorial text-2xl">{o.customerName}</p>
                      <p className="text-xs text-[#696969]">
                        {o.email} · {o.phone} · {o.paymentMethod} ({o.paymentStatus})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-spec text-lg">{formatINR(o.totalInr)}</p>
                      <a
                        href={`/api/orders/${o.orderNumber}/invoice`}
                        className="font-spec text-[11px] underline text-[#181818] hover:text-[#DF500D]"
                      >
                        Download PDF Invoice
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <label>
                      Order Status
                      <select
                        value={o.orderStatus}
                        onChange={(e) => {
                          const copy = [...ordersList];
                          copy[idx].orderStatus = e.target.value;
                          setOrdersList(copy);
                        }}
                        className="mt-1 w-full border border-[#181818]/20 px-2.5 py-2"
                      >
                        {[
                          "Confirmed",
                          "Preparing",
                          "Dispatched from Rajkot",
                          "Delivered",
                          "Cancelled",
                          "Refunded",
                        ].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Courier
                      <input
                        type="text"
                        value={o.courierName || ""}
                        placeholder="BlueDart / Delhivery"
                        onChange={(e) => {
                          const copy = [...ordersList];
                          copy[idx].courierName = e.target.value;
                          setOrdersList(copy);
                        }}
                        className="mt-1 w-full border border-[#181818]/20 px-2.5 py-2"
                      />
                    </label>
                    <label>
                      Tracking Number
                      <input
                        type="text"
                        value={o.trackingNumber || ""}
                        placeholder="AWB123456"
                        onChange={(e) => {
                          const copy = [...ordersList];
                          copy[idx].trackingNumber = e.target.value;
                          setOrdersList(copy);
                        }}
                        className="mt-1 w-full border border-[#181818]/20 px-2.5 py-2 font-spec"
                      />
                    </label>
                    <label>
                      Refund Amount (₹)
                      <input
                        type="number"
                        value={o.refundAmountInr || 0}
                        onChange={(e) => {
                          const copy = [...ordersList];
                          copy[idx].refundAmountInr = Number(e.target.value);
                          setOrdersList(copy);
                        }}
                        className="mt-1 w-full border border-[#181818]/20 px-2.5 py-2 font-spec"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleUpdateOrder(o)}
                      className="bg-[#181818] px-5 py-2 text-xs uppercase tracking-[0.14em] text-[#F8F6F2] hover:bg-[#DF500D]"
                    >
                      Save & Notify Customer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* CUSTOMERS TAB */}
        {tab === "customers" && (
          <div className="bg-[#FFFFFF] border border-[#181818]/15 p-6 space-y-4">
            <h2 className="font-editorial text-3xl flex items-center gap-2">
              <Users className="h-6 w-6 text-[#DF500D]" />
              Users & Role Permissions
            </h2>
            <div className="divide-y divide-[#181818]/10 text-xs">
              {customersList.map((u) => (
                <div key={u.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">{u.name}</p>
                    <p className="font-spec text-[#696969]">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-spec">
                      {u.ordersCount} orders · {formatINR(u.lifetimeSpendInr)}
                    </span>
                    <select
                      disabled={authUser?.role !== "admin"}
                      value={u.role}
                      onChange={async (e) => {
                        const res = await fetch("/api/admin/customers", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ userId: u.id, role: e.target.value }),
                        });
                        if (res.ok) {
                          flash("Updated role.");
                          loadAll();
                        }
                      }}
                      className="border border-[#181818]/20 px-2.5 py-1.5 font-spec uppercase"
                    >
                      <option value="customer">customer</option>
                      <option value="editor">editor</option>
                      <option value="manager">manager</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COUPONS TAB */}
        {tab === "coupons" && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateCoupon}
              className="bg-[#FFFFFF] border border-[#181818]/15 p-6 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block font-spec text-[10px] uppercase text-[#696969] mb-1">
                  Code
                </label>
                <input
                  required
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                  placeholder="DESK20"
                  className="w-full border border-[#181818]/20 px-3 py-2 font-spec text-xs uppercase"
                />
              </div>
              <div>
                <label className="block font-spec text-[10px] uppercase text-[#696969] mb-1">
                  Type
                </label>
                <select
                  value={newCoupon.type}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, type: e.target.value as "percent" | "flat" })
                  }
                  className="w-full border border-[#181818]/20 px-3 py-2 text-xs"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
              <div>
                <label className="block font-spec text-[10px] uppercase text-[#696969] mb-1">
                  Value
                </label>
                <input
                  required
                  type="number"
                  value={newCoupon.value}
                  onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                  className="w-full border border-[#181818]/20 px-3 py-2 font-spec text-xs"
                />
              </div>
              <div>
                <label className="block font-spec text-[10px] uppercase text-[#696969] mb-1">
                  Label
                </label>
                <input
                  required
                  value={newCoupon.label}
                  onChange={(e) => setNewCoupon({ ...newCoupon, label: e.target.value })}
                  placeholder="20% studio launch"
                  className="w-full border border-[#181818]/20 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="bg-[#DF500D] py-2.5 px-4 text-xs uppercase tracking-[0.14em] text-[#FFFFFF]"
              >
                Create Coupon
              </button>
            </form>

            <div className="bg-[#FFFFFF] border border-[#181818]/15 p-6 divide-y divide-[#181818]/10">
              {couponsList.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <Tag className="h-4 w-4 text-[#DF500D]" />
                    <div>
                      <p className="font-spec font-medium">{c.code}</p>
                      <p className="text-[#696969]">
                        {c.label} · Min {formatINR(c.minOrderInr)} · Used {c.usedCount}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/coupons", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                      });
                      loadAll();
                    }}
                    className={`px-3 py-1 font-spec uppercase ${
                      c.isActive
                        ? "bg-[#181818] text-[#F8F6F2]"
                        : "border border-[#181818]/25 text-[#696969]"
                    }`}
                  >
                    {c.isActive ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CMS & SEO TAB */}
        {tab === "cms" && cms && (
          <form onSubmit={handleSaveCms} className="bg-[#FFFFFF] border border-[#181818]/15 p-7 space-y-5">
            <h2 className="font-editorial text-3xl">Homepage Content, Banner & SEO</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="sm:col-span-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={cms.settings.bannerActive}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      settings: { ...cms.settings, bannerActive: e.target.checked },
                    })
                  }
                />
                Show top announcement banner
              </label>
              <label className="sm:col-span-2">
                Announcement Text
                <input
                  value={cms.settings.announcementText}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      settings: { ...cms.settings, announcementText: e.target.value },
                    })
                  }
                  className="mt-1 w-full border border-[#181818]/20 px-3 py-2"
                />
              </label>
              <label>
                Hero Headline
                <input
                  value={cms.settings.heroTitle}
                  onChange={(e) =>
                    setCms({ ...cms, settings: { ...cms.settings, heroTitle: e.target.value } })
                  }
                  className="mt-1 w-full border border-[#181818]/20 px-3 py-2"
                />
              </label>
              <label>
                Hero Image URL
                <input
                  value={cms.settings.heroImage}
                  onChange={(e) =>
                    setCms({ ...cms, settings: { ...cms.settings, heroImage: e.target.value } })
                  }
                  className="mt-1 w-full border border-[#181818]/20 px-3 py-2 font-spec"
                />
              </label>
              <label className="sm:col-span-2">
                Hero Supporting Copy
                <input
                  value={cms.settings.heroSubtitle}
                  onChange={(e) =>
                    setCms({ ...cms, settings: { ...cms.settings, heroSubtitle: e.target.value } })
                  }
                  className="mt-1 w-full border border-[#181818]/20 px-3 py-2"
                />
              </label>
              <label className="sm:col-span-2">
                Global SEO Title
                <input
                  value={cms.settings.seoTitle}
                  onChange={(e) =>
                    setCms({ ...cms, settings: { ...cms.settings, seoTitle: e.target.value } })
                  }
                  className="mt-1 w-full border border-[#181818]/20 px-3 py-2"
                />
              </label>
              <label className="sm:col-span-2">
                Global SEO Description
                <textarea
                  rows={2}
                  value={cms.settings.seoDescription}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      settings: { ...cms.settings, seoDescription: e.target.value },
                    })
                  }
                  className="mt-1 w-full border border-[#181818]/20 px-3 py-2"
                />
              </label>
            </div>
            <button
              type="submit"
              className="bg-[#DF500D] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#FFFFFF]"
            >
              Save Homepage & SEO
            </button>
          </form>
        )}

        {/* SECURITY, 2FA & AUDIT LOGS TAB */}
        {tab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#181818]/15 p-7 space-y-5">
              <div className="flex items-center gap-2 text-[#DF500D]">
                <ShieldCheck className="h-5 w-5" />
                <span className="font-spec text-xs uppercase tracking-[0.16em]">
                  TOTP Two-Factor Authentication
                </span>
              </div>
              <p className="text-xs text-[#696969] leading-relaxed">
                Status:{" "}
                <strong className="text-[#181818]">
                  {authUser?.twoFactorEnabled ? "Enabled" : "Not configured"}
                </strong>
              </p>

              {!totpSetup && (
                <button
                  type="button"
                  onClick={startTotpSetup}
                  className="bg-[#181818] px-5 py-3 text-xs uppercase tracking-[0.14em] text-[#F8F6F2] hover:bg-[#DF500D]"
                >
                  {authUser?.twoFactorEnabled ? "Rotate 2FA Secret" : "Setup Authenticator App"}
                </button>
              )}

              {totpSetup && (
                <form onSubmit={confirmTotpSetup} className="space-y-4 border-t border-[#181818]/10 pt-4">
                  <img
                    src={totpSetup.qrDataUrl}
                    alt="Scan TOTP QR Code"
                    className="h-44 w-44 border border-[#181818]/15"
                  />
                  <p className="font-spec text-[11px] break-all text-[#696969]">
                    Secret: {totpSetup.manualSecret}
                  </p>
                  <input
                    required
                    value={totpVerifyCode}
                    onChange={(e) => setTotpVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full border border-[#181818]/20 px-3 py-2 font-spec text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full bg-[#DF500D] py-3 text-xs uppercase tracking-[0.14em] text-[#FFFFFF]"
                  >
                    Confirm & Enable 2FA
                  </button>
                </form>
              )}

              {backupCodes && (
                <div className="border border-[#DF500D] bg-[#F8F6F2] p-4 space-y-2">
                  <p className="font-spec text-[11px] uppercase text-[#DF500D]">
                    One-Time Recovery Codes (Save Now)
                  </p>
                  <div className="grid grid-cols-2 gap-1 font-spec text-xs">
                    {backupCodes.map((c) => (
                      <span key={c}>{c}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#181818]/15 p-7 space-y-4">
              <h2 className="font-editorial text-3xl">Immutable Security Audit Logs</h2>
              <div className="max-h-[460px] overflow-y-auto divide-y divide-[#181818]/10 text-xs">
                {auditLogsList.map((log) => (
                  <div key={log.id} className="py-2.5 flex justify-between gap-4">
                    <div>
                      <p className="font-spec text-[#181818]">{log.action}</p>
                      <p className="text-[#696969]">
                        {log.actorEmail} · {log.entityType}
                        {log.entityId ? ` (${log.entityId})` : ""}
                      </p>
                    </div>
                    <span className="font-spec text-[10px] text-[#696969] shrink-0">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
