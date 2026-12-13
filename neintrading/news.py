"""Ambil & rangkum berita dari RSS, beri skor sentimen, dan petakan ke ticker."""
from __future__ import annotations

import html
import logging
import re
from dataclasses import dataclass, field
from datetime import datetime, timezone

from .config import NEWS_FEEDS

log = logging.getLogger(__name__)

POSITIVE = {
    # English
    "surge", "surges", "rally", "rallies", "gain", "gains", "beat", "beats", "record", "growth",
    "upgrade", "upgraded", "bullish", "profit", "profits", "rise", "rises", "rising", "soar",
    "soars", "strong", "outperform", "buyback", "dividend", "recovery", "rebound", "jump", "jumps",
    "optimism", "approval", "expands", "boost", "higher", "cut rates", "rate cut",
    # Indonesia
    "naik", "menguat", "melonjak", "laba", "untung", "tumbuh", "pertumbuhan", "rekor", "positif",
    "dividen", "optimis", "melesat", "meroket", "akumulasi", "surplus", "pulih", "penguatan",
}
NEGATIVE = {
    "fall", "falls", "drop", "drops", "plunge", "plunges", "slump", "loss", "losses", "miss",
    "misses", "downgrade", "downgraded", "bearish", "decline", "declines", "weak", "lawsuit",
    "fraud", "recession", "inflation", "crash", "selloff", "sell-off", "tumble", "tumbles",
    "layoffs", "default", "probe", "fine", "hack", "war", "tariff", "tariffs", "lower", "risk",
    "turun", "melemah", "anjlok", "rugi", "merosot", "negatif", "koreksi", "defisit", "resesi",
    "inflasi", "pelemahan", "tekanan", "gagal", "kasus", "jual", "ambruk",
}

# Kata kunci untuk memetakan berita ke ticker.
TICKER_KEYWORDS: dict[str, list[str]] = {
    "BBCA.JK": ["bbca", "bank central asia", "bca"],
    "BBRI.JK": ["bbri", "bank rakyat", "bri"],
    "BMRI.JK": ["bmri", "bank mandiri", "mandiri"],
    "TLKM.JK": ["tlkm", "telkom"],
    "ASII.JK": ["asii", "astra"],
    "ANTM.JK": ["antm", "aneka tambang", "antam", "nikel", "nickel"],
    "SPY": ["s&p 500", "s&p500", "wall street", "stocks"],
    "QQQ": ["nasdaq", "tech stocks"],
    "AAPL": ["apple", "iphone", "aapl"],
    "MSFT": ["microsoft", "msft", "azure"],
    "NVDA": ["nvidia", "nvda", "ai chip"],
    "GLD": ["gold", "emas"],
    "BTC-USD": ["bitcoin", "btc", "crypto", "kripto"],
    "ETH-USD": ["ethereum", "eth", "crypto", "kripto"],
}
MACRO_KEYWORDS = ["fed", "the fed", "bank indonesia", "suku bunga", "interest rate", "inflation",
                  "inflasi", "rupiah", "ihsg", "jci", "cpi", "gdp", "pdb", "tariff", "oil", "minyak"]


@dataclass
class NewsItem:
    title: str
    summary: str
    link: str
    source: str
    published: datetime | None
    sentiment: float = 0.0
    tickers: list[str] = field(default_factory=list)
    macro: bool = False


def _clean(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text or "")
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def sentiment_score(text: str) -> float:
    """Skor -1..+1 berbasis leksikon sederhana (EN + ID)."""
    t = text.lower()
    words = re.findall(r"[a-z\-]+", t)
    pos = sum(w in POSITIVE for w in words) + sum(p in t for p in POSITIVE if " " in p)
    neg = sum(w in NEGATIVE for w in words)
    if pos + neg == 0:
        return 0.0
    return (pos - neg) / (pos + neg)


def tag_tickers(text: str, tickers: list[str]) -> list[str]:
    t = f" {text.lower()} "
    hits = []
    for tk in tickers:
        kws = TICKER_KEYWORDS.get(tk, [tk.split(".")[0].lower()])
        if any(re.search(rf"(?<![a-z]){re.escape(k)}(?![a-z])", t) for k in kws):
            hits.append(tk)
    return hits


