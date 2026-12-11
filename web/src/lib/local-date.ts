/**
 * Returns local calendar date (YYYY-MM-DD) using the user's browser timezone (e.g. WIB/WITA/WIT),
 * avoiding the UTC off-by-one bug caused by Date.prototype.toISOString() between 00:00 and 07:00 WIB.
 */
export function getLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getLocalIsoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalIsoDate(d);
}

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatIsoShortId(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  if (!Number.isFinite(day) || monthIdx < 0 || monthIdx > 11) return iso;
  return `${day} ${MONTHS_ID[monthIdx]}`;
}
