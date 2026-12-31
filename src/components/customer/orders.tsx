"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Package,
  ReceiptText,
  Truck,
} from "lucide-react";
import { invoke } from "@/app/commerce";
import type { Locale } from "@/i18n/locale";
import { price } from "@/utils/store";
import { Command, record, rows, title, type Row } from "../forms";
import { Photo } from "../photo";
import { Button } from "../ui/button";
import { Pay } from "./payment";

const german: Record<string, string> = {
  received: "Eingegangen",
  processing: "In Bearbeitung",
  shipped: "Versandt",
  delivered: "Zugestellt",
  cancelled: "Storniert",
  on_hold: "In Prüfung",
  unpaid: "Unbezahlt",
  paid: "Bezahlt",
  refunded: "Erstattet",
  partially_refunded: "Teilweise erstattet",
  pending: "Ausstehend",
  failed: "Fehlgeschlagen",
};

function Status({ value, lang }: { value: unknown; lang: Locale }) {
  if (!value) return null;
  const status = String(value);
  const color = ["paid", "delivered"].includes(status)
    ? "bg-primary/10 text-primary"
    : ["cancelled", "failed"].includes(status)
      ? "bg-red-50 text-red-800"
      : "bg-primary/5 text-forest";
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold " +
        color
      }
    >
      {["paid", "delivered"].includes(status) && (
        <Check size={13} aria-hidden />
      )}
      {lang === "de" ? (german[status] ?? title(status)) : title(status)}
    </span>
  );
}

function date(value: unknown, lang: Locale) {
  if (!value) return "";
  const raw = String(value);
  const parsed = new Date(
    raw.includes(" ") ? raw.replace(" ", "T") + "Z" : raw,
  );
  return Number.isNaN(parsed.getTime())
    ? raw
    : new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
        dateStyle: "medium",
      }).format(parsed);
}

function Tracking({ shipment, lang }: { shipment: Row; lang: Locale }) {
  const de = lang === "de";
  const [message, setMessage] = useState("");
  const number = String(shipment.tracking_number ?? "");
  return (
    <div className="grid gap-3 rounded-xl border border-primary/15 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {String(shipment.carrier ?? (de ? "Sendung" : "Shipment"))}
        </strong>
        <Status value={shipment.status} lang={lang} />
      </div>
      <div className="rounded-lg bg-primary/5 p-3">
        <p className="text-xs font-semibold text-forest/70">
          {de ? "Sendungsnummer" : "Tracking number"}
        </p>
        {number ? (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <code className="min-w-0 font-semibold [overflow-wrap:anywhere]">
              {number}
            </code>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(number);
                  setMessage(de ? "Kopiert" : "Copied");
                } catch {
                  setMessage(de ? "Kopieren fehlgeschlagen" : "Copy failed");
                }
              }}
            >
              <Copy size={16} aria-hidden />
              {de ? "Kopieren" : "Copy"}
            </button>
          </div>
        ) : (
          <p className="mt-1 text-sm">
            {de
              ? "Noch keine Sendungsnummer"
              : "Tracking number not available yet"}
          </p>
        )}
        {message && (
          <p role="status" className="mt-2 text-xs">
            {message}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-forest/75">
        {!!shipment.shipped_at && (
          <span>
            {de ? "Versandt am" : "Shipped"} {date(shipment.shipped_at, lang)}
          </span>
        )}
        {!!shipment.delivered_at && (
          <span>
            {de ? "Zugestellt am" : "Delivered"}{" "}
            {date(shipment.delivered_at, lang)}
          </span>
        )}
      </div>
    </div>
  );
}

function OrderActions({
  order,
  lang,
  reload,
}: {
  order: Row;
  lang: Locale;
  reload: () => void;
}) {
  const de = lang === "de";
  return (
    <>
      {order.payment_status === "unpaid" && order.status !== "cancelled" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Pay lang={lang} id={Number(order.id)} onPaid={reload} />
          <Command
            confirm
            lang={lang}
            operation="POST orders/{id}/cancel"
            id={Number(order.id)}
            label={de ? "Stornieren" : "Cancel order"}
            done={reload}
          />
        </div>
      )}
      {order.payment_status === "paid" && (
        <a
          className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline"
          href={"/receipt/" + order.id + "?lang=" + lang}
        >
          <ReceiptText size={16} aria-hidden />
          {de ? "Beleg herunterladen" : "Download receipt"}
        </a>
      )}
    </>
  );
}

