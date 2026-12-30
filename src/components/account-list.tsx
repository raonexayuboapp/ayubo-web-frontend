"use client";
import Link from "next/link";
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
          "grid min-w-0 gap-4 " +
          (["favourites", "vouchers"].includes(tab) ? "sm:grid-cols-2" : "")
        }
      >
        {entries.map((r, i) => (
          <article key={String(r.id ?? i)}>
            {tab === "favourites" ? (
              <>
                <Link
                  href={"/" + lang + "/shop/" + r.id}
                  className="group block"
                >
                  <div className="relative mb-4 aspect-[4/3]">
                    <Photo
                      src={String(r.image_url ?? "")}
                      alt={String(r.name)}
                    />
                  </div>
                  <h3>{String(r.name)}</h3>
                  {r.price_cents != null &&
                    price(
                      Number(r.price_cents),
                      String(r.currency ?? "EUR"),
                      lang,
                    )}
                  {r.in_stock === false && (
                    <p>{t("Out of stock", "Ausverkauft")}</p>
                  )}
                </Link>
                <Command
                  lang={lang}
                  operation="DELETE products/{id}/favourite"
                  id={Number(r.id)}
                  label={t("Remove favourite", "Favorit entfernen")}
                  done={reload}
                />
              </>
            ) : tab === "loyalty" ? (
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
