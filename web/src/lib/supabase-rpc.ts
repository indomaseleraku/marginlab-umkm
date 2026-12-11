export const SUPABASE_URL = "https://qrrdfbdzcozjdaysfimi.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycmRmYmR6Y296amRheXNmaW1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDgwMjgsImV4cCI6MjEwNjc4NDAyOH0.gE9hqWfJ2jz56q-_3OMWCbKuRSto28OzcooD8jsb_MA";

export const DEFAULT_CHECKOUT_URL =
  "https://lynk.id/arkyma/dndwpkgmnmnq/checkout";

export const PRICING = {
  promoPrice: 9900,
  normalPrice: 19000,
  billingPeriod: "bulan",
} as const;

export class SupabaseRpcError extends Error {
  status: number;
  retryAfterSec?: number;
  requireOtp?: boolean;
  constructor(message: string, status: number, extra?: { retryAfterSec?: number; requireOtp?: boolean }) {
    super(message);
    this.name = "SupabaseRpcError";
    this.status = status;
    this.retryAfterSec = extra?.retryAfterSec;
    this.requireOtp = extra?.requireOtp;
  }
}

export function isTrustedCheckoutUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" && /(^|\.)lynk\.id$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function resolveCheckoutUrl(overrideUrl?: string | null): string {
  if (overrideUrl && isTrustedCheckoutUrl(overrideUrl)) {
    return overrideUrl.trim();
  }
  return DEFAULT_CHECKOUT_URL;
}

export interface CloudAccount {
  id: string;
  email: string;
  fullName: string;
  planTier: "demo" | "pro" | string;
  licenseCode?: string | null;
  proExpiresAt?: string | null;
}

export interface CloudSession {
  token: string;
  account: CloudAccount;
}

export async function callSupabaseRpc<T = Record<string, unknown>>(
  fnName: string,
  payload: Record<string, unknown>,
  timeoutMs = 14000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || data?.ok === false) {
      const msg =
        (data as { error?: string; message?: string; error_description?: string })?.error ||
        (data as { message?: string; error_description?: string })?.message ||
        (data as { error_description?: string })?.error_description ||
        `Gangguan server (${res.status})`;
      throw new SupabaseRpcError(msg, res.ok ? 400 : res.status, {
        requireOtp: Boolean(data?.requireOtp),
      });
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function requestEmailOtp(
  email: string,
  purpose: "claim" | "register" = "register",
  timeoutMs = 15000
): Promise<{ ok: boolean; message: string; expiresMinutes?: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ email, purpose }),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || data?.ok === false) {
      const msg =
        (data as { error?: string; message?: string })?.error ||
        (data as { message?: string })?.message ||
        `Gagal mengirim OTP (${res.status})`;
      throw new SupabaseRpcError(msg, res.status, {
        retryAfterSec: Number(data?.retryAfterSec || 0) || undefined,
      });
    }
    return {
      ok: true,
      message: String(data?.message || "Kode OTP 6 digit telah dikirim. Cek Inbox atau Spam."),
      expiresMinutes: Number(data?.expiresMinutes || 10),
    };
  } finally {
    clearTimeout(timer);
  }
}

export function triggerBase64Download(
  filename: string,
  mimeType: string,
  base64Content: string
): void {
  const binary = atob(base64Content);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
