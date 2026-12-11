"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/format";
import { useWorkspace } from "@/lib/workspace-store";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", desc: "Ringkasan & demo interaktif" },
  { href: "/fitur/", label: "Fitur", desc: "Coba catat cepat & modul lengkap" },
  { href: "/simulator/", label: "Simulator", desc: "Cek kesehatan gaji bulanan" },
  { href: "/harga/", label: "Harga", desc: "Paket Pro Rp 9.900/bln & FAQ" },
  { href: "/masuk/", label: "Masuk", desc: "Login member & klaim akses" },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  const normPath = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const normHref = href.endsWith("/") ? href : `${href}/`;
  if (normHref === "/") return normPath === "/";
  return normPath.startsWith(normHref);
}

export function SiteNavbar() {
  const pathname = usePathname() || "/";
  const { isPro } = useWorkspace();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Body scroll lock, Escape key, and focus return to burger button
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        burgerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-xl">
            <BrandMark showBadge />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)]/75 p-1">
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active ? "text-[var(--ink-primary)]" : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="site-nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-sm border border-[var(--border-default)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle responsiveLabel />
            <Link
              href={isPro ? "/app/" : "/harga/"}
              className="btn-prism hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-transform active:scale-95"
            >
              <span>{isPro ? "Buka Aplikasi" : "Langganan Pro"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              ref={burgerRef}
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-expanded={drawerOpen}
              aria-controls="mobile-site-drawer"
              aria-label={drawerOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--ink-primary)] md:hidden cursor-pointer"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="mobile-site-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu halaman SakuRapi"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 md:hidden bg-slate-950/50 backdrop-blur-sm"
            onClick={() => {
              setDrawerOpen(false);
              burgerRef.current?.focus();
            }}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto flex h-full w-[86%] max-w-sm flex-col bg-[var(--bg-surface)] p-5 shadow-2xl border-l border-[var(--border-default)]"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border-default)]">
                <BrandMark compact showBadge />
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    burgerRef.current?.focus();
                  }}
                  aria-label="Tutup menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--ink-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-1 flex-col gap-2 overflow-y-auto">
                {NAV_ITEMS.map((item, idx) => {
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.04 * idx, type: "spring", stiffness: 340, damping: 28 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-2xl border p-3.5 transition-colors",
                          active
                            ? "border-teal-500/45 bg-[var(--accent-soft)]/60 text-[var(--ink-primary)]"
                            : "border-[var(--border-default)] bg-[var(--bg-canvas)]/60 text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                        )}
                      >
                        <div>
                          <div className="text-sm font-bold">{item.label}</div>
                          <div className="text-xs text-[var(--ink-secondary)]">{item.desc}</div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[var(--border-default)] flex flex-col gap-2.5">
                <Link
                  href={isPro ? "/app/" : "/harga/"}
                  onClick={() => setDrawerOpen(false)}
                  className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold"
                >
                  <span>{isPro ? "Buka Aplikasi SakuRapi" : "Langganan Pro Rp 9.900/bln"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!isPro && (
                  <Link
                    href="/masuk/"
                    onClick={() => setDrawerOpen(false)}
                    className="text-center text-xs font-bold text-[var(--accent-ink)] hover:underline"
                  >
                    Sudah berlangganan? Masuk / Klaim
                  </Link>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
