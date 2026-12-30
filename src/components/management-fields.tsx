"use client";
import { useMobileApi } from "@/providers/api-profile";
import { price } from "@/utils/store";
import { Money, Benefits } from "./admin-inputs";
import { Photo } from "./photo";
import { invoke } from "@/app/commerce";
import type { Locale } from "@/i18n/locale";
import { useState } from "react";
import { title, type Row, record, rows } from "./forms";
const fields: Record<string, string> = {
  products:
    "slug erp_external_id product_type status tax_rate_id category_ids media_ids discount_type discount_value",
  categories: "slug parent_id image_media_id sort_order active",
  images: "media_ids",
  users: "is_active role",
  memberships: "status expires_at",
  "membership-plans": "code name description active price_cents tax_rate_id",
  "shipping-methods": "code name active",
  rates:
    "country_code currency min_gross_cents max_gross_cents price_cents tax_rate_id",
  "tax-rates": "code country_code rate_percent valid_from valid_to",
  "stock-locations": "code name",
  receive: "location_id quantity request_key",
  adjust: "location_id delta request_key",
  count: "location_id on_hand request_key",
  shipments: "carrier tracking_number status",
  notes: "note",
  status: "status note",
  cancel: "reason",
  "mark-paid": "reference note",
  refund: "amount_cents full reason restock reference request_key",
  "gift-voucher-amounts": "value_cents",
  vouchers: "owner_email value_cents quantity expires_at note request_key",
  assign: "customer_email",
  media: "alt_text",
  register: "storage_key mime_type alt_text",
  notifications: "audience recipients",
};
const booleans = ["is_active", "active", "on_sale", "restock", "full"];
const lists = ["media_ids", "category_ids", "recipients"];
const choices: Record<string, string[]> = {
  role: ["customer", "admin"],
  discount_type: ["percentage", "fixed", "remove"],
  product_type: ["physical", "course", "gift_voucher", "membership", "service"],
  audience: ["specific", "all"],
};
const numbers = [
  "variant_id",
  "tax_rate_id",
  "parent_id",
  "image_media_id",
  "location_id",
  "sort_order",
];
function keysFor(operation: string) {
  const key = operation.replace("/{id}", "").split("/").pop()!;
  if (operation === "PATCH admin/vouchers/{id}") return ["expires_at"];
  if (operation === "POST admin/vouchers/{id}/cancel") return [];
  if (operation === "PATCH admin/gift-voucher-amounts/{id}") return ["on_sale"];
  if (operation === "PATCH admin/membership-plans/{id}")
    return fields[key].split(" ").filter((k) => k !== "code");
  if (operation === "POST admin/orders/{id}/shipments")
    return ["carrier", "tracking_number"];
  if (operation === "PATCH admin/tax-rates/{id}") return ["valid_to"];
  if (operation === "PATCH admin/shipping-methods/{id}")
    return ["name", "active"];
  if (key === "shipping-rates") return fields.rates.split(" ");
  return (fields[key] ?? "").split(" ").filter(Boolean);
}
const languageFields: Record<string, string[]> = {
  products: [
    "name",
    "description",
    "ingredients",
    "allergens",
    "seo_title",
    "seo_description",
  ],
  categories: ["name", "description"],
  "membership-plans": ["name", "description"],
  notifications: ["title", "message"],
  "gift-voucher-amounts": ["name"],
};
const labels: Record<string, string> = {
  name: "Name",
  description: "Beschreibung",
  ingredients: "Zutaten",
  allergens: "Allergene",
  seo_title: "SEO-Titel",
  seo_description: "SEO-Beschreibung",
  title: "Titel",
  message: "Nachricht",
  active: "Aktiv",
  price_cents: "Preis in Cent",
  tax_rate_id: "Steuersatz-ID",
  category_ids: "Kategorie-IDs",
  media_ids: "Medien-IDs",
  product_type: "Produkttyp",
  discount_type: "Rabattart",
  discount_value: "Rabattwert (% oder EUR)",
  unit: "Einheit",
  pack_quantity: "Packungsmenge",
  audience: "Zielgruppe",
  recipients: "Empfänger-IDs",
  value_cents: "Wert in Cent",
  quantity: "Menge",
  owner_email: "E-Mail des Inhabers",
  customer_email: "Kunden-E-Mail",
  expires_at: "Gültig bis",
  sort_order: "Reihenfolge",
  parent_id: "Übergeordnete ID",
  image_media_id: "Bild-ID",
  location_id: "Lager-ID",
  on_sale: "Im Verkauf",
  tracking_number: "Sendungsnummer",
  carrier: "Versanddienst",
  note: "Notiz",
  role: "Rolle",
  is_active: "Aktiv",
  amount_cents: "Betrag in Cent",
  reason: "Grund",
  reference: "Referenz",
  country_code: "Ländercode",
  currency: "Währung",
  full: "Vollständig",
  restock: "Wieder einlagern",
};
const variants = [
  "sku",
  "ean",
  "price_cents",
  "currency",
  "pack_quantity",
  "unit",
  "active",
];
function fieldName(section: string, k: string, lang: string) {
  return section === "notifications" || section === "gift-voucher-amounts"
    ? k + "_" + lang
    : lang + "_" + k;
}
function localKeys(operation: string) {
  if (
    operation.endsWith("/images") ||
    operation.endsWith("/send") ||
    operation === "PATCH admin/gift-voucher-amounts/{id}"
  )
    return [];
  return languageFields[operation.split("/")[1]] ?? [];
}
function statusList(section: string) {
  return (
    {
      products: ["draft", "published", "archived"],
      memberships: ["active", "paused", "cancelled"],
      shipments: ["delivered"],
      orders: ["processing", "delivered"],
    } as Record<string, string[]>
  )[section];
}
export function ManagementFields({
  operation,
  de,
  initial = {},
  lang,
}: {
  operation: string;
  de: boolean;
  initial?: Row;
  lang: Locale;
}) {
  const section = operation.split("/")[1],
    patch = operation.startsWith("PATCH"),
    langs = localKeys(operation),
    benefits = rows(initial.benefits);
  const [items, update] = useState<Row[]>(() =>
    rows(initial.variants).length ? rows(initial.variants) : [{}],
  );
  const mobile = useMobileApi();
  const [preview, previewPrice] = useState("");
  const [full, setFull] = useState(false);
  const [replace, setReplace] = useState(!patch);
  const [discount, setDiscount] = useState(
    String(record(initial.discount).discount_type ?? ""),
  );
  const [audience, setAudience] = useState(String(initial.audience ?? ""));
  const t = (en: string, ger: string) => (de ? ger : en);
  function control(
    k: string,
    value: unknown,
    name = k,
    german = de,
    required = false,
  ) {
    const label =
      (german && labels[k]) ||
      (
        {
          sku: "SKU",
          ean: "EAN",
          seo_title: "SEO title",
          seo_description: "SEO description",
          discount_value: "Discount value (% or EUR)",
          media_ids: "Media IDs · main image first",
          category_ids: "Category IDs",
          price_cents: "Price in cents",
          recipients: "Customer IDs",
        } as Record<string, string>
      )[k] ||
      title(k);
    if (k.endsWith("_cents"))
      return (
        <Money
          name={name}
          key={name}
          label={label}
          de={de}
          value={value}
          required={required || k === "amount_cents" || k === "value_cents"}
          min={
            ["amount_cents", "max_gross_cents"].includes(k)
              ? 1
              : k === "value_cents"
                ? 100
                : 0
          }
          max={
            k === "amount_cents" && initial.limit
              ? Number(initial.limit) - 1
              : k === "value_cents"
                ? 1000000
                : undefined
          }
        />
      );
    const opts =
      k === "status"
        ? Array.isArray(initial.allowed_statuses)
          ? initial.allowed_statuses.map(String)
          : section === "orders" && initial.status
            ? [String(initial.status)]
            : statusList(section)
        : booleans.includes(k)
          ? k === "is_active" && initial.email_verified === false
            ? ["false"]
            : ["true", "false"]
          : choices[k];
    const props = {
      name,
      required:
        required ||
        ["slug", "owner_email", "customer_email", "audience"].includes(k) ||
        (k === "quantity" && section === "vouchers"),
      defaultValue: String(value ?? ""),
    };
    return (
      <label key={name} className="min-w-0 text-sm">
        {label}
        {lists.includes(k) ? " · 1, 2, 3" : ""}
        {opts ? (
          <select
            {...props}
            onChange={(e) => {
              if (k === "full") setFull(e.target.value === "true");
              if (k === "discount_type") setDiscount(e.target.value);
              if (k === "audience") setAudience(e.target.value);
            }}
          >
            <option value="">—</option>
            {opts.map((v) => (
              <option value={v} key={v}>
                {v === "true"
                  ? t("Yes", "Ja")
                  : v === "false"
                    ? t("No", "Nein")
                    : title(v)}
              </option>
            ))}
          </select>
        ) : [
            "description",
            "seo_description",
            "message",
            "ingredients",
            "allergens",
            "note",
            "reason",
          ].includes(k) ? (
          <textarea
            {...props}
            rows={3}
            className="mt-2 w-full rounded-xl border border-primary/40 p-3"
          />
        ) : (
          <input
            {...props}
            readOnly={k === "variant_id" && !!value}
            pattern={
              k === "slug"
                ? "[a-z0-9]+(-[a-z0-9]+)*"
                : k === "ean"
                  ? "[0-9]{8,14}"
                  : undefined
            }
            min={
              k === "quantity" && section === "vouchers"
                ? 1
                : k === "sort_order"
                  ? 0
                  : undefined
            }
            max={
              k === "quantity" && section === "vouchers"
                ? 100
                : k === "sort_order"
                  ? 10000
                  : undefined
            }
            maxLength={
              k === "slug" || k === "name"
                ? 190
                : k === "title"
                  ? 150
                  : undefined
            }
            type={
              k.endsWith("_cents") ||
              numbers.includes(k) ||
              (k === "quantity" && section === "vouchers")
                ? "number"
                : k.startsWith("valid_") ||
                    (k === "expires_at" && section === "vouchers")
                  ? "date"
                  : k.endsWith("email")
                    ? "email"
                    : "text"
            }
          />
        )}
      </label>
    );
  }
  return (
    <>
      {section === "users" && initial.email_verified === false && (
        <p>
          {t(
            "Verify the email address before enabling this account.",
            "Das Konto kann erst nach E-Mail-Bestätigung aktiviert werden.",
          )}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {keysFor(operation).map((k) => {
          if (
            section === "membership-plans" &&
            ["name", "description"].includes(k)
          )
            return null;
          if ((k === "restock" && !full) || (k === "amount_cents" && full))
            return null;
          if (
            [
              "recipients",
              "media_ids",
              "category_ids",
              "image_media_id",
              "tax_rate_id",
              "parent_id",
              "location_id",
            ].includes(k) &&
            !(k === "recipients" && audience === "all")
          ) {
            const v =
              k === "media_ids"
                ? rows(initial.images).map((r) => r.id)
                : initial[k];
            return (
              <Lookup key={k} name={k} initial={String(v ?? "")} lang={lang} />
            );
          }
          if (
            k === "request_key" ||
            (k === "discount_value" && (!discount || discount === "remove")) ||
            (k === "recipients" && audience === "all")
          )
            return null;
          const v =
            k === "min_gross_cents"
              ? initial.min_cents
              : k === "max_gross_cents"
                ? initial.max_cents
                : k.startsWith("discount_")
                  ? record(initial.discount)[k]
                  : k === "expires_at" && section === "vouchers"
                    ? String(initial[k] ?? "").slice(0, 10)
                    : initial[k];
          return control(k, v, k, de, k === "discount_value");
        })}
      </div>
      {langs.length > 0 && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          {["de", "en"].map((lang) => (
            <fieldset
              lang={lang}
              className="grid min-w-0 content-start gap-3 rounded-2xl border border-primary/20 bg-cream/50 p-4"
              key={lang}
            >
              <legend className="rounded-full bg-forest px-4 py-1 text-sm font-semibold text-white">
                {lang === "de" ? "Deutsch · DE" : "English · EN"}
              </legend>
              {langs.map((k) =>
                control(
                  k,
                  record(record(initial.translations)[lang])[k] ??
                    record(initial[k])[lang] ??
                    initial[k + "_" + lang],
                  fieldName(section, k, lang),
                  lang === "de",
                  !patch &&
                    k === "name" &&
                    (lang === "de" || section === "gift-voucher-amounts"),
                ),
              )}
            </fieldset>
          ))}
        </div>
      )}
      {section === "products" && langs.length > 0 && (
        <>
          <h4 className="font-semibold">
            {t("Product variants", "Produktvarianten")}
          </h4>
          {preview && (
            <p className="rounded-xl bg-primary/10 p-3" role="status">
              {preview}
            </p>
          )}
          {items.map((v, i) => (
            <fieldset
              className="grid min-w-0 gap-3 rounded-xl border border-primary/20 p-4 sm:grid-cols-2 lg:grid-cols-3"
              key={i}
            >
              <legend>
                {t("Variant", "Variante")} {i + 1}
              </legend>
              {patch &&
                control(
                  "variant_id",
                  v.id,
                  i ? "v" + i + "_variant_id" : "variant_id",
                )}
              {variants.map((k) =>
                control(
                  k,
                  v[k],
                  (i ? "v" + i + "_" : "") +
                    (k === "active" ? "variant_active" : k),
                ),
              )}
              {!!v.id && (
                <span className="text-sm">
                  {t("Available / reserved", "Verfügbar / reserviert")} ·{" "}
                  {String(v.available_quantity ?? 0)} /{" "}
                  {String(v.reserved ?? 0)}
                </span>
              )}
              {!mobile && discount && discount !== "remove" && (
                <button
                  className="pill"
                  type="button"
                  onClick={async (e) => {
                    const f = new FormData(e.currentTarget.form!),
                      prefix = i ? "v" + i + "_" : "";
                    const cents = f.get(prefix + "price_cents");
                    if (!cents) {
                      previewPrice(t("Enter a price", "Preis eingeben"));
                      return;
                    }
                    const result = await invoke(
                      lang,
                      "POST admin/products/discount-preview",
                      0,
                      {
                        price_cents: Number(cents),
                        discount: {
                          discount_type: discount,
                          discount_value: String(
                            f.get("discount_value") ?? "",
                          ).replace(",", "."),
                        },
                      },
                    );
                    previewPrice(
                      result.ok
                        ? String(f.get(prefix + "sku")) +
                            " · " +
                            price(Number(cents), "EUR", lang) +
                            " → " +
                            price(
                              Number(record(result.data).price_cents),
                              "EUR",
                              lang,
                            )
                        : result.error,
                    );
                  }}
                >
                  {t("Preview discount", "Rabattvorschau")}
                </button>
              )}
              {!v.id && i === items.length - 1 && i > 0 && (
                <button
                  type="button"
                  onClick={() => update(items.slice(0, -1))}
                >
                  {t("Remove", "Entfernen")}
                </button>
              )}
            </fieldset>
          ))}
          <button
            type="button"
            className="pill justify-self-start"
            disabled={items.length >= 50}
            onClick={() => update([...items, {}])}
          >
            + {t("Add variant", "Variante hinzufügen")}
          </button>
        </>
      )}
      {section === "membership-plans" && (
        <>
          {patch && (
            <label className="flex items-center gap-3">
              <input
                className="m-0 size-5"
                type="checkbox"
                checked={replace}
                onChange={(e) => setReplace(e.target.checked)}
              />
              {t("Replace the complete benefit list", "Alle Vorteile ersetzen")}
            </label>
          )}
          {replace && <Benefits initial={benefits} de={de} />}
        </>
      )}
      {operation === "POST admin/vouchers" && (
        <label className="flex items-center gap-2 text-sm">
          <input
            className="m-0 size-4"
            name="clear_expires_at"
            type="checkbox"
          />
          {t(
            "No expiry (leave date empty for shop default)",
            "Unbegrenzt (Datum leer lassen für Shop-Standard)",
          )}
        </label>
      )}
      {patch &&
        keysFor(operation)
          .filter((k) =>
            [
              "expires_at",
              "parent_id",
              "image_media_id",
              "media_ids",
              "category_ids",
              "valid_to",
              "max_gross_cents",
            ].includes(k),
          )
          .map((k) => (
            <label className="flex items-center gap-2 text-sm" key={k}>
              <input
                type="checkbox"
                className="m-0 size-4"
                name={"clear_" + k}
              />
              {t("Clear", "Löschen")} {de ? (labels[k] ?? title(k)) : title(k)}
            </label>
          ))}
      <details>
        <summary>{t("Advanced fields", "Erweiterte Felder")} · JSON</summary>
        <textarea
          name="fields"
          rows={3}
          defaultValue="{}"
          className="block w-full rounded-xl border p-4 font-mono"
        />
      </details>
    </>
  );
}

export function managementBody(
  operation: string,
  form: FormData,
  requestKey: string,
  initial: Row = {},
) {
  const body: Row = {},
    section = operation.split("/")[1],
    keys = keysFor(operation);
  const value = (key: string) => String(form.get(key) ?? "").trim();
  for (const k of keys) {
    if (form.has("clear_" + k)) {
      body[k] = lists.includes(k) ? [] : null;
      continue;
    }
    const v = ["rate_percent", "quantity", "delta", "on_hand"].includes(k)
      ? value(k).replace(",", ".").replace(/^\+/, "")
      : value(k);
    if (!v && form.has(k) && k === "media_ids" && rows(initial.images).length)
      body.media_ids = [];
    if (!v && form.has(k) && k === "image_media_id" && initial[k])
      body[k] = null;
    if (!v || k.startsWith("discount_")) continue;
    if (
      operation.startsWith("PATCH") &&
      initial.id &&
      (String(initial[k] ?? "") === v ||
        (k === "expires_at" &&
          section === "vouchers" &&
          String(initial[k]).slice(0, 10) === v)) &&
      !["audience", "recipients"].includes(k)
    )
      continue;
    body[k] = booleans.includes(k)
      ? v === "true"
      : lists.includes(k)
        ? v.split(",").map((id) => {
            const n = Number(id);
            if (!Number.isSafeInteger(n) || n < 1)
              throw Error("Enter positive IDs separated by commas.");
            return n;
          })
        : k.endsWith("_cents") ||
            numbers.includes(k) ||
            (k === "quantity" && section === "vouchers")
          ? Number(v)
          : v;
  }
  const translations: Row = {};
  for (const lang of ["de", "en"]) {
    const fields: Row = {};
    for (const k of localKeys(operation)) {
      const v = value(fieldName(section, k, lang));
      if (section === "notifications") {
        body[k] = { ...record(body[k]), [lang]: v };
        continue;
      }
      if (section === "gift-voucher-amounts") {
        body[k + "_" + lang] = v;
        continue;
      }
      if (v) fields[k] = v;
      else if (
        record(record(initial.translations)[lang])[k] != null &&
        k !== "name"
      )
        fields[k] = null;
    }
    if (Object.keys(fields).length && !fields.name)
      throw Error(
        lang === "en"
          ? "Enter the English name for this translation."
          : "Bitte den deutschen Namen eingeben.",
      );
    if (Object.keys(fields).length) translations[lang] = fields;
  }
  if (Object.keys(translations).length) body.translations = translations;
  if (keys.includes("discount_type")) {
    const type = value("discount_type");
    if (
      type &&
      !(
        type === record(initial.discount).discount_type &&
        Number(value("discount_value")) ===
          Number(record(initial.discount).discount_value)
      )
    )
      body.discount =
        type === "remove"
          ? null
          : {
              discount_type: type,
              discount_value: value("discount_value").replace(",", "."),
            };
    const list: Row[] = [];
    for (let i = 0; i < 50; i++) {
      const prefix = i ? "v" + i + "_" : "";
      if (!form.has(prefix + "sku")) break;
      const variant: Row = {};
      const id = value(prefix + "variant_id");
      if (id) variant.id = Number(id);
      for (const k of variants) {
        const v = value(prefix + (k === "active" ? "variant_active" : k));
        if (v)
          variant[k] =
            k === "price_cents"
              ? Number(v)
              : k === "active"
                ? v === "true"
                : k === "pack_quantity"
                  ? v.replace(",", ".")
                  : v;
        else if (
          id &&
          ["ean", "unit", "pack_quantity"].includes(k) &&
          rows(initial.variants)[i]?.[k] != null
        )
          variant[k] = null;
      }
      if (Object.keys(variant).length) list.push(variant);
    }
    if (list.length) body.variants = list;
  }
  if (section === "membership-plans") {
    const german = record(translations.de);
    if (german.name) {
      body.name = german.name;
      body.description = german.description ?? null;
    }
    if (form.has("credit_cents")) {
      const benefits: Row[] = [
        { kind: "credit", credit_cents: Number(value("credit_cents")) },
      ];
      if (value("discount_percent"))
        benefits.push({
          kind: "discount",
          discount_percent: value("discount_percent"),
        });
      form.getAll("perk_en").forEach((en, i) => {
        const code = String(form.getAll("perk_code")[i] ?? "");
        benefits.push({
          kind: "perk",
          description_en: String(en).trim(),
          description_de: String(form.getAll("perk_de")[i]).trim(),
          ...(code && !code.startsWith("new-") ? { code } : {}),
        });
      });
      const order = form.getAll("benefit_order");
      body.benefits = order.length
        ? order.flatMap((kind) => {
            const index = benefits.findIndex((b) => b.kind === kind);
            return index < 0 ? [] : benefits.splice(index, 1);
          })
        : benefits;
    }
  }
  if (
    operation === "PATCH admin/shipments/{id}" &&
    value("status") === "delivered"
  )
    body.status = "delivered";
  if (keys.includes("request_key")) body.request_key = requestKey;
  if (keys.includes("recipients") && !body.recipients) body.recipients = [];
  const extra = JSON.parse(String(form.get("fields") || "{}"));
  if (!extra || typeof extra !== "object" || Array.isArray(extra))
    throw Error("Expected a JSON object.");
  return { ...body, ...extra } as Row;
}

function Lookup({
  name,
  initial,
  lang,
}: {
  name: string;
  initial: string;
  lang: Locale;
}) {
  const de = lang === "de",
    multi = lists.includes(name);
  const [ids, set] = useState(initial),
    [term, search] = useState(""),
    [items, save] = useState<Row[] | null>(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [page, go] = useState(1);
  const source =
    name === "recipients"
      ? "notifications/customers"
      : name === "tax_rate_id"
        ? "tax-rates"
        : name === "location_id"
          ? "stock-locations"
          : name.includes("media")
            ? "media"
            : "categories";
  const paged = source === "notifications/customers" || source === "media";
  async function load(n: number) {
    wait(true);
    fail("");
    try {
      const response = await invoke(lang, "GET admin/" + source, 0, {
        page: n,
        search: term,
      });
      if (!response.ok) {
        fail(response.error);
        return;
      }
      save(rows(Object.values(record(response.data)).find(Array.isArray)));
      go(n);
    } catch {
      fail(de ? "Laden fehlgeschlagen" : "Unable to load options");
    } finally {
      wait(false);
    }
  }
  async function upload(file: File) {
    if (file.size > 5242880) {
      fail(de ? "Maximal 5 MB" : "Maximum 5 MB");
      return;
    }
    wait(true);
    fail("");
    try {
      const payload = new FormData();
      payload.set("file", file);
      const result = await invoke(lang, "POST admin/media", 0, payload);
      if (!result.ok) {
        fail(result.error);
        return;
      }
      const media = record(record(result.data).media);
      if (!media.id) throw Error();
      save([media, ...(items ?? [])]);
      set((old) =>
        multi && old.trim() ? old + ", " + media.id : String(media.id),
      );
    } catch {
      fail(de ? "Upload fehlgeschlagen" : "Upload failed");
    } finally {
      wait(false);
    }
  }
  const selected = ids
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return (
    <div className="min-w-0 text-sm">
      <label>
        {(de && labels[name]) || title(name)}
        {multi ? " · 1, 2, 3" : ""}
        <input
          name={name}
          value={ids}
          type={multi ? "text" : "number"}
          min="1"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {name === "media_ids" && selected.length > 0 && (
        <div className="mt-2 grid gap-1">
          {selected.map((id, i) => (
            <div
              key={i}
              className="flex flex-wrap items-center gap-2 rounded-lg bg-cream p-2"
            >
              #{id}
              {i === 0 ? (
                <strong>{de ? "Hauptbild" : "Main image"}</strong>
              ) : (
                <button
                  type="button"
                  className="underline"
                  onClick={() =>
                    set([id, ...selected.filter((x) => x !== id)].join(", "))
                  }
                >
                  {de ? "Als Hauptbild" : "Make main"}
                </button>
              )}
              <button
                type="button"
                className="underline"
                onClick={() => set(selected.filter((x) => x !== id).join(", "))}
              >
                {de ? "Entfernen" : "Remove"}
              </button>
            </div>
          ))}
        </div>
      )}
      <details
        className="mt-2"
        onToggle={(e) => {
          if (e.currentTarget.open && !items && name !== "recipients")
            void load(1);
        }}
      >
        <summary>
          {de ? "Auswählen" : "Browse"} · {title(source.split("/").at(-1)!)}
        </summary>
        {source === "media" && (
          <label>
            {de
              ? "Bild hochladen · direkt in der Mediathek speichern"
              : "Upload image · saves immediately to media library"}
            <input
              type="file"
              disabled={busy}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void upload(file);
                e.target.value = "";
              }}
            />
          </label>
        )}
        {name === "recipients" && (
          <>
            <input
              type="search"
              aria-label={de ? "Kunden suchen" : "Search customers"}
              value={term}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void load(1);
                }
              }}
            />
            <button
              type="button"
              className="pill"
              disabled={busy || !term.trim()}
              onClick={() => load(1)}
            >
              {de ? "Suchen" : "Search"}
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {busy
          ? "…"
          : items && (
              <div className="grid max-h-60 gap-2 overflow-auto">
                {!items.length && (
                  <p>{de ? "Keine Ergebnisse" : "No results"}</p>
                )}
                {items.map((r) => {
                  const id = String(r.id),
                    checked = selected.includes(id);
                  return (
                    <button
                      type="button"
                      key={id}
                      aria-pressed={checked}
                      className="rounded-lg border border-primary/20 p-2 text-left break-all aria-pressed:bg-primary aria-pressed:text-white"
                      onClick={() =>
                        set(
                          multi
                            ? (checked
                                ? selected.filter((x) => x !== id)
                                : [...selected, id]
                              ).join(", ")
                            : id,
                        )
                      }
                    >
                      {source === "media" && typeof r.url === "string" && (
                        <span className="relative block h-20">
                          <Photo src={r.url} alt={String(r.alt_text ?? "")} />
                        </span>
                      )}
                      {checked ? "✓ " : ""}#{id} ·{" "}
                      {String(
                        r.name ??
                          r.email ??
                          r.code ??
                          r.slug ??
                          r.alt_text ??
                          r.storage_key ??
                          "",
                      )}
                      {r.rate_percent != null
                        ? " · " + r.rate_percent + "%"
                        : ""}
                    </button>
                  );
                })}
                {paged && (
                  <div className="flex justify-between">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => load(page - 1)}
                    >
                      ←
                    </button>
                    {page}
                    <button
                      type="button"
                      disabled={!items.length}
                      onClick={() => load(page + 1)}
                    >
                      →
                    </button>
                  </div>
                )}
              </div>
            )}
      </details>
    </div>
  );
}
