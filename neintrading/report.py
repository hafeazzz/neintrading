"""Membuat laporan Markdown lengkap: berita, peringkat, alokasi, simulasi."""
from __future__ import annotations

from datetime import datetime, timezone

from .config import DEFAULT_WATCHLIST
from .data import fetch_prices
from .news import claude_digest, extractive_digest, fetch_news, ticker_sentiment
from .recommender import portfolio_monte_carlo, recommend
from .simulation import backtest_all

DISCLAIMER = ("> ⚠️ Laporan ini dibuat otomatis untuk edukasi & alat bantu keputusan, **bukan nasihat keuangan**. "
              "Kinerja masa lalu dan simulasi tidak menjamin hasil di masa depan. Selalu gunakan manajemen risiko.")


def _pct(x: float) -> str:
    return f"{x:+.1%}"


def build_report(tickers: list[str] | None = None, profile: str = "moderat", offline: bool = False,
                 use_ai: bool = True) -> str:
    tickers = tickers or DEFAULT_WATCHLIST
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    prices, synthetic = fetch_prices(tickers, offline=offline)

    news = [] if offline else fetch_news(tickers)
    sent = ticker_sentiment(news, tickers)
    rec = recommend(prices, sent, profile)
    t, alloc = rec.table, rec.allocation

    lines = [f"# 📈 Laporan NeinTrading — {now}", "", f"Profil risiko: **{profile}** · Horizon simulasi: "
             f"**{rec.profile.horizon_days} hari bursa**", "", DISCLAIMER, ""]
    if synthetic:
        lines += [f"> ℹ️ Data sintetis (bukan pasar nyata) dipakai untuk: {', '.join(sorted(synthetic))}", ""]

    # Rekomendasi
    lines += ["## 🎯 Pilihan Teratas (return tinggi, risiko terkendali)", "",
              "| Aset | Bobot | Alasan |", "|---|---|---|"]
    for tk, row in alloc.iterrows():
        lines.append(f"| **{tk}** | {row['bobot']:.0%} | {row['alasan']} |")
    weights = {k: v for k, v in alloc["bobot"].items() if k != "KAS"}
    pmc = portfolio_monte_carlo(prices, weights, rec.profile.horizon_days)
    lines += ["", f"**Simulasi portofolio ({rec.profile.horizon_days} hari, 5.000 skenario):** "
              f"rata-rata {_pct(pmc['expected_return'])}, skenario buruk (P5) {_pct(pmc['p5'])}, "
              f"skenario baik (P95) {_pct(pmc['p95'])}, peluang rugi {pmc['prob_loss']:.0%}", ""]

    # Peringkat
    lines += ["## 📊 Peringkat Semua Aset", "",
              "| # | Ticker | Harga | Sinyal | Return/thn | Vol | Sortino | MaxDD | RSI | MC E[r] | P(rugi) | Sentimen | Skor |",
              "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for i, (tk, r) in enumerate(t.iterrows(), 1):
        lines.append(
            f"| {i} | {tk} | {r['harga']:,.2f} | {r['sinyal']} | {_pct(r['return_tahunan'])} | {r['volatilitas']:.0%} | "
            f"{r['sortino']:.2f} | {r['max_drawdown']:.0%} | {r['rsi']:.0f} | {_pct(r['mc_exp_return'])} | "
            f"{r['mc_prob_rugi']:.0%} | {r['sentimen']:+.2f} ({int(r['jml_berita'])}) | {r['skor_total']:+.2f} |")

    # Backtest untuk 3 teratas
    lines += ["", "## 🔁 Backtest Strategi (3 aset teratas)", "",
              "| Ticker | Strategi | Return | Buy&Hold | MaxDD | Trades | Win rate |", "|---|---|---|---|---|---|---|"]
    for tk in t.index[:3]:
        for b in backtest_all(prices[tk]):
            lines.append(f"| {tk} | {b.strategy} | {_pct(b.total_return)} | {_pct(b.buy_hold_return)} | "
                         f"{b.max_drawdown:.0%} | {b.n_trades} | {b.win_rate:.0%} |")

    # Berita
    lines += ["", "## 📰 Ringkasan Berita", ""]
    if not news:
        lines.append("_Berita tidak tersedia (offline atau feed gagal)._")
    else:
        ai = claude_digest(news, context=f"watchlist: {', '.join(tickers)}") if use_ai else None
        if ai:
            lines += ["### Ringkasan AI (Claude)", "", ai, ""]
        lines += ["### Berita paling relevan", ""]
        for n in extractive_digest(news):
            mood = "🟢" if n.sentiment > 0.2 else "🔴" if n.sentiment < -0.2 else "⚪"
            tag = f" `{', '.join(n.tickers)}`" if n.tickers else ""
            lines.append(f"- {mood} [{n.title}]({n.link}) — _{n.source}_{tag}")
    lines += ["", "---", "_Dibuat oleh NeinTrading. Lihat README untuk metodologi._", ""]
    return "\n".join(lines)
