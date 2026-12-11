import * as THREE from "three";
import { formatRp } from "@/lib/format";

export interface CardFaceData {
  safeDaily: number;
  daysRemaining: number;
  cycleLabel: string;
  activeTitle: string;
  activeAmountText: string;
  isDark: boolean;
}

/**
 * Draws a crisp 2x retina (1024x640) SakuRapi Virtual Card texture directly onto the 3D card mesh
 * so the 3D card itself carries live real financial telemetry with studio specular reflections.
 */
export function paintCardFaceCanvas(
  canvas: HTMLCanvasElement,
  data: CardFaceData
): void {
  const w = 1024;
  const h = 640;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Rich iridescent deep emerald -> teal -> oceanic slate card gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (data.isDark) {
    bg.addColorStop(0, "#052E2B");
    bg.addColorStop(0.5, "#0B4F4A");
    bg.addColorStop(1, "#0F2942");
  } else {
    bg.addColorStop(0, "#064E3B");
    bg.addColorStop(0.48, "#0D9488");
    bg.addColorStop(1, "#0369A1");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft diagonal prism light bands
  const sheen = ctx.createLinearGradient(120, 0, 860, h);
  sheen.addColorStop(0, "rgba(255,255,255,0.0)");
  sheen.addColorStop(0.42, "rgba(255,255,255,0.16)");
  sheen.addColorStop(0.54, "rgba(167,243,208,0.08)");
  sheen.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Architectural topographic contour rings (subtle fintech banknote texture)
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.085)";
  ctx.lineWidth = 2;
  for (let r = 130; r <= 540; r += 58) {
    ctx.beginPath();
    ctx.arc(880, 140, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Inner luminous glass rim
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 4;
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 36);
  ctx.stroke();

  // Top-left SakuRapi mark + wordmark
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  roundRectPath(ctx, 64, 58, 56, 56, 16);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 5.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(80, 88);
  ctx.lineTo(90, 98);
  ctx.lineTo(107, 77);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 32px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("SakuRapi", 136, 97);

  // Top-right RUST WASM pill
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRectPath(ctx, 738, 62, 222, 46, 23);
  ctx.fill();
  ctx.fillStyle = "#6EE7B7";
  ctx.beginPath();
  ctx.arc(766, 85, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ECFDF5";
  ctx.font = "700 20px 'JetBrains Mono', monospace";
  ctx.fillText("RUST i64 CORE", 785, 92);
  ctx.restore();

  // Brushed metallic gold EMV chip
  ctx.save();
  const chipGrad = ctx.createLinearGradient(64, 152, 164, 226);
  chipGrad.addColorStop(0, "#FEF3C7");
  chipGrad.addColorStop(0.5, "#F59E0B");
  chipGrad.addColorStop(1, "#D97706");
  ctx.fillStyle = chipGrad;
  roundRectPath(ctx, 64, 154, 102, 74, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(120, 53, 15, 0.42)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(64, 191);
  ctx.lineTo(166, 191);
  ctx.moveTo(100, 154);
  ctx.lineTo(100, 228);
  ctx.moveTo(132, 154);
  ctx.lineTo(132, 228);
  ctx.stroke();
  ctx.restore();

  // Contactless wave arcs next to chip
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.68)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(196, 191, 16 + i * 11, -0.75, 0.75);
    ctx.stroke();
  }
  ctx.restore();

  // Main Safe-to-Spend live figure
  ctx.fillStyle = "#A7F3D0";
  ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("SAFE-TO-SPEND HARI INI", 64, 304);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 84px 'JetBrains Mono', monospace";
  ctx.fillText(formatRp(data.safeDaily), 60, 404, w - 120);

  // Active live category pill (never truncates the Rupiah amount)
  const cleanLabel =
    data.activeTitle.length > 20 ? `${data.activeTitle.slice(0, 19)}…` : data.activeTitle;
  const pillText = data.activeAmountText ? `${cleanLabel} · ${data.activeAmountText}` : cleanLabel;
  ctx.save();
  ctx.font = "600 21px 'JetBrains Mono', monospace";
  const measuredW = Math.min(w - 128, Math.max(320, Math.ceil(ctx.measureText(pillText).width) + 48));
  ctx.fillStyle = "rgba(6, 78, 59, 0.55)";
  roundRectPath(ctx, 64, 434, measuredW, 46, 23);
  ctx.fill();
  ctx.strokeStyle = "rgba(110, 231, 183, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#D1FAE5";
  ctx.fillText(pillText, 86, 464, measuredW - 44);
  ctx.restore();

  // Bottom footer bar: cycle & countdown
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 518);
  ctx.lineTo(w - 64, 518);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(data.cycleLabel, 64, 568);

  ctx.fillStyle = "#A7F3D0";
  ctx.font = "700 26px 'JetBrains Mono', monospace";
  const rightText = `${data.daysRemaining} HARI LAGI`;
  const m = ctx.measureText(rightText);
  ctx.fillText(rightText, w - 64 - m.width, 568);
}

export function createCardBackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 320);
    grad.addColorStop(0, "#042F2E");
    grad.addColorStop(1, "#0F172A");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 44, 512, 54);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(36, 134, 280, 36);
    ctx.fillStyle = "#5EEAD4";
    ctx.font = "700 18px 'JetBrains Mono', monospace";
    ctx.fillText("ZERO-TRUST CLOUD SYNC", 36, 236);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("sakurapi.kimyekaardiansyah.my.id", 36, 268);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
