/** Formatting helpers. All user-facing dates use Asia/Jakarta (WIB). */

export const WIB_TIME_ZONE = "Asia/Jakarta";

/** Format a number as Indonesian Rupiah, e.g. 1000000 -> "Rp1.000.000". */
export function formatIDR(value: number): string {
  if (!Number.isFinite(value)) return "–";
  const sign = value < 0 ? "-" : "";
  const digits = Math.round(Math.abs(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp${digits}`;
}

/** Format a fraction as a signed percentage, e.g. 0.1234 -> "+12,34%". */
export function formatPct(fraction: number, decimals = 2): string {
  if (!Number.isFinite(fraction)) return "–";
  const pct = (fraction * 100).toFixed(decimals).replace(".", ",");
  return `${fraction > 0 ? "+" : ""}${pct}%`;
}

/** Format a date in WIB as "YYYY-MM-DD HH:mm WIB". */
export function formatWIB(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")} WIB`;
}
