/** Asset universe. Prices will come from free public sources (roadmap step 2). */

export type AssetClass = "crypto" | "us-stock" | "idx-stock";

export interface Asset {
  symbol: string; // canonical symbol, e.g. "BTC", "AAPL", "BBCA.JK"
  name: string;
  assetClass: AssetClass;
  currency: "USD" | "IDR";
  /** CoinGecko coin id (crypto only), used for free public price data. */
  coingeckoId?: string;
}

export const DEFAULT_WATCHLIST: Asset[] = [
  { symbol: "BTC", name: "Bitcoin", assetClass: "crypto", currency: "USD", coingeckoId: "bitcoin" },
  { symbol: "ETH", name: "Ethereum", assetClass: "crypto", currency: "USD", coingeckoId: "ethereum" },
  { symbol: "AAPL", name: "Apple", assetClass: "us-stock", currency: "USD" },
  { symbol: "MSFT", name: "Microsoft", assetClass: "us-stock", currency: "USD" },
  { symbol: "NVDA", name: "NVIDIA", assetClass: "us-stock", currency: "USD" },
  { symbol: "BBCA.JK", name: "Bank Central Asia", assetClass: "idx-stock", currency: "IDR" },
  { symbol: "BBRI.JK", name: "Bank Rakyat Indonesia", assetClass: "idx-stock", currency: "IDR" },
  { symbol: "TLKM.JK", name: "Telkom Indonesia", assetClass: "idx-stock", currency: "IDR" },
];

export const ASSET_CLASS_LABEL: Record<AssetClass, string> = {
  crypto: "Kripto",
  "us-stock": "Saham AS",
  "idx-stock": "Saham IDX",
};

export function assetsByClass(assets: Asset[] = DEFAULT_WATCHLIST): Record<AssetClass, Asset[]> {
  const out: Record<AssetClass, Asset[]> = { crypto: [], "us-stock": [], "idx-stock": [] };
  for (const a of assets) out[a.assetClass].push(a);
  return out;
}
