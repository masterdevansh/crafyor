"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CategoryItem, Product } from "@/data/catalog";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin" | "manager" | "editor";
  emailVerified: boolean;
  twoFactorEnabled: boolean;
}

export interface HydratedCartItem {
  id: string;
  productId: string;
  variantId: string;
  sizeId: string | null;
  quantity: number;
  slug: string;
  name: string;
  subtitle: string;
  variantName: string;
  variantHex: string;
  image: string;
  sizeLabel: string | null;
  unitPriceInr: number;
  stock: number;
}

export type AuthModalView = "login" | "signup" | "verify-email" | "forgot-password";

interface StoreContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  products: Product[];
  categories: CategoryItem[];
  catalogLoading: boolean;
  cart: HydratedCartItem[];
  wishlist: string[];
  couponCode: string | null;
  discount: number;
  cartOpen: boolean;
  searchOpen: boolean;
  authModalOpen: boolean;
  authModalView: AuthModalView;
  authModalEmail: string;
  authRedirectPath: string | null;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  openAuthModal: (
    view?: AuthModalView,
    opts?: { email?: string; redirectTo?: string | null }
  ) => void;
  closeAuthModal: () => void;
  setAuthModalView: (view: AuthModalView) => void;
  refreshAuth: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (
    productId: string,
    variantId?: string,
    sizeIdOrLabel?: string | null,
    qty?: number
  ) => Promise<void>;
  updateQuantity: (itemId: string, qty: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<{ ok: boolean; requiresAuth?: boolean }>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  cartCount: number;
  subtotal: number;
  shipping: number;
  total: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [cart, setCart] = useState<HydratedCartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<AuthModalView>("login");
  const [authModalEmail, setAuthModalEmail] = useState("");
  const [authRedirectPath, setAuthRedirectPath] = useState<string | null>(null);

  const openAuthModal = useCallback(
    (
      view: AuthModalView = "login",
      opts?: { email?: string; redirectTo?: string | null }
    ) => {
      setAuthModalView(view);
      if (opts?.email !== undefined) setAuthModalEmail(opts.email);
      setAuthRedirectPath(opts?.redirectTo ?? null);
      setCartOpen(false);
      setSearchOpen(false);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/store/catalog");
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setCategories(data.categories || []);
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    const res = await fetch("/api/cart");
    if (res.ok) {
      const data = await res.json();
      setCart(data.items || []);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    const res = await fetch("/api/wishlist");
    if (res.ok) {
      const data = await res.json();
      setWishlist(data.productIds || []);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      }
    } finally {
      setAuthLoading(false);
    }
    await Promise.all([refreshCart(), refreshWishlist()]);
  }, [refreshCart, refreshWishlist]);

  useEffect(() => {
    refreshCatalog();
    refreshAuth();
  }, [refreshCatalog, refreshAuth]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0),
    [cart]
  );

  // Re-validate active coupon whenever subtotal changes
  useEffect(() => {
    if (!couponCode || subtotal === 0) {
      setDiscount(0);
      return;
    }
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotalInr: subtotal }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setDiscount(d.discountInr || 0);
        else {
          setDiscount(0);
          setCouponCode(null);
        }
      })
      .catch(() => {});
  }, [couponCode, subtotal]);

  const addToCart = async (
    productId: string,
    variantId?: string,
    sizeIdOrLabel?: string | null,
    qty = 1
  ) => {
    const product = products.find((p) => p.id === productId);
    const chosenVariantId = variantId ?? product?.variants[0]?.id;
    if (!chosenVariantId) return;

    let sizeId: string | null = null;
    if (sizeIdOrLabel && product?.sizes) {
      const byId = product.sizes.find((s) => s.id === sizeIdOrLabel);
      const byLabel = product.sizes.find((s) => s.label === sizeIdOrLabel);
      sizeId = (byId ?? byLabel)?.id ?? product.sizes[0]?.id ?? null;
    } else if (product?.sizes?.[0]) {
      sizeId = product.sizes[0].id;
    }

    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        variantId: chosenVariantId,
        sizeId,
        quantity: qty,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCart(data.items || []);
      setCartOpen(true);
    }
  };

  const updateQuantity = async (itemId: string, qty: number) => {
    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, quantity: Math.max(0, qty) }),
    });
    if (res.ok) {
      const data = await res.json();
      setCart(data.items || []);
    }
  };

  const removeFromCart = async (itemId: string) => {
    const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setCart(data.items || []);
    }
  };

  const clearCart = async () => {
    await fetch("/api/cart", { method: "DELETE" });
    setCart([]);
    setCouponCode(null);
    setDiscount(0);
  };

  const toggleWishlist = async (productId: string) => {
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.status === 401) {
      return { ok: false, requiresAuth: true };
    }
    if (res.ok) {
      const data = await res.json();
      setWishlist(data.productIds || []);
      return { ok: true };
    }
    return { ok: false };
  };

  const applyCoupon = async (rawCode: string) => {
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: rawCode.trim().toUpperCase(), subtotalInr: subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, message: data.error || "Invalid coupon." };
    }
    setCouponCode(data.code);
    setDiscount(data.discountInr);
    return { ok: true, message: `Applied ${data.code}: ${data.label}` };
  };

  const removeCoupon = () => {
    setCouponCode(null);
    setDiscount(0);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWishlist([]);
    await refreshCart();
  };

  const shipping = useMemo(() => {
    if (subtotal === 0) return 0;
    return subtotal - discount >= 4999 ? 0 : 199;
  }, [subtotal, discount]);

  const total = Math.max(0, subtotal - discount + shipping);
  const cartCount = useMemo(() => cart.reduce((acc, i) => acc + i.quantity, 0), [cart]);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        products,
        categories,
        catalogLoading,
        cart,
        wishlist,
        couponCode,
        discount,
        cartOpen,
        searchOpen,
        authModalOpen,
        authModalView,
        authModalEmail,
        authRedirectPath,
        setCartOpen,
        setSearchOpen,
        openAuthModal,
        closeAuthModal,
        setAuthModalView,
        refreshAuth,
        refreshCart,
        refreshCatalog,
        logout,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        applyCoupon,
        removeCoupon,
        cartCount,
        subtotal,
        shipping,
        total,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
