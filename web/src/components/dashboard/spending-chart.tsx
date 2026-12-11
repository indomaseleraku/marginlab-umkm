"use client";

import React, { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { DailyPoint } from "@/lib/rust-engine";
import { formatRp, formatRpCompact } from "@/lib/format";

interface SpendingChartProps {
  points: DailyPoint[];
  safeDaily: number;
}

export function SpendingChart({ points, safeDaily }: SpendingChartProps) {
  const reduced = useReducedMotion();
  const gradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 165;
  const padX = 16;
  const padTop = 18;
  const padBottom = 26;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const maxSpend = Math.max(
    safeDaily * 1.25,
    ...points.map((p) => p.amount),
    100_000
  );

  const coords = points.map((p, idx) => {
    const x = padX + (points.length > 1 ? (idx / (points.length - 1)) * innerW : innerW / 2);
    const y = padTop + innerH - (p.amount / maxSpend) * innerH;
    return { ...p, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  const safeY = padTop + innerH - (Math.min(safeDaily, maxSpend) / maxSpend) * innerH;
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];
  const avgDaily =
    points.length > 0
      ? Math.round(points.reduce((sum, p) => sum + p.amount, 0) / points.length)
      : 0;

  return (
    <div className="prism-surface rounded-[20px] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-extrabold text-[var(--ink-primary)]">
            Tren Pengeluaran 14 Hari
          </h3>
          <p className="text-[11px] text-[var(--ink-secondary)]">
            Rata-rata <span className="font-mono font-bold tabular-nums">{formatRpCompact(avgDaily)}/hari</span>
          </p>
        </div>
        {activePoint && (
          <div className="rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1 text-[11px] font-mono tabular-nums">
            <span className="text-[var(--ink-secondary)]">{activePoint.label}: </span>
            <strong className="text-[var(--ink-primary)]">{formatRp(activePoint.amount)}</strong>
          </div>
        )}
      </div>

      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 select-none" role="img" aria-label="Grafik tren pengeluaran 14 hari terakhir">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0D9488" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Safe-to-Spend dashed reference line */}
          <line
            x1={padX}
            y1={safeY}
            x2={width - padX}
            y2={safeY}
            stroke="#0D9488"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1.25"
          />
          <text
            x={width - padX}
            y={Math.max(12, safeY - 5)}
            textAnchor="end"
            fill="currentColor"
            className="fill-[var(--accent-ink)] text-[10px] font-mono"
          >
            Batas aman {formatRpCompact(safeDaily)}
          </text>

          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

          {linePath && (
            <motion.path
              d={linePath}
              fill="none"
              stroke="#0D9488"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.75, ease: "easeOut" }}
            />
          )}

          {coords.map((pt, idx) => {
            const isActive = hoveredIdx === idx || (hoveredIdx === null && idx === coords.length - 1);
            const showTick = idx === 0 || idx === 4 || idx === 9 || idx === coords.length - 1;
            return (
              <g
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx)}
                className="cursor-pointer"
              >
                <rect x={pt.x - 16} y={padTop} width={32} height={innerH + 20} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 4.5 : 2.5}
                  fill={isActive ? "#FFFFFF" : "#0D9488"}
                  stroke="#0D9488"
                  strokeWidth={isActive ? 2.5 : 1}
                />
                {showTick && (
                  <text
                    x={pt.x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-[var(--ink-muted)] text-[10px] font-mono"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
