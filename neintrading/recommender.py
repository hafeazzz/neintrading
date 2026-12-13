"""Gabungkan analisis teknikal, simulasi, dan sentimen berita menjadi peringkat & alokasi.

Tujuan: memilih aset dengan imbal hasil (return) tinggi relatif terhadap risikonya.
Ini alat bantu keputusan, BUKAN nasihat keuangan.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from .analysis import compute_metrics, technical_signal
from .config import RISK_PROFILES, RiskProfile
from .simulation import monte_carlo


@dataclass
class Recommendation:
    table: pd.DataFrame          # peringkat semua aset
    allocation: pd.DataFrame     # porsi portofolio yang disarankan
    profile: RiskProfile


def _z(x: pd.Series) -> pd.Series:
    sd = x.std(ddof=0)
    return (x - x.mean()) / sd if sd and sd > 0 else x * 0


def rank_assets(
    prices: pd.DataFrame,
    sentiment: dict[str, dict] | None = None,
    profile: str | RiskProfile = "moderat",
    n_sims: int = 3000,
) -> pd.DataFrame:
    prof = RISK_PROFILES[profile] if isinstance(profile, str) else profile
    rows = []
    for t in prices.columns:
        s = prices[t].dropna()
        if len(s) < 60:
            continue
        m = compute_metrics(s)
        mc = monte_carlo(s, horizon_days=prof.horizon_days, n_sims=n_sims)
        sent = (sentiment or {}).get(t, {"score": 0.0, "count": 0})
        rows.append({
            "ticker": t,
            "harga": m.last_price,
            "sinyal": technical_signal(m),
            "return_tahunan": m.ann_return,
            "volatilitas": m.ann_vol,
            "sharpe": m.sharpe,
            "sortino": m.sortino,
            "max_drawdown": m.max_drawdown,
            "cvar95_harian": m.cvar95,
            "rsi": m.rsi,
            "tren": m.trend,
            "momentum_3b": m.momentum_3m,
            "mc_exp_return": mc.expected_return,
            "mc_p5": mc.p5_return,
            "mc_prob_rugi": mc.prob_loss,
            "sentimen": sent["score"],
            "jml_berita": sent["count"],
        })
    df = pd.DataFrame(rows).set_index("ticker")
    if df.empty:
        return df

    # Komponen reward (lebih tinggi lebih baik)
    reward = (
        0.30 * _z(df["mc_exp_return"])
        + 0.25 * _z(df["sortino"].clip(-3, 5))
        + 0.20 * _z(df["tren"])
        + 0.15 * _z(df["momentum_3b"].clip(-0.5, 0.8))
        + 0.10 * _z(df["sentimen"] * np.minimum(df["jml_berita"], 5) / 5)
    )
    # Komponen risiko (lebih tinggi lebih berisiko)
    risk = (
        0.30 * _z(df["volatilitas"])
        + 0.25 * _z(-df["cvar95_harian"])
        + 0.25 * _z(-df["max_drawdown"])
        + 0.20 * _z(df["mc_prob_rugi"])
    )
    score = prof.return_weight * reward - prof.risk_weight * risk
    # Hukuman bila drawdown historis melampaui toleransi profil
    over = (-df["max_drawdown"] - prof.max_drawdown_limit).clip(lower=0)
    score -= over * 4
    df["skor_reward"] = reward
    df["skor_risiko"] = risk
    df["skor_total"] = score
    df["lolos_risiko"] = (-df["max_drawdown"] <= prof.max_drawdown_limit * 1.5) & (df["mc_p5"] > -0.35)
    return df.sort_values("skor_total", ascending=False)


def allocate(ranked: pd.DataFrame, profile: str | RiskProfile = "moderat", top_n: int = 5) -> pd.DataFrame:
    """Alokasi inverse-volatility pada aset teratas yang skornya positif & lolos filter risiko.
    Sisa porsi yang tidak teralokasi disimpan sebagai kas."""
    prof = RISK_PROFILES[profile] if isinstance(profile, str) else profile
    pick = ranked[(ranked["skor_total"] > 0) & ranked["lolos_risiko"]
                  & (ranked["tren"] > -0.4)].head(top_n)
    if pick.empty:
        return pd.DataFrame({"bobot": [1.0], "alasan": ["Tidak ada aset yang memenuhi kriteria — tetap kas"]},
                            index=pd.Index(["KAS"], name="ticker"))
    inv = 1 / pick["volatilitas"].clip(lower=0.05)
    w = inv / inv.sum()
    # batasi porsi maksimum per aset (iteratif)
    for _ in range(10):
        w = w.clip(upper=prof.max_position)
        if w.sum() >= 0.999 or (w >= prof.max_position - 1e-9).all():
            break
        free = 1 - w.sum()
        room = (w < prof.max_position - 1e-9)
        w[room] += free * (inv[room] / inv[room].sum())
    alloc = pd.DataFrame({"bobot": w.round(4)})
    alloc["alasan"] = [
        f"Sortino {pick.loc[t, 'sortino']:.2f}, MC {prof.horizon_days}h E[r] {pick.loc[t, 'mc_exp_return']:+.1%}, "
        f"P(rugi) {pick.loc[t, 'mc_prob_rugi']:.0%}, MaxDD {pick.loc[t, 'max_drawdown']:.0%}"
        for t in alloc.index
    ]
    cash = 1 - alloc["bobot"].sum()
    if cash > 0.005:
        alloc.loc["KAS"] = [round(cash, 4), "Penyangga risiko (batas porsi per aset)"]
    alloc.index.name = "ticker"
    return alloc


def portfolio_monte_carlo(prices: pd.DataFrame, weights: dict[str, float], horizon_days: int = 30,
                          n_sims: int = 5000, seed: int = 7) -> dict:
    """Simulasi portofolio dengan bootstrap baris (menjaga korelasi antar aset)."""
    cols = [t for t in weights if t in prices.columns]
    if not cols:
        return {"expected_return": 0.0, "p5": 0.0, "p95": 0.0, "prob_loss": 0.0}
    r = prices[cols].pct_change().dropna().values[-504:]
    w = np.array([weights[c] for c in cols])
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, len(r), size=(n_sims, horizon_days))
    port_daily = r[idx] @ w  # (n_sims, horizon)
    final = np.prod(1 + port_daily, axis=1) - 1
    return {
        "expected_return": float(final.mean()),
        "p5": float(np.percentile(final, 5)),
        "p95": float(np.percentile(final, 95)),
        "prob_loss": float((final < 0).mean()),
    }


def recommend(prices: pd.DataFrame, sentiment: dict | None = None, profile: str = "moderat",
              top_n: int = 5) -> Recommendation:
    ranked = rank_assets(prices, sentiment, profile)
    return Recommendation(ranked, allocate(ranked, profile, top_n), RISK_PROFILES[profile])
