import { annualizedVolatility, last, macd, maxDrawdown, rsi, sma, ema, drawdownSeries, type Series } from "./indicators";

export interface AnalysisSeries {
  sma20: Series;
  sma50: Series;
  ema20: Series;
  rsi14: Series;
  macd: Series;
  macdSignal: Series;
  macdHist: Series;
  drawdown: number[];
}

export interface AnalysisSnapshot {
  lastClose: number;
  sma20: number | null;
  sma50: number | null;
  ema20: number | null;
  rsi14: number | null;
  macd: number | null;
  macdSignal: number | null;
  volatility: number | null; // annualized
  maxDrawdown: number;
  currentDrawdown: number;
  /** Plain-language reading of the indicators; descriptive, not advice. */
  notes: string[];
}

export function analysisSeries(closes: number[]): AnalysisSeries {
  const m = macd(closes);
  return {
    sma20: sma(closes, 20),
    sma50: sma(closes, 50),
    ema20: ema(closes, 20),
    rsi14: rsi(closes, 14),
    macd: m.macd,
    macdSignal: m.signal,
    macdHist: m.histogram,
    drawdown: drawdownSeries(closes),
  };
}

export function analysisSnapshot(closes: number[], periodsPerYear: number): AnalysisSnapshot | null {
  if (closes.length < 2) return null;
  const s = analysisSeries(closes);
  const snap: AnalysisSnapshot = {
    lastClose: closes[closes.length - 1],
    sma20: last(s.sma20),
    sma50: last(s.sma50),
    ema20: last(s.ema20),
    rsi14: last(s.rsi14),
    macd: last(s.macd),
    macdSignal: last(s.macdSignal),
    volatility: annualizedVolatility(closes, periodsPerYear),
    maxDrawdown: maxDrawdown(closes),
    currentDrawdown: s.drawdown[s.drawdown.length - 1],
    notes: [],
  };
  const n = snap.notes;
  if (snap.sma20 !== null && snap.sma50 !== null) {
    n.push(
      snap.sma20 > snap.sma50
        ? "SMA20 di atas SMA50: tren jangka pendek sedang naik."
        : "SMA20 di bawah SMA50: tren jangka pendek sedang turun.",
    );
  }
  if (snap.rsi14 !== null) {
    if (snap.rsi14 >= 70) n.push(`RSI ${snap.rsi14.toFixed(0)}: jenuh beli (overbought), rawan koreksi.`);
    else if (snap.rsi14 <= 30) n.push(`RSI ${snap.rsi14.toFixed(0)}: jenuh jual (oversold), bisa memantul tapi belum pasti.`);
    else n.push(`RSI ${snap.rsi14.toFixed(0)}: netral.`);
  }
  if (snap.macd !== null && snap.macdSignal !== null) {
    n.push(snap.macd > snap.macdSignal ? "MACD di atas garis sinyal: momentum menguat." : "MACD di bawah garis sinyal: momentum melemah.");
  }
  if (snap.currentDrawdown < -0.2) n.push(`Harga ${Math.round(-snap.currentDrawdown * 100)}% di bawah puncak 1 tahun.`);
  return snap;
}
