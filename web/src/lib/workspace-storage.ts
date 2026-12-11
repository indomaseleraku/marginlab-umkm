import { buildEmptyWorkspace } from "./seed-workspace";
import { STORAGE_KEYS } from "./storage-keys";
import type { WorkspaceData } from "./rust-engine";
import { SupabaseRpcError, type CloudSession } from "./supabase-rpc";

export function readStoredWorkspace(): WorkspaceData {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORKSPACE) || "null");
    if (raw && Array.isArray(raw.wallets) && Array.isArray(raw.transactions) && raw.settings) {
      return raw as WorkspaceData;
    }
  } catch {
    // ignore corrupt storage
  }
  return buildEmptyWorkspace();
}

export function saveStoredWorkspace(next: WorkspaceData): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKSPACE, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
}

export function clearStoredWorkspace(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.WORKSPACE);
  } catch {
    // ignore storage error
  }
}

export function readStoredSession(): CloudSession | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.CLOUD_SESSION) || "null");
    if (raw?.token && raw?.account?.email) return raw as CloudSession;
  } catch {
    // ignore corrupt session
  }
  return null;
}

export function saveStoredSession(sess: CloudSession | null): void {
  try {
    if (sess) {
      localStorage.setItem(STORAGE_KEYS.CLOUD_SESSION, JSON.stringify(sess));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CLOUD_SESSION);
    }
  } catch {
    // ignore storage quota
  }
}

export function isSessionExpiredError(err: unknown): boolean {
  if (err instanceof SupabaseRpcError && err.status >= 400 && err.status < 500) return true;
  const msg = String(err instanceof Error ? err.message : "").toLowerCase();
  return (
    msg.includes("sesi") ||
    msg.includes("kadaluarsa") ||
    msg.includes("berakhir") ||
    msg.includes("tidak valid") ||
    msg.includes("invalid input syntax") ||
    msg.includes("unauthorized") ||
    msg.includes("401")
  );
}
