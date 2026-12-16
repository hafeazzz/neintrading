"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readAlertsNow, useAlerts } from "@/components/use-alerts";
import { describeAlert, evaluateAlerts, type Alert, type MarketSnapshot } from "@/lib/alerts/alerts";

const CHECK_EVERY_MS = 5 * 60 * 1000;

/** Checks saved alerts while the app is open and shows a banner (plus a browser notification if allowed). */
export function AlertWatcher() {
  const { alerts, setAlerts } = useAlerts();
  const [fired, setFired] = useState<Alert[]>([]);
  const active = alerts.filter((a) => !a.triggeredAt).length;

  useEffect(() => {
    if (active === 0) return;
    let stopped = false;
    async function check() {
      try {
        const res = await fetch("/api/snapshot", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const snap = (await res.json()) as MarketSnapshot;
        const result = evaluateAlerts(readAlertsNow(), snap);
        if (result.fired.length === 0 || stopped) return;
        setAlerts(result.alerts);
        setFired((prev) => [...prev, ...result.fired]);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          for (const a of result.fired) new Notification("neintrading alert", { body: describeAlert(a) });
        }
      } catch {
        // offline or data unavailable: try again next round
      }
    }
    check();
    const t = setInterval(check, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [active, setAlerts]);

  if (fired.length === 0) return null;
  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-lg dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      <div className="mb-1 flex items-center justify-between">
        <strong>Alert terpicu</strong>
        <button type="button" onClick={() => setFired([])} className="text-xs underline">Tutup</button>
      </div>
      <ul className="list-disc pl-5">
        {fired.map((a) => (
          <li key={a.id}>
            {describeAlert(a)} (nilai {a.triggeredValue?.toLocaleString("id-ID", { maximumFractionDigits: 2 })})
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs">
        Hanya pemberitahuan, tidak ada order yang dibuat. <Link href="/alert" className="underline">Kelola alert</Link>
      </p>
    </div>
  );
}
