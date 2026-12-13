import React from "react";
import { SiteNavbar } from "@/components/marketing/site-navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { PageTransition } from "@/components/motion/page-transition";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing-shell min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteNavbar />
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <SiteFooter />
    </div>
  );
}
