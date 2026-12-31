"use client";

import { useState } from "react";
import { Star, ArrowDownLeft, ArrowUpRight, History } from "lucide-react";
import type { Locale } from "@/i18n/locale";
import { rows, title, type Row } from "../forms";

export function LoyaltyPoints({ lang, data }: { lang: Locale; data: Row }) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const transactions = rows(data.transactions);
  const [filter, setFilter] = useState("all"),
    [page, setPage] = useState(1);
  const format = (n: number) => n.toLocaleString(lang);
  const earned = transactions
    .filter((r) => r.type === "earn")
    .reduce((sum, r) => sum + Math.max(0, Number(r.points)), 0);
  const redeemed = transactions
    .filter((r) => r.type === "redeem" || r.type === "redemption")
    .reduce((sum, r) => sum + Math.max(0, -Number(r.points)), 0);
  const entries = transactions.filter(
    (r) =>
      filter === "all" ||
      (filter === "redeemed"
        ? ["redeem", "redemption"].includes(String(r.type))
        : r.type === "earn"),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(entries.length / 10)));
  const labels: Record<string, string> = {
    earn: t("Points earned", "Punkte gesammelt"),
    redeem: t("Points redeemed", "Punkte eingelöst"),
    redemption: t("Points redeemed", "Punkte eingelöst"),
    reverse: t("Points reversed", "Punkte zurückgebucht"),
    adjustment: t("Adjustment", "Korrektur"),
    expire: t("Points expired", "Punkte verfallen"),
  };
  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="flex items-center gap-3 border-b border-primary/15 pb-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <Star size={22} aria-hidden />
        </span>
        <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
          {t("Loyalty points", "Treuepunkte")}
        </h2>
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-forest p-6 text-white">
        <Star
          size={100}
          strokeWidth={1}
          className="absolute -right-3 -bottom-5 text-white/15"
          aria-hidden
        />
        <p className="text-sm text-white/85">
          {t("Available points", "Verfügbare Punkte")}
        </p>
        <p className="mt-2 font-serif text-5xl">
          {format(Number(data.balance ?? 0))}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          {
            label: t("Earned points", "Gesammelte Punkte"),
            value: earned,
            Icon: ArrowDownLeft,
          },
          {
            label: t("Redeemed points", "Eingelöste Punkte"),
            value: redeemed,
            Icon: ArrowUpRight,
          },
        ].map(({ label, value, Icon }) => {
          return (
            <div
              key={label}
              className="flex items-center gap-3 rounded-2xl border border-primary/15 p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <Icon size={20} aria-hidden />
              </span>
              <div>
                <p className="text-sm text-forest/75">{label}</p>
                <strong className="font-serif text-2xl">{format(value)}</strong>
              </div>
            </div>
          );
        })}
      </div>
      <section className="grid gap-3">
        <h3 className="flex items-center gap-2">
          <History size={21} aria-hidden />
          {t("Transaction history", "Transaktionsverlauf")}
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            ["all", t("All", "Alle")],
            ["earn", t("Earned", "Gesammelt")],
            ["redeemed", t("Redeemed", "Eingelöst")],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="pill"
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {entries.length ? (
          <div className="divide-y divide-primary/10 rounded-xl border border-primary/15">
            {entries.slice((current - 1) * 10, current * 10).map((r, i) => {
              const points = Number(r.points),
                raw = String(r.created_at ?? ""),
                date = new Date(
                  raw.replace(" ", "T") + (raw.includes(" ") ? "Z" : ""),
                );
              const Icon = points > 0 ? ArrowDownLeft : ArrowUpRight;
              return (
                <div key={i} className="flex items-center gap-3 p-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Icon size={17} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {labels[String(r.type)] ?? title(String(r.type ?? ""))}
                    </p>
                    <p className="mt-1 text-xs text-forest/70 [overflow-wrap:anywhere]">
                      {Number.isNaN(date.getTime())
                        ? raw
                        : new Intl.DateTimeFormat(lang, {
                            dateStyle: "medium",
                          }).format(date)}
                      {!!r.order_number &&
                        " · " +
                          t("Order", "Bestellung") +
                          " " +
                          String(r.order_number)}
                    </p>
                  </div>
                  <strong
                    className={
                      "shrink-0 text-lg " +
                      (points > 0 ? "text-primary" : "text-forest/80")
                    }
                  >
                    {points > 0 ? "+" : ""}
                    {format(points)}
                  </strong>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid justify-items-center gap-3 rounded-2xl bg-primary/5 p-8 text-center">
            <History size={30} className="text-primary" aria-hidden />
            <p>{t("No transactions yet", "Noch keine Transaktionen")}</p>
          </div>
        )}
        {entries.length > 10 && (
          <div className="flex items-center justify-between gap-2">
            <button
              className="pill"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              {t("Previous", "Zurück")}
            </button>
            <span className="text-sm">
              {current} / {Math.ceil(entries.length / 10)}
            </span>
            <button
              className="pill"
              disabled={current * 10 >= entries.length}
              onClick={() => setPage(current + 1)}
            >
              {t("Next", "Weiter")}
            </button>
          </div>
        )}
      </section>
    </article>
  );
}
