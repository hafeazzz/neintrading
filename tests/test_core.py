import numpy as np
import pandas as pd

from neintrading.analysis import compute_metrics, max_drawdown, rsi
from neintrading.data import fetch_prices, synthetic_prices
from neintrading.news import sentiment_score, tag_tickers
from neintrading.recommender import allocate, portfolio_monte_carlo, recommend
from neintrading.report import build_report
from neintrading.simulation import backtest_all, monte_carlo

TICKERS = ["AAA", "BBB", "CCC", "DDD", "EEE", "FFF"]


def test_synthetic_deterministic():
    a, b = synthetic_prices("X"), synthetic_prices("X")
    assert a.equals(b) and len(a) == 500


def test_rsi_bounds_and_drawdown():
    s = synthetic_prices("Y")
    r = rsi(s).dropna()
    assert r.between(0, 100).all()
    assert max_drawdown(pd.Series([1, 2, 1, 3])) == -0.5


def test_metrics_reasonable():
    m = compute_metrics(synthetic_prices("Z"))
    assert m.ann_vol > 0 and m.cvar95 <= m.var95 <= 0 and -1 <= m.trend <= 1


def test_monte_carlo_quantiles():
    mc = monte_carlo(synthetic_prices("Q"), horizon_days=20, n_sims=2000)
    assert mc.p5_return <= mc.median_return <= mc.p95_return
    assert 0 <= mc.prob_loss <= 1
    assert mc.paths_sample.shape[1] == 21


def test_backtest_no_lookahead_constant_price():
    s = pd.Series(100.0, index=pd.bdate_range("2024-01-01", periods=300), name="C")
    for b in backtest_all(s):
        assert abs(b.total_return) < 1e-9


def test_recommend_weights_sum_to_one():
    prices, syn = fetch_prices(TICKERS, offline=True)
    assert syn == set(TICKERS)
    rec = recommend(prices, None, "moderat")
    assert abs(rec.allocation["bobot"].sum() - 1) < 1e-3
    assert (rec.allocation.drop(index="KAS", errors="ignore")["bobot"] <= 0.30 + 1e-9).all()


def test_allocate_all_bad_goes_cash():
    df = pd.DataFrame({"skor_total": [-1.0], "lolos_risiko": [True], "tren": [0.0], "volatilitas": [0.2]},
                      index=["X"])
    assert list(allocate(df).index) == ["KAS"]


def test_portfolio_mc():
    prices, _ = fetch_prices(TICKERS[:3], offline=True)
    out = portfolio_monte_carlo(prices, {t: 1 / 3 for t in TICKERS[:3]}, 20)
    assert out["p5"] <= out["expected_return"] <= out["p95"]


def test_sentiment_and_tags():
    assert sentiment_score("Saham BBCA menguat, laba naik rekor") > 0
    assert sentiment_score("Bitcoin anjlok, crash market") < 0
    assert tag_tickers("Nvidia unveils AI chip", ["NVDA", "AAPL"]) == ["NVDA"]
    assert tag_tickers("BRI raih laba", ["BBRI.JK"]) == ["BBRI.JK"]


def test_report_offline():
    md = build_report(TICKERS, offline=True, use_ai=False)
    assert "Pilihan Teratas" in md and "bukan nasihat keuangan" in md
