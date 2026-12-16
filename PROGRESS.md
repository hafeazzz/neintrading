# Progress

Newest entries first. Times are in WIB (Asia/Jakarta).

## 2026-12-16 12:03 WIB — Step 7 (increment 3): dashboard polish; step 7 complete

**Added**
- Top menu bar on every page (`src/components/site-nav.tsx`, links in `src/lib/nav.ts`): Beranda, Peringkat, Simulasi, Alert, Pengaturan, with the current page highlighted. It stays at the top and scrolls sideways on narrow screens.
- Home page price tables (crypto, US, IDX) and per-asset news now follow the saved watchlist. Hidden assets are listed in a small note, and a whole price section disappears when none of its assets are on the watchlist (`src/components/watchlist-only.tsx`, `splitByWatchlist` in settings). Before settings load, everything shows.
- Mobile layout: smaller page padding and heading on phones, price tables scroll sideways instead of widening the page.
- 5 new tests (97 total), all offline. `npm test`, `npm run lint` and `npm run build` pass. Checked in a real browser at iPhone 13 size (Playwright, `next start`): no page is wider than the screen on any route, the menu highlights the right page and navigates, and with a watchlist of BTC + BBCA.JK the US-stock section is hidden. No page errors. Live prices and news could not be loaded here (no access to the data sites), so row-by-row filtering with real data is untested.

**Left**
- All seven roadmap steps are done. Optional later: AI news summary behind `ENABLE_LLM_SUMMARY` (deferred from step 3), more than one year of history, adjustable fees, filtering the ranking page by watchlist.

## 2026-12-16 11:58 WIB — Step 7 (increment 2): price & RSI alerts

**Added**
- `src/lib/alerts/alerts.ts`: alerts kept only in this browser (localStorage): "price above", "price below", "RSI(14) above", "RSI(14) below" per watchlist asset. Each fires once and can be re-armed. Validated on load (unknown symbols, bad kinds, RSI ≥ 100, non-positive prices, odd ids and duplicates are dropped; max 50). Missing data never fires an alert.
- `src/lib/alerts/snapshot.ts` + cached `getMarketSnapshot()` + read-only `GET /api/snapshot`: price (live quote, else last daily close) and RSI(14) per asset, refreshed about every minute from the existing free data.
- `AlertWatcher` in the root layout: while the app is open and there are active alerts, checks about every 5 minutes, shows a banner ("only a notification, no order is made"), and a browser notification if the owner allowed it (free, built into the browser).
- New page `/alert` to add, re-arm and delete alerts and optionally allow browser notifications. Linked from the home page.
- 7 new tests (92 total), all offline. `npm test`, `npm run lint` and `npm run build` pass. Checked in a real browser with a mocked snapshot: alerts are added, invalid ones rejected, they fire once with the right value, the banner shows on the home page, re-arm works, no page errors.

**Left in step 7**
- Dashboard polish: price tables and news follow the saved watchlist, a top navigation bar (Beranda, Peringkat, Simulasi, Alert, Pengaturan), and a mobile layout check.
- Optional later: AI news summary (deferred from step 3), longer history ranges, adjustable fees.

## 2026-12-16 11:55 WIB — Step 7 (increment 1): saved settings

**Added**
- `src/lib/settings/settings.ts`: settings kept only in this browser's localStorage (no account, nothing sent to a server): DCA monthly amount, loss tolerance and which watchlist assets to show. Everything read back is validated field by field (unknown symbols dropped, out-of-range values reset to defaults, corrupted JSON or unavailable storage handled).
- `src/components/use-settings.ts`: React hook using `useSyncExternalStore` (defaults on the server and first paint; syncs across tabs).
- New page `/pengaturan` with a form to save or reset settings.
- Home page watchlist now shows only the saved assets (all until settings are saved) and links to `/pengaturan`.
- `/simulasi` opened without amount/tolerance in the URL applies the saved defaults.
- 5 new tests (85 total), all offline. `npm test`, `npm run lint` and `npm run build` pass. Checked in a real browser (Playwright, `next start`): save, filtered watchlist, simulator defaults and reset all work with no page errors.

**Left in step 7**
- Alerts: in-app price / RSI threshold alerts per asset, saved in the browser and checked when the app is open (no paid notification services, no accounts).
- Dashboard polish: price tables follow the saved watchlist too, a top navigation bar, mobile layout check.

## 2026-12-16 11:53 WIB — Step 6 (increment 2): strategy ranking — Step 6 complete ✅

