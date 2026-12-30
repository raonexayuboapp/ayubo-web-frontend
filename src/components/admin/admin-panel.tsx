"use client";

import { useMobileApi } from "@/providers/api-profile";

import { ConsoleMenu } from "../console-menu";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { adminRoutes } from "@/services/operations";

import { invoke } from "@/app/commerce";

import type { Locale } from "@/i18n/locale";

import {
  Command,
  Display,
  Fields,
  record,
  rows,
  title,
  type Row,
} from "../forms";

import { price } from "@/utils/store";

import { Operations } from "./operations";

const actions = [
  ["tier", "Company ID", "variant_id minimum_quantity unit_price_net"],
  ["course", "Course variant ID", ""],
  ["session", "Course ID", "starts_at ends_at capacity venue"],
  ["capacity", "Session ID", "capacity"],
  ["attendance", "Booking ID", ""],
];

const groups = Array.from(new Set(adminRoutes.map((o) => o.split("/")[1])));

export function AdminPanel({
  lang,
  initial,
  actor,
  initialSection = "commerce",
}: {
  lang: Locale;
  initial: Row;
  actor: Row;
  initialSection?: string;
}) {
  const mobile = useMobileApi();
  const router = useRouter();

  const [search, filter] = useState(""),
    [companyQuery, searchCompanies] = useState("");
  const section = initialSection;
  function select(key: string) {
    router.push(`/${lang}/admin${key === "commerce" ? "" : "/" + key}`);
  }
  const [current, save] = useState(initial),
    de = lang === "de";
  async function refresh() {
    const r = await invoke(lang, "GET admin/commerce");
    if (r.ok) save(record(r.data));
  }
  if (mobile)
    return (
      <ConsoleMenu
        lang={lang}
        summary={record(initial.summary)}
        section={section === "commerce" ? "" : section}
        onSectionChange={(key) => select(key || "commerce")}
      >
        {(key) => (
          <Operations key={key} actor={actor} section={key} lang={lang} />
        )}
      </ConsoleMenu>
    );
  return (
    <div className="grid min-w-0 gap-7 lg:grid-cols-[14rem_1fr]">
      <nav className="flex min-w-0 flex-wrap content-start gap-2 lg:flex-col lg:sticky lg:top-4 lg:max-h-[90vh] lg:overflow-auto lg:self-start">
        <input
          type="search"
          aria-label={de ? "Bereiche suchen" : "Search sections"}
          placeholder={de ? "Bereiche suchen" : "Search sections"}
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
        {["commerce", ...groups.filter((s) => s !== "commerce")]
          .filter((g) =>
            (g === "commerce" ? (de ? "Übersicht" : "Overview") : title(g))
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((g) => (
            <button
              className="pill text-left"
              key={g}
              aria-pressed={section === g}
              onClick={() => select(g)}
            >
              {g === "commerce" ? (de ? "Übersicht" : "Overview") : title(g)}
            </button>
          ))}
      </nav>
      <div className="work min-w-0">
        {section !== "commerce" ? (
          <Operations
            actor={actor}
            key={section}
            section={section}
            lang={lang}
          />
        ) : (
          <>
            <div className="rounded-3xl bg-[#173f34] p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold uppercase tracking-widest">
                  {de
                    ? "Bezahlte Bestellungen · 30 Tage"
                    : "Paid orders · Last 30 days"}
                </span>
                <button
                  className="rounded-full border border-white/40 px-4 py-2 text-sm"
                  onClick={refresh}
                >
                  {de ? "Aktualisieren" : "Refresh"} ↻
                </button>
              </div>
              {rows(current.sales).length === 0 ? (
                <p className="mt-5">
                  {de
                    ? "Keine bezahlten Bestellungen"
                    : "No paid orders in this period"}
                </p>
              ) : (
                rows(current.sales).map((s) => (
                  <div
                    key={String(s.currency)}
                    className="mt-4 flex flex-wrap items-baseline gap-4"
                  >
                    <strong className="font-serif text-4xl">
                      {price(Number(s.cents), String(s.currency), lang)}
                    </strong>
                    <span>
                      {Number(s.volume)}{" "}
                      {de ? "Bestellungen · brutto" : "orders · gross"}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {Object.entries(record(current.summary)).map(([key, n]) => (
                <article key={key}>
                  <p>
                    {(de
                      ? (
                          {
                            orders: "Bestellungen",
                            paid: "Bezahlt",
                            customers: "Kunden",
                            applications: "Offene Anträge",
                            bookings: "Bestätigte Buchungen",
                          } as Record<string, string>
                        )[key]
                      : (
                          {
                            applications: "Pending applications",
                            bookings: "Confirmed bookings",
                            paid: "Paid orders",
                          } as Record<string, string>
                        )[key]) ?? title(key)}
                  </p>
                  <strong className="font-serif text-4xl">
                    {String(n ?? 0)}
                  </strong>
                </article>
              ))}
            </div>
            <article>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3>{de ? "Letzte Bestellungen" : "Recent orders"}</h3>
                <button className="underline" onClick={() => select("orders")}>
                  {de ? "Alle Bestellungen" : "All orders"} →
                </button>
              </div>
              {rows(current.recent).map((o) => (
                <div
                  key={String(o.order_number)}
                  className="flex flex-wrap items-center gap-3 border-t border-primary/10 py-3"
                >
                  <div className="grow">
                    <strong>{String(o.order_number)}</strong>
                    <p className="text-sm opacity-70">
                      {String(o.created_at).slice(0, 10)} ·{" "}
                      {title(String(o.status))}
                    </p>
                  </div>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-sm " +
                      (o.payment_status === "paid"
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-amber-100 text-amber-900")
                    }
                  >
                    {title(String(o.payment_status))}
                  </span>
                  <strong>
                    {price(Number(o.cents), String(o.currency), lang)}
                  </strong>
                </div>
              ))}
            </article>
            <article>
              <h3>{de ? "Geschäftskonten" : "Wholesale accounts"}</h3>
              <input
                type="search"
                placeholder={
                  de ? "Firma oder Status suchen" : "Search company or status"
                }
                aria-label={de ? "Firma suchen" : "Search company"}
                value={companyQuery}
                onChange={(e) => searchCompanies(e.target.value)}
              />
              {rows(current.companies)
                .filter((c) =>
                  (c.company_name + " " + c.status)
                    .toLowerCase()
                    .includes(companyQuery.toLowerCase()),
                )
                .map((c) => (
                  <div
                    className="flex flex-wrap items-center gap-3 border-t pt-4"
                    key={Number(c.id)}
                  >
                    <span className="grow">
                      #{Number(c.id)} · {String(c.company_name)} ·{" "}
                      {String(c.vat_number ?? "")} · {String(c.status)}
                    </span>
                    {(c.status === "pending"
                      ? ["approved", "rejected"]
                      : c.status === "approved"
                        ? ["suspended"]
                        : c.status === "suspended"
                          ? ["approved"]
                          : []
                    ).map((status) => (
                      <Command
                        key={status}
                        confirm
                        lang={lang}
                        operation="POST admin/commerce"
                        body={{ id: c.id, action: "company", status }}
                        label={title(status)}
                        done={refresh}
                      />
                    ))}
                  </div>
                ))}
            </article>
            <article>
              <h3>
                {de
                  ? "Preise und Kursverwaltung"
                  : "Pricing and course management"}
              </h3>
              {actions.map(([action, id, fields]) => (
                <details key={action}>
                  <summary>
                    {title(action)}
                    {action === "session" ? " · UTC" : ""}
                  </summary>
                  <Command
                    lang={lang}
                    operation="POST admin/commerce"
                    body={{ action }}
                    label={de ? "Speichern" : "Save"}
                    done={refresh}
                    confirm
                  >
                    {action === "tier" ? (
                      <>
                        <label>
                          {de ? "Firma" : "Company"}
                          <select required name="id" defaultValue="">
                            <option disabled value="">
                              {de ? "Firma wählen" : "Select a company"}
                            </option>
                            {rows(current.companies)
                              .filter(
                                (c) =>
                                  c.status === "approved" ||
                                  c.status === "pending",
                              )
                              .map((c) => (
                                <option key={String(c.id)} value={String(c.id)}>
                                  {String(c.company_name)} · #{Number(c.id)}
                                </option>
                              ))}
                          </select>
                        </label>
                        <label>
                          {de ? "Artikel" : "Product variant"}
                          <select name="variant_id" required defaultValue="">
                            <option disabled value="">
                              {de ? "Artikel wählen" : "Select a SKU"}
                            </option>
                            {rows(current.variants).map((v) => (
                              <option key={String(v.id)} value={String(v.id)}>
                                {String(v.sku)} · {String(v.currency)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          {de ? "Mindestmenge" : "Minimum order quantity"}
                          <input
                            name="minimum_quantity"
                            type="number"
                            min="1"
                            max="99"
                            defaultValue="1"
                            required
                          />
                        </label>
                        <label>
                          {de ? "Nettopreis pro Stück" : "Net price per unit"}
                          <input
                            name="unit_price_net"
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                          />
                        </label>
                      </>
                    ) : (
                      <>
                        <label>
                          {id}
                          <input type="number" name="id" required min={1} />
                        </label>
                        <Fields names={fields} lang={lang} />
                      </>
                    )}
                    {action === "capacity" && (
                      <select name="status" aria-label="Status">
                        <option>open</option>
                        <option>closed</option>
                      </select>
                    )}
                  </Command>
                </details>
              ))}
            </article>
            {[
              "prices",
              "business_orders",
              "courses",
              "sessions",
              "bookings",
            ].map((k) => (
              <details className="rounded-xl bg-white p-5" key={k}>
                <summary>
                  {title(k)} · {rows(current[k]).length}
                </summary>
                <Display value={current[k]} />
              </details>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
