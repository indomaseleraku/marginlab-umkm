"use client";

import { motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/format";

interface ThemeToggleProps {
  compact?: boolean;
  responsiveLabel?: boolean;
  className?: string;
}

export function ThemeToggle({ compact = false, responsiveLabel = false, className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileTap={{ scale: 0.94 }}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] cursor-pointer",
        compact ? "h-9 w-9" : responsiveLabel ? "h-9 w-9 md:w-auto md:px-3.5" : "h-9 px-3.5",
        className
      )}
    >
      {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-teal-700" />}
      {!compact && (
        <span className={responsiveLabel ? "hidden md:inline" : undefined}>
          {isDark ? "Terang" : "Gelap"}
        </span>
      )}
    </motion.button>
  );
}
