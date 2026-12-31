"use client";

import { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  Gift,
  Ticket,
} from "lucide-react";
import type { Locale } from "@/i18n/locale";
import { price } from "@/utils/store";
import { Command, record, rows, title, type Row } from "../forms";
import { Button } from "../ui/button";

function stateOf(voucher: Row) {
  const state = String(voucher.state ?? voucher.status ?? "active");
  if (state === "cancelled") return state;
  if (state === "active" || state === "expired") {
    if (voucher.balance_cents != null && Number(voucher.balance_cents) <= 0)
      return "used";
    if (state === "expired") return state;
    const expires = voucher.expires_at
      ? Date.parse(
          String(voucher.expires_at).replace(" ", "T") +
            (/^\d{4}-\d{2}-\d{2} \d/.test(String(voucher.expires_at))
              ? "Z"
              : ""),
        )
      : NaN;
    if (Number.isFinite(expires) && expires <= Date.now()) return "expired";
  }
  return state;
}

function displayDate(value: unknown, lang: Locale) {
  if (!value) return lang === "de" ? "Unbegrenzt" : "No expiry date";
  const raw = String(value);
  const parsed = new Date(
    raw.includes(" ") ? raw.replace(" ", "T") + "Z" : raw,
  );
  return Number.isNaN(parsed.getTime())
    ? raw
    : new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(parsed);
}

function money(value: unknown, voucher: Row, lang: Locale) {
  return value == null
    ? "—"
    : price(Number(value), String(voucher.currency ?? "EUR"), lang);
}

