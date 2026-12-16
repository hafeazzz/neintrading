"use client";

import { useState, type FormEvent } from "react";
import { useSettings } from "@/components/use-settings";
import { ASSET_CLASS_LABEL, DEFAULT_WATCHLIST } from "@/lib/assets";
import { formatIDR } from "@/lib/format";
import type { Settings } from "@/lib/settings/settings";

export function SettingsForm() {
  const { settings, save, reset } = useSettings();
  const [status, setStatus] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next: Settings = {
      monthlyAmount: Number(String(f.get("amount") ?? "").replace(/[^\d]/g, "")),
      lossTolerance: Number(f.get("tolerance")) / 100,
      watchlist: f.getAll("watchlist").map(String),
    };
    const saved = save(next);
    setStatus(
      saved
        ? `Tersimpan: ${formatIDR(saved.monthlyAmount)}/bulan, batas rugi ${Math.round(saved.lossTolerance * 100)}%, ${saved.watchlist.length} aset.`
        : "Gagal menyimpan: penyimpanan browser tidak tersedia (mungkin mode privat).",
    );
  }

  return (
    // key forces the uncontrolled inputs to pick up loaded/reset values
    <form key={JSON.stringify(settings)} onSubmit={onSubmit} className="space-y-6">
      <fieldset className="grid gap-4 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900">
        <legend className="px-1 text-sm font-medium">Simulator DCA</legend>
        <label className="text-sm">
          Jumlah per bulan (Rp)
          <input name="amount" inputMode="numeric" defaultValue={settings.monthlyAmount}
            className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
          <span className="text-xs text-zinc-500">Rp10.000 – Rp1.000.000.000</span>
        </label>
        <label className="text-sm">
          Batas rugi (%)
          <input name="tolerance" type="number" min={1} max={90} defaultValue={Math.round(settings.lossTolerance * 100)}
            className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
          <span className="text-xs text-zinc-500">Kerugian di atas kertas yang masih bisa kamu terima</span>
        </label>
      </fieldset>
      <fieldset className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <legend className="px-1 text-sm font-medium">Watchlist di halaman depan</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {DEFAULT_WATCHLIST.map((a) => (
            <label key={a.symbol} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="watchlist" value={a.symbol} defaultChecked={settings.watchlist.includes(a.symbol)} />
              <span className="font-mono">{a.symbol}</span>
              <span className="text-zinc-500">{a.name} · {ASSET_CLASS_LABEL[a.assetClass]}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-500">Minimal satu aset. Jika kosong, semua aset ditampilkan.</p>
      </fieldset>
      <div className="flex items-center gap-3">
        <button type="submit" className="rounded bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">Simpan</button>
        <button type="button" onClick={() => { reset(); setStatus("Pengaturan dikembalikan ke bawaan."); }}
          className="rounded border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">Kembalikan ke bawaan</button>
        {status && <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">{status}</p>}
      </div>
    </form>
  );
}
