"use client";

import React, { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { DailyPoint } from "@/lib/rust-engine";
import { formatRp, formatRpCompact } from "@/lib/format";

interface SpendingChartProps {
  points: DailyPoint[];
  safeDaily: number;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function SpendingChart({ points, safeDaily }: SpendingChartProps) {
  const reduced = useReducedMotion();
  const gradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 185;
  const padX = 16;
  const padTop = 20;
  const padBottom = 26;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const peakSpend = points.reduce((m, p) => Math.max(m, p.amount), 0);
  const maxSpend = Math.max(safeDaily * 1.25, peakSpend * 1.12, 100_000);

  const coords = points.map((p, idx) => {
    const x = padX + (points.length > 1 ? (idx / (points.length - 1)) * innerW : innerW / 2);
    const y = padTop + innerH - Math.min(1, Math.max(0, p.amount / maxSpend)) * innerH;
    return { ...p, x, y };
  });

  const linePath = buildSmoothPath(coords);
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
    <div className="app-card rounded-[22px] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2.5 mb-3">
        <div>
          <h3 className="text-sm font-extrabold text-[var(--ink-primary)]">
            Tren Pengeluaran 14 Hari
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-secondary)]">
            <span>
              Rata-rata{" "}
              <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                {formatRpCompact(avgDaily)}/hr
              </strong>
            </span>
            <span className="text-[var(--border-strong)]">·</span>
            <span>
              Puncak{" "}
              <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                {formatRpCompact(peakSpend)}
              </strong>
            </span>
          </div>
        </div>
        {activePoint && (
          <div className="rounded-full border border-teal-500/25 bg-[var(--accent-soft)]/60 px-3 py-1 text-[11px] font-mono tabular-nums">
            <span className="text-[var(--ink-secondary)]">{activePoint.label}: </span>
            <strong className="text-[var(--accent-ink)]">{formatRp(activePoint.amount)}</strong>
          </div>
        )}
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-44 select-none"
          role="img"
          aria-label="Grafik tren pengeluaran 14 hari terakhir"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.30" />
              <stop offset="85%" stopColor="#0D9488" stopOpacity="0.03" />
              <stop offset="100%" stopColor="#0D9488" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal guide gridlines */}
          {[0.25, 0.5, 0.75].map((ratio) => {
            const gy = padTop + innerH * ratio;
            return (
              <line
                key={ratio}
                x1={padX}
                y1={gy}
                x2={width - padX}
                y2={gy}
                stroke="currentColor"
                className="text-[var(--border-default)]"
                strokeWidth="0.75"
              />
            );
          })}

          {/* Safe-to-Spend dashed reference line */}
          {safeDaily > 0 && (
            <>
              <line
                x1={padX}
                y1={safeY}
                x2={width - padX}
                y2={safeY}
                stroke="#0D9488"
                strokeOpacity="0.55"
                strokeDasharray="5 5"
                strokeWidth="1.25"
              />
              <text
                x={width - padX}
                y={Math.max(12, safeY - 6)}
                textAnchor="end"
                fill="currentColor"
                className="fill-[var(--accent-ink)] text-[10px] font-mono font-bold"
              >
                Batas aman {formatRpCompact(safeDaily)}
              </text>
            </>
          )}

          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

          {linePath && (
            <motion.path
              d={linePath}
              fill="none"
              stroke="#0D9488"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            />
          )}

          {coords.map((pt, idx) => {
            const isActive = hoveredIdx === idx || (hoveredIdx === null && idx === coords.length - 1);
            const showTick = idx === 0 || idx === 4 || idx === 9 || idx === coords.length - 1;
            const isOverSafe = safeDaily > 0 && pt.amount > safeDaily;
            return (
              <g
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx)}
                className="cursor-pointer"
              >
                <rect x={pt.x - 16} y={padTop} width={32} height={innerH + 20} fill="transparent" />
                {isActive && (
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={pt.x}
                    y2={padTop + innerH}
                    stroke="#0D9488"
                    strokeOpacity="0.28"
                    strokeDasharray="2 3"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : 2.5}
                  fill={isActive ? "#FFFFFF" : isOverSafe ? "#E11D48" : "#0D9488"}
                  stroke={isOverSafe ? "#E11D48" : "#0D9488"}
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
