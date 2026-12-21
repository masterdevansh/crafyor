"use client";

import React from "react";
import Link from "next/link";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: "light-bg" | "dark-bg";
  href?: string;
}

export function BrandLogo({
  className = "",
  size = "md",
  tone = "light-bg",
  href = "/",
}: BrandLogoProps) {
  const monogramClass =
    size === "sm"
      ? "h-7 w-auto"
      : size === "lg"
      ? "h-11 w-auto"
      : "h-7 sm:h-9 w-auto";

  const wordmarkClass =
    size === "sm"
      ? "h-[14px] w-auto"
      : size === "lg"
      ? "h-[24px] w-auto"
      : "h-[14px] sm:h-[18px] w-auto";

  const content = (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 select-none ${className}`}>
      {tone === "light-bg" ? (
        <>
          <img
            src="/images/crafyor-monogram.png"
            alt="CRAFYOR CY monogram"
            className={`${monogramClass} object-contain shrink-0`}
          />
          <img
            src="/images/crafyor-wordmark.svg"
            alt="CRAFYOR"
            className={`${wordmarkClass} object-contain shrink-0 translate-y-[1px]`}
          />
        </>
      ) : (
        <>
          <span className="inline-flex items-center justify-center bg-[#F8F6F2] p-1.5 shrink-0">
            <img
              src="/images/crafyor-monogram.png"
              alt="CRAFYOR CY monogram"
              className={`${monogramClass} object-contain`}
            />
          </span>
          <img
            src="/images/crafyor-wordmark-ivory.svg"
            alt="CRAFYOR"
            className={`${wordmarkClass} object-contain shrink-0`}
          />
        </>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="CRAFYOR Home"
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DF500D]"
    >
      {content}
    </Link>
  );
}
