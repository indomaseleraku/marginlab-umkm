"use client";

import React from "react";
import {
  Banknote,
  CarFront,
  CreditCard,
  HeartHandshake,
  Home,
  PiggyBank,
  ShoppingBag,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

interface CategoryVisual {
  icon: LucideIcon;
  bgClass: string;
  textClass: string;
}

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  makan: {
    icon: UtensilsCrossed,
    bgClass: "bg-amber-500/15 dark:bg-amber-400/15",
    textClass: "text-amber-700 dark:text-amber-300",
  },
  transport: {
    icon: CarFront,
    bgClass: "bg-sky-500/15 dark:bg-sky-400/15",
    textClass: "text-sky-700 dark:text-sky-300",
  },
  hunian: {
    icon: Home,
    bgClass: "bg-indigo-500/15 dark:bg-indigo-400/15",
    textClass: "text-indigo-700 dark:text-indigo-300",
  },
  keluarga: {
    icon: HeartHandshake,
    bgClass: "bg-pink-500/15 dark:bg-pink-400/15",
    textClass: "text-pink-700 dark:text-pink-300",
  },
  belanja: {
    icon: ShoppingBag,
    bgClass: "bg-violet-500/15 dark:bg-violet-400/15",
    textClass: "text-violet-700 dark:text-violet-300",
  },
  cicilan: {
    icon: CreditCard,
    bgClass: "bg-rose-500/15 dark:bg-rose-400/15",
    textClass: "text-rose-700 dark:text-rose-300",
  },
  tabungan: {
    icon: PiggyBank,
    bgClass: "bg-emerald-500/15 dark:bg-emerald-400/15",
    textClass: "text-emerald-700 dark:text-emerald-300",
  },
  gaji: {
    icon: Banknote,
    bgClass: "bg-teal-500/15 dark:bg-teal-400/15",
    textClass: "text-teal-700 dark:text-teal-300",
  },
};

export function getCategoryVisual(categoryId: string): CategoryVisual {
  return CATEGORY_VISUALS[categoryId] ?? CATEGORY_VISUALS.makan;
}

interface CategoryBadgeProps {
  categoryId: string;
  size?: "sm" | "md";
}

export function CategoryBadge({ categoryId, size = "md" }: CategoryBadgeProps) {
  const visual = getCategoryVisual(categoryId);
  const Icon = visual.icon;
  const box = size === "sm" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl";
  const ico = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${box} ${visual.bgClass} ${visual.textClass}`}
    >
      <Icon className={ico} />
    </span>
  );
}
