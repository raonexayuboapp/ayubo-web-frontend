"use client";

import Link from "next/link";
import { CalendarDays, Check, Crown, IdCard, Wallet } from "lucide-react";
import type { Locale } from "@/i18n/locale";
import { price } from "@/utils/store";
import { record, rows, type Row } from "../forms";
import { Button } from "../ui/button";

const statusLabels: Record<string, [string, string]> = {
  active: ["Active", "Aktiv"],
  expired: ["Expired", "Abgelaufen"],
  paused: ["Paused", "Pausiert"],
  inactive: ["Inactive", "Inaktiv"],
  cancelled: ["Cancelled", "Beendet"],
};

function date(value: unknown, lang: Locale) {
  if (!value) return "—";
  const raw = String(value),
    parsed = new Date(raw.includes(" ") ? raw.replace(" ", "T") + "Z" : raw);
  return Number.isNaN(parsed.getTime())
    ? raw
    : new Intl.DateTimeFormat(lang, {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(parsed);
}

export function MembershipProfile({ lang, data }: { lang: Locale; data: Row }) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const member = record(data.membership),
    plans = rows(data.plans);
  const enrolled = Object.keys(member).length > 0;
  const plan =
    plans.find(
      (p) =>
        p.id != null &&
        member.plan_id != null &&
        String(p.id) === String(member.plan_id),
    ) ?? {};
  const status = String(member.status ?? "unknown"),
    active = status === "active";
  const statusLabel =
    statusLabels[status]?.[de ? 1 : 0] ?? t("Unknown", "Unbekannt");
  const currency = String(member.currency ?? plan.currency ?? "EUR");
  const name = String(plan.name ?? member.plan_name ?? "Ayubo Family");
  const benefits = rows(member.benefits).length
    ? rows(member.benefits)
    : rows(plan.benefits);
  const credits = rows(data.membership_credits).filter(
    (v) =>
      v.kind === "membership_credit" &&
      v.state === "active" &&
      Number(v.balance_cents) > 0,
  );
  const money = (value: unknown) =>
    value == null ? "—" : price(Number(value), currency, lang);
  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="flex items-center gap-3 border-b border-primary/15 pb-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <IdCard size={22} aria-hidden />
        </span>
        <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
          {t("Membership", "Mitgliedschaft")}
        </h2>
      </div>
      {enrolled ? (
        <>
          <div className="relative isolate overflow-hidden rounded-2xl bg-[#153d2b] p-6 text-white">
            <div className="absolute -right-5 -bottom-8 -z-10 text-[#e8cb7c]/15">
              <Crown size={150} strokeWidth={1} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-[.18em] uppercase text-[#e8cb7c]">
                Ayubo Family
              </p>
              <span
                className={
                  "rounded-full px-3 py-1 text-xs font-semibold " +
                  (active
                    ? "bg-[#e8cb7c] text-[#153d2b]"
                    : "bg-white/15 text-white")
                }
              >
                {statusLabel}
              </span>
            </div>
            <h3 className="mt-3 break-words text-3xl">{name}</h3>
            {!!member.member_number && (
              <p className="mt-2 text-sm text-white/80">
                {t("Member number", "Mitgliedsnummer")} ·{" "}
                <span className="font-mono [overflow-wrap:anywhere]">
                  {String(member.member_number)}
                </span>
              </p>
            )}
            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/20 pt-4">
              <div>
                <dt className="text-xs text-white/75">
                  {t("Member since", "Mitglied seit")}
                </dt>
                <dd className="mt-1 font-semibold">
                  {date(member.joined_at, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/75">
                  {t("Valid until", "Gültig bis")}
                </dt>
                <dd className="mt-1 font-semibold">
                  {member.expires_at
                    ? date(member.expires_at, lang)
                    : t("No expiry date", "Unbegrenzt")}
                </dd>
              </div>
            </dl>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Wallet size={18} aria-hidden />
                {t(
                  "Available membership credit",
                  "Verfügbares Mitgliedsguthaben",
                )}
              </div>
              <p className="mt-2 font-serif text-3xl">
                {money(member.credit_cents)}
              </p>
            </div>
            <div className="rounded-2xl border border-primary/15 p-5">
              <p className="text-sm font-semibold">
                {t("Member discount", "Mitgliederrabatt")}
              </p>
              <p className="mt-2 font-serif text-3xl">
                {member.discount_percent != null
                  ? new Intl.NumberFormat(lang, {
                      style: "percent",
                      maximumFractionDigits: 2,
                    }).format(Number(member.discount_percent) / 100)
                  : "—"}
              </p>
            </div>
          </div>
          {data.membership_credit_details_unavailable === true && (
            <p className="text-sm text-forest/75" role="status">
              {t(
                "Credit expiry details are temporarily unavailable.",
                "Ablaufdetails zum Guthaben sind vorübergehend nicht verfügbar.",
              )}
            </p>
          )}
          {credits.length > 0 && (
            <section className="grid gap-3">
              <h3 className="flex items-center gap-2">
                <CalendarDays size={20} aria-hidden />
                {t("Membership credit expiry", "Ablauf des Mitgliedsguthabens")}
              </h3>
              {credits.map((credit, i) => (
                <div
                  key={String(credit.id ?? i)}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/15 p-4"
                >
                  <div className="text-sm">
                    <p>{t("Remaining credit", "Verbleibendes Guthaben")}</p>
                    <p className="mt-1 text-xs text-forest/70">
                      {credit.expires_at
                        ? t("Expires", "Gültig bis") +
                          " " +
                          date(credit.expires_at, lang)
                        : t("No expiry date", "Unbegrenzt")}
                    </p>
                  </div>
                  <strong className="text-primary">
                    {price(
                      Number(credit.balance_cents),
                      String(credit.currency ?? currency),
                      lang,
                    )}
                  </strong>
                </div>
              ))}
            </section>
          )}
          <section className="grid gap-3 rounded-2xl border border-primary/15 p-5">
            <h3>{t("Plan details & benefits", "Tarifdetails und Vorteile")}</h3>
            {!!plan.description && (
              <p className="text-sm leading-relaxed text-forest/75">
                {String(plan.description)}
              </p>
            )}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {plan.price_cents != null && (
                <div>
                  <dt className="text-forest/65">
                    {t("Plan price", "Tarifpreis")}
                  </dt>
                  <dd className="mt-1 font-semibold">
                    {money(plan.price_cents)}
                  </dd>
                </div>
              )}
              {plan.duration_months != null && (
                <div>
                  <dt className="text-forest/65">
                    {t("Duration", "Laufzeit")}
                  </dt>
                  <dd className="mt-1 font-semibold">
                    {String(plan.duration_months)} {t("months", "Monate")}
                  </dd>
                </div>
              )}
            </dl>
            {benefits.length ? (
              <ul className="grid gap-3 border-t border-primary/15 pt-4">
                {benefits.map((benefit, i) => {
                  const description = String(
                    benefit.description ??
                      benefit[de ? "description_de" : "description_en"] ??
                      "",
                  );
                  return description ? (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm leading-relaxed"
                    >
                      <Check
                        size={18}
                        className="mt-0.5 shrink-0 text-primary"
                        aria-hidden
                      />
                      {description}
                    </li>
                  ) : null;
                })}
              </ul>
            ) : (
              <p className="text-sm text-forest/70">
                {t(
                  "See the Family page for plan benefits.",
                  "Die Vorteile deines Tarifs findest du auf der Family-Seite.",
                )}
              </p>
            )}
          </section>
          <Button asChild className="w-fit">
            <Link href={"/" + lang + "/membership"}>
              {t("View membership plans", "Mitgliedschaftspläne ansehen")}
            </Link>
          </Button>
        </>
      ) : (
        <div className="grid justify-items-center gap-4 rounded-2xl bg-primary/5 px-6 py-10 text-center">
          <Crown size={40} className="text-primary" aria-hidden />
          <h3>
            {t(
              "You have no membership yet",
              "Du hast noch keine Mitgliedschaft",
            )}
          </h3>
          <p className="max-w-sm text-sm text-forest/75">
            {t(
              "Discover Ayubo Family membership plans and their benefits.",
              "Entdecke die Ayubo Family Mitgliedschaftspläne und ihre Vorteile.",
            )}
          </p>
          <Button asChild>
            <Link href={"/" + lang + "/membership"}>
              {t("Explore membership plans", "Mitgliedschaftspläne entdecken")}
            </Link>
          </Button>
        </div>
      )}
    </article>
  );
}
