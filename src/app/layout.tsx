import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "neintrading — riset trading pribadi",
  description:
    "Aplikasi riset trading pribadi: watchlist, ringkasan berita, analisis, simulasi dan peringkat. Hanya analisis & saran, tidak pernah menempatkan order.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
