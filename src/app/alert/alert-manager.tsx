"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useAlerts } from "@/components/use-alerts";
import { ALERT_KINDS, ALERT_KIND_LABEL, MAX_ALERTS, describeAlert, newAlert, rearm, type AlertKind } from "@/lib/alerts/alerts";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { formatWIB } from "@/lib/format";

export function AlertManager() {
  const { alerts, setAlerts } = useAlerts();
  const [msg, setMsg] = useState<string | null>(null);
  const browserPerm = useSyncExternalStore(
    () => () => {},
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => "unknown",
  );
  const [askedPerm, setPerm] = useState<string | null>(null);
  const perm = askedPerm ?? browserPerm;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const threshold = Number(String(f.get("threshold") ?? "").replace(/\./g, "").replace(",", "."));
    const a = newAlert(String(f.get("symbol")), String(f.get("kind")) as AlertKind, threshold);
    if (!a) return setMsg("Alert tidak valid. RSI harus antara 0 dan 100, harga harus lebih dari 0.");
    if (alerts.length >= MAX_ALERTS) return setMsg(`Maksimal ${MAX_ALERTS} alert.`);
    setMsg(setAlerts([...alerts, a]) ? `Ditambahkan: ${describeAlert(a)}` : "Gagal menyimpan di browser ini.");
    e.currentTarget.reset();
  }

  async function askPermission() {
    if (typeof Notification === "undefined") return;
    setPerm(await Notification.requestPermission());
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="grid gap-4 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900">
        <label className="text-sm">
          Aset
          <select name="symbol" className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700">
            {DEFAULT_WATCHLIST.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Kondisi
          <select name="kind" className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700">
            {ALERT_KINDS.map((k) => <option key={k} value={k}>{ALERT_KIND_LABEL[k]}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Batas
          <input name="threshold" required inputMode="decimal" placeholder="mis. 100000 atau 30"
            className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
        </label>
        <div className="flex items-end">
          <button type="submit" className="w-full rounded bg-zinc-900 p-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">Tambah alert</button>
        </div>
        <p className="text-xs text-zinc-500 sm:col-span-4">
          Harga dalam mata uang aset (USD untuk kripto &amp; saham AS, Rupiah untuk saham IDX). {msg && <span role="status" className="text-zinc-700 dark:text-zinc-300">{msg}</span>}
        </p>
      </form>

      <div className="text-sm">
        {perm === "unknown" ? null : perm === "granted" ? (
          <p className="text-zinc-500">Notifikasi browser aktif.</p>
        ) : perm === "unsupported" ? (
          <p className="text-zinc-500">Browser ini tidak mendukung notifikasi; alert tampil sebagai banner di aplikasi.</p>
        ) : (
          <button type="button" onClick={askPermission} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
            Izinkan notifikasi browser (opsional)
          </button>
        )}
      </div>

      {alerts.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada alert.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white text-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {alerts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <span>
                {describeAlert(a)}{" "}
                {a.triggeredAt ? (
                  <span className="text-xs text-amber-700">
                    terpicu {formatWIB(new Date(a.triggeredAt))} (nilai {a.triggeredValue?.toLocaleString("id-ID", { maximumFractionDigits: 2 })})
                  </span>
                ) : (
                  <span className="text-xs text-emerald-700">aktif</span>
                )}
              </span>
              <span className="flex gap-2">
                {a.triggeredAt && (
                  <button type="button" onClick={() => setAlerts(rearm(alerts, a.id))} className="text-xs underline">Aktifkan lagi</button>
                )}
                <button type="button" onClick={() => setAlerts(alerts.filter((x) => x.id !== a.id))} className="text-xs text-red-600 underline">Hapus</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
