"use client";

import React, { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { cn } from "@/lib/format";

interface TiltPrismCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Interactive Frost Glass Prism 3D tilt surface for Dashboard Safe-to-Spend card.
 * Uses pure GPU-composited transform & radial specular glare; falls back to static on touch/reduced-motion.
 */
export function TiltPrismCard({ children, className }: TiltPrismCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(35);

  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24 });
  const glareBg = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.42), transparent 58%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 10);
    rawX.set((0.5 - py) * 9);
    glareX.set(px * 100);
    glareY.set(py * 100);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
    glareX.set(50);
    glareY.set(35);
  };

  return (
    <div style={{ perspective: "1100px" }} className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-[26px] bg-gradient-to-br from-emerald-400/25 via-teal-400/20 to-sky-400/25 blur-xl opacity-75"
      />
      <motion.div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={reduced ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={cn(
          "prism-glass-card relative overflow-hidden rounded-[22px] p-5 sm:p-6 transition-shadow",
          className
        )}
      >
        {!reduced && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-20"
          />
        )}
        <div className="relative z-10">{children}</div>
      </motion.div>
    </div>
  );
}