def fetch_news(tickers: list[str], feeds: dict[str, str] | None = None, per_feed: int = 25) -> list[NewsItem]:
    import feedparser

    items: list[NewsItem] = []
    for source, url in (feeds or NEWS_FEEDS).items():
        try:
            parsed = feedparser.parse(url)
        except Exception as exc:
            log.warning("Feed %s gagal: %s", source, exc)
            continue
        for e in parsed.entries[:per_feed]:
            title = _clean(e.get("title", ""))
            summ = _clean(e.get("summary", ""))[:400]
            pub = None
            if e.get("published_parsed"):
                pub = datetime(*e.published_parsed[:6], tzinfo=timezone.utc)
            text = f"{title}. {summ}"
            items.append(NewsItem(
                title=title, summary=summ, link=e.get("link", ""), source=source, published=pub,
                sentiment=sentiment_score(text), tickers=tag_tickers(text, tickers),
                macro=any(k in text.lower() for k in MACRO_KEYWORDS),
            ))
    # de-duplikasi judul
    seen, unique = set(), []
    for it in items:
        key = it.title.lower()[:80]
        if key not in seen:
            seen.add(key)
            unique.append(it)
    unique.sort(key=lambda x: x.published or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    return unique


def ticker_sentiment(items: list[NewsItem], tickers: list[str]) -> dict[str, dict]:
    out = {}
    for t in tickers:
        rel = [i for i in items if t in i.tickers]
        avg = sum(i.sentiment for i in rel) / len(rel) if rel else 0.0
        out[t] = {"score": avg, "count": len(rel)}
    return out


def extractive_digest(items: list[NewsItem], top_n: int = 8) -> list[NewsItem]:
    """Pilih berita paling relevan: yang menyebut ticker/makro & sentimennya kuat."""
    def weight(i: NewsItem) -> float:
        return len(i.tickers) * 1.0 + (0.8 if i.macro else 0) + abs(i.sentiment)
    return sorted(items, key=weight, reverse=True)[:top_n]


def claude_digest(items: list[NewsItem], context: str = "") -> str | None:
    """Ringkasan berita oleh Claude (opsional). Butuh ANTHROPIC_API_KEY atau `ant auth login`.

    Mengembalikan None bila SDK/kredensial tidak tersedia, agar aplikasi tetap jalan.
    """
    try:
        import anthropic
    except ImportError:
        return None
    from .config import CLAUDE_MODEL

    headlines = "\n".join(
        f"- [{i.source}] {i.title} — {i.summary[:200]} (ticker: {', '.join(i.tickers) or '-'})"
        for i in items[:40]
    )
    prompt = (
        "Kamu analis pasar. Rangkum berita berikut dalam Bahasa Indonesia untuk seorang trader ritel: "
        "(1) 3-5 poin tema utama pasar hari ini, (2) dampak per aset/ticker yang disebut, "
        "(3) risiko yang perlu diwaspadai. Ringkas, faktual, jangan mengarang data yang tidak ada di berita.\n\n"
        f"Konteks portofolio: {context}\n\nBerita:\n{headlines}"
    )
    try:
        client = anthropic.Anthropic()
        resp = client.beta.messages.create(
            model=CLAUDE_MODEL,
            max_tokens=4000,
            output_config={"effort": "low"},
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            messages=[{"role": "user", "content": prompt}],
        )
    except anthropic.AuthenticationError:
        log.info("Kredensial Claude tidak ada — lewati ringkasan AI.")
        return None
    except anthropic.APIStatusError as exc:
        log.warning("Claude API error %s: %s", exc.status_code, exc.message)
        return None
    except anthropic.APIConnectionError:
        log.warning("Tidak bisa terhubung ke Claude API.")
        return None
    except Exception as exc:  # mis. kredensial tidak ditemukan sama sekali
        log.info("Ringkasan AI dilewati: %s", exc)
        return None
    if resp.stop_reason == "refusal":
        return None
    return "\n".join(b.text for b in resp.content if b.type == "text").strip() or None
