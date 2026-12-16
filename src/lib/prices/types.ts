export interface PriceQuote {
  symbol: string;
  priceUsd: number;
  priceIdr: number | null;
  /** 24h change as a fraction, e.g. 0.012 = +1.2%. */
  change24h: number | null;
}

/** Result of a price lookup. Never throws: on failure, quotes is empty and error explains why. */
export interface PriceResult {
  quotes: PriceQuote[];
  source: string;
  fetchedAt: string; // ISO timestamp
  error: string | null;
}
