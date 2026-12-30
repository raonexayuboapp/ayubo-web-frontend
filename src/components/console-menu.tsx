"use client";
import {
  Bell,
  Users,
  Package,
  Shapes,
  Percent,
  IdCard,
  Truck,
  Gift,
  ReceiptText,
  ChevronRight,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/locale";
import { title, type Row } from "./forms";

const menu = [
  ["notifications", "Notifications", "Benachrichtigungen", Bell],
  ["users", "Users", "Benutzer", Users],
  ["products", "Products", "Produkte", Package],
  ["categories", "Categories", "Kategorien", Shapes],
  ["tax-rates", "Tax rates", "Steuersätze", Percent],
  ["membership-plans", "Membership plans", "Mitgliedschaftspläne", IdCard],
  ["shipping-methods", "Shipping", "Versand", Truck],
  ["vouchers", "Vouchers", "Gutscheine", Gift],
  ["orders", "Orders", "Bestellungen", ReceiptText],
] as const;
const related: Record<string, string[]> = {
  users: ["memberships", "audit-logs"],
  products: ["media", "stock-locations"],
  vouchers: ["gift-voucher-amounts"],
};
const extra: Record<string, [string, string]> = {
  memberships: ["Memberships", "Mitgliedschaften"],
  "audit-logs": ["Activity log", "Aktivitätsprotokoll"],
  media: ["Media library", "Mediathek"],
  "stock-locations": ["Stock locations", "Lagerorte"],
  "gift-voucher-amounts": ["Voucher amounts", "Gutscheinwerte"],
  variants: ["Stock", "Bestand"],
  shipments: ["Parcels", "Pakete"],
  "shipping-rates": ["Shipping rates", "Versandtarife"],
};
export function consoleTitle(key: string, lang: Locale) {
  return (
    menu.find((m) => m[0] === key)?.[lang === "de" ? 2 : 1] ??
    extra[key]?.[lang === "de" ? 1 : 0] ??
    title(key)
  );
}
export function ConsoleMenu({
  lang,
  summary,
  children,
  section: currentSection,
  onSectionChange,
}: {
  lang: Locale;
  summary: Row;
  children: (key: string) => ReactNode;
  section?: string;
  onSectionChange?: (section: string) => void;
}) {
  const [localSection, setSection] = useState("");
  const section = currentSection ?? localSection;
  const open = onSectionChange ?? setSection;
  const router = useRouter();
  const [waiting, start] = useTransition();
  const de = lang === "de",
    heading = de ? "Geschäftsbetrieb & Katalog" : "Store Operations & Catalog";
  const parent =
    Object.keys(related).find((k) => related[k].includes(section)) ?? section;
  const links = menu.map(([key, , , Icon]) => {
    const label = consoleTitle(key, lang);
    return (
      <button
        key={key}
        aria-label={label}
        aria-pressed={parent === key}
        onClick={() => open(key)}
        className={
          "group flex w-full min-w-0 items-center gap-3 rounded-2xl border border-primary/10 bg-white text-left font-semibold transition hover:border-[#ad873f] hover:shadow-sm aria-pressed:border-primary/30 aria-pressed:bg-[#eaf1e9] " +
          (section ? "p-3 text-sm" : "p-5 lg:min-h-28")
        }
      >
        <span className="shrink-0 rounded-xl bg-[#fbf3e1] p-2.5 text-[#90671d]">
          <Icon size={section ? 18 : 23} />
        </span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>
        {!section && typeof summary[key] === "number" && (
          <span className="rounded-full bg-primary/5 px-3 py-1 text-sm tabular-nums">
            {String(summary[key])}
          </span>
        )}
        <ChevronRight
          size={17}
          className="shrink-0 opacity-50 transition group-hover:translate-x-1"
        />
      </button>
    );
  });
  if (!section)
    return (
      <>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest px-6 py-5 text-white">
          <h2 className="font-serif text-2xl">{heading}</h2>
          <button
            disabled={waiting}
            className="flex items-center gap-2 text-sm"
            onClick={() => start(() => router.refresh())}
          >
            <RefreshCw size={16} className={waiting ? "animate-spin" : ""} />
            {de ? "Aktualisieren" : "Refresh"}
          </button>
        </div>
        <nav
          aria-label={heading}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {links}
        </nav>
      </>
    );
  return (
    <>
      <button
        onClick={() => open("")}
        className="mb-5 flex items-center gap-2 text-sm font-semibold hover:underline"
      >
        <ArrowLeft size={17} />
        {de ? "Admin-Konsole" : "Admin Console"}
      </button>
      <div className="grid min-w-0 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label={heading}
          className="hidden lg:sticky lg:top-4 lg:grid lg:max-h-[90vh] lg:gap-1 lg:self-start lg:overflow-auto"
        >
          {links}
        </nav>
        <div className="work min-w-0">
          {related[parent] && (
            <div className="flex flex-wrap gap-2">
              {[parent, ...related[parent]].map((k) => (
                <button
                  key={k}
                  className="pill"
                  aria-pressed={section === k}
                  onClick={() => open(k)}
                >
                  {consoleTitle(k, lang)}
                </button>
              ))}
            </div>
          )}
          {children(section)}
        </div>
      </div>
    </>
  );
}
