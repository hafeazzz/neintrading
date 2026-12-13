"""Pengambilan data harga. Memakai yfinance; jika gagal (offline), pakai data sintetis."""
from __future__ import annotations

import hashlib
import logging

import numpy as np
import pandas as pd

log = logging.getLogger(__name__)


def synthetic_prices(ticker: str, days: int = 500, seed: int | None = None) -> pd.Series:
    """Harga sintetis (GBM) yang deterministik per ticker — untuk demo & tes offline."""
    if seed is None:
        seed = int(hashlib.md5(ticker.encode()).hexdigest()[:8], 16)
    rng = np.random.default_rng(seed)
    mu = rng.uniform(-0.0002, 0.0012)
    sigma = rng.uniform(0.008, 0.035)
    rets = rng.normal(mu, sigma, days)
    prices = 100 * np.exp(np.cumsum(rets))
    idx = pd.bdate_range(end=pd.Timestamp.today().normalize(), periods=days)
    return pd.Series(prices, index=idx, name=ticker)


def fetch_prices(tickers: list[str], period: str = "2y", offline: bool = False) -> tuple[pd.DataFrame, set[str]]:
    """Kembalikan (DataFrame harga penutupan per ticker, himpunan ticker yang memakai data sintetis)."""
    frames: dict[str, pd.Series] = {}
    synthetic: set[str] = set()
    if not offline:
        try:
            import yfinance as yf

            raw = yf.download(tickers, period=period, auto_adjust=True, progress=False, threads=True)
            close = raw["Close"] if "Close" in raw else raw
            if isinstance(close, pd.Series):
                close = close.to_frame(tickers[0])
            for t in tickers:
                if t in close and close[t].dropna().shape[0] > 60:
                    frames[t] = close[t].dropna()
        except Exception as exc:  # jaringan/yfinance error
            log.warning("Gagal mengambil data yfinance: %s", exc)
    for t in tickers:
        if t not in frames:
            frames[t] = synthetic_prices(t)
            synthetic.add(t)
    df = pd.DataFrame(frames).sort_index()
    return df, synthetic
