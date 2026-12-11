export interface CategoryMeta {
  id: string;
  name: string;
  shortName: string;
  group: "needs" | "wants" | "debt" | "savings" | "income";
}

export const CATEGORIES: readonly CategoryMeta[] = [
  { id: "makan", name: "Makan & Ngopi Harian", shortName: "Makan", group: "needs" },
  { id: "transport", name: "Transport, BBM & Parkir", shortName: "Transport", group: "needs" },
  { id: "hunian", name: "Kos / KPR, Listrik & WiFi", shortName: "Hunian", group: "needs" },
  { id: "keluarga", name: "Kesehatan, Ortu & Sosial", shortName: "Keluarga", group: "needs" },
  { id: "belanja", name: "Belanja, Hiburan & Gaya Hidup", shortName: "Belanja", group: "wants" },
  { id: "cicilan", name: "Cicilan, PayLater & Utang", shortName: "Cicilan", group: "debt" },
  { id: "tabungan", name: "Tabungan & Investasi", shortName: "Tabungan", group: "savings" },
  { id: "gaji", name: "Gaji, Bonus & Freelance", shortName: "Pemasukan", group: "income" },
] as const;

export function getCategoryMeta(id: string): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

const rpFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRp(value: number): string {
  return rpFormatter.format(Math.round(Number(value) || 0));
}

export function formatRpCompact(value: number): string {
  const n = Math.round(Number(value) || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(2).replace(".", ",")} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return formatRp(n);
}

export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(" ");
}
