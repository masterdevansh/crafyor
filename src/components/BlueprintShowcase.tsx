"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eraser, MousePointer2, PenTool, Sparkles } from "lucide-react";
import { Product, formatINR } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { MagneticButton } from "./MagneticButton";

type DemoMode = "write" | "glide" | "photo";

export function BlueprintShowcase({ initialProduct }: { initialProduct?: Product | null }) {
  const { addToCart, products } = useStore();
  const product =
    initialProduct ??
    products.find((p) => p.slug === "crafyor-blueprint") ??
    null;

  const [variantIdx, setVariantIdx] = useState(0); // 0 = Blue, 1 = Green
  const [sizeIdx, setSizeIdx] = useState(0); // 0 = 800x330, 1 = 900x400
  const [demoMode, setDemoMode] = useState<DemoMode>("write");
  const [inkColor, setInkColor] = useState<"#F8F6F2" | "#DF500D">("#F8F6F2");
  const [isErasing, setIsErasing] = useState(false);
  const [hasInk, setHasInk] = useState(true);

  // Mouse Glide telemetry
  const [mousePos, setMousePos] = useState({ xMm: 420, yMm: 165, active: false, pctX: 52, pctY: 50 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const activeVariant = product?.variants[variantIdx] ?? product?.variants[0];
  const activeSize = product?.sizes?.[sizeIdx] ?? product?.sizes?.[0];
  const totalPrice = (product?.price ?? 3490) + (activeSize?.priceDelta ?? 0);
  const maxWidthMm = sizeIdx === 0 ? 800 : 900;
  const maxHeightMm = sizeIdx === 0 ? 330 : 400;

  const matSurfaceColor = variantIdx === 0 ? "#1B3B6F" : "#214232";

  // Seed a clean initial architectural note in the blank center so visitors immediately see it works
  const drawSampleNote = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(248, 246, 242, 0.9)";
    ctx.fillStyle = "rgba(248, 246, 242, 0.9)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Minimalist hand-drawn desk layout sketch
    const w = canvas.width;
    const h = canvas.height;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.36);
    ctx.lineTo(w * 0.38, h * 0.36);
    ctx.lineTo(w * 0.38, h * 0.64);
    ctx.lineTo(w * 0.16, h * 0.64);
    ctx.closePath();
    ctx.stroke();

    // Dimension arrow
    ctx.strokeStyle = "#DF500D";
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.72);
    ctx.lineTo(w * 0.38, h * 0.72);
    ctx.stroke();

    ctx.font = "13px monospace";
    ctx.fillStyle = "rgba(248, 246, 242, 0.85)";
    ctx.fillText("145mm RISE", w * 0.18, h * 0.52);

    ctx.fillStyle = "#DF500D";
    ctx.fillText("NOTE: DRAW & WIPE CLEAN →", w * 0.46, h * 0.45);
    ctx.font = "12px monospace";
    ctx.fillStyle = "rgba(248, 246, 242, 0.7)";
    ctx.fillText("Sketch directly on the blank matte centre", w * 0.46, h * 0.56);
    setHasInk(true);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width = rect.width;
      canvas.height = rect.height;
      drawSampleNote();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const getRelativePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (demoMode !== "write") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getRelativePoint(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

    if (demoMode === "glide") {
      setMousePos({
        xMm: Math.round((x / rect.width) * maxWidthMm),
        yMm: Math.round((y / rect.height) * maxHeightMm),
        active: true,
        pctX: (x / rect.width) * 100,
        pctY: (y / rect.height) * 100,
      });
      return;
    }

    if (!drawingRef.current || demoMode !== "write") return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !lastPointRef.current) return;

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    lastPointRef.current = { x, y };
    setHasInk(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleErase = () => {
    setIsErasing(true);
    setTimeout(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      setHasInk(false);
    }, 340);
    setTimeout(() => setIsErasing(false), 680);
  };

  return (
    <section className="py-24 md:py-32 bg-[#181818] text-[#F8F6F2]">
      <div className="crafyor-container">
        {/* Top Editorial Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-12 border-b border-[#F8F6F2]/15">
          <div className="lg:col-span-7">
            <p className="font-spec text-[11px] uppercase tracking-[0.2em] text-[#DF500D]">
              02 / SIGNATURE PRODUCT
            </p>
            <h2 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.98] text-[#F8F6F2]">
              CRAFYOR Blueprint
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#F8F6F2]/75 max-w-2xl leading-relaxed">
              Crisp white metric ruler graduations frame all four edges, leaving the centre completely blank for calm focus, smooth mouse tracking, and effortless dry-erase notes.
            </p>
          </div>

          {/* Mode switcher */}
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2">
            <button
              type="button"
              onClick={() => setDemoMode("write")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                demoMode === "write"
                  ? "bg-[#DF500D] text-[#FFFFFF]"
                  : "border border-[#F8F6F2]/25 text-[#F8F6F2]/80 hover:border-[#F8F6F2]"
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              Write & Erase
            </button>
            <button
              type="button"
              onClick={() => setDemoMode("glide")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                demoMode === "glide"
                  ? "bg-[#DF500D] text-[#FFFFFF]"
                  : "border border-[#F8F6F2]/25 text-[#F8F6F2]/80 hover:border-[#F8F6F2]"
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5" />
              Mouse Glide
            </button>
            <button
              type="button"
              onClick={() => setDemoMode("photo")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                demoMode === "photo"
                  ? "bg-[#DF500D] text-[#FFFFFF]"
                  : "border border-[#F8F6F2]/25 text-[#F8F6F2]/80 hover:border-[#F8F6F2]"
              }`}
            >
              Studio Photo
            </button>
          </div>
        </div>

        {/* Interactive Mat Showcase Canvas */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8">
            <div className="relative bg-[#111111] p-4 sm:p-8 border border-[#F8F6F2]/10">
              {demoMode === "photo" && activeVariant ? (
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={activeVariant.image}
                    alt={`CRAFYOR Blueprint in ${activeVariant.name}`}
                    className="h-full w-full object-cover transition-opacity duration-500"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Live Interactive Mat — 4-edge white ruler markings + completely blank center */}
                  <div
                    className="relative mx-auto w-full transition-all duration-500 shadow-2xl overflow-hidden select-none"
                    style={{
                      backgroundColor: matSurfaceColor,
                      aspectRatio: sizeIdx === 0 ? "800 / 380" : "900 / 430",
                      borderRadius: "6px",
                    }}
                  >
                    {/* Top White Ruler Edge */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 inset-x-0 h-5 flex justify-between px-4 items-start"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to right, rgba(255,255,255,0.8) 0 1px, transparent 1px 10px)",
                        backgroundSize: "100% 7px",
                        backgroundRepeat: "no-repeat",
                      }}
                    >
                      <span className="mt-2 font-spec text-[9px] text-white/75">0</span>
                      <span className="mt-2 font-spec text-[9px] text-white/75">
                        {Math.round(maxWidthMm / 4)}
                      </span>
                      <span className="mt-2 font-spec text-[9px] text-white/75">
                        {Math.round(maxWidthMm / 2)} mm
                      </span>
                      <span className="mt-2 font-spec text-[9px] text-white/75">
                        {Math.round((maxWidthMm * 3) / 4)}
                      </span>
                      <span className="mt-2 font-spec text-[9px] text-white/75">
                        {maxWidthMm}
                      </span>
                    </div>

                    {/* Bottom White Ruler Edge */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 inset-x-0 h-5 flex justify-between px-4 items-end"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to right, rgba(255,255,255,0.8) 0 1px, transparent 1px 10px)",
                        backgroundSize: "100% 7px",
                        backgroundPosition: "bottom",
                        backgroundRepeat: "no-repeat",
                      }}
                    />

                    {/* Left White Ruler Edge */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 inset-y-0 w-5 flex flex-col justify-between py-4 items-start"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, rgba(255,255,255,0.8) 0 1px, transparent 1px 10px)",
                        backgroundSize: "7px 100%",
                        backgroundRepeat: "no-repeat",
                      }}
                    >
                      <span className="ml-2.5 font-spec text-[9px] text-white/75">0</span>
                      <span className="ml-2.5 font-spec text-[9px] text-white/75">
                        {maxHeightMm}
                      </span>
                    </div>

                    {/* Right White Ruler Edge */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 inset-y-0 w-5"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, rgba(255,255,255,0.8) 0 1px, transparent 1px 10px)",
                        backgroundSize: "7px 100%",
                        backgroundPosition: "right",
                        backgroundRepeat: "no-repeat",
                      }}
                    />

                    {/* Completely Blank Interactive Centre */}
                    <canvas
                      ref={canvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerLeave={() => {
                        handlePointerUp();
                        setMousePos((m) => ({ ...m, active: false }));
                      }}
                      className={`absolute inset-6 h-[calc(100%-3rem)] w-[calc(100%-3rem)] touch-none ${
                        demoMode === "write" ? "cursor-crosshair" : "cursor-none"
                      }`}
                    />

                    {/* Animated Wipe Bar when Erasing */}
                    {isErasing && (
                      <div
                        className="pointer-events-none absolute inset-y-2 w-12 bg-gradient-to-r from-transparent via-[#F8F6F2]/55 to-transparent"
                        style={{
                          animation: "wipeAcross 650ms ease-in-out forwards",
                        }}
                      />
                    )}

                    {/* Mouse Glide Reticle */}
                    {demoMode === "glide" && (
                      <div
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
                        style={{
                          left: `${mousePos.pctX}%`,
                          top: `${mousePos.pctY}%`,
                        }}
                      >
                        <div className="flex h-16 w-11 flex-col items-center justify-between rounded-2xl border border-[#F8F6F2]/70 bg-[#181818]/85 p-2 shadow-xl">
                          <div className="h-3 w-0.5 bg-[#DF500D]" />
                          <span className="font-spec text-[8px] text-[#F8F6F2]/75">GLIDE</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Demo Controls Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#F8F6F2]/10">
                    {demoMode === "write" ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-spec text-[11px] uppercase tracking-[0.14em] text-[#F8F6F2]/60">
                          Marker:
                        </span>
                        <button
                          type="button"
                          onClick={() => setInkColor("#F8F6F2")}
                          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs border ${
                            inkColor === "#F8F6F2"
                              ? "border-[#F8F6F2] text-[#F8F6F2]"
                              : "border-[#F8F6F2]/20 text-[#F8F6F2]/60"
                          }`}
                        >
                          <span className="h-2.5 w-2.5 rounded-full bg-[#F8F6F2]" />
                          White Chalk
                        </button>
                        <button
                          type="button"
                          onClick={() => setInkColor("#DF500D")}
                          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs border ${
                            inkColor === "#DF500D"
                              ? "border-[#DF500D] text-[#DF500D]"
                              : "border-[#F8F6F2]/20 text-[#F8F6F2]/60"
                          }`}
                        >
                          <span className="h-2.5 w-2.5 rounded-full bg-[#DF500D]" />
                          Orange Chalk
                        </button>
                      </div>
                    ) : (
                      <div className="font-spec text-xs text-[#F8F6F2]/80">
                        TRACKING COORDINATES:{" "}
                        <span className="text-[#DF500D]">
                          X {mousePos.xMm} mm · Y {mousePos.yMm} mm
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {demoMode === "write" && !hasInk && (
                        <button
                          type="button"
                          onClick={drawSampleNote}
                          className="inline-flex items-center gap-1.5 border border-[#F8F6F2]/25 px-3 py-1.5 text-xs uppercase tracking-[0.12em] hover:border-[#F8F6F2]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Sample Note
                        </button>
                      )}
                      {demoMode === "write" && (
                        <button
                          type="button"
                          onClick={handleErase}
                          className="inline-flex items-center gap-1.5 bg-[#F8F6F2] text-[#181818] px-3.5 py-1.5 text-xs uppercase tracking-[0.12em] hover:bg-[#DF500D] hover:text-[#FFFFFF] transition-colors"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                          Erase Surface
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Configuration Panel */}
          <div className="lg:col-span-4 space-y-8">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-spec text-xs uppercase tracking-[0.16em] text-[#F8F6F2]/60">
                  Writable Desk Mat
                </span>
                <span className="font-spec text-2xl text-[#F8F6F2]">{formatINR(totalPrice)}</span>
              </div>
              <p className="mt-3 text-sm text-[#F8F6F2]/75 leading-relaxed">
                {product?.description}
              </p>
            </div>

            {/* Colour Selection */}
            {product && (
              <div>
                <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#F8F6F2]/60 mb-3">
                  Colourway — <span className="text-[#F8F6F2]">{activeVariant?.name}</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {product.variants.map((v, idx) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariantIdx(idx)}
                      className={`flex items-center gap-3 border px-4 py-3 text-left transition-colors ${
                        idx === variantIdx
                          ? "border-[#DF500D] bg-[#F8F6F2]/8"
                          : "border-[#F8F6F2]/20 hover:border-[#F8F6F2]/50"
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: v.hex }}
                      />
                      <span className="text-xs font-medium">{v.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selection */}
            {product?.sizes && (
              <div>
                <p className="font-spec text-[11px] uppercase tracking-[0.16em] text-[#F8F6F2]/60 mb-3">
                  Dimensions
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {product.sizes.map((sz, idx) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setSizeIdx(idx)}
                      className={`border px-4 py-3 text-left transition-colors ${
                        idx === sizeIdx
                          ? "border-[#DF500D] bg-[#F8F6F2]/8"
                          : "border-[#F8F6F2]/20 hover:border-[#F8F6F2]/50"
                      }`}
                    >
                      <p className="font-spec text-xs text-[#F8F6F2]">{sz.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#F8F6F2]/60">
                        {sz.priceDelta === 0 ? "Standard" : `+${formatINR(sz.priceDelta)}`}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Specifications Table */}
            <dl className="border-t border-[#F8F6F2]/15 pt-5 space-y-2.5">
              {(product?.specs ?? []).slice(0, 4).map((sp) => (
                <div key={sp.label} className="flex justify-between gap-4 text-xs">
                  <dt className="font-spec text-[#F8F6F2]/55">{sp.label}</dt>
                  <dd className="text-right text-[#F8F6F2]/90">{sp.value}</dd>
                </div>
              ))}
            </dl>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 pt-2">
              <MagneticButton
                type="button"
                disabled={!product || !activeVariant}
                onClick={() =>
                  product &&
                  activeVariant &&
                  addToCart(product.id, activeVariant.id, activeSize?.id ?? null, 1)
                }
                className="w-full bg-[#DF500D] py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium text-[#FFFFFF] hover:bg-[#F8F6F2] hover:text-[#181818] disabled:opacity-50 transition-colors"
              >
                Add to Bag — {formatINR(totalPrice)}
              </MagneticButton>
              <Link
                href={`/products/${product?.slug || "crafyor-blueprint"}`}
                className="w-full border border-[#F8F6F2]/30 py-3.5 px-6 text-center text-xs uppercase tracking-[0.18em] text-[#F8F6F2] hover:border-[#F8F6F2] transition-colors"
              >
                View Full Product Details
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes wipeAcross {
          0% {
            left: -10%;
          }
          100% {
            left: 110%;
          }
        }
      `}</style>
    </section>
  );
}
