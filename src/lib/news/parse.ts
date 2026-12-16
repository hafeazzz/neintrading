import { XMLParser } from "fast-xml-parser";

export interface RawItem {
  title: string;
  link: string;
  summary: string;
  publishedAt: string | null;
}

const MAX_TITLE = 300;
const MAX_SUMMARY = 500;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Strip tags and decode entities: feed text is shown as plain text only. */
export function cleanText(input: unknown, max: number): string {
  if (input === null || input === undefined) return "";
  let s = typeof input === "object" ? String((input as Record<string, unknown>)["#text"] ?? "") : String(input);
  s = s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** Only keep absolute http(s) links. */
export function safeLink(input: unknown): string {
  const raw =
    typeof input === "string"
      ? input
      : typeof input === "object" && input
        ? String((input as Record<string, unknown>)["@_href"] ?? (input as Record<string, unknown>)["#text"] ?? "")
        : "";
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

function toIso(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const t = Date.parse(input);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

const parser = new XMLParser({ ignoreAttributes: false, processEntities: false, htmlEntities: false });

function asArray<T>(v: T | T[] | undefined): T[] {
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
}

/** Parse RSS 2.0 or Atom XML into plain items. Returns [] for anything unparseable. */
export function parseFeed(xml: string, limit = 30): RawItem[] {
  let doc: Record<string, unknown>;
  try {
    doc = parser.parse(xml);
  } catch {
    return [];
  }
  const rss = doc.rss as { channel?: { item?: unknown } } | undefined;
  const atom = doc.feed as { entry?: unknown } | undefined;
  const nodes = asArray((rss?.channel?.item ?? atom?.entry) as Record<string, unknown> | Record<string, unknown>[] | undefined);
  const items: RawItem[] = [];
  for (const n of nodes.slice(0, limit)) {
    if (!n || typeof n !== "object") continue;
    const title = cleanText(n.title, MAX_TITLE);
    const link = safeLink(Array.isArray(n.link) ? n.link[0] : n.link);
    if (!title || !link) continue;
    items.push({
      title,
      link,
      summary: cleanText(n.description ?? n.summary ?? n.content, MAX_SUMMARY),
      publishedAt: toIso(n.pubDate ?? n.published ?? n.updated),
    });
  }
  return items;
}
