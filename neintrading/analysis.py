"""Indikator teknikal dan metrik risiko/imbal hasil."""
from __future__ import annotations

from dataclasses import dataclass, asdict

import numpy as np
import pandas as pd

from .config import TRADING_DAYS


def sma(s: pd.Series, n: int) -> pd.Series:
    return s.rolling(n).mean()


def ema(s: pd.Series, n: int) -> pd.Series:
    return s.ewm(span=n, adjust=False).mean()


def rsi(s: pd.Series, n: int = 14) -> pd.Series:
    delta = s.diff()
    gain = delta.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
    loss = (-delta.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    rs = gain / loss.replace(0, np.nan)
    return (100 - 100 / (1 + rs)).fillna(100)


def macd(s: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9) -> pd.DataFrame:
    line = ema(s, fast) - ema(s, slow)
    sig = ema(line, signal)
    return pd.DataFrame({"macd": line, "signal": sig, "hist": line - sig})


def bollinger(s: pd.Series, n: int = 20, k: float = 2.0) -> pd.DataFrame:
    mid = sma(s, n)
    sd = s.rolling(n).std()
    return pd.DataFrame({"mid": mid, "upper": mid + k * sd, "lower": mid - k * sd})


def max_drawdown(s: pd.Series) -> float:
    peak = s.cummax()
    return float(((s / peak) - 1).min())


@dataclass
class Metrics:
    ticker: str
    last_price: float
    ann_return: float
    ann_vol: float
    sharpe: float
    sortino: float
    max_drawdown: float
    var95: float      # VaR harian 95% (angka negatif = rugi)
    cvar95: float     # Expected shortfall harian 95%
    rsi: float
    trend: float      # +1 naik kuat ... -1 turun kuat
    momentum_3m: float

    def to_dict(self) -> dict:
        return asdict(self)


def trend_score(s: pd.Series) -> float:
    """Skor tren dari posisi harga terhadap SMA20/50/200 dan kemiringan SMA50."""
    last = s.iloc[-1]
    score = 0.0
    for n, w in ((20, 0.25), (50, 0.35), (200, 0.4)):
        if len(s) >= n:
            score += w if last > sma(s, n).iloc[-1] else -w
    if len(s) >= 70:
        m = sma(s, 50)
        slope = (m.iloc[-1] / m.iloc[-20]) - 1
        score = 0.8 * score + 0.2 * float(np.tanh(slope * 20))
    return float(np.clip(score, -1, 1))


def compute_metrics(s: pd.Series, risk_free: float = 0.0) -> Metrics:
    s = s.dropna()
    r = s.pct_change().dropna()
    ann_ret = float((1 + r.mean()) ** TRADING_DAYS - 1)
    ann_vol = float(r.std() * np.sqrt(TRADING_DAYS))
    downside = r[r < 0].std() * np.sqrt(TRADING_DAYS)
    sharpe = (ann_ret - risk_free) / ann_vol if ann_vol > 0 else 0.0
    sortino = (ann_ret - risk_free) / downside if downside and downside > 0 else 0.0
    var95 = float(np.percentile(r, 5))
    cvar95 = float(r[r <= var95].mean()) if (r <= var95).any() else var95
    mom = float(s.iloc[-1] / s.iloc[-min(63, len(s) - 1) - 1] - 1)
    return Metrics(
        ticker=str(s.name),
        last_price=float(s.iloc[-1]),
        ann_return=ann_ret,
        ann_vol=ann_vol,
        sharpe=float(sharpe),
        sortino=float(sortino),
        max_drawdown=max_drawdown(s),
        var95=var95,
        cvar95=cvar95,
        rsi=float(rsi(s).iloc[-1]),
        trend=trend_score(s),
        momentum_3m=mom,
    )


def technical_signal(m: Metrics) -> str:
    """Sinyal sederhana yang mudah dibaca."""
    if m.trend > 0.4 and m.rsi < 70:
        return "BELI / TAHAN (tren naik)"
    if m.trend > 0.4 and m.rsi >= 70:
        return "TAHAN — jenuh beli, tunggu koreksi"
    if m.trend < -0.4 and m.rsi > 30:
        return "HINDARI (tren turun)"
    if m.trend < -0.4 and m.rsi <= 30:
        return "PANTAU — jenuh jual, potensi pantulan"
    return "NETRAL / SIDEWAYS"
