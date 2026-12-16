/**
 * Dollar-cost averaging (DCA) simulator on historical daily closes.
 * Buys a fixed Rupiah amount on the first trading day of each month. Pure, no I/O.
 * This is a what-if on past data only; it never places orders.
 */
import { maxDrawdown } from "@/lib/analysis/indicators";

export const DEFAULT_MONTHLY_IDR = 1_000_000;
export const DEFAULT_LOSS_TOLERANCE = 0.2; // 20%

export interface DcaInput {
  dates: string[]; // YYYY-MM-DD, oldest first
  closes: number[]; // in the asset's currency
  /** IDR per 1 unit of the asset's currency, by date. Omit (or use 1) for IDR assets. */
  fxByDate?: Record<string, number>;
  /** Fallback FX when a date is missing in fxByDate. */
  fxFallback?: number;
  monthlyAmount: number; // IDR
  lossTolerance: number; // 0..1, e.g. 0.2 = can accept a 20% paper loss
}

export interface DcaBuy {
  date: string;
  priceIdr: number;
  units: number;
  amount: number;
}

export interface DcaResult {
  buys: DcaBuy[];
  invested: number;
  value: number;
  profit: number;
  returnPct: number; // value / invested - 1
  /** Worst paper result over the period (value/invested - 1), negative = loss. */
  worstReturn: number;
  worstReturnDate: string | null;
  /** First date the paper loss went beyond the loss tolerance, or null. */
  toleranceBreachedOn: string | null;
  maxDrawdown: number; // of portfolio value
  series: { dates: string[]; invested: number[]; value: number[] };
}

export function simulateDca(input: DcaInput): DcaResult | null {
  const { dates, closes, fxByDate, fxFallback = 1, monthlyAmount, lossTolerance } = input;
  if (dates.length !== closes.length || dates.length < 2 || !(monthlyAmount > 0)) return null;

  let lastFx = fxFallback;
  const buys: DcaBuy[] = [];
  const invested: number[] = [];
  const value: number[] = [];
  let units = 0;
  let total = 0;
  let worstReturn = 0;
  let worstReturnDate: string | null = null;
  let toleranceBreachedOn: string | null = null;
  let lastMonth = "";

  for (let i = 0; i < dates.length; i++) {
    const fx = fxByDate?.[dates[i]];
    if (fx && fx > 0) lastFx = fx;
    const priceIdr = closes[i] * lastFx;
    const month = dates[i].slice(0, 7);
    if (month !== lastMonth) {
      lastMonth = month;
      const u = monthlyAmount / priceIdr;
      units += u;
      total += monthlyAmount;
      buys.push({ date: dates[i], priceIdr, units: u, amount: monthlyAmount });
    }
    const v = units * priceIdr;
    invested.push(total);
    value.push(v);
    const r = v / total - 1;
    if (r < worstReturn) {
      worstReturn = r;
      worstReturnDate = dates[i];
    }
    if (toleranceBreachedOn === null && r < -lossTolerance) toleranceBreachedOn = dates[i];
  }

  const finalValue = value[value.length - 1];
  return {
    buys,
    invested: total,
    value: finalValue,
    profit: finalValue - total,
    returnPct: finalValue / total - 1,
    worstReturn,
    worstReturnDate,
    toleranceBreachedOn,
    maxDrawdown: maxDrawdown(value),
    series: { dates, invested, value },
  };
}

/** Parse and clamp form input so bad query strings can't break the page. */
export function parseDcaParams(raw: { amount?: string; tolerance?: string }): { monthlyAmount: number; lossTolerance: number } {
  const amount = Number(String(raw.amount ?? "").replace(/[^\d]/g, ""));
  const tolPct = Number(raw.tolerance);
  return {
    monthlyAmount: Number.isFinite(amount) && amount >= 10_000 ? Math.min(amount, 1_000_000_000) : DEFAULT_MONTHLY_IDR,
    lossTolerance: Number.isFinite(tolPct) && tolPct >= 1 && tolPct <= 90 ? tolPct / 100 : DEFAULT_LOSS_TOLERANCE,
  };
}
