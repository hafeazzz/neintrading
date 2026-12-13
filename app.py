"""Dashboard NeinTrading — jalankan: streamlit run app.py"""
from __future__ import annotations

import plotly.graph_objects as go
import streamlit as st

from neintrading.analysis import bollinger, compute_metrics, macd, rsi, sma, technical_signal
from neintrading.config import DEFAULT_WATCHLIST, RISK_PROFILES
from neintrading.data import fetch_prices
from neintrading.news import claude_digest, extractive_digest, fetch_news, ticker_sentiment
from neintrading.recommender import portfolio_monte_carlo, recommend
from neintrading.simulation import backtest_all, monte_carlo

st.set_page_config(page_title="NeinTrading", page_icon="📈", layout="wide")
st.title("📈 NeinTrading — Asisten Trading")
st.caption("Alat bantu keputusan untuk edukasi, bukan nasihat keuangan. Simulasi tidak menjamin hasil.")

with st.sidebar:
    st.header("Pengaturan")
    tickers = st.multiselect("Watchlist", DEFAULT_WATCHLIST, default=DEFAULT_WATCHLIST)
    extra = st.text_input("Tambah ticker (pisahkan koma)", placeholder="GOTO.JK, TSLA")
    tickers += [t.strip().upper() for t in extra.split(",") if t.strip()]
    profile = st.selectbox("Profil risiko", list(RISK_PROFILES), index=1)
    period = st.selectbox("Periode data", ["1y", "2y", "5y"], index=1)
    offline = st.toggle("Mode offline (data sintetis)", value=False)
    use_ai = st.toggle("Ringkasan berita AI (Claude)", value=True,
                       help="Butuh ANTHROPIC_API_KEY atau `ant auth login`")


@st.cache_data(ttl=1800, show_spinner="Mengambil harga…")
def load_prices(tks: tuple[str, ...], period: str, offline: bool):
    return fetch_prices(list(tks), period=period, offline=offline)


@st.cache_data(ttl=1800, show_spinner="Mengambil berita…")
def load_news(tks: tuple[str, ...]):
    return fetch_news(list(tks))


if not tickers:
    st.warning("Pilih minimal satu ticker.")
    st.stop()

prices, synthetic = load_prices(tuple(tickers), period, offline)
if synthetic:
    st.info(f"Data sintetis dipakai untuk: {', '.join(sorted(synthetic))}")
news = [] if offline else load_news(tuple(tickers))
sent = ticker_sentiment(news, tickers)
rec = recommend(prices, sent, profile)

tab_rec, tab_an, tab_sim, tab_news = st.tabs(["🎯 Rekomendasi", "📊 Analisis", "🎲 Simulasi", "📰 Berita"])

with tab_rec:
    c1, c2 = st.columns([1, 2])
    with c1:
        st.subheader("Alokasi yang disarankan")
        st.dataframe(rec.allocation.style.format({"bobot": "{:.0%}"}), use_container_width=True)
        w = {k: v for k, v in rec.allocation["bobot"].items() if k != "KAS"}
        pmc = portfolio_monte_carlo(prices, w, rec.profile.horizon_days)
        st.metric("Ekspektasi return portofolio", f"{pmc['expected_return']:+.2%}",
                  help=f"Horizon {rec.profile.horizon_days} hari bursa")
        st.metric("Skenario buruk (P5)", f"{pmc['p5']:+.2%}")
        st.metric("Peluang rugi", f"{pmc['prob_loss']:.0%}")
    with c2:
        st.subheader("Peringkat aset (skor = reward − risiko)")
        cols = ["sinyal", "return_tahunan", "volatilitas", "sortino", "max_drawdown", "mc_exp_return",
                "mc_prob_rugi", "sentimen", "skor_total"]
        st.dataframe(rec.table[cols].style.format({
            "return_tahunan": "{:+.1%}", "volatilitas": "{:.0%}", "sortino": "{:.2f}", "max_drawdown": "{:.0%}",
            "mc_exp_return": "{:+.1%}", "mc_prob_rugi": "{:.0%}", "sentimen": "{:+.2f}", "skor_total": "{:+.2f}",
        }), use_container_width=True, height=520)
        fig = go.Figure(go.Scatter(
            x=rec.table["volatilitas"], y=rec.table["mc_exp_return"], mode="markers+text",
            text=rec.table.index, textposition="top center",
            marker=dict(size=12, color=rec.table["skor_total"], colorscale="RdYlGn", showscale=True)))
        fig.update_layout(title="Peta Risiko vs Return", xaxis_title="Volatilitas tahunan",
                          yaxis_title="Ekspektasi return (MC)", xaxis_tickformat=".0%", yaxis_tickformat=".1%")
        st.plotly_chart(fig, use_container_width=True)

