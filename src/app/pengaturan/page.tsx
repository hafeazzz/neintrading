import Link from "next/link";
import { SettingsForm } from "./settings-form";

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">← Kembali</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Pengaturan</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Disimpan hanya di browser ini (localStorage). Tidak ada akun dan tidak ada yang dikirim ke server.
      </p>
      <SettingsForm />
    </main>
  );
}
