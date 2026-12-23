"use client";
import { useMobileApi } from "./api-profile";
import { useRouter } from "next/navigation";
import { Workflow, isSelf, approveCampaign } from "./admin-workflow";
import { ManagementFields, managementBody } from "./management-fields";
import { useState, useTransition, useRef } from "react";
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
  const router = useRouter();
  const [search, filter] = useState(""),
    [companyQuery, searchCompanies] = useState("");
  const [section, select] = useState("commerce"),
    [current, save] = useState(initial),
    de = lang === "de";
  async function refresh() {
    const r = await invoke(lang, "GET admin/commerce");
    if (r.ok) save(record(r.data));
  }
  return (
    <div className="grid min-w-0 gap-7 lg:grid-cols-[14rem_1fr]">
      <nav className="flex min-w-0 flex-wrap content-start gap-2 lg:flex-col">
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
        ) : mobile ? (
          <>
            <div className="flex items-center justify-between">
              <h2>{de ? "Übersicht" : "Overview"}</h2>
              <Button onClick={() => router.refresh()}>
                {de ? "Aktualisieren" : "Refresh"} ↻
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {Object.entries(record(initial.summary)).map(([key, value]) => (
                <button
                  className="rounded-2xl bg-forest p-6 text-left text-white"
                  key={key}
                  onClick={() => select(key)}
                >
                  {de
                    ? key === "orders"
                      ? "Bestellungen"
                      : "Produkte"
                    : title(key)}{" "}
                  →
                  <strong className="block text-3xl">
                    {value == null
                      ? de
                        ? "Nicht verfügbar"
                        : "Unavailable"
                      : String(value)}
                  </strong>
                </button>
              ))}
            </div>
          </>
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
          <h3>{title(section)}</h3>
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
          onInput={() => {
            key.current = "";
          }}
          key={operation + "-" + String(selected.id ?? "") + "-" + revision}
          className="grid gap-4"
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
              const filters = new URLSearchParams(
                String(form.get("filters") ?? ""),
              );
              for (const [k, v] of form)
                if (k !== "filters" && k !== "id" && v)
                  filters.set(k, String(v));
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
          <label>
            {de ? "Aktion" : "Action"}
            <select
              disabled={pending}
              value={operation}
              onChange={(e) => {
                selectOperation(e.target.value);
              }}
            >
              {choices.map((o) => (
                <option value={o} key={o}>
                  {(
                    {
                      GET: de ? "Anzeigen" : "View",
                      POST: de ? "Erstellen / Ausführen" : "Create / run",
                      PATCH: de ? "Bearbeiten" : "Edit",
                      DELETE: de ? "Löschen" : "Delete",
                    } as Record<string, string>
                  )[o.split(" ")[0]] ?? o.split(" ")[0]}{" "}
                  ·{" "}
                  {title(
                    o
                      .split("admin/")[1]
                      .replaceAll("/{id}", " #")
                      .replaceAll("/", " · "),
                  )}
                </option>
              ))}
            </select>
          </label>
          {hasId && (
            <label>
              ID
              <input
                type="number"
                required
                name="id"
                min="1"
                readOnly={!!selected.id || pending}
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
            disabled={
              pending ||
              (operation === patch && isSelf(actor, selected)) ||
              needsDetails
            }
          >
            {pending
              ? "…"
              : read
                ? de
                  ? "Anzeigen"
                  : "View"
                : de
                  ? "Ausführen"
                  : "Apply"}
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
          <p role="status">{de ? "Erfolgreich" : "Success"}</p>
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
          choices.some((o) => o.includes("{id}")) ? (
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
  const filters: Record<string, string> = {
    products: "search status category_id type page per_page",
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
    unused: ["1"],
    all: ["1"],
    count: ["1"],
  };
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {filters[section]?.split(" ").map((k) => (
          <label key={k} className="text-sm">
            {["q", "search"].includes(k) ? (de ? "Suche" : "Search") : title(k)}
            {options[k] ? (
              <select
                name={k}
                defaultValue={String(previous[k] ?? (k === "all" ? "1" : ""))}
              >
                <option value="">—</option>
                {options[k].map((o) => (
                  <option key={o} value={o}>
                    {o === "1" ? (de ? "Ja" : "Yes") : title(o)}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name={k}
                defaultValue={String(previous[k] ?? "")}
                type={
                  ["page", "per_page", "category_id", "before"].includes(k)
                    ? "number"
                    : "text"
                }
                min="1"
              />
            )}
          </label>
        ))}
      </div>
      <details>
        <summary>{de ? "Weitere Filter" : "More filters"}</summary>
        <input name="filters" placeholder="page=1&per_page=20" />
      </details>
    </>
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
  const entry = Object.entries(data).find(([, v]) => Array.isArray(v));
  if (!entry) return <Display value={data} />;
  const [field, items] = entry;
  const info = { ...data };
  delete info[field];
  return (
    <div className="grid min-w-0 gap-3">
      {!rows(items).length && (
        <p>{de ? "Keine Ergebnisse" : "No matching records"}</p>
      )}
      {rows(items).map((item, i) => {
        const id =
          section === "gift-voucher-amounts" ? item.variant_id : item.id;
        const label =
          item.name ??
          item.order_number ??
          item.number ??
          item.customer_email ??
          item.member_number ??
          item.sku ??
          item.email ??
          item.slug ??
          item.code ??
          record(record(item.payload).title)[de ? "de" : "en"] ??
          item.storage_key ??
          title(section);
        return (
          <div
            key={String(id ?? i)}
            className="grid min-w-0 gap-3 rounded-2xl border border-primary/20 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="break-all">
                {id ? "#" + id + " · " : ""}
                {String(label)}
              </strong>
              {!!item.status && (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-sm">
                  {title(String(item.status))}
                </span>
              )}
            </div>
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
            {!!id && (
              <div className="flex flex-wrap gap-2">
                {choices
                  .filter(
                    (o) =>
                      o.includes("{id}") &&
                      (!(
                        ["orders", "vouchers"].includes(section) ||
                        (["users", "memberships"].includes(section) &&
                          isSelf(actor, item))
                      ) ||
                        (o.startsWith("GET") && !o.includes("/{id}/"))) &&
                      (section !== "notifications" || item.status === "draft"),
                  )
                  .map((o) => {
                    const suffix = o.split("/{id}")[1].slice(1);
                    return (
                      <button
                        type="button"
                        className="pill"
                        key={o}
                        onClick={() => select(o, item)}
                      >
                        {suffix
                          ? title(suffix)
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
                  key={String(country.country_code) + country.currency}
                  className="grid gap-2"
                >
                  <strong>
                    {String(country.country_code)} · {String(country.currency)}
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
                          select("PATCH admin/shipping-rates/{id}", rate)
                        }
                      >
                        {de ? "Tarif bearbeiten" : "Edit rate"}
                      </button>
                      <button
                        className="pill"
                        onClick={() =>
                          select("DELETE admin/shipping-rates/{id}", rate)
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
        );
      })}
      {Object.keys(info).length > 0 && <Display value={info} />}
    </div>
  );
}