export function MyOrders({
  lang,
  orders,
  reload,
}: {
  lang: Locale;
  orders: Row[];
  reload: () => void;
}) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const [selected, select] = useState<Row | null>(null),
    [error, fail] = useState(""),
    [busy, start] = useTransition();
  const money = (value: unknown, currency: unknown) =>
    value == null ? "—" : price(Number(value), String(currency ?? "EUR"), lang);
  function open(id: number) {
    fail("");
    start(async () => {
      const result = await invoke(lang, "GET orders/{id}", id).catch(() => ({
        ok: false as const,
        error: t(
          "Could not load order details.",
          "Bestelldetails konnten nicht geladen werden.",
        ),
      }));
      if (!result.ok) {
        fail(result.error);
        return;
      }
      select(record(record(result.data).order ?? result.data));
      document
        .getElementById("profile-panel")
        ?.scrollIntoView({ block: "start" });
    });
  }
  const totals = record(selected?.totals),
    shipping = record(record(selected?.addresses).shipping);
  const shipments = rows(selected?.shipments),
    items = rows(selected?.items),
    history = rows(selected?.history),
    payments = rows(selected?.payments);
  const refresh = () => {
    select(null);
    reload();
  };
  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="flex items-center gap-3 border-b border-primary/15 pb-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <ReceiptText size={22} aria-hidden />
        </span>
        <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
          {t("My orders", "Meine Bestellungen")}
        </h2>
      </div>
      {error && <p role="alert">{error}</p>}
      {selected ? (
        <div className="grid gap-5">
          <button
            type="button"
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary"
            onClick={() => {
              select(null);
              fail("");
            }}
          >
            <ArrowLeft size={16} aria-hidden />
            {t("Back to orders", "Zurück zu Bestellungen")}
          </button>
          <div className="grid gap-3 rounded-2xl bg-primary/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3>{String(selected.number ?? selected.order_number ?? "")}</h3>
              <Status value={selected.status} lang={lang} />
            </div>
            <p className="text-sm text-forest/75">
              {date(selected.created_at, lang)}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm">
                {t("Payment", "Zahlung")}{" "}
                <Status value={selected.payment_status} lang={lang} />
              </span>
              <strong className="text-xl">
                {money(
                  totals.total_cents ?? selected.total_cents,
                  selected.currency,
                )}
              </strong>
            </div>
          </div>
          <section className="grid gap-3">
            <h3 className="flex items-center gap-2">
              <Truck size={22} aria-hidden />
              {t("Shipment tracking", "Sendungsverfolgung")}
            </h3>
            {shipments.length ? (
              shipments.map((shipment, i) => (
                <Tracking key={i} shipment={shipment} lang={lang} />
              ))
            ) : (
              <p className="rounded-xl border border-primary/15 p-4 text-sm text-forest/75">
                {Object.keys(shipping).length
                  ? t(
                      "Shipment details will appear here when available.",
                      "Sendungsdetails erscheinen hier, sobald sie verfügbar sind.",
                    )
                  : t(
                      "No shipments recorded for this order.",
                      "Für diese Bestellung sind keine Sendungen erfasst.",
                    )}
              </p>
            )}
          </section>
          <section className="grid gap-3">
            <h3>{t("Order items", "Bestellte Artikel")}</h3>
            {items.map((item, i) => (
              <div
                key={String(item.id ?? i)}
                className="flex items-start gap-3 rounded-xl border border-primary/15 p-3"
              >
                <div className="relative size-14 shrink-0 overflow-hidden rounded-lg">
                  <Photo src={String(item.image_url ?? "")} alt="" />
                </div>
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <strong>{String(item.name ?? "")}</strong>
                  <p className="text-sm text-forest/75">
                    {String(item.quantity ?? "")} ×{" "}
                    {money(item.unit_price_cents, selected.currency)}
                  </p>
                  {!!item.sku && (
                    <p className="text-xs text-forest/60">
                      SKU {String(item.sku)}
                    </p>
                  )}
                </div>
                <strong className="text-sm">
                  {money(item.line_total_cents, selected.currency)}
                </strong>
              </div>
            ))}
          </section>
          <section className="grid gap-3 rounded-xl border border-primary/15 p-4">
            <h3>{t("Order total", "Bestellübersicht")}</h3>
            {(
              [
                ["subtotal_cents", t("Subtotal", "Zwischensumme")],
                ["discount_cents", t("Discount", "Rabatt")],
                ["shipping_cents", t("Shipping", "Versand")],
                ["tax_cents", t("Included tax", "Enthaltene MwSt.")],
              ] as const
            )
              .filter(([key]) => totals[key] != null)
              .map(([key, label]) => (
                <div key={key} className="flex justify-between gap-3 text-sm">
                  <span>{label}</span>
                  <span>
                    {key === "discount_cents" && Number(totals[key]) > 0
                      ? "−"
                      : ""}
                    {money(totals[key], selected.currency)}
                  </span>
                </div>
              ))}
            <div className="flex justify-between gap-3 border-t border-primary/15 pt-3 font-semibold">
              <span>{t("Total", "Gesamt")}</span>
              <span>
                {money(
                  totals.total_cents ?? selected.total_cents,
                  selected.currency,
                )}
              </span>
            </div>
          </section>
          {!!Object.keys(shipping).length && (
            <section className="grid gap-2">
              <h3>{t("Shipping address", "Lieferadresse")}</h3>
              <address className="rounded-xl border border-primary/15 p-4 text-sm not-italic whitespace-pre-line [overflow-wrap:anywhere]">
                {[
                  shipping.recipient,
                  shipping.company,
                  shipping.street,
                  shipping.address_line2,
                  [shipping.postal_code, shipping.city]
                    .filter(Boolean)
                    .join(" "),
                  shipping.region,
                  shipping.country_code,
                ]
                  .filter(Boolean)
                  .join("\n")}
              </address>
            </section>
          )}
          {history.length > 0 && (
            <section className="grid gap-3">
              <h3>{t("Order history", "Bestellverlauf")}</h3>
              <ol className="grid gap-3 border-l border-primary/25 pl-4">
                {[...history].reverse().map((event, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <Status value={event.status} lang={lang} />
                    <span className="text-xs text-forest/75">
                      {date(event.created_at, lang)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {payments.length > 0 && (
            <section className="grid gap-3">
              <h3>{t("Payment history", "Zahlungsverlauf")}</h3>
              {payments.map((payment, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/15 p-3 text-sm"
                >
                  <span>{title(String(payment.provider ?? ""))}</span>
                  <Status value={payment.status} lang={lang} />
                  <strong>
                    {money(
                      payment.amount_cents,
                      payment.currency ?? selected.currency,
                    )}
                  </strong>
                  <span>{date(payment.paid_at, lang)}</span>
                </div>
              ))}
            </section>
          )}
          <OrderActions order={selected} lang={lang} reload={refresh} />
        </div>
      ) : orders.length ? (
        <div className="grid gap-3">
          {orders.map((order) => (
            <div
              key={String(order.id)}
              className="grid gap-4 rounded-2xl border border-primary/15 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-forest/70">
                    {date(order.created_at, lang)}
                  </p>
                  <h3 className="text-xl">
                    {String(order.number ?? order.order_number ?? "")}
                  </h3>
                </div>
                <Status value={order.status} lang={lang} />
              </div>
              <div className="flex items-start gap-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-primary/5">
                  <Photo src={String(order.image_url ?? "")} alt="" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm [overflow-wrap:anywhere]">
                    {Array.isArray(order.preview)
                      ? order.preview.join(" · ")
                      : ""}
                  </p>
                  {order.item_count != null && (
                    <p className="mt-1 text-xs text-forest/70">
                      {String(order.item_count)} {t("items", "Artikel")}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    {t("Payment", "Zahlung")}{" "}
                    <Status value={order.payment_status} lang={lang} />
                  </div>
                </div>
                <strong className="text-base">
                  {money(order.total_cents, order.currency)}
                </strong>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-primary/10 pt-3">
                <Button
                  type="button"
                  disabled={busy}
                  className="min-h-10"
                  onClick={() => open(Number(order.id))}
                >
                  {t(
                    "Order details & tracking",
                    "Details & Sendungsverfolgung",
                  )}
                  <ArrowRight size={16} aria-hidden />
                </Button>
                <OrderActions order={order} lang={lang} reload={reload} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid justify-items-center gap-4 rounded-2xl bg-primary/5 p-8 text-center">
          <Package size={34} className="text-primary" aria-hidden />
          <p className="font-serif text-xl">
            {t("No orders yet", "Noch keine Bestellungen")}
          </p>
          <Button asChild>
            <Link href={"/" + lang + "/shop"}>
              {t("Explore the shop", "Shop entdecken")}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </Button>
        </div>
      )}
    </article>
  );
}
