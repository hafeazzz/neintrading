"""CLI: python -m neintrading <perintah>"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import pandas as pd

from .config import DEFAULT_WATCHLIST, RISK_PROFILES


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="neintrading", description="Asisten trading: berita, analisis, simulasi.")
    p.add_argument("--offline", action="store_true", help="pakai data sintetis, tanpa internet")
    p.add_argument("--profil", default="moderat", choices=list(RISK_PROFILES))
    p.add_argument("--tickers", default=",".join(DEFAULT_WATCHLIST))
    sub = p.add_subparsers(dest="cmd", required=True)

    r = sub.add_parser("report", help="buat laporan lengkap Markdown")
    r.add_argument("--out", default="reports/latest.md")
    r.add_argument("--no-ai", action="store_true")
    sub.add_parser("rank", help="tampilkan peringkat aset")
    sim = sub.add_parser("simulate", help="Monte Carlo satu ticker")
    sim.add_argument("ticker")
    sim.add_argument("--hari", type=int, default=30)
    sub.add_parser("news", help="tampilkan berita + sentimen")

    a = p.parse_args(argv)
    tickers = [t.strip() for t in a.tickers.split(",") if t.strip()]
    pd.set_option("display.width", 200)

    if a.cmd == "report":
        from .report import build_report
        md = build_report(tickers, a.profil, offline=a.offline, use_ai=not a.no_ai)
        out = Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(md, encoding="utf-8")
        print(f"Laporan ditulis ke {out}")
    elif a.cmd == "rank":
        from .data import fetch_prices
        from .recommender import recommend
        prices, _ = fetch_prices(tickers, offline=a.offline)
        rec = recommend(prices, None, a.profil)
        print(rec.table[["sinyal", "return_tahunan", "volatilitas", "sortino", "max_drawdown", "skor_total"]].round(3))
        print("\nAlokasi:\n", rec.allocation)
    elif a.cmd == "simulate":
        from .data import fetch_prices
        from .simulation import monte_carlo
        prices, _ = fetch_prices([a.ticker], offline=a.offline)
        res = monte_carlo(prices[a.ticker], horizon_days=a.hari)
        for k, v in res.summary().items():
            print(f"{k:>16}: {v:.4f}" if isinstance(v, float) else f"{k:>16}: {v}")
    elif a.cmd == "news":
        from .news import fetch_news
        for n in fetch_news(tickers)[:30]:
            print(f"{n.sentiment:+.2f} [{n.source}] {n.title} {n.tickers or ''}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
