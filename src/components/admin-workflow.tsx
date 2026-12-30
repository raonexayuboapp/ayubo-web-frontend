"use client";
import { useState } from "react";
import type { Locale } from "@/i18n/locale";
import { price } from "@/utils/store";
import { invoke } from "@/app/commerce";
import { record, rows, title, type Row } from "./forms";

export async function approveCampaign(
  lang: Locale,
  payload: Row,
  fail: (s: string) => void,
) {
  const de = lang === "de",
    recipients = Array.isArray(payload.recipients) ? payload.recipients : [];
  const all = payload.audience === "all";
  const preview = ["en", "de"].map((language) => [
    language.toUpperCase(),
    record(payload.title)[language],
    record(payload.message)[language],
  ]);
  if (preview.some((a) => !a[1] || !a[2]) || (!all && !recipients.length)) {
    fail(
      de
        ? "Beide Übersetzungen und Empfänger angeben."
        : "Complete both translations and select recipients.",
    );
    return false;
  }
  let count = recipients.length;
  if (all) {
    const r = await invoke(lang, "GET admin/notifications/customers", 0, {
      count: 1,
    });
    if (!r.ok) {
      fail(r.error);
      return false;
    }
    count = Number(record(r.data).count);
  }
  return window.confirm(
    [
      de ? "Benachrichtigung senden?" : "Send notification?",
      (all
        ? de
          ? "Alle berechtigten Kunden"
          : "All eligible customers"
        : de
          ? "Ausgewählte Kunden"
          : "Selected customers") +
        " · " +
        count,
      ...preview.map((a) => a.join("\n")),
    ].join("\n\n"),
  );
}
export type Jump = (operation: string, row?: Row) => void;