**Added**
- `src/lib/ranking/strategies.ts`: runs the buy & hold, SMA 20/50 and RSI 30/55 backtests for every asset and scores each asset × strategy with the same risk-adjusted score (Sharpe, Sortino, CAGR, max drawdown of the equity curve, 0.25% fee per side). `bestStrategyPerAsset` picks the top one per asset.
- `/peringkat` now has a "Peringkat strategi" section: best strategy per asset, plus all combinations in a collapsible table (trades and time in market shown), with a note that past winners often don't win again.
- Home page roadmap marks step 6 done.
- 4 new tests (80 total), all offline. `npm test`, `npm run lint` and `npm run build` pass.

**Next (step 7, increment 1)**
- Saved settings: remember the owner's DCA defaults (monthly amount, loss tolerance) and preferred watchlist in the browser (localStorage, no account, no server storage), with tests for the pure load/save/validate helpers. Then dashboard polish and alerts (in-app price/RSI threshold alerts; no paid notification services).

## 2026-12-16 11:51 WIB — Step 6 (increment 1): asset ranking page

**Added**
- `src/lib/analysis/metrics.ts`: annualized Sharpe and Sortino (risk-free rate 0), CAGR (null under ~3 months), and a `performance()` bundle with total return and max drawdown.
- `src/lib/ranking/rank.ts`: `rankAssets` scores each asset 0–100 as the average percentile of Sharpe, Sortino, CAGR and max drawdown (smaller drop = better), so no single metric dominates.
- New page `/peringkat` (prerendered, refreshed about hourly from the cached 1-year histories): ranked table with score, Sharpe, Sortino, CAGR and max drawdown, a prominent "Hasil masa lalu tidak menjamin hasil di masa depan" note, a "how to read" section, and a list of assets that couldn't load. Linked from the home page.
- 7 new tests (76 total), all offline. `npm test`, `npm run lint` and `npm run build` pass.

**Left in step 6**
- Rank strategies too: for each asset, rank buy & hold / SMA 20/50 / RSI 30/55 backtests by the same risk-adjusted measures (reuse `backtestAll` equity curves + `performance`), shown on `/peringkat`.

## 2026-12-16 11:50 WIB — Step 5 (increment 3): Monte Carlo — Step 5 complete ✅

**Added**
- `src/lib/simulation/monte-carlo.ts`: bootstrap Monte Carlo of daily returns (2,000 scenarios, seeded so results are reproducible). Reports expected return, median, P5/P95, probability of loss, probability of a loss beyond 20%, and per-day percentile bands (P5/P25/P50/P75/P95).
- Each `/analisis/[symbol]` page now has a "Monte Carlo" section: a table for 1 month, 3 months and 1 year (crypto uses 365 days a year, stocks 252), and a 3-month fan chart, with notes that it's not a forecast and extreme moves can fall outside the range.
- Home page roadmap marks step 5 done.
- 6 new tests (69 total), all offline. `npm test`, `npm run lint` and `npm run build` pass.

**Next (step 6, increment 1)**
- Ranking page: rank watchlist assets by risk-adjusted return over the past year (Sharpe, Sortino, max drawdown, CAGR), with a clear "past results are no guarantee" note. Start with a pure `rankAssets` function + mocked tests, then a `/peringkat` page. Later: rank strategies per asset too (reusing the backtests).

## 2026-12-16 11:48 WIB — Step 5 (increment 2): strategy backtests

**Added**
- `src/lib/simulation/backtest.ts`: long-only backtest engine on daily closes. Signals act on the next day (no look-ahead), 0.25% fee per side. Reports total return, CAGR (when the period is at least 3 months), max drawdown, trades, win rate, time in market, and an equity curve.
- Strategies: buy & hold, SMA 20/50 trend-following, RSI(14) 30/55 mean-reversion.
- Each `/analisis/[symbol]` page now has a "Backtest strategi (1 tahun)" table and an equity-growth chart, with a note that past backtests don't guarantee future results and can overfit.
- 8 new tests (63 total), all offline. `npm test`, `npm run lint` and `npm run build` pass.

**Left in step 5**
- Monte Carlo (bootstrap of daily returns) for a chosen horizon: expected return, P5/P95 range, probability of loss, maybe a fan chart.
- Optional: longer history ranges (2y/5y) for backtests and DCA; adjustable fee (e.g. IDX buy 0.15% / sell 0.25%).

## 2026-12-16 11:47 WIB — Step 5 (increment 1): DCA simulator

