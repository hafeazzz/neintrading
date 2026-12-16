/** Map headlines to watchlist assets and give a simple keyword sentiment (English + Indonesian). */

export const ASSET_KEYWORDS: Record<string, string[]> = {
  BTC: ["bitcoin", "btc"],
  ETH: ["ethereum", "ether", "eth"],
  AAPL: ["apple", "iphone", "aapl"],
  MSFT: ["microsoft", "msft", "azure"],
  NVDA: ["nvidia", "nvda"],
  "BBCA.JK": ["bbca", "bank central asia", "bca"],
  "BBRI.JK": ["bbri", "bank rakyat indonesia", "bri"],
  "TLKM.JK": ["tlkm", "telkom", "telkomsel"],
};

const POSITIVE = new Set([
  "surge", "surges", "rally", "rallies", "gain", "gains", "beat", "beats", "record", "growth", "upgrade",
  "upgraded", "bullish", "profit", "rise", "rises", "soar", "soars", "strong", "outperform", "buyback",
  "dividend", "rebound", "jump", "jumps", "naik", "menguat", "melonjak", "laba", "untung", "tumbuh",
  "rekor", "positif", "dividen", "optimis", "melesat", "meroket", "pulih", "penguatan",
]);
const NEGATIVE = new Set([
  "fall", "falls", "drop", "drops", "plunge", "plunges", "slump", "loss", "losses", "miss", "misses",
  "downgrade", "downgraded", "bearish", "decline", "declines", "weak", "lawsuit", "fraud", "recession",
  "crash", "selloff", "tumble", "tumbles", "layoffs", "probe", "hack", "turun", "melemah", "anjlok", "rugi",
  "merosot", "negatif", "koreksi", "resesi", "pelemahan", "tekanan", "ambruk",
]);

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function tagSymbols(text: string, symbols: string[]): string[] {
  const t = text.toLowerCase();
  return symbols.filter((sym) =>
    (ASSET_KEYWORDS[sym] ?? [sym.split(".")[0].toLowerCase()]).some((k) =>
      new RegExp(`(^|[^a-z0-9])${escapeRe(k)}([^a-z0-9]|$)`).test(t),
    ),
  );
}

export function sentimentScore(text: string): number {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  let pos = 0;
  let neg = 0;
  for (const w of words) {
    if (POSITIVE.has(w)) pos++;
    else if (NEGATIVE.has(w)) neg++;
  }
  return pos + neg === 0 ? 0 : (pos - neg) / (pos + neg);
}
