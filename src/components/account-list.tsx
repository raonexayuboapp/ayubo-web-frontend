"use client";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Photo } from "./photo";
import { Command, record, rows, title, type Row } from "./forms";
import { price } from "@/utils/store";
import type { Locale } from "@/i18n/locale";

export function Summary({ value, lang }: { value: unknown; lang: Locale }) {
  const de = lang === "de";
  if (Array.isArray(value))
    return (
      <div className="grid gap-3">
        {value.map((v, i) => (
          <div key={i} className="rounded-xl bg-[#f6f8f4] p-4">
            <Summary value={v} lang={lang} />
          </div>
        ))}
      </div>
    );
  const row = record(value);
  const labels: Record<string, string> = {
    total: "Gesamt",
    subtotal: "Zwischensumme",
    shipping: "Versand",
    tax: "Steuer",
    name: "Name",
    quantity: "Menge",
    items: "Artikel",
    order_number: "Bestellnummer",
    tracking_number: "Sendungsnummer",
    payments: "Zahlungen",
    history: "Verlauf",
    created_at: "Erstellt",
    status: "Status",
    expires_at: "Gültig bis",
    shipments: "Sendungen",
    addresses: "Adressen",
    payment_status: "Zahlungsstatus",
    totals: "Beträge",
    refunds: "Erstattungen",
    transactions: "Buchungen",
    balance: "Guthaben",
    points: "Punkte",
    amount: "Betrag",
    type: "Typ",
    product_name: "Produktname",
    offer: "Angebot",
    prices: "Preise",
    original: "Ursprünglicher Preis",
    discounted: "Reduzierter Preis",
    ends_at: "Endet am",
    tracking: "Sendungsverfolgung",
    carrier: "Versanddienstleister",
    starts_at: "Beginnt am",
    purchased_at: "Gekauft am",
    renewed: "Verlängert",
    discount_percent: "Rabatt (%)",
    credit: "Guthaben",
    paid: "Bezahlt",
    value: "Wert",
    refunded: "Erstattet",
  };
  return (
    <dl className="grid min-w-0 gap-3 text-sm">
      {Object.entries(row)
        .filter(
          ([k, v]) =>
            v != null &&
            v !== "" &&
            !/(_id$|^id$|^meta$|^qr_payload$|^image_url$|^currency$)/.test(k) &&
            (!Array.isArray(v) || v.length),
        )
        .map(([k, v]) => {
          const label = k.replace(/_cents$/, ""),
            nested = typeof v === "object";
          return (
            <div
              key={k}
              className={
                "min-w-0 border-b border-primary/10 pb-2 " +
                (nested ? "grid gap-2" : "flex flex-wrap justify-between gap-2")
              }
            >
              <dt className="font-semibold text-primary">
                {(de && labels[label]) || title(label)}
              </dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">
                {nested ? (
                  <Summary value={v} lang={lang} />
                ) : k.endsWith("_cents") ? (
                  price(Number(v), String(row.currency ?? "EUR"), lang)
                ) : typeof v === "boolean" ? (
                  v ? (
                    de ? (
                      "Ja"
                    ) : (
                      "Yes"
                    )
                  ) : de ? (
                    "Nein"
                  ) : (
                    "No"
                  )
                ) : (
                  String(v)
                )}
              </dd>
            </div>
          );
        })}
    </dl>
  );
}