with tab_an:
    tk = st.selectbox("Pilih aset", list(prices.columns))
    s = prices[tk].dropna()
    m = compute_metrics(s)
    k = st.columns(5)
    k[0].metric("Harga", f"{m.last_price:,.2f}")
    k[1].metric("Sinyal", technical_signal(m))
    k[2].metric("RSI", f"{m.rsi:.0f}")
    k[3].metric("Sharpe", f"{m.sharpe:.2f}")
    k[4].metric("Max drawdown", f"{m.max_drawdown:.0%}")
    bb = bollinger(s)
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=s.index, y=s, name=tk))
    fig.add_trace(go.Scatter(x=s.index, y=sma(s, 50), name="SMA50"))
    fig.add_trace(go.Scatter(x=s.index, y=sma(s, 200), name="SMA200"))
    fig.add_trace(go.Scatter(x=s.index, y=bb["upper"], name="BB atas", line=dict(dash="dot", width=1)))
    fig.add_trace(go.Scatter(x=s.index, y=bb["lower"], name="BB bawah", line=dict(dash="dot", width=1)))
    st.plotly_chart(fig, use_container_width=True)
    c1, c2 = st.columns(2)
    c1.line_chart(rsi(s).rename("RSI"))
    c2.line_chart(macd(s)[["macd", "signal"]])
    st.subheader("Backtest strategi")
    bts = backtest_all(s)
    st.dataframe([b.summary() for b in bts], use_container_width=True)
    eq = go.Figure()
    for b in bts:
        eq.add_trace(go.Scatter(x=b.equity.index, y=b.equity, name=b.strategy))
    eq.add_trace(go.Scatter(x=s.index, y=s / s.iloc[0], name="Buy & Hold", line=dict(dash="dash")))
    st.plotly_chart(eq, use_container_width=True)

with tab_sim:
    c1, c2, c3 = st.columns(3)
    tk2 = c1.selectbox("Aset", list(prices.columns), key="sim")
    hari = c2.slider("Horizon (hari bursa)", 5, 252, 30)
    metode = c3.radio("Metode", ["bootstrap", "gbm"], horizontal=True)
    mc = monte_carlo(prices[tk2], horizon_days=hari, method=metode)
    k = st.columns(5)
    k[0].metric("E[return]", f"{mc.expected_return:+.2%}")
    k[1].metric("Median", f"{mc.median_return:+.2%}")
    k[2].metric("P5 (buruk)", f"{mc.p5_return:+.2%}")
    k[3].metric("P95 (baik)", f"{mc.p95_return:+.2%}")
    k[4].metric("Peluang rugi", f"{mc.prob_loss:.0%}")
    fig = go.Figure()
    for path in mc.paths_sample[:100]:
        fig.add_trace(go.Scatter(y=path, mode="lines", line=dict(width=0.5), opacity=0.3, showlegend=False))
    fig.update_layout(title="100 jalur simulasi (nilai relatif)", yaxis_title="× modal awal")
    st.plotly_chart(fig, use_container_width=True)

with tab_news:
    if not news:
        st.info("Berita tidak tersedia (mode offline atau feed gagal).")
    else:
        if use_ai:
            with st.spinner("Claude merangkum berita…"):
                ai = claude_digest(news, context=", ".join(tickers))
            if ai:
                st.subheader("Ringkasan AI")
                st.markdown(ai)
            else:
                st.caption("Ringkasan AI tidak tersedia — set ANTHROPIC_API_KEY untuk mengaktifkan.")
        st.subheader("Berita paling relevan")
        for n in extractive_digest(news, 12):
            mood = "🟢" if n.sentiment > 0.2 else "🔴" if n.sentiment < -0.2 else "⚪"
            st.markdown(f"{mood} **[{n.title}]({n.link})** — _{n.source}_ "
                        f"{'`' + ', '.join(n.tickers) + '`' if n.tickers else ''}  \n{n.summary[:250]}")
        st.subheader("Sentimen per aset")
        st.bar_chart({t: v["score"] for t, v in sent.items() if v["count"]})
