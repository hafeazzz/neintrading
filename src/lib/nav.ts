/** Top navigation links. */
export const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/peringkat", label: "Peringkat" },
  { href: "/simulasi", label: "Simulasi" },
  { href: "/alert", label: "Alert" },
  { href: "/pengaturan", label: "Pengaturan" },
] as const;

/** True when `href` is the current section. "/" matches only the home page. */
export function isActive(pathname: string | null | undefined, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