export function AccountList({
  tab,
  data,
  lang,
  reload,
}: {
  tab: string;
  data: Row;
  lang: Locale;
  reload: () => void;
}) {
  const de = lang === "de",
    t = (en: string, g: string) => (de ? g : en);
  const [detail, open] = useState<Row>({}),
    [copied, copy] = useState(false);
  const field = (
    {
      favourites: "products",
      notifications: "items",
      loyalty: "transactions",
      vouchers: "vouchers",
    } as Record<string, string>
  )[tab];
  if (!field)
    return (
      <article>
        <Summary lang={lang} value={data} />
      </article>
    );
  const entries = rows(data[field]);
  if (tab === "favourites")
    return (
      <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
        <div className="mb-6 flex items-center gap-3 border-b border-primary/15 pb-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <Heart size={22} aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
              {t("Favourites", "Favoriten")}
            </h2>
            <p className="mt-1 text-sm text-forest/70">
              {Number(record(data.meta).total ?? entries.length).toLocaleString(
                lang,
              )}{" "}
              {Number(record(data.meta).total ?? entries.length) === 1
                ? t("saved product", "gespeichertes Produkt")
                : t("saved products", "gespeicherte Produkte")}
            </p>
          </div>
        </div>
        {entries.length ? (
          <div className="@container">
            <div className="grid gap-3 @3xl:grid-cols-2">
              {entries.map((r, i) => {
                const name = String(r.name ?? "");
                const variants = Number(r.variant_count ?? 0);
                const currency = String(r.currency ?? "EUR");
                const discounted =
                  r.price_cents != null &&
                  Number(r.original_price_cents) > Number(r.price_cents);
                return (
                  <div
                    key={String(r.id ?? i)}
                    className="grid min-w-0 grid-cols-[5.25rem_minmax(0,1fr)] gap-3 rounded-2xl border border-primary/15 p-3 transition-colors hover:border-primary/35 @sm:grid-cols-[7rem_minmax(0,1fr)] @sm:gap-4"
                  >
                    <Link
                      href={"/" + lang + "/shop/" + r.id}
                      className="group relative aspect-square self-start overflow-hidden rounded-xl bg-primary/5"
                      aria-label={name}
                    >
                      <Photo src={String(r.image_url ?? "")} alt="" />
                    </Link>
                    <div className="grid min-w-0 content-start gap-2">
                      <Link
                        href={"/" + lang + "/shop/" + r.id}
                        className="font-semibold leading-snug [overflow-wrap:anywhere] hover:text-primary"
                      >
                        {name}
                      </Link>
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                        {r.price_cents != null && (
                          <span className="font-bold text-primary">
                            {variants > 1 && t("From ", "Ab ")}
                            {price(Number(r.price_cents), currency, lang)}
                          </span>
                        )}
                        {discounted && (
                          <del className="text-xs text-forest/60">
                            {price(
                              Number(r.original_price_cents),
                              currency,
                              lang,
                            )}
                          </del>
                        )}
                        {discounted && (
                          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
                            −
                            {Math.round(
                              (1 -
                                Number(r.price_cents) /
                                  Number(r.original_price_cents)) *
                                100,
                            )}
                            %
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-forest/75">
                        {typeof r.in_stock === "boolean" && (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={
                                "size-2 rounded-full " +
                                (r.in_stock ? "bg-primary" : "bg-amber-500")
                              }
                              aria-hidden
                            />
                            {r.in_stock
                              ? t("In stock", "Auf Lager")
                              : t("Out of stock", "Ausverkauft")}
                          </span>
                        )}
                        {variants > 0 && (
                          <span>
                            {variants}{" "}
                            {variants === 1
                              ? t("option", "Variante")
                              : t("options", "Varianten")}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-primary/10 pt-2 text-xs font-semibold">
                        <Link
                          href={"/" + lang + "/shop/" + r.id}
                          className="inline-flex items-center gap-1 py-2 text-primary hover:underline"
                        >
                          {t("View product", "Zum Produkt")}
                          <ArrowRight size={14} aria-hidden />
                        </Link>
                        <Command
                          lang={lang}
                          operation="DELETE products/{id}/favourite"
                          id={Number(r.id)}
                          label={t("Remove favourite", "Favorit entfernen")}
                          done={reload}
                          buttonClassName="min-h-8 rounded-md bg-transparent px-0 text-xs text-forest/70 hover:bg-transparent hover:text-primary hover:underline"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid justify-items-center gap-4 rounded-2xl bg-primary/5 px-5 py-10 text-center">
            <Heart size={30} className="text-primary" aria-hidden />
            <p className="font-serif text-xl">
              {t("No favourites yet", "Noch keine Favoriten")}
            </p>
            <p className="max-w-sm text-sm text-forest/70">
              {t(
                "Save products you love and find them here later.",
                "Speichere deine Lieblingsprodukte und finde sie später hier wieder.",
              )}
            </p>
            <Link
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white"
              href={"/" + lang + "/shop"}
            >
              {t("Explore the shop", "Shop entdecken")}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        )}
      </article>
    );
  if (detail.id)
    return (
      <article>
        <button
          className="pill"
          onClick={() => {
            open({});
            copy(false);
          }}
        >
          ← {t("Back", "Zurück")}
        </button>
        {tab === "vouchers" ? (
          <>
            <div className="rounded-2xl bg-forest p-6 text-center text-cream">
              <p>{t("Available balance", "Verfügbares Guthaben")}</p>
              <strong className="text-3xl">
                {price(
                  Number(detail.balance_cents),
                  String(detail.currency ?? "EUR"),
                  lang,
                )}
              </strong>
              {typeof detail.qr_payload === "string" && (
                <QRCodeSVG
                  value={detail.qr_payload}
                  size={168}
                  marginSize={4}
                  className="mx-auto my-4 max-w-full rounded-lg"
                />
              )}
              {typeof detail.code === "string" && (
                <button
                  className="block mx-auto break-all font-mono underline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(String(detail.code));
                      copy(true);
                    } catch {
                      copy(false);
                    }
                  }}
                >
                  {detail.code} ·{" "}
                  {copied ? t("Copied", "Kopiert") : t("Copy", "Kopieren")}
                </button>
              )}
            </div>
            <Summary
              lang={lang}
              value={{
                state: detail.state,
                original_cents: detail.original_cents,
                expires_at: detail.expires_at,
                transactions: detail.transactions,
              }}
            />
          </>
        ) : (
          <>
            <h3>{String(detail.title)}</h3>
            <p className="whitespace-pre-wrap">
              {String(detail.message ?? "")}
            </p>
            <Summary lang={lang} value={detail.details} />
          </>
        )}
      </article>
    );
  return (
    <>
      {tab === "loyalty" && (
        <div className="rounded-3xl bg-forest p-7 text-white">
          <p>{t("Loyalty points", "Treuepunkte")}</p>
          <strong className="font-serif text-5xl">
            {Number(data.balance ?? 0).toLocaleString(lang)}
          </strong>
        </div>
      )}
      {!entries.length && (
        <article>{t("Nothing here yet.", "Noch keine Einträge.")}</article>
      )}
      <div
        className={
          "grid min-w-0 gap-4 " + (tab === "vouchers" ? "sm:grid-cols-2" : "")
        }
      >
        {entries.map((r, i) => (
          <article key={String(r.id ?? i)}>
            {tab === "loyalty" ? (
              <div className="flex justify-between gap-3">
                <div>
                  <strong>
                    {title(String(r.type))} · {String(r.order_number ?? "")}
                  </strong>
                  <p className="text-sm">{String(r.created_at)}</p>
                </div>
                <strong className="text-xl">
                  {Number(r.points) > 0 ? "+" : ""}
                  {String(r.points)}
                </strong>
              </div>
            ) : tab === "vouchers" ? (
              <>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-sm">
                  {r.kind === "membership_credit"
                    ? t("Membership credit", "Mitgliedsguthaben")
                    : t("Gift voucher", "Geschenkgutschein")}
                  {r.state ? " · " + title(String(r.state)) : ""}
                  {r.suffix ? " · •••• " + String(r.suffix) : ""}
                </span>
                <h3>
                  {price(
                    Number(r.balance_cents),
                    String(r.currency ?? "EUR"),
                    lang,
                  )}
                </h3>
                {Boolean(r.expires_at) && (
                  <p>
                    {t("Expires", "Gültig bis")} {String(r.expires_at)}
                  </p>
                )}
                <Command
                  lang={lang}
                  operation="GET vouchers/{id}"
                  id={Number(r.id)}
                  label={t("View voucher", "Gutschein anzeigen")}
                  done={(v) => open(record(v.voucher))}
                />
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-primary">
                  {!r.read_at && t("New · ", "Neu · ")}
                  {String(r.created_at ?? "")}
                </p>
                <h3>{String(r.title)}</h3>
                <p className="line-clamp-3">{String(r.message ?? "")}</p>
                <Command
                  lang={lang}
                  operation="GET notifications/{id}"
                  id={Number(r.id)}
                  label={t("Open message", "Nachricht öffnen")}
                  done={(v) => open({ ...r, ...record(v.detail) })}
                />
                {!r.read_at && (
                  <Command
                    lang={lang}
                    operation="POST notifications/{id}/read"
                    id={Number(r.id)}
                    label={t("Mark as read", "Als gelesen markieren")}
                    done={reload}
                  />
                )}
              </>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
