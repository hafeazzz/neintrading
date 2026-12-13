# Progress

Newest entries first. Times are in WIB (Asia/Jakarta).

## 2026-12-13 23:40 WIB — Step 1: Setup ✅

**Added**
- Next.js 16 app (TypeScript, App Router, Tailwind), Vercel-ready with no extra config.
- Home page: safety note (analysis only, no orders, not financial advice), starter watchlist grouped by crypto / US stocks / IDX stocks, roadmap status.
- `src/lib/format.ts` (Rupiah, percent and WIB date formatting) and `src/lib/assets.ts` (asset types, default watchlist).
- Vitest unit tests (`npm test`), 6 tests passing; `npm run build` and `npm run lint` pass.
- README.md, ROADMAP.md, PROGRESS.md, `.env.example` (no secrets committed).

**Next (step 2, first increment)**
- Add a price-data module for crypto from a free public API with no key (e.g. CoinGecko or Binance public market data), with caching and graceful failure (show "data unavailable" instead of crashing), plus unit tests using mocked responses. Then US stocks and IDX stocks in later runs.
