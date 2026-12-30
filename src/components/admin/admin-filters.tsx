"use client";

import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";

import { useEffect, useState } from "react";

import { invoke } from "@/app/commerce";

import { record, rows, title, type Row } from "../forms";

export function CategoryFilter({
  de,
  initial,
}: {
  de: boolean;
  initial: string;
}) {
  const [items, set] = useState<Row[]>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    invoke(de ? "de" : "en", "GET admin/categories")
      .then((r) => {
        if (active) {
          if (r.ok) set(rows(record(r.data).categories));
          else fail(true);
        }
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [de]);
  return (
    <select
      name="category_id"
      key={items ? "ready" : "waiting"}
      defaultValue={initial}
    >
      <option value="">
        {failed
          ? de
            ? "Laden fehlgeschlagen"
            : "Categories unavailable"
          : items
            ? de
              ? "Alle Kategorien"
              : "All categories"
            : "…"}
      </option>
      {initial && !items?.some((c) => String(c.id) === initial) && (
        <option value={initial}>{de ? "Ausgewählt" : "Selected"}</option>
      )}
      {items?.map((c) => (
        <option key={String(c.id)} value={String(c.id)}>
          {String(c.name ?? c.slug)}
        </option>
      ))}
    </select>
  );
}

export function AdminFilters({
  operation,
  de,
  previous,
}: {
  operation: string;
  de: boolean;
  previous: Row;
}) {
  const section = operation.split("/")[1];
  if (operation.includes("{id}") && !operation.endsWith("movements"))
    return null;
  if (operation === "GET admin/notifications")
    return (
      <div className="flex flex-wrap gap-2">
        <input
          type="hidden"
          name="before"
          defaultValue={String(previous.before ?? "")}
        />
        {["drafts", "history"].map((v) => (
          <label
            key={v}
            className="cursor-pointer rounded-full border border-primary/20 px-4 py-2 text-sm has-checked:bg-forest has-checked:text-white focus-within:ring-2"
          >
            <input
              className="sr-only"
              type="radio"
              name="view"
              value={v}
              defaultChecked={(previous.view ?? "drafts") === v}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
            />
            {v === "drafts"
              ? de
                ? "Entwürfe"
                : "Drafts"
              : de
                ? "Verlauf"
                : "History"}
          </label>
        ))}
      </div>
    );
  const filters: Record<string, string> = {
    products: "search status category_id type sort page per_page",
    users: "search page per_page",
    orders: "q status payment_status page per_page",
    vouchers: "q state kind page per_page",
    media: "unused page per_page",
    notifications: operation.endsWith("/customers")
      ? "search page count"
      : "view before",
    variants: "page",
    "tax-rates": "all",
    "audit-logs": "page per_page",
  };
  const options: Record<string, string[]> = {
    status:
      section === "products"
        ? ["draft", "published", "archived"]
        : [
            "received",
            "processing",
            "shipped",
            "delivered",
            "cancelled",
            "on_hold",
          ],
    type: ["physical", "course", "membership", "gift_voucher", "service"],
    payment_status: ["unpaid", "paid", "partially_refunded", "refunded"],
    state: ["active", "used", "expired", "cancelled"],
    kind: ["issued", "purchased", "membership_credit"],
    view: ["drafts", "history"],
    sort: ["name", "price_asc", "price_desc"],
    unused: ["1"],
    all: ["1"],
    count: ["1"],
  };
  const keys = filters[section]?.split(" ") ?? [];
  const t = (en: string, ger: string) => (de ? ger : en);
  const labels: Record<string, string> = {
    status:
      section === "orders"
        ? t("Order status", "Bestellstatus")
        : t("Visibility", "Sichtbarkeit"),
    type: t("Product type", "Produktart"),
    payment_status: t("Payment", "Zahlung"),
    state: t("Voucher status", "Gutscheinstatus"),
    kind: t("Voucher type", "Gutscheinart"),
    view: t("Messages", "Nachrichten"),
    sort: t("Sort by", "Sortierung"),
    category_id: t("Category", "Kategorie"),
    unused: t("Usage", "Verwendung"),
    all: t("Validity", "Gültigkeit"),
    count: t("Recipients", "Empfänger"),
    per_page: t("Rows per page", "Einträge pro Seite"),
  };
  const hints: Record<string, string> = {
    products: t("Search products", "Produkte suchen"),
    orders: t("Order number or customer", "Bestellnummer oder Kunde"),
    vouchers: t("Search vouchers", "Gutscheine suchen"),
    users: t("Search users", "Benutzer suchen"),
  };
  const translations: Record<string, string> = {
    draft: "Entwurf",
    published: "Veröffentlicht",
    archived: "Archiviert",
    received: "Eingegangen",
    processing: "In Bearbeitung",
    shipped: "Versandt",
    delivered: "Zugestellt",
    cancelled: "Storniert",
    on_hold: "Zurückgestellt",
    physical: "Physisch",
    course: "Kurs",
    membership: "Mitgliedschaft",
    gift_voucher: "Geschenkgutschein",
    service: "Dienstleistung",
    unpaid: "Unbezahlt",
    paid: "Bezahlt",
    partially_refunded: "Teilweise erstattet",
    refunded: "Erstattet",
    active: "Aktiv",
    used: "Eingelöst",
    expired: "Abgelaufen",
    issued: "Ausgestellt",
    purchased: "Gekauft",
    membership_credit: "Mitgliedsguthaben",
    drafts: "Entwürfe",
    history: "Verlauf",
    name: "Name",
  };
  const captions: Record<string, string> = {
    unused: t("Unused only", "Nur ungenutzte"),
    all: t("Include expired", "Abgelaufene einschließen"),
    count: t("Count only", "Nur Anzahl"),
    price_asc: t("Lowest price", "Preis aufsteigend"),
    price_desc: t("Highest price", "Preis absteigend"),
  };
  const defaults: Record<string, string> = {
    sort: t("Newest first", "Neueste zuerst"),
    all: t("Current rates", "Aktuelle Sätze"),
    view: t("Default inbox", "Standardansicht"),
    count: t("Show recipients", "Empfänger anzeigen"),
    per_page: t("Default", "Standard"),
  };
  options.per_page = ["10", "20", "25", "50"];
  const searchKey = keys.find((k) => k === "search" || k === "q");
  if (!keys.length) return null;
  return (
    <div className="grid min-w-0 gap-4">
      {keys
        .filter((k) => ["page", "before"].includes(k))
        .map((k) => (
          <input
            key={k}
            name={k}
            type="hidden"
            defaultValue={String(previous[k] ?? "")}
          />
        ))}
      {searchKey && (
        <label className="relative block">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 opacity-60"
            size={18}
          />
          <input
            className="!m-0 w-full !pl-11"
            name={searchKey}
            type="search"
            aria-label={t("Search", "Suche")}
            placeholder={
              hints[section] ?? t("Search customers", "Kunden suchen")
            }
            defaultValue={String(previous[searchKey] ?? "")}
          />
        </label>
      )}
      {keys.some((k) => options[k]) && (
        <div className="rounded-2xl bg-[#f3f6f2] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            <span className="flex items-center gap-2">
              <SlidersHorizontal size={16} />
              {t("Filters", "Filter")}
            </span>
            <button
              type="button"
              className="flex items-center gap-1 text-xs underline underline-offset-4"
              onClick={(e) => {
                const form = e.currentTarget.form!;
                for (const k of keys) {
                  const c = form.elements.namedItem(k);
                  if (
                    c instanceof HTMLInputElement ||
                    c instanceof HTMLSelectElement
                  )
                    c.value = k === "all" ? "1" : "";
                }
                form.requestSubmit();
              }}
            >
              <RotateCcw size={13} />
              {t("Clear all", "Zurücksetzen")}
            </button>
          </div>
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr))]">
            {keys
              .filter((k) => options[k] || k === "category_id")
              .map((k) => (
                <label key={k} className="min-w-0 text-xs font-medium">
                  {labels[k]}
                  {k === "category_id" ? (
                    <CategoryFilter
                      de={de}
                      initial={String(previous[k] ?? "")}
                    />
                  ) : (
                    <select
                      className="text-sm"
                      name={k}
                      defaultValue={String(
                        previous[k] ?? (k === "all" ? "1" : ""),
                      )}
                    >
                      <option value="">
                        {defaults[k] ?? t("All", "Alle")}
                      </option>
                      {options[k].map((o) => (
                        <option key={o} value={o}>
                          {captions[o === "1" ? k : o] ??
                            (de ? translations[o] : undefined) ??
                            title(o)}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
