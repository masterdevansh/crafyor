"use client";

import React, { useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { useReducedMotion } from "framer-motion";

interface Product360ViewerProps {
  images: string[];
  productName: string;
}

export function Product360Viewer({ images, productName }: Product360ViewerProps) {
  const prefersReduced = useReducedMotion();
  const [angle, setAngle] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const startAngleRef = useRef(0);

  const uniqueImages = Array.from(new Set(images));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    startXRef.current = e.clientX;
    startAngleRef.current = angle;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - startXRef.current;
    const nextAngle = Math.round((startAngleRef.current + dx * 0.85 + 360) % 360);
    setAngle(nextAngle);
    const frameIndex = Math.floor((nextAngle / 360) * uniqueImages.length) % uniqueImages.length;
    setActiveIdx(frameIndex);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  // Subtle 3D perspective tilt derived from scrub angle
  const tiltY = prefersReduced ? 0 : Math.sin((angle * Math.PI) / 180) * 14;
  const tiltX = prefersReduced ? 0 : Math.cos((angle * Math.PI) / 180) * 4;

  return (
    <div className="space-y-4">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative aspect-[4/5] w-full overflow-hidden bg-[#EFECE6] select-none touch-pan-y ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ perspective: "1200px" }}
      >
        <img
          src={uniqueImages[activeIdx]}
          alt={`${productName} studio angle ${angle}°`}
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-150 ease-out"
          style={{
            transform: prefersReduced
              ? undefined
              : `rotateY(${tiltY}deg) rotateX(${tiltX}deg) scale(1.03)`,
          }}
        />

        {/* Interactive 360 indicator */}
        <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 bg-[#181818]/85 px-3 py-1.5 font-spec text-[11px] uppercase tracking-[0.14em] text-[#F8F6F2]">
            <RotateCw className="h-3.5 w-3.5 text-[#DF500D]" />
            Drag to Inspect · {angle}°
          </span>
          <span className="bg-[#F8F6F2]/90 px-2.5 py-1 font-spec text-[10px] text-[#181818]">
            VIEW {activeIdx + 1}/{uniqueImages.length}
          </span>
        </div>
      </div>

      {/* Thumbnail & angle scrubber */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-2">
          {uniqueImages.map((src, idx) => (
            <button
              key={src + idx}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setAngle(Math.round((idx / uniqueImages.length) * 360));
              }}
              className={`h-16 w-14 overflow-hidden border transition-all ${
                idx === activeIdx
                  ? "border-[#DF500D] ring-1 ring-[#DF500D]"
                  : "border-[#181818]/15 opacity-70 hover:opacity-100"
              }`}
            >
              <img src={src} alt={`${productName} thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>

        <input
          type="range"
          min={0}
          max={359}
          value={angle}
          aria-label="Rotate product preview angle"
          onChange={(e) => {
            const next = Number(e.target.value);
            setAngle(next);
            setActiveIdx(Math.floor((next / 360) * uniqueImages.length) % uniqueImages.length);
          }}
          className="w-28 sm:w-40 accent-[#DF500D] cursor-pointer"
        />
      </div>
    </div>
  );
}
