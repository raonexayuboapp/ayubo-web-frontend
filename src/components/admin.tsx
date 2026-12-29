"use client";
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  List,
  ArrowRight,
  Search,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { useMobileApi } from "./api-profile";
import { ConsoleMenu, consoleTitle } from "./console-menu";
import { Workflow, isSelf, approveCampaign } from "./admin-workflow";
import { ManagementFields, managementBody } from "./management-fields";
import { useEffect, useState, useTransition, useRef } from "react";
import { adminRoutes } from "@/lib/operations";
import { invoke } from "@/app/commerce";
import type { Locale } from "@/lib/locale";
import {
  Command,
  Display,
  Fields,
  record,
  rows,
  title,
  type Row,
} from "./forms";
import { price } from "@/lib/store";
import { Button } from "./ui/button";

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
}: {
  lang: Locale;
  initial: Row;
  actor: Row;
}) {
  const mobile = useMobileApi();

  const [search, filter] = useState(""),
    [companyQuery, searchCompanies] = useState("");
  const [section, select] = useState("commerce"),
    [current, save] = useState(initial),
    de = lang === "de";
  async function refresh() {
    const r = await invoke(lang, "GET admin/commerce");
    if (r.ok) save(record(r.data));
  }
  if (mobile)
    return (
      <ConsoleMenu lang={lang} summary={record(initial.summary)}>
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

function taskName(op: string, de: boolean) {
  const [method, path] = op.split(" ");
  const [, section, , suffix] = path.split("/");
  const action = suffix ?? path.split("/")[2];
  const labels: Record<string, string[]> = {
    "mark-paid": ["Mark as paid", "Als bezahlt markieren"],
    cancel: ["Cancel", "Stornieren"],
    refund: ["Issue refund", "Rückerstattung"],
    status: ["Update status", "Status ändern"],
    notes: ["Add note", "Notiz hinzufügen"],
    shipments: ["Add shipment", "Sendung hinzufügen"],
    "voucher-codes": ["View voucher codes", "Gutscheincodes anzeigen"],
    "resend-vouchers": ["Resend vouchers", "Gutscheine erneut senden"],
    images: ["Manage images", "Bilder verwalten"],
    customers: ["Find recipients", "Empfänger suchen"],
    send: ["Send notification", "Nachricht senden"],
    assign: ["Assign owner", "Inhaber zuweisen"],
    rates: ["Add rate", "Tarif hinzufügen"],
    stock: ["View inventory", "Bestand anzeigen"],
    "stock-movements": ["Stock history", "Bestandsverlauf"],
    receive: ["Receive stock", "Wareneingang"],
    adjust: ["Adjust stock", "Bestand anpassen"],
    count: ["Stock count", "Inventur"],
    register: ["Register file", "Datei registrieren"],
  };
  const last = path.split("/").at(-1)!;
  const specific = action && labels[last];
  if (specific) return specific[de ? 1 : 0];
  if (method === "GET")
    return path.includes("{id}")
      ? de
        ? "Details anzeigen"
        : "View details"
      : de
        ? "Liste anzeigen"
        : "Browse records";
  if (method === "POST" && section === "media")
    return de ? "Datei hochladen" : "Upload file";
  return (
    (
      {
        POST: de ? "Neu erstellen" : "Create new",
        PATCH: de ? "Eintrag bearbeiten" : "Edit record",
        DELETE: de ? "Eintrag entfernen" : "Remove record",
      } as Record<string, string>
    )[method] ?? title(section)
  );
}
const createLabels: Record<string, [string, string]> = {
  products: ["Add product", "Produkt hinzufügen"],
  categories: ["Add category", "Kategorie hinzufügen"],
  notifications: ["Create notification", "Mitteilung erstellen"],
  "membership-plans": ["Add plan", "Tarif anlegen"],
  "shipping-methods": ["Add shipping method", "Versandart hinzufügen"],
  "tax-rates": ["Add tax rate", "Steuersatz hinzufügen"],
  "stock-locations": ["Add location", "Lagerort hinzufügen"],
  vouchers: ["Issue voucher", "Gutschein ausstellen"],
  "gift-voucher-amounts": ["Add voucher amount", "Gutscheinwert hinzufügen"],
};
function actionText(op: string, de: boolean) {
  const section = op.split("/")[1];
  if (op === "POST admin/" + section && createLabels[section])
    return createLabels[section][de ? 1 : 0];
  if (op.startsWith("PATCH") && op.endsWith("/{id}"))
    return de ? "Änderungen speichern" : "Save changes";
  if (op.startsWith("DELETE"))
    return section === "products"
      ? de
        ? "Entfernen oder archivieren"
        : "Remove or archive"
      : de
        ? "Löschen"
        : "Delete";
  return taskName(op, de);
}
function ActionIcon({ op }: { op: string }) {
  const Icon = op.startsWith("DELETE")
    ? Trash2
    : op.startsWith("PATCH")
      ? Pencil
      : op.startsWith("GET")
        ? op.includes("{id}")
          ? Eye
          : List
        : op.includes("{id}")
          ? ArrowRight
          : Plus;
  return <Icon aria-hidden size={16} className="shrink-0" />;
}
function Operations({
  section: home,
  lang,
  actor,
}: {
  section: string;
  lang: Locale;
  actor: Row;
}) {
  const key = useRef("");
  const [selected, pick] = useState<Row>({});
  const [identifier, setIdentifier] = useState("");
  const editor = useRef<HTMLFormElement>(null);
  const baseChoices = adminRoutes.filter((o) => o.split("/")[1] === home);
  const [operation, change] = useState(
      baseChoices.find((o) => o === "GET admin/" + home) ??
        baseChoices.find((o) => o.startsWith("GET ")) ??
        baseChoices[0],
    ),
    [result, show] = useState<unknown>(),
    [pending, start] = useTransition();
  const section = operation.split("/")[1],
    detail = "GET admin/" + section + "/{id}",
    patch = "PATCH admin/" + section + "/{id}";
  const choices = adminRoutes.filter((o) => o.split("/")[1] === section);
  const [back, remember] = useState<{ operation: string; row: Row }[]>([]);
  const hosted = useMobileApi();
  const firstList = useRef(operation);
  useEffect(() => {
    if (hosted && firstList.current === "GET admin/" + home && editor.current) {
      firstList.current = "";
      editor.current.requestSubmit();
    }
  }, [hosted, home]);
  const [filters, keepFilters] = useState<Row>({});
  function selectOperation(next: string, row: Row = {}, restore = false) {
    if (pending) return;
    const target = next.split("/")[1],
      get = "GET admin/" + target + "/{id}";
    const id = String(
      (target === "gift-voucher-amounts" ? row.variant_id : row.id) ?? "",
    );
    if (!restore && operation.startsWith("GET") && result !== undefined)
      remember((prev) => [
        ...prev.slice(-5),
        { operation, row: { id: identifier } },
      ]);
    key.current = "";
    setDraft(0);
    change(next);
    show(undefined);
    fail("");
    setIdentifier(id);
    pick({});
    const load =
      !!id &&
      (next === "PATCH admin/" + target + "/{id}" ||
        next.endsWith("/images")) &&
      adminRoutes.includes(get);
    const auto = next.startsWith("GET") && (restore || !!id);
    if (load || auto) {
      start(async () => {
        try {
          const r = await invoke(
            lang,
            load ? get : next,
            Number(id),
            restore ? filters : {},
          );
          if (!r.ok) {
            fail(r.error);
            return;
          }
          if (auto) {
            show(r.data);
            return;
          }
          const object = Object.values(record(r.data))
            .map(record)
            .find((r) => Number(r.id) === Number(id));
          if (!object) {
            fail(de ? "Eintrag nicht gefunden" : "Could not load record");
            return;
          }
          pick(object);
        } catch {
          fail(de ? "Laden fehlgeschlagen" : "Unable to load record");
        }
      });
    } else if (id) pick({ ...row, ...record(row.payload) });
    if (id || restore)
      editor.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  const de = lang === "de",
    read = operation.startsWith("GET"),
    hasId = operation.includes("{id}"),
    upload = operation === "POST admin/media";
  const [error, fail] = useState("");
  const compose =
    operation === "POST admin/notifications" ||
    operation === "PATCH admin/notifications/{id}";
  const needsDetails =
    operation === patch &&
    !selected.id &&
    [
      "products",
      "membership-plans",
      "categories",
      "users",
      "memberships",
    ].includes(section);
  const [savedDraft, setDraft] = useState(0);
  const [revision, resetEditor] = useState(0);
  const meta = record(record(result).meta),
    page = Number(meta.page ?? filters.page ?? 1),
    total = Number(
      meta.total_pages ?? Math.ceil(Number(meta.total) / Number(meta.per_page)),
    );
  const direct = choices.filter((o) => !o.includes("{id}"));
  const specific = choices.filter((o) => o.includes("{id}"));
  const actionButton = (o: string) => {
    const primary = o.startsWith("POST") && !o.includes("{id}");
    return (
      <button
        type="button"
        key={o}
        data-operation={o}
        disabled={pending}
        aria-pressed={operation === o}
        onClick={() => {
          if (operation === o) return;
          selectOperation(o, {}, o === "GET admin/" + section);
        }}
        className={
          "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 focus-visible:outline-2 " +
          (primary
            ? "bg-forest text-white hover:opacity-90"
            : o.startsWith("DELETE")
              ? "border-red-200 text-red-800 hover:bg-red-50"
              : "border-primary/20 hover:bg-primary/5 aria-pressed:bg-primary/10")
        }
      >
        <ActionIcon op={o} />
        {primary ? actionText(o, de) : taskName(o, de)}
      </button>
    );
  };
  function paginate(field: string, n: number) {
    const control = editor.current?.elements.namedItem(field);
    if (control instanceof HTMLInputElement) {
      control.value = String(n);
      editor.current?.requestSubmit();
    }
  }
  return (
    <>
      <article>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3>{hosted ? consoleTitle(section, lang) : title(section)}</h3>
          {back.length > 0 && (
            <button
              className="pill"
              disabled={pending}
              onClick={() => {
                const previous = back.at(-1)!;
                remember(back.slice(0, -1));
                selectOperation(previous.operation, previous.row, true);
              }}
            >
              ← {de ? "Zurück" : "Back"}
            </button>
          )}
        </div>
        <form
          ref={editor}
          onInput={(event) => {
            if (read)
              for (const k of ["page", "before"]) {
                const input = event.currentTarget.elements.namedItem(k);
                if (input instanceof HTMLInputElement) input.value = "";
              }
            key.current = "";
          }}
          key={operation + "-" + String(selected.id ?? "") + "-" + revision}
          className="grid min-w-0 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (pending || needsDetails) return;
            const form = new FormData(e.currentTarget),
              id = Number(form.get("id"));
            fail("");
            show(undefined);
            let values: Row | FormData = {};
            if (
              !read &&
              ["users", "memberships"].includes(section) &&
              isSelf(actor, selected)
            ) {
              fail(
                de
                  ? "Eigenes Konto geschützt"
                  : "Your account is read-only here",
              );
              return;
            }
            if (upload) {
              const file = form.get("file");
              if (file instanceof File && file.size > 5242880) {
                fail(de ? "Maximal 5 MB" : "Maximum 5 MB");
                return;
              }
              form.delete("id");
              values = form;
            } else if (read) {
              const filters = new URLSearchParams();
              for (const [k, v] of form)
                if (k !== "id" && v) filters.set(k, String(v));
              values = Object.fromEntries(filters);
              keepFilters(values);
            } else if (form.has("fields")) {
              try {
                key.current ||= crypto.randomUUID();
                values = managementBody(operation, form, key.current, selected);
              } catch (e) {
                fail(
                  e instanceof SyntaxError
                    ? "Invalid JSON"
                    : e instanceof Error
                      ? e.message
                      : "Invalid input",
                );
                return;
              }
            }
            const sendNow =
              compose &&
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                "value",
              ) === "send";
            const sendStored =
              operation === "POST admin/notifications/{id}/send";
            if (
              !read &&
              !sendNow &&
              !sendStored &&
              !confirm(
                (de ? "Änderung bestätigen" : "Confirm action") +
                  " · " +
                  title(
                    operation.split("/").at(-1) === "{id}"
                      ? section
                      : operation.split("/").at(-1)!,
                  ) +
                  (hasId ? " #" + id : "") +
                  (selected.name || selected.email
                    ? " · " + String(selected.name ?? selected.email)
                    : "") +
                  (operation.startsWith("DELETE")
                    ? de
                      ? " · Löschen"
                      : " · Delete"
                    : "") +
                  "?",
              )
            )
              return;
            start(async () => {
              try {
                if (sendStored) {
                  const list = await invoke(
                    lang,
                    "GET admin/notifications",
                    0,
                    { before: id + 1, view: "drafts" },
                  );
                  if (!list.ok) {
                    fail(list.error);
                    return;
                  }
                  const draft = rows(record(list.data).items).find(
                    (d) => Number(d.id) === id,
                  );
                  if (!draft) {
                    fail(de ? "Entwurf nicht gefunden" : "Draft not found");
                    return;
                  }
                  if (
                    !(await approveCampaign(lang, record(draft.payload), fail))
                  )
                    return;
                }
                if (
                  sendNow &&
                  !(await approveCampaign(lang, record(values), fail))
                )
                  return;
                const r = await invoke(
                  lang,
                  compose && savedDraft
                    ? "PATCH admin/notifications/{id}"
                    : operation,
                  compose && savedDraft ? savedDraft : id,
                  values,
                );
                if (!r.ok) fail(r.error);
                else {
                  key.current = "";
                  if (compose) {
                    const draftId = Number(record(r.data).id);
                    setDraft(draftId);
                    if (sendNow) {
                      const sent = await invoke(
                        lang,
                        "POST admin/notifications/{id}/send",
                        draftId,
                        {},
                      );
                      if (!sent.ok) {
                        fail(
                          (de ? "Entwurf gespeichert. " : "Draft saved. ") +
                            sent.error,
                        );
                        return;
                      }
                      setDraft(0);
                      change("GET admin/notifications");
                      pick({});
                      setIdentifier("");
                      show({ sent: draftId });
                      return;
                    }
                  }
                  show(r.data);
                }
              } catch {
                fail("Request failed");
              }
            });
          }}
        >
          <div className="grid gap-3 border-b border-primary/10 pb-4">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label={de ? "Aktionen" : "Actions"}
            >
              {direct.length
                ? direct.map(actionButton)
                : specific.map(actionButton)}
            </div>
            {!hosted && direct.length > 0 && specific.length > 0 && (
              <details key={operation} className="text-sm">
                <summary className="cursor-pointer text-primary/80">
                  {de ? "Mit Kennnummer arbeiten" : "Use a record ID"}
                </summary>
                <div className="mt-3 flex flex-wrap gap-2">
                  {specific.map(actionButton)}
                </div>
              </details>
            )}
          </div>
          {(!read || hasId) && (
            <div
              className={
                "rounded-xl p-4 " +
                (operation.startsWith("DELETE")
                  ? "bg-red-50 text-red-900"
                  : "bg-primary/5")
              }
            >
              <strong className="flex gap-2 items-center">
                <ActionIcon op={operation} />
                {hasId ? taskName(operation, de) : actionText(operation, de)}
              </strong>
              {identifier && (
                <p className="mt-1 break-words text-sm">
                  #{identifier}{" "}
                  {String(
                    selected.name ??
                      selected.email ??
                      selected.sku ??
                      selected.number ??
                      selected.slug ??
                      "",
                  )}
                </p>
              )}
              {operation.startsWith("DELETE") && (
                <p className="mt-2 text-sm">
                  {de
                    ? "Prüfe den Eintrag vor dem Entfernen."
                    : "Check the selected record before removing it."}
                </p>
              )}
            </div>
          )}
          {hasId && (
            <label hidden={!!selected.id || !!selected.variant_id}>
              {title(section)} · {de ? "Kennnummer" : "ID"}
              <input
                type="number"
                required
                name="id"
                min="1"
                readOnly={!!selected.id || !!selected.variant_id || pending}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>
          )}
          {hasId && operation === patch && choices.includes(detail) && (
            <button
              type="button"
              disabled={pending || !Number(identifier)}
              className="pill justify-self-start"
              onClick={() =>
                selected.id
                  ? selectOperation(operation)
                  : selectOperation(operation, { id: identifier })
              }
            >
              {selected.id
                ? de
                  ? "Anderen Eintrag wählen"
                  : "Choose another record"
                : de
                  ? "Daten laden"
                  : "Load existing details"}
            </button>
          )}
          {needsDetails ? (
            <p role="status">
              {pending
                ? de
                  ? "Daten werden geladen…"
                  : "Loading current details…"
                : de
                  ? "Lade den Eintrag vor der Bearbeitung."
                  : "Load the record before editing."}
            </p>
          ) : read ? (
            <AdminFilters operation={operation} de={de} previous={filters} />
          ) : upload ? (
            <>
              <input
                name="file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
              />
              <label>
                Alt text
                <input name="alt_text" />
              </label>
            </>
          ) : (
            !operation.startsWith("DELETE") && (
              <ManagementFields
                operation={operation}
                de={de}
                initial={selected}
                lang={lang}
              />
            )
          )}
          <Button
            data-admin-submit=""
            className={
              operation.startsWith("DELETE")
                ? "bg-red-800 text-white hover:bg-red-900"
                : ""
            }
            disabled={
              pending ||
              (operation === patch && isSelf(actor, selected)) ||
              needsDetails
            }
          >
            {pending
              ? de
                ? "Bitte warten…"
                : "Working…"
              : hosted && read && !hasId
                ? [
                    "products",
                    "orders",
                    "users",
                    "vouchers",
                    "notifications",
                    "media",
                    "tax-rates",
                    "audit-logs",
                  ].includes(section)
                  ? de
                    ? "Filter anwenden"
                    : "Apply filters"
                  : de
                    ? "Aktualisieren"
                    : "Refresh"
                : read
                  ? de
                    ? "Anzeigen"
                    : "View"
                  : compose
                    ? de
                      ? "Entwurf speichern"
                      : "Save draft"
                    : actionText(operation, de)}
          </Button>
          {compose && (
            <>
              <Button
                type="submit"
                variant="outline"
                value="send"
                disabled={pending}
              >
                {de ? "Prüfen und senden" : "Review and send"}
              </Button>
              {!!savedDraft && (
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    selectOperation("POST admin/notifications");
                    resetEditor((x) => x + 1);
                  }}
                >
                  {de ? "Neuer Entwurf" : "New draft"}
                </button>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </form>
      </article>
      {result !== undefined && (
        <article>
          {!read ? (
            <p role="status">{de ? "Erfolgreich" : "Success"}</p>
          ) : meta.total != null ? (
            <p role="status" className="font-semibold">
              {String(meta.total)} {de ? "Ergebnisse" : "results"}
            </p>
          ) : null}
          {read && total > 1 && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                className="pill"
                disabled={pending || page <= 1}
                onClick={() => paginate("page", page - 1)}
              >
                ← {de ? "Zurück" : "Previous page"}
              </button>
              <span>
                {page} / {total}
              </span>
              <button
                className="pill"
                disabled={pending || page >= total}
                onClick={() => paginate("page", page + 1)}
              >
                {de ? "Weiter" : "Next page"} →
              </button>
            </div>
          )}
          {read && section === "notifications" && !!record(result).next && (
            <button
              className="pill"
              onClick={() => paginate("before", Number(record(result).next))}
            >
              {de ? "Ältere Nachrichten" : "Older messages"} →
            </button>
          )}
          {section === "orders" && record(record(result).order).id != null && (
            <a
              href={
                "/receipt/" +
                Number(record(record(result).order).id) +
                "?admin=1&lang=" +
                lang
              }
            >
              Receipt ↓
            </a>
          )}
          {read &&
          !hasId &&
          operation === "GET admin/" + section &&
          (hosted || choices.some((o) => o.includes("{id}"))) ? (
            <RecordList
              data={record(result)}
              section={section}
              choices={choices}
              actor={actor}
              select={selectOperation}
              de={de}
            />
          ) : (
            <>
              <Workflow
                key={operation + identifier}
                data={record(result)}
                actor={actor}
                lang={lang}
                go={selectOperation}
              />
              <Display value={result} />
            </>
          )}
        </article>
      )}
    </>
  );
}

function CategoryFilter({ de, initial }: { de: boolean; initial: string }) {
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
function AdminFilters({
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
function RecordList({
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
