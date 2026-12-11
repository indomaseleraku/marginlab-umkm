"use client";

import { useId } from "react";
import { cn } from "@/lib/format";

interface BrandMarkProps {
  compact?: boolean;
  showBadge?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, showBadge = false, className }: BrandMarkProps) {
  const gradId = useId();

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill={`url(#${gradId})`} />
        <rect x="6" y="6" width="52" height="52" rx="13" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
        <path
          d="M19 33.5L28 42.5L46 23"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-extrabold tracking-tight text-[var(--ink-primary)] text-base">
        SakuRapi
      </span>
      {showBadge && (
        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent-ink)]">
          v5.0
        </span>
      )}
    </span>
  );
}
