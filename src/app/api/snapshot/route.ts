import { getMarketSnapshot } from "@/lib/prices/cached";

/** Read-only market snapshot (price + RSI per watchlist asset) used by in-browser alerts. */
export async function GET() {
  return Response.json(await getMarketSnapshot());
}