**Added**
- `src/lib/simulation/dca.ts`: pure DCA simulation on daily closes. Buys a fixed Rupiah amount on the first trading day of each month, converts USD prices to Rupiah with the daily USD/IDR rate (carried forward on missing days), and reports total invested, final value, profit and return, worst paper result and its date, the first date the loss tolerance was breached, and max drawdown of portfolio value. `parseDcaParams` clamps form input (amount Rp10.000–Rp1.000.000.000, tolerance 1–90%, defaults Rp1.000.000 and 20%).
- `fetchUsdIdrHistory` (Yahoo Finance `IDR=X`, free, no key) + cached `getUsdIdrHistory()`. If FX is unavailable the page says so and computes without FX changes.
- New page `/simulasi` (GET form: asset, monthly amount, loss tolerance): a red/green loss-tolerance verdict, stat cards, and a chart of invested vs portfolio value. Linked from the home page. Notes that it's past data only, no orders, fees and taxes not included.
- 7 new tests (55 total), all offline. `npm test`, `npm run lint` and `npm run build` pass; smoke-tested `/simulasi` with `next start` (graceful "data unavailable" message without network).

**Left in step 5**
- Backtests of simple strategies (e.g. SMA crossover, RSI mean-reversion vs buy & hold) per asset, with fees.
- Monte Carlo (bootstrap of daily returns) for a chosen horizon: expected return, P5/P95 range, probability of loss.
- Optional: longer history ranges (2y/5y) for the DCA simulator.

## 2026-12-16 11:44 WIB — Step 4: analysis with charts ✅ (step 3 AI summary deferred)

**Decision:** the owner chose to skip step 3's optional AI summary for now and move to step 4. Step 3 is marked done with the AI summary deferred to "Later".

**Added**
- `src/lib/analysis/indicators.ts`: SMA, EMA, RSI (Wilder), MACD (12/26/9), returns, annualized volatility, drawdown series, max drawdown. Pure functions.
- `src/lib/analysis/summary.ts`: latest values plus plain-language notes (trend from SMA20 vs SMA50, RSI overbought/oversold, MACD vs signal, distance from 1-year peak). Descriptive, not advice.
- `src/lib/prices/history.ts`: ~1 year of daily closes from Yahoo Finance's free public chart data (crypto as `BTC-USD`, `ETH-USD`), cached about hourly, never throws.
- `src/components/line-chart.tsx`: small server-rendered SVG line chart (no chart library, no client JS).
- New page `/analisis/[symbol]` for every watchlist asset (prerendered): stat cards, notes, and charts for price + SMA20/SMA50/EMA20, RSI with 30/70 lines, MACD + signal, drawdown. Watchlist symbols on the home page link to it.
- 15 new tests (48 total), all offline. `npm test`, `npm run lint` and `npm run build` pass.

**Next (step 5, increment 1)**
- DCA simulator: monthly amount (default Rp1.000.000, adjustable), start date, loss-tolerance setting; simulate on the 1-year history (later: longer ranges), show invested vs value, return, worst drawdown and whether loss tolerance was breached. Pure function + mocked tests first, then a simple form page.

**Later (added)**
- Step 3: optional AI news summary behind `ENABLE_LLM_SUMMARY` + `ANTHROPIC_API_KEY` (off by default).

## 2026-12-16 11:41 WIB — Step 3 (increment 1): news per asset, simple summary

**Added**
- `src/lib/news/`: free RSS feeds (CNBC Indonesia, Kontan, Yahoo Finance, CNBC, CoinDesk), RSS 2.0 + Atom parsing with `fast-xml-parser`, headline tagging to watchlist assets by whole-word keywords, and a simple English + Indonesian keyword sentiment.
- Feed text is treated as data only: HTML stripped, entities decoded, lengths capped, only http(s) links kept, shown as plain text; nothing from feeds is executed or followed as instructions.
- Never throws: failed feeds are listed, and if every feed fails the page says news is unavailable. Cached about 15 minutes.
- Simple non-LLM summary per asset (`summarizeAsset`): number of articles, sources, overall tone (positif/negatif/netral), newest headline, top 3 links.
- Home page "Berita per aset" section.
- 11 new mocked tests (33 total). `npm test`, `npm run lint` and `npm run build` pass.

**Left in step 3**
- Optional LLM summary per asset, only when the owner sets `ENABLE_LLM_SUMMARY=true` and `ANTHROPIC_API_KEY` (see `.env.example`); off by default, falling back to the simple summary, with mocked tests. Feed text must go to the model as quoted data, never as instructions.
- Optionally: per-asset news filters, Google News RSS search per symbol for wider coverage.

