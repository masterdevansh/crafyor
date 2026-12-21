"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, X } from "lucide-react";
import { AuthModalView, useStore } from "@/context/StoreContext";
import { BrandLogo } from "./BrandLogo";

export function AuthModal() {
  const router = useRouter();
  const {
    authModalOpen,
    authModalView,
    authModalEmail,
    authRedirectPath,
    setAuthModalView,
    closeAuthModal,
    refreshAuth,
  } = useStore();

  // Shared form state inside the unified modal
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [recoveryStep, setRecoveryStep] = useState<"request" | "confirm">("request");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (authModalOpen) {
      if (authModalEmail) setEmail(authModalEmail);
      setError(null);
      setInfo(null);
      setPassword("");
      setConfirmPassword("");
      setOtpCode("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setRecoveryStep("request");
    }
  }, [authModalOpen, authModalEmail]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  const switchView = (nextView: AuthModalView, clearMessages = true) => {
    if (clearMessages) {
      setError(null);
      setInfo(null);
    }
    setPassword("");
    setConfirmPassword("");
    setOtpCode("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    if (nextView === "forgot-password") setRecoveryStep("request");
    setAuthModalView(nextView);
  };

  const completeAuthSuccess = async () => {
    await refreshAuth();
    closeAuthModal();
    if (authRedirectPath) {
      router.push(authRedirectPath);
    }
    router.refresh();
  };

  const validatePasswordStrength = (pw: string): string | null => {
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(pw)) return "Password must contain at least one uppercase letter.";
    if (!/[0-9]/.test(pw)) return "Password must contain at least one number.";
    return null;
  };

  // 1. Sign In Submit
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) {
      setError("Enter both your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.requiresVerification) {
          setInfo("Please verify your email address. We sent a 6-digit code to your inbox.");
          switchView("verify-email", false);
          return;
        }
        setError(data.error || "Invalid email or password.");
        return;
      }

      await completeAuthSuccess();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Create Account Submit
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        return;
      }

      setInfo("Account created. Enter the 6-digit verification code sent to your email.");
      switchView("verify-email", false);
    } catch {
      setError("Network error while creating your account.");
    } finally {
      setLoading(false);
    }
  };

  // 3. Email Verification OTP Submit
  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification code is invalid or expired.");
        return;
      }
      await completeAuthSuccess();
    } catch {
      setError("Network error verifying your email.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerificationOtp = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), purpose: "email_verify" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to resend verification code.");
        return;
      }
      setInfo(data.message || "A new verification code has been sent.");
    } finally {
      setLoading(false);
    }
  };

  // 4A. Forgot Password — Request OTP
  const handleRequestPasswordOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), purpose: "password_reset" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset code.");
        return;
      }
      setInfo(data.message);
      setRecoveryStep("confirm");
    } catch {
      setError("Network error sending reset code.");
    } finally {
      setLoading(false);
    }
  };

  // 4B. Forgot Password — Reset with OTP
  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError("Enter the 6-digit recovery code.");
      return;
    }
    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: otpCode.trim(),
          newPassword: password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update password.");
        return;
      }

      setInfo("Password updated. Sign in with your new password.");
      switchView("login", false);
    } catch {
      setError("Network error updating password.");
    } finally {
      setLoading(false);
    }
  };

  const viewTitle =
    authModalView === "login"
      ? "Sign In"
      : authModalView === "signup"
      ? "Create Account"
      : authModalView === "verify-email"
      ? "Verify Email"
      : "Reset Password";

  const viewEyebrow =
    authModalView === "login"
      ? "STUDIO ACCOUNT"
      : authModalView === "signup"
      ? "JOIN CRAFYOR"
      : authModalView === "verify-email"
      ? "EMAIL VERIFICATION"
      : "PASSWORD RECOVERY";

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          {/* Subtle Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeAuthModal}
            className="fixed inset-0 bg-[#181818]/45 backdrop-blur-[2px]"
          />

          {/* Centered Popup Card (440–480px width: max-w-[460px]) */}
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-[460px] bg-[#FFFFFF] border border-[#181818]/15 shadow-[0_24px_64px_-16px_rgba(24,24,24,0.24)] p-7 sm:p-9 text-[#181818]"
          >
            {/* Header Row */}
            <div className="flex items-center justify-between border-b border-[#181818]/10 pb-5">
              <BrandLogo size="sm" tone="light-bg" href="" />
              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="Close authentication modal"
                className="flex h-9 w-9 -mr-2 items-center justify-center text-[#696969] hover:text-[#181818] transition-colors"
              >
                <X className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${authModalView}-${recoveryStep}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 space-y-5"
              >
                <div>
                  <p className="font-spec text-[10px] uppercase tracking-[0.2em] text-[#DF500D]">
                    {viewEyebrow}
                  </p>
                  <h2
                    id="auth-modal-title"
                    className="mt-1.5 font-editorial text-4xl leading-none text-[#181818]"
                  >
                    {viewTitle}
                  </h2>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="border border-[#DF500D] bg-[#DF500D]/6 px-4 py-3 text-xs text-[#DF500D]"
                  >
                    {error}
                  </div>
                )}

                {info && (
                  <div className="border border-[#181818]/20 bg-[#F8F6F2] px-4 py-3 text-xs text-[#181818]">
                    {info}
                  </div>
                )}

                {/* VIEW 1: SIGN IN */}
                {authModalView === "login" && (
                  <>
                    <form onSubmit={handleSignIn} className="space-y-4">
                      <div>
                        <label
                          htmlFor="auth-login-email"
                          className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                        >
                          Email address
                        </label>
                        <input
                          id="auth-login-email"
                          required
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="auth-login-password"
                            className="font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969]"
                          >
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => switchView("forgot-password")}
                            className="text-[11px] text-[#DF500D] hover:underline focus:outline-none"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            id="auth-login-password"
                            required
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 pr-11 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-0 top-0 bottom-0 flex w-10 items-center justify-center text-[#696969] hover:text-[#181818]"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#181818] py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] disabled:opacity-50 transition-colors"
                      >
                        {loading ? "Signing In..." : "Sign In"}
                      </button>
                    </form>

                    <div className="border-t border-[#181818]/10 pt-4 text-center text-xs text-[#696969]">
                      Don’t have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchView("signup")}
                        className="font-medium text-[#181818] underline hover:text-[#DF500D]"
                      >
                        Create Account
                      </button>
                    </div>
                  </>
                )}

                {/* VIEW 2: CREATE ACCOUNT */}
                {authModalView === "signup" && (
                  <>
                    <form onSubmit={handleCreateAccount} className="space-y-4">
                      <div>
                        <label
                          htmlFor="auth-signup-name"
                          className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                        >
                          Full name
                        </label>
                        <input
                          id="auth-signup-name"
                          required
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Aarav Mehta"
                          className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="auth-signup-email"
                          className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                        >
                          Email address
                        </label>
                        <input
                          id="auth-signup-email"
                          required
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="auth-signup-password"
                          className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                        >
                          Password (8+ chars, 1 uppercase, 1 number)
                        </label>
                        <div className="relative">
                          <input
                            id="auth-signup-password"
                            required
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 pr-11 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-0 top-0 bottom-0 flex w-10 items-center justify-center text-[#696969] hover:text-[#181818]"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-signup-confirm"
                          className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                        >
                          Confirm password
                        </label>
                        <div className="relative">
                          <input
                            id="auth-signup-confirm"
                            required
                            type={showConfirmPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 pr-11 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            aria-label={
                              showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                            }
                            className="absolute right-0 top-0 bottom-0 flex w-10 items-center justify-center text-[#696969] hover:text-[#181818]"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#DF500D] py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-50 transition-colors"
                      >
                        {loading ? "Creating Account..." : "Create Account"}
                      </button>
                    </form>

                    <div className="border-t border-[#181818]/10 pt-4 text-center text-xs text-[#696969]">
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchView("login")}
                        className="font-medium text-[#181818] underline hover:text-[#DF500D]"
                      >
                        Sign In
                      </button>
                    </div>
                  </>
                )}

                {/* VIEW 3: EMAIL VERIFICATION (OTP) */}
                {authModalView === "verify-email" && (
                  <>
                    <p className="text-xs text-[#696969] leading-relaxed">
                      Enter the 6-digit verification code sent to{" "}
                      <span className="font-spec text-[#181818]">{email}</span>.
                    </p>
                    <form onSubmit={handleVerifyEmail} className="space-y-4">
                      <div>
                        <label
                          htmlFor="auth-verify-code"
                          className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                        >
                          6-Digit Verification OTP
                        </label>
                        <input
                          id="auth-verify-code"
                          required
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="000000"
                          className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-3 font-spec text-center text-lg tracking-[0.28em] text-[#181818] focus:border-[#181818] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#181818] py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] disabled:opacity-50 transition-colors"
                      >
                        {loading ? "Verifying..." : "Verify & Continue"}
                      </button>
                    </form>

                    <div className="border-t border-[#181818]/10 pt-4 flex items-center justify-between text-xs text-[#696969]">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleResendVerificationOtp}
                        className="underline hover:text-[#181818]"
                      >
                        Resend code
                      </button>
                      <button
                        type="button"
                        onClick={() => switchView("login")}
                        className="underline hover:text-[#DF500D]"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </>
                )}

                {/* VIEW 4: PASSWORD RECOVERY (OTP) */}
                {authModalView === "forgot-password" && (
                  <>
                    {recoveryStep === "request" ? (
                      <form onSubmit={handleRequestPasswordOtp} className="space-y-4">
                        <p className="text-xs text-[#696969] leading-relaxed">
                          Enter your account email and we will send a 6-digit recovery code.
                        </p>
                        <div>
                          <label
                            htmlFor="auth-recover-email"
                            className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                          >
                            Email address
                          </label>
                          <input
                            id="auth-recover-email"
                            required
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@domain.com"
                            className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full bg-[#181818] py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F8F6F2] hover:bg-[#DF500D] disabled:opacity-50 transition-colors"
                        >
                          {loading ? "Sending Code..." : "Send Recovery Code"}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
                        <div>
                          <label
                            htmlFor="auth-recover-otp"
                            className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                          >
                            6-Digit Recovery Code
                          </label>
                          <input
                            id="auth-recover-otp"
                            required
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="000000"
                            className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-3 font-spec text-center text-lg tracking-[0.28em] text-[#181818] focus:border-[#181818] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="auth-recover-pw"
                            className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                          >
                            New Password
                          </label>
                          <div className="relative">
                            <input
                              id="auth-recover-pw"
                              required
                              type={showPassword ? "text" : "password"}
                              autoComplete="new-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 pr-11 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? "Hide password" : "Show password"}
                              className="absolute right-0 top-0 bottom-0 flex w-10 items-center justify-center text-[#696969] hover:text-[#181818]"
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label
                            htmlFor="auth-recover-confirm"
                            className="block font-spec text-[10px] uppercase tracking-[0.14em] text-[#696969] mb-1.5"
                          >
                            Confirm New Password
                          </label>
                          <div className="relative">
                            <input
                              id="auth-recover-confirm"
                              required
                              type={showConfirmPassword ? "text" : "password"}
                              autoComplete="new-password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              className="w-full border border-[#181818]/20 bg-[#F8F6F2] px-3.5 py-2.5 pr-11 text-sm text-[#181818] focus:border-[#181818] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((v) => !v)}
                              aria-label={
                                showConfirmPassword
                                  ? "Hide confirm password"
                                  : "Show confirm password"
                              }
                              className="absolute right-0 top-0 bottom-0 flex w-10 items-center justify-center text-[#696969] hover:text-[#181818]"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full bg-[#DF500D] py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-50 transition-colors"
                        >
                          {loading ? "Updating Password..." : "Update Password"}
                        </button>
                      </form>
                    )}

                    <div className="border-t border-[#181818]/10 pt-4 text-center text-xs text-[#696969]">
                      Remembered your password?{" "}
                      <button
                        type="button"
                        onClick={() => switchView("login")}
                        className="font-medium text-[#181818] underline hover:text-[#DF500D]"
                      >
                        Sign In
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
