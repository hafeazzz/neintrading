"""Konfigurasi default: watchlist, profil risiko, sumber berita."""
from __future__ import annotations

from dataclasses import dataclass, field

# Watchlist campuran: saham IDX (BEI), ETF/saham AS, kripto, emas.
DEFAULT_WATCHLIST: list[str] = [
    # Indonesia (IDX)
    "BBCA.JK", "BBRI.JK", "BMRI.JK", "TLKM.JK", "ASII.JK", "ANTM.JK",
    # Amerika
    "SPY", "QQQ", "AAPL", "MSFT", "NVDA",
    # Emas & kripto
    "GLD", "BTC-USD", "ETH-USD",
]

NEWS_FEEDS: dict[str, str] = {
    "CNBC Indonesia Market": "https://www.cnbcindonesia.com/market/rss",
    "Kontan Investasi": "https://investasi.kontan.co.id/rss",
    "Yahoo Finance": "https://finance.yahoo.com/news/rssindex",
    "CNBC Markets": "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    "CoinDesk": "https://www.coindesk.com/arc/outboundfeeds/rss/",
}


@dataclass
class RiskProfile:
    """Bobot penilaian. Semakin konservatif, semakin besar hukuman terhadap risiko."""

    name: str
    return_weight: float
    risk_weight: float
    max_drawdown_limit: float  # mis. 0.25 = toleransi turun 25%
    max_position: float        # porsi maksimum per aset dalam portofolio
    horizon_days: int = 30
    extra: dict = field(default_factory=dict)


RISK_PROFILES: dict[str, RiskProfile] = {
    "konservatif": RiskProfile("konservatif", 0.8, 1.6, 0.15, 0.20),
    "moderat": RiskProfile("moderat", 1.0, 1.0, 0.25, 0.30),
    "agresif": RiskProfile("agresif", 1.3, 0.6, 0.40, 0.40),
}

DEFAULT_PROFILE = "moderat"
TRADING_DAYS = 252
CLAUDE_MODEL = "claude-opus-5-5"
