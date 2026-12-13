"""Simulasi Monte Carlo dan backtest strategi sederhana."""
from __future__ import annotations

from dataclasses import dataclass, asdict

import numpy as np
import pandas as pd

from .analysis import max_drawdown, rsi, sma


@dataclass
class MonteCarloResult:
    ticker: str
    horizon_days: int
    expected_return: float
    median_return: float
    p5_return: float
    p95_return: float
    prob_loss: float
    prob_gain_10: float
    paths_sample: np.ndarray  # (n_sample, horizon+1) nilai relatif, untuk grafik

    def summary(self) -> dict:
        d = asdict(self)
        d.pop("paths_sample")
        return d


def monte_carlo(
    s: pd.Series,
    horizon_days: int = 30,
    n_sims: int = 5000,
    method: str = "bootstrap",
    seed: int = 42,
    lookback: int = 504,
) -> MonteCarloResult:
    """Simulasi jalur harga.

    method="bootstrap": ambil acak return historis (menjaga fat tail).
    method="gbm": Geometric Brownian Motion dengan mu/sigma historis.
    """
    rng = np.random.default_rng(seed)
    r = np.log(s.dropna()).diff().dropna().values[-lookback:]
    if method == "gbm":
        mu, sd = r.mean(), r.std()
        sims = rng.normal(mu, sd, (n_sims, horizon_days))
    else:
        sims = rng.choice(r, size=(n_sims, horizon_days), replace=True)
    cum = np.exp(np.cumsum(sims, axis=1))
    final = cum[:, -1] - 1
    paths = np.hstack([np.ones((min(200, n_sims), 1)), cum[:200]])
    return MonteCarloResult(
        ticker=str(s.name),
        horizon_days=horizon_days,
        expected_return=float(final.mean()),
        median_return=float(np.median(final)),
        p5_return=float(np.percentile(final, 5)),
        p95_return=float(np.percentile(final, 95)),
        prob_loss=float((final < 0).mean()),
        prob_gain_10=float((final > 0.10).mean()),
        paths_sample=paths,
    )


@dataclass
class BacktestResult:
    strategy: str
    total_return: float
    buy_hold_return: float
    max_drawdown: float
    n_trades: int
    win_rate: float
    equity: pd.Series

    def summary(self) -> dict:
        d = asdict(self)
        d.pop("equity")
        return d


def _run(s: pd.Series, position: pd.Series, name: str, fee: float) -> BacktestResult:
    position = position.shift(1).fillna(0)  # eksekusi hari berikutnya: tanpa look-ahead
    r = s.pct_change().fillna(0)
    trades = position.diff().abs().fillna(0)
    strat = position * r - trades * fee
    equity = (1 + strat).cumprod()
    # win rate per trade (dari entry ke exit)
    entries = list(position[(position.diff() > 0)].index)
    exits = list(position[(position.diff() < 0)].index)
    wins = 0
    for i, e in enumerate(entries):
        x = exits[i] if i < len(exits) else s.index[-1]
        wins += s.loc[x] > s.loc[e]
    n = len(entries)
    return BacktestResult(
        strategy=name,
        total_return=float(equity.iloc[-1] - 1),
        buy_hold_return=float(s.iloc[-1] / s.iloc[0] - 1),
        max_drawdown=max_drawdown(equity),
        n_trades=n,
        win_rate=float(wins / n) if n else 0.0,
        equity=equity,
    )


def backtest_sma_cross(s: pd.Series, fast: int = 20, slow: int = 50, fee: float = 0.0015) -> BacktestResult:
    pos = (sma(s, fast) > sma(s, slow)).astype(float)
    return _run(s, pos, f"SMA {fast}/{slow} crossover", fee)


def backtest_rsi(s: pd.Series, low: float = 30, high: float = 55, fee: float = 0.0015) -> BacktestResult:
    """Mean reversion: beli saat RSI < low, jual saat RSI > high."""
    r = rsi(s)
    pos = pd.Series(np.nan, index=s.index)
    pos[r < low] = 1.0
    pos[r > high] = 0.0
    pos = pos.ffill().fillna(0)
    return _run(s, pos, f"RSI {low:.0f}/{high:.0f} mean-reversion", fee)


def backtest_all(s: pd.Series) -> list[BacktestResult]:
    s = s.dropna()
    return [backtest_sma_cross(s), backtest_sma_cross(s, 50, 200), backtest_rsi(s)]
