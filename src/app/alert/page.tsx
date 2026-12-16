import Link from "next/link";
import { AlertManager } from "./alert-manager";

export default function AlertsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">← Kembali</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Alert harga &amp; RSI</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Alert disimpan hanya di browser ini dan dicek sekitar tiap 5 menit selama aplikasi terbuka. Alert hanya
        memberi tahu; tidak ada order yang dibuat. Tiap alert berbunyi sekali, lalu bisa diaktifkan lagi.
      </p>
      <AlertManager />
    </main>
  );
}
