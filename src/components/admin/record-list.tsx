"use client";

import { isSelf } from "../admin-workflow";

import { useState } from "react";

import { Display, record, rows, title, type Row } from "../forms";

import { price } from "@/utils/store";

import { taskName, ActionIcon } from "./operation-actions";

export function RecordList({
  actor,
  data,
  section,
  choices,
  select,
  de,
}: {
  actor: Row;
  data: Row;
  section: string;
  choices: string[];
  select: (o: string, row: Row) => void;
  de: boolean;
}) {
  const [query, search] = useState("");
  const [sort, sortBy] = useState("");
  const [desc, reverse] = useState(false);
  const entry = Object.entries(data).find(([, v]) => Array.isArray(v));
  if (!entry) return <Display value={data} />;
  const [field, items] = entry;
  const list = rows(items);
  const locale = de ? "de" : "en";
  function labelFor(item: Row) {
    return String(
      item.name ??
        item.order_number ??
        item.number ??
        item.customer_email ??
        item.member_number ??
        item.sku ??
        item.email ??
        item.slug ??
        item.code ??
        record(record(item.payload).title)[locale] ??
        item.storage_key ??
        item.action ??
        title(section),
    );
  }
  const state = (r: Row) =>
    String(
      r.status ??
        r.state ??
        r.payment_status ??
        (r.is_active == null
          ? ""
          : r.is_active
            ? de
              ? "Aktiv"
              : "Active"
            : de
              ? "Inaktiv"
              : "Inactive"),
    );
  const fields: Record<string, (r: Row) => string> = {
    id: (r) => String(r.id ?? r.variant_id ?? ""),
    name: labelFor,
    status: state,
  };
  const visible = list.filter((r) =>
    [
      fields.id(r),
      labelFor(r),
      state(r),
      r.sku,
      r.email,
      r.payment_status,
      record(r.customer).name,
    ]
      .join(" ")
      .toLocaleLowerCase(locale)
      .includes(query.trim().toLocaleLowerCase(locale)),
  );
  if (sort)
    visible.sort(
      (a, b) =>
        fields[sort](a).localeCompare(fields[sort](b), locale, {
          numeric: true,
          sensitivity: "base",
        }) * (desc ? -1 : 1),
    );
  const info = { ...data };
  delete info[field];
  delete info.meta;
  return (
    <div className="grid min-w-0 gap-3">
      {list.length > 0 &&
        !["products", "users", "orders", "vouchers"].includes(section) && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="min-w-0 grow">
              {de ? "Auf dieser Seite suchen" : "Search this page"}
              <input
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <span aria-live="polite">
              {visible.length} / {list.length}
            </span>
            {(query || sort) && (
              <button
                className="pill"
                onClick={() => {
                  search("");
                  sortBy("");
                  reverse(false);
                }}
              >
                {de ? "Zurücksetzen" : "Reset"}
              </button>
            )}
          </div>
        )}
      {!visible.length && (
        <p>{de ? "Keine Ergebnisse" : "No matching records"}</p>
      )}
      {visible.length > 0 && (
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{title(section)}</caption>
            <thead className="bg-forest text-white">
              <tr>
                {Object.keys(fields).map((k) => (
                  <th
                    key={k}
                    scope="col"
                    aria-sort={
                      sort === k ? (desc ? "descending" : "ascending") : "none"
                    }
                    className="p-2"
                  >
                    <button
                      onClick={() => {
                        reverse(sort === k && !desc);
                        sortBy(k);
                      }}
                    >
                      {k === "id"
                        ? "ID"
                        : k === "name"
                          ? de
                            ? "Eintrag"
                            : "Record"
                          : "Status"}{" "}
                      {sort === k ? (desc ? "↓" : "↑") : "↕"}
                    </button>
                  </th>
                ))}
                <th scope="col" className="p-2">
                  {de ? "Aktionen" : "Actions"}
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item, i) => {
                const id =
                  section === "gift-voucher-amounts"
                    ? item.variant_id
                    : item.id;
                return (
                  <tr
                    key={String(id ?? i)}
                    className="border-b border-primary/20 align-top even:bg-primary/5"
                  >
                    <td className="p-2">{String(id ?? "—")}</td>
                    <th scope="row" className="p-2 [overflow-wrap:anywhere]">
                      {labelFor(item)}
                      {!!item.payment_status && (
                        <p>
                          {title(String(item.payment_status))} ·{" "}
                          {String(record(item.customer).name ?? "")} ·{" "}
                          {price(
                            Number(item.total_cents ?? 0),
                            String(item.currency ?? "EUR"),
                            de ? "de" : "en",
                          )}
                        </p>
                      )}
                    </th>
                    <td className="p-2">{title(state(item)) || "—"}</td>
                    <td className="p-2">
                      <div className="grid gap-2">
                        {!!id && (
                          <div className="flex flex-wrap gap-2">
                            {choices
                              .filter(
                                (o) =>
                                  o.includes("{id}") &&
                                  (!(
                                    ["orders", "vouchers"].includes(section) ||
                                    (["users", "memberships"].includes(
                                      section,
                                    ) &&
                                      isSelf(actor, item))
                                  ) ||
                                    (o.startsWith("GET") &&
                                      !o.includes("/{id}/"))) &&
                                  (section !== "notifications" ||
                                    item.status === "draft"),
                              )
                              .map((o) => {
                                const suffix = o.split("/{id}")[1].slice(1);
                                return (
                                  <button
                                    type="button"
                                    className={
                                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold " +
                                      (o.startsWith("DELETE")
                                        ? "text-red-800 border-red-200 hover:bg-red-50"
                                        : "border-primary/20 hover:bg-primary/10")
                                    }
                                    key={o}
                                    onClick={() => select(o, item)}
                                  >
                                    <ActionIcon op={o} />
                                    {suffix
                                      ? taskName(o, de)
                                      : o.startsWith("GET")
                                        ? de
                                          ? "Anzeigen"
                                          : "View"
                                        : o.startsWith("DELETE")
                                          ? de
                                            ? "Löschen"
                                            : "Delete"
                                          : de
                                            ? "Bearbeiten"
                                            : "Edit"}
                                  </button>
                                );
                              })}
                          </div>
                        )}
                        {section === "shipping-methods" &&
                          rows(item.countries).map((country) => (
                            <div
                              key={
                                String(country.country_code) + country.currency
                              }
                              className="grid gap-2"
                            >
                              <strong>
                                {String(country.country_code)} ·{" "}
                                {String(country.currency)}
                              </strong>
                              {rows(country.rates).map((rate) => (
                                <div
                                  className="flex flex-wrap gap-2 items-center"
                                  key={String(rate.id)}
                                >
                                  #{Number(rate.id)} ·{" "}
                                  {price(
                                    Number(rate.price_cents),
                                    String(country.currency),
                                    de ? "de" : "en",
                                  )}{" "}
                                  <button
                                    className="pill"
                                    onClick={() =>
                                      select(
                                        "PATCH admin/shipping-rates/{id}",
                                        rate,
                                      )
                                    }
                                  >
                                    {de ? "Tarif bearbeiten" : "Edit rate"}
                                  </button>
                                  <button
                                    className="pill"
                                    onClick={() =>
                                      select(
                                        "DELETE admin/shipping-rates/{id}",
                                        rate,
                                      )
                                    }
                                  >
                                    {de ? "Tarif löschen" : "Delete rate"}
                                  </button>
                                </div>
                              ))}
                              {rows(country.gaps).length > 0 && (
                                <div className="rounded-lg bg-amber-50 p-3">
                                  {de ? "Lücken" : "Uncovered ranges"}
                                  <Display value={country.gaps} />
                                </div>
                              )}
                            </div>
                          ))}
                        <details>
                          <summary>{de ? "Einzelheiten" : "Details"}</summary>
                          <Display value={item} />
                        </details>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {Object.keys(info).length > 0 && <Display value={info} />}
    </div>
  );
}
