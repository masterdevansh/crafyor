import React from "react";

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#F8F6F2] min-h-screen py-16 md:py-24">
      <div className="crafyor-container max-w-3xl space-y-6">
        <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">LEGAL</p>
        <h1 className="font-editorial text-5xl text-[#181818]">Privacy Policy</h1>
        <p className="text-sm text-[#696969] leading-relaxed">
          CRAFYOR collects only the contact and delivery details required to fulfil your orders, communicate dispatch updates, and support warranty inquiries. Payment credentials are processed exclusively via PCI-DSS compliant Razorpay infrastructure and are never stored on CRAFYOR servers.
        </p>
        <p className="text-sm text-[#696969] leading-relaxed">
          For data deletion or privacy requests, contact hello@crafyor.in.
        </p>
      </div>
    </div>
  );
}
