"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthModalView, useStore } from "@/context/StoreContext";

function LauncherInner({ defaultView }: { defaultView: AuthModalView }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, authLoading, openAuthModal } = useStore();
  const nextPath = params.get("next") || "/account";
  const emailParam = params.get("email") || "";

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(nextPath);
      return;
    }
    if (!authLoading && !user) {
      openAuthModal(defaultView, { email: emailParam, redirectTo: nextPath });
    }
  }, [authLoading, user, defaultView, emailParam, nextPath, openAuthModal, router]);

  return (
    <div className="min-h-[75vh] bg-[#F8F6F2] flex items-center justify-center p-6">
      <div className="text-center space-y-5 max-w-md">
        <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
          CRAFYOR ACCOUNT
        </p>
        <h1 className="font-editorial text-5xl text-[#181818]">Craft Your Space.</h1>
        <p className="text-sm text-[#696969]">
          Sign in or create an account to access saved addresses, wishlist, and GST invoices.
        </p>
        <div className="flex items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() =>
              openAuthModal(defaultView, { email: emailParam, redirectTo: nextPath })
            }
            className="bg-[#181818] px-7 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] transition-colors"
          >
            Open Sign In
          </button>
          <Link
            href="/shop"
            className="border border-[#181818]/25 px-6 py-3.5 text-xs uppercase tracking-[0.16em] hover:border-[#181818]"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AuthRouteLauncher({ defaultView }: { defaultView: AuthModalView }) {
  return (
    <Suspense fallback={<div className="min-h-[75vh] bg-[#F8F6F2]" />}>
      <LauncherInner defaultView={defaultView} />
    </Suspense>
  );
}