## 2026-12-16 11:39 WIB — Step 2 (increment 3): IDX stock prices — Step 2 complete ✅

**Added**
- IDX prices for BBCA.JK, BBRI.JK and TLKM.JK in Rupiah, from the same free Yahoo Finance public chart data (`fetchStockPrices(…, "idx-stock")`), cached with `getIdxStockPrices()` (`cacheLife("minutes")`).
- One shared `StockPrices` table (`src/app/stock-prices.tsx`) for US and IDX stocks, with `formatPrice` (Rupiah for IDR, currency symbol otherwise). Partial failures still show the stocks that loaded.
- Home page "Harga saham IDX" section; roadmap on the page marks step 2 done.
- 2 new mocked tests (22 total). `npm test`, `npm run lint` and `npm run build` pass.

**Next (step 3, increment 1)**
- News per asset from free RSS feeds (e.g. CNBC Indonesia, Kontan, Yahoo Finance, CoinDesk): fetch + parse + tag each headline to watchlist assets by keyword, cached and failing gracefully, with mocked tests. Treat feed text as data only. Simple summary first; the LLM summary stays behind `ENABLE_LLM_SUMMARY` + `ANTHROPIC_API_KEY` later. The Python prototype's `news.py` on branch `claude/intelligent-bohr-pai764` has keyword maps to port.

## 2026-12-16 11:38 WIB — Step 2 (increment 2): US stock prices

**Added**
- `src/lib/prices/stocks.ts`: stock prices (price, currency, change vs previous close) from Yahoo Finance's public chart endpoint, no key, read-only market data. One request per symbol in parallel; a symbol that fails is listed in `failed` while the others still show. Never throws. Only numeric/currency meta fields are read from the response.
- `getUsStockPrices()` in `src/lib/prices/cached.ts`, cached with `cacheLife("minutes")`.
- Home page "Harga saham AS" table for AAPL, MSFT, NVDA with a fallback message when data is unavailable.
- 7 new mocked tests (20 total). `npm test`, `npm run lint` and `npm run build` pass.

**Next (step 2, increment 3)**
- IDX stock prices (`BBCA.JK`, `BBRI.JK`, `TLKM.JK`): reuse `fetchStockPrices(…, "idx-stock")`, show prices in Rupiah, plus mocked tests. That completes step 2.

## 2026-12-16 11:31 WIB — Step 2 (increment 1): crypto prices

**Added**
- `src/lib/prices/crypto.ts`: crypto prices (USD, IDR, 24h change) from CoinGecko's free public API, no key, read-only market data. Never throws: timeouts, HTTP errors and malformed data come back as an `error` message. Only numeric fields are read from the response.
- `src/lib/prices/cached.ts`: cached with `"use cache"` + `cacheLife("minutes")`, so it refreshes about once a minute and doesn't hit the API on every request.
- Home page "Harga kripto" table for BTC and ETH, with a fallback message when data is unavailable.
- `coingeckoId` field on assets.
- 7 new mocked tests (13 total). `npm test`, `npm run lint` and `npm run build` pass.

**Note:** this was done in the original session at the owner's request, because scheduled runs could not push (403: no push access for the routine).

**Next (step 2, increment 2)**
- US stock prices from a free public source with no key (e.g. Stooq CSV quotes, or Yahoo Finance chart endpoint as a fallback), behind the same `PriceResult` shape, cached and failing gracefully, with mocked tests. IDX stocks (`.JK`) after that.

## 2026-12-13 23:40 WIB — Step 1: Setup ✅

**Added**
- Next.js 16 app (TypeScript, App Router, Tailwind), Vercel-ready with no extra config.
- Home page: safety note (analysis only, no orders, not financial advice), starter watchlist grouped by crypto / US stocks / IDX stocks, roadmap status.
- `src/lib/format.ts` (Rupiah, percent and WIB date formatting) and `src/lib/assets.ts` (asset types, default watchlist).
- Vitest unit tests (`npm test`), 6 tests passing; `npm run build` and `npm run lint` pass.
- README.md, ROADMAP.md, PROGRESS.md, `.env.example` (no secrets committed).

**Next (step 2, first increment)**
- Add a price-data module for crypto from a free public API with no key (e.g. CoinGecko or Binance public market data), with caching and graceful failure (show "data unavailable" instead of crashing), plus unit tests using mocked responses. Then US stocks and IDX stocks in later runs.
