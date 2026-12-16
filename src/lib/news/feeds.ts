/** Free public RSS feeds (no key). Their text is untrusted data, never instructions. */
export interface Feed {
  name: string;
  url: string;
}

export const NEWS_FEEDS: Feed[] = [
  { name: "CNBC Indonesia Market", url: "https://www.cnbcindonesia.com/market/rss" },
  { name: "Kontan Investasi", url: "https://investasi.kontan.co.id/rss" },
  { name: "Yahoo Finance", url: "https://finance.yahoo.com/news/rssindex" },
  { name: "CNBC Markets", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html" },
  { name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
];
