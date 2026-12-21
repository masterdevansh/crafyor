"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"credentials" | "totp">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        return;
      }
      if (data.requires2fa) {
        setStep("totp");
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error verifying 2FA.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] py-20 flex items-center">
      <div className="crafyor-container max-w-md">
        <div className="bg-[#FFFFFF] border border-[#181818]/15 p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-between border-b border-[#181818]/12 pb-5">
            <BrandLogo size="sm" tone="light-bg" />
            <span className="inline-flex items-center gap-1.5 font-spec text-[10px] uppercase tracking-[0.16em] text-[#DF500D]">
              <Lock className="h-3.5 w-3.5" />
              ADMIN PORTAL
            </span>
          </div>

          <div>
            <h1 className="font-editorial text-4xl text-[#181818]">
              {step === "credentials" ? "Studio Sign In" : "Two-Factor Check"}
            </h1>
            <p className="mt-1.5 text-xs text-[#696969]">
              {step === "credentials"
                ? "Restricted to CRAFYOR administrators, managers, and editors."
                : "Enter the 6-digit code from your authenticator app or a recovery backup code."}
            </p>
          </div>

          {error && (
            <div className="border border-[#DF500D] bg-[#DF500D]/8 px-4 py-3 text-xs text-[#DF500D]">
              {error}
            </div>
          )}

          {step === "credentials" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                  Staff Email
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@crafyor.in"
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                  Password
                </label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm focus:border-[#181818] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#181818] py-3.5 text-xs uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] disabled:opacity-50 transition-colors"
              >
                {loading ? "Authenticating..." : "Continue"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify2fa} className="space-y-4">
              <div>
                <label className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5">
                  Authenticator / Backup Code
                </label>
                <input
                  required
                  type="text"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-3 font-spec text-center text-lg tracking-[0.25em] focus:border-[#181818] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#DF500D] py-3.5 text-xs uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-50 transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                {loading ? "Verifying..." : "Verify & Open Admin"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