function VoucherCard({
  voucher,
  lang,
  children,
}: {
  voucher: Row;
  lang: Locale;
  children?: React.ReactNode;
}) {
  const de = lang === "de";
  const state = stateOf(voucher),
    active = state === "active",
    used = state === "used";
  const statusLabels: Record<string, [string, string]> = {
    active: ["Available", "Verfügbar"],
    used: ["Fully used", "Vollständig eingelöst"],
    expired: ["Expired", "Abgelaufen"],
    cancelled: ["Cancelled", "Storniert"],
  };
  const status = statusLabels[state]?.[de ? 1 : 0] ?? title(state);
  const original = Number(voucher.original_cents ?? 0),
    balance = Number(voucher.balance_cents ?? 0);
  return (
    <div
      className={
        "relative grid min-w-0 gap-4 overflow-hidden rounded-2xl border p-5 " +
        (active
          ? "border-primary/30 bg-primary/5"
          : used
            ? "border-forest/15 bg-forest/5 grayscale"
            : "border-primary/15 bg-white")
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Gift size={19} aria-hidden />
          </span>
          <div>
            <strong className="text-sm">
              {de ? "Geschenkgutschein" : "Gift voucher"}
            </strong>
            {!!voucher.suffix && (
              <p className="mt-0.5 font-mono text-xs text-forest/65">
                •••• {String(voucher.suffix)}
              </p>
            )}
          </div>
        </div>
        <span
          className={
            "rounded-full px-2.5 py-1 text-xs font-semibold " +
            (active
              ? "bg-primary/15 text-primary"
              : "bg-forest/10 text-forest/80")
          }
        >
          {status}
        </span>
      </div>
      <div>
        <p className="text-xs font-semibold text-forest/70">
          {de ? "Verfügbares Guthaben" : "Available balance"}
        </p>
        <p
          className={
            "mt-1 font-serif text-3xl " +
            (active ? "text-primary" : "text-forest/65")
          }
        >
          {money(active ? balance : 0, voucher, lang)}
        </p>
        {voucher.original_cents != null && (
          <p className="mt-1 text-xs text-forest/70">
            {de ? "Ursprünglicher Wert" : "Original value"} ·{" "}
            {money(original, voucher, lang)}
          </p>
        )}
        {!active && !used && balance > 0 && (
          <p className="mt-1 text-xs text-forest/70">
            {de ? "Ungenutztes Guthaben" : "Unused balance"} ·{" "}
            {money(balance, voucher, lang)}
          </p>
        )}
      </div>
      {original > 0 && (
        <div
          className="h-1.5 overflow-hidden rounded-full bg-forest/10"
          role="meter"
          aria-label={
            de ? "Verbleibender Anteil" : "Remaining balance percentage"
          }
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(
            Math.min(100, Math.max(0, (balance / original) * 100)),
          )}
        >
          <div
            className="h-full rounded-full bg-primary"
            style={{
              width:
                Math.min(100, Math.max(0, (balance / original) * 100)) + "%",
            }}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/15 pt-3">
        <span className="flex items-center gap-2 text-xs text-forest/75">
          <CalendarDays size={16} aria-hidden />
          {voucher.expires_at ? (de ? "Gültig bis " : "Expires ") : ""}
          {displayDate(voucher.expires_at, lang)}
        </span>
        {children}
      </div>
    </div>
  );
}

export function VoucherWallet({
  lang,
  vouchers,
  reload,
}: {
  lang: Locale;
  vouchers: Row[];
  reload: () => void;
}) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const [detail, setDetail] = useState<Row | null>(null),
    [copyMessage, setCopyMessage] = useState("");
  const giftVouchers = vouchers.filter((v) => v.kind !== "membership_credit");
  const active = giftVouchers.filter((v) => stateOf(v) === "active"),
    used = giftVouchers.filter((v) => stateOf(v) === "used");
  const unavailable = giftVouchers.filter(
    (v) => !["active", "used"].includes(stateOf(v)),
  );
  function balances() {
    const totals = new Map<string, number>();
    for (const voucher of active) {
      const currency = String(voucher.currency ?? "EUR");
      totals.set(
        currency,
        (totals.get(currency) ?? 0) + Number(voucher.balance_cents ?? 0),
      );
    }
    if (!totals.size) totals.set("EUR", 0);
    return Array.from(totals.entries())
      .map(([currency, cents]) => price(cents, currency, lang))
      .join(" · ");
  }
  function group(items: Row[], heading: string) {
    if (!items.length) return null;
    return (
      <section className="grid gap-3">
        <h3 className="flex items-center gap-2">
          {heading}
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-sans text-forest">
            {items.length}
          </span>
        </h3>
        <div className="@container">
          <div className="grid gap-4 @2xl:grid-cols-2">
            {items.map((voucher) => (
              <VoucherCard
                key={String(voucher.id)}
                voucher={voucher}
                lang={lang}
              >
                <Command
                  lang={lang}
                  operation="GET vouchers/{id}"
                  id={Number(voucher.id)}
                  label={t("View voucher", "Gutschein anzeigen")}
                  done={(result) => {
                    setCopyMessage("");
                    setDetail({ ...voucher, ...record(result.voucher) });
                    document
                      .getElementById("profile-panel")
                      ?.scrollIntoView({ block: "start" });
                  }}
                  buttonClassName="min-h-8 rounded-md bg-transparent px-0 text-xs text-forest hover:bg-transparent hover:underline"
                />
              </VoucherCard>
            ))}
          </div>
        </div>
      </section>
    );
  }
  const transactions = rows(detail?.transactions);
  const transactionLabels: Record<string, [string, string]> = {
    issued: ["Issued", "Ausgestellt"],
    issue: ["Issued", "Ausgestellt"],
    redeem: ["Redeemed", "Eingelöst"],
    redemption: ["Redeemed", "Eingelöst"],
    refund: ["Refund", "Erstattung"],
    adjustment: ["Adjustment", "Anpassung"],
  };
  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <Gift size={22} aria-hidden />
          </span>
          <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
            {t("Vouchers", "Gutscheine")}
          </h2>
        </div>
        {!detail && (
          <Link
            href={"/" + lang + "/gifts"}
            className="text-sm font-semibold text-primary hover:underline"
          >
            {t("Buy a gift voucher", "Gutschein kaufen")}
          </Link>
        )}
      </div>
      {detail ? (
        <div className="grid gap-4">
          <button
            type="button"
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary"
            onClick={() => setDetail(null)}
          >
            <ArrowLeft size={16} aria-hidden />
            {t("Back to vouchers", "Zurück zu Gutscheinen")}
          </button>
          <VoucherCard voucher={detail} lang={lang} />
          {(typeof detail.qr_payload === "string" ||
            typeof detail.code === "string") && (
            <div className="grid justify-items-center gap-3 rounded-2xl border border-primary/15 p-5">
              <h3>{t("Voucher code", "Gutscheincode")}</h3>
              {typeof detail.qr_payload === "string" && (
                <QRCodeSVG
                  value={detail.qr_payload}
                  size={168}
                  marginSize={4}
                  className="max-w-full rounded-xl"
                />
              )}
              {typeof detail.code === "string" && (
                <button
                  type="button"
                  className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-primary/5 px-4 py-3 font-mono text-sm [overflow-wrap:anywhere]"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(String(detail.code));
                      setCopyMessage(t("Copied", "Kopiert"));
                    } catch {
                      setCopyMessage(
                        t("Copy failed", "Kopieren fehlgeschlagen"),
                      );
                    }
                  }}
                >
                  {detail.code}
                  <Copy size={16} aria-hidden />
                </button>
              )}
              {copyMessage && (
                <p role="status" className="flex items-center gap-2 text-sm">
                  <Check size={16} aria-hidden />
                  {copyMessage}
                </p>
              )}
            </div>
          )}
          <section className="grid gap-3">
            <h3>{t("Transaction history", "Transaktionsverlauf")}</h3>
            {transactions.length ? (
              transactions.map((transaction, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/15 p-3 text-sm"
                >
                  <div>
                    <strong>
                      {transactionLabels[String(transaction.type)]?.[
                        de ? 1 : 0
                      ] ?? title(String(transaction.type ?? ""))}
                    </strong>
                    <p className="mt-1 text-xs text-forest/65">
                      {displayDate(transaction.created_at, lang)}{" "}
                      {!!transaction.order_number &&
                        " · " + String(transaction.order_number)}
                    </p>
                  </div>
                  <strong>
                    {money(transaction.amount_cents, detail, lang)}
                  </strong>
                </div>
              ))
            ) : (
              <p className="text-sm text-forest/70">
                {t("No transactions yet", "Noch keine Transaktionen")}
              </p>
            )}
          </section>
        </div>
      ) : (
        <>
          <div className="rounded-2xl bg-forest p-6 text-white">
            <div>
              <p className="text-sm text-white/80">
                {t(
                  "Available gift voucher balance",
                  "Verfügbares Gutscheinguthaben",
                )}
              </p>
              <p className="mt-2 break-words font-serif text-3xl">
                {balances()}
              </p>
            </div>
          </div>
          <section className="grid gap-3 rounded-2xl border border-primary/15 p-4">
            <h3>{t("Add a gift voucher", "Geschenkgutschein hinzufügen")}</h3>
            <Command
              lang={lang}
              operation="POST vouchers/claim"
              label={t("Claim voucher", "Gutschein einlösen")}
              done={reload}
            >
              <label className="text-sm font-semibold">
                {t("Voucher code", "Gutscheincode")}
                <input
                  name="code"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={t("Enter your code", "Code eingeben")}
                />
              </label>
            </Command>
          </section>
          {active.length ? (
            group(active, t("Available vouchers", "Verfügbare Gutscheine"))
          ) : (
            <div className="grid justify-items-center gap-3 rounded-2xl bg-primary/5 p-7 text-center">
              <Ticket size={30} className="text-primary" aria-hidden />
              <p className="font-serif text-xl">
                {t("No available vouchers", "Keine verfügbaren Gutscheine")}
              </p>
              <Button asChild>
                <Link href={"/" + lang + "/gifts"}>
                  {t("Explore gift vouchers", "Geschenkgutscheine entdecken")}
                </Link>
              </Button>
            </div>
          )}
          {group(
            unavailable,
            t("Unavailable vouchers", "Nicht verfügbare Gutscheine"),
          )}
          {group(
            used,
            t("Fully used vouchers", "Vollständig eingelöste Gutscheine"),
          )}
        </>
      )}
    </article>
  );
}
