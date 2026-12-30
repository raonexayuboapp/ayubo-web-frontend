"use client";

import { useMobileApi } from "@/providers/api-profile";

import { consoleTitle } from "../console-menu";

import { Workflow, isSelf, approveCampaign } from "../admin-workflow";

import { ManagementFields, managementBody } from "../management-fields";

import { useEffect, useState, useTransition, useRef } from "react";

import { adminRoutes } from "@/services/operations";

import { invoke } from "@/app/commerce";

import type { Locale } from "@/i18n/locale";

import { Display, record, rows, title, type Row } from "../forms";

import { Button } from "../ui/button";

import { taskName, actionText, ActionIcon } from "./operation-actions";

import { AdminFilters } from "./admin-filters";

import { RecordList } from "./record-list";

export function Operations({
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