export function isSelf(actor: Row, item: Row) {
  return (
    !!actor.email &&
    String(item.email ?? item.customer_email ?? "").toLowerCase() ===
      String(actor.email).toLowerCase()
  );
}
export function Workflow({
  lang,
  data,
  go,
  actor,
}: {
  lang: Locale;
  data: Row;
  go: Jump;
  actor: Row;
}) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const order = record(data.order),
    admin = record(data.admin),
    flow = record(admin.workflow),
    user = record(data.user),
    member = record(data.membership),
    voucher = record(data.voucher),
    product = record(data.product),
    variant = record(data.variant);
  const [message, set] = useState("");
  function action(label: string, route: string, row: Row = {}) {
    return (
      <button
        type="button"
        className="pill"
        key={route + ":" + String(row.id) + ":" + label}
        onClick={() => go(route, row)}
      >
        {label}
      </button>
    );
  }
  async function membership() {
    set("…");
    const res = await invoke(lang, "GET admin/memberships");
    if (!res.ok) {
      set(res.error);
      return;
    }
    const hit = rows(record(res.data).memberships).find(
      (m) => Number(m.customer_id) === Number(user.customer_id),
    );
    if (!hit) {
      set(t("No membership found", "Keine Mitgliedschaft gefunden"));
      return;
    }
    go("GET admin/memberships/{id}", hit);
  }
  if (user.id)
    return (
      <div className="flex flex-wrap gap-3">
        {isSelf(actor, user) ? (
          <p>
            {t(
              "Your own account is read-only here.",
              "Dein eigenes Konto ist hier schreibgeschützt.",
            )}
          </p>
        ) : (
          action(
            t("Manage access", "Zugriff verwalten"),
            "PATCH admin/users/{id}",
            user,
          )
        )}
        {!!user.customer_id && (
          <button className="pill" onClick={membership}>
            {t("Membership and credit", "Mitgliedschaft und Guthaben")}
          </button>
        )}
        {message && <span role="status">{message}</span>}
      </div>
    );
  if (member.id)
    return (
      <div className="grid gap-3">
        <strong>
          {String(member.customer_name)} · {String(member.plan_name)} ·{" "}
          {title(String(member.status))}
        </strong>
        <p>
          {t("Spendable credit", "Verfügbares Guthaben")} ·{" "}
          {price(
            Number(record(member.credit).spendable_cents ?? 0),
            "EUR",
            lang,
          )}
        </p>
        {!isSelf(actor, member) &&
          action(
            t("Manage membership", "Mitgliedschaft bearbeiten"),
            "PATCH admin/memberships/{id}",
            member,
          )}
      </div>
    );
  if (order.id) {
    const next = String(flow.next_status ?? "");
    const op = (label: string, suffix: string, extras: Row = {}) =>
      action(label, "POST admin/orders/{id}/" + suffix, {
        id: order.id,
        ...extras,
      });
    return (
      <div className="grid gap-4">
        <strong>
          {String(order.number)} · {title(String(order.status))} ·{" "}
          {title(String(order.payment_status))}
        </strong>
        <div className="flex flex-wrap gap-2">
          {op(t("Add note", "Notiz hinzufügen"), "notes")}
          {!!flow.awaiting_payment && (
            <>
              {op(t("Mark paid", "Als bezahlt markieren"), "mark-paid")}
              {op(t("Cancel order", "Stornieren"), "cancel")}
            </>
          )}
          {!!flow.can_ship &&
            op(t("Add parcel", "Paket hinzufügen"), "shipments")}
          {next &&
            op(t("Mark order ", "Bestellstatus · ") + title(next), "status", {
              status: next,
            })}
          {Number(flow.refundable_cents) > 0 &&
            op(
              t("Refund up to ", "Erstattung bis ") +
                price(
                  Number(flow.refundable_cents),
                  String(order.currency ?? "EUR"),
                  lang,
                ),
              "refund",
              { limit: flow.refundable_cents },
            )}
          {!!flow.voucher_actions && (
            <>
              {op(t("Resend codes", "Codes erneut senden"), "resend-vouchers")}
              {action(
                t("View voucher codes", "Gutscheincodes anzeigen"),
                "GET admin/orders/{id}/voucher-codes",
                order,
              )}
            </>
          )}
        </div>
        {rows(admin.shipments).map((s) => (
          <div className="flex flex-wrap items-center gap-3" key={String(s.id)}>
            #{Number(s.id)} · {String(s.carrier)} ·{" "}
            {String(s.tracking_number ?? "")} · {String(s.status)}{" "}
            {action(
              t("Edit parcel", "Paket bearbeiten"),
              "PATCH admin/shipments/{id}",
              { ...s, status: "" },
            )}
            {s.status === "shipped" &&
              action(
                t("Mark delivered", "Als zugestellt markieren"),
                "PATCH admin/shipments/{id}",
                { id: s.id, status: "delivered" },
              )}
          </div>
        ))}
      </div>
    );
  }
  if (voucher.id)
    return (
      <div className="flex flex-wrap gap-3">
        <strong>
          {String(voucher.state)} ·{" "}
          {price(
            Number(voucher.balance_cents),
            String(voucher.currency ?? "EUR"),
            lang,
          )}
        </strong>
        {voucher.state !== "cancelled" &&
          action(
            t("Change expiry", "Gültigkeit ändern"),
            "PATCH admin/vouchers/{id}",
            voucher,
          )}
        {voucher.kind !== "membership_credit" &&
          voucher.state !== "cancelled" &&
          action(
            t("Cancel voucher", "Gutschein stornieren"),
            "POST admin/vouchers/{id}/cancel",
            voucher,
          )}
        {!voucher.owner &&
          voucher.kind !== "membership_credit" &&
          voucher.state === "active" &&
          Number(voucher.balance_cents) > 0 &&
          action(
            t("Assign owner", "Zuweisen"),
            "POST admin/vouchers/{id}/assign",
            voucher,
          )}
      </div>
    );
  if (product.id)
    return (
      <div className="grid gap-3">
        {action(
          t("Edit product", "Produkt bearbeiten"),
          "PATCH admin/products/{id}",
          product,
        )}
        {product.product_type === "physical" &&
          rows(product.variants).map((v) => (
            <div
              key={String(v.id)}
              className="flex flex-wrap items-center gap-2"
            >
              <strong>{String(v.sku)}</strong> {t("Available", "Verfügbar")} ·{" "}
              {String(v.available_quantity ?? 0)}
              {action(
                t("Manage stock", "Bestand verwalten"),
                "GET admin/variants/{id}/stock",
                v,
              )}
            </div>
          ))}
      </div>
    );
  if (variant.variant_id)
    return (
      <div className="flex flex-wrap gap-2">
        <strong>{String(variant.sku)}</strong>
        {["receive", "adjust", "count"].map((k) =>
          action(title(k), "POST admin/variants/{id}/stock/" + k, {
            id: variant.variant_id,
          }),
        )}
        {action(
          t("Movement history", "Bestandsverlauf"),
          "GET admin/variants/{id}/stock-movements",
          { id: variant.variant_id },
        )}
        {action(t("New location", "Neues Lager"), "POST admin/stock-locations")}
      </div>
    );
  return null;
}
