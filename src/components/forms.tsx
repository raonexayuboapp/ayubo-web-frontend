"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { invoke } from "@/app/commerce";
import type { Locale } from "@/i18n/locale";
import { Button } from "./ui/button";
export type Row = Record<string, unknown>;
export const record = (v: unknown): Row =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {};
export const rows = (v: unknown): Row[] =>
  Array.isArray(v) ? v.map(record) : [];
export const title = (s: string) =>
  s
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/^./, (x) => x.toUpperCase());
export function Display({ value }: { value: unknown }) {
  if (Array.isArray(value))
    return value.length ? (
      <div className="grid gap-4">
        {value.map((r, i) => (
          <div key={i} className="rounded-xl border border-primary/20 p-4">
            <Display value={r} />
          </div>
        ))}
      </div>
    ) : (
      <span>—</span>
    );
  if (value && typeof value === "object")
    return (
      <dl className="grid min-w-0 gap-2 text-sm">
        {Object.entries(record(value))
          .filter(([, v]) => v !== null)
          .map(([k, v]) => (
            <div key={k} className="min-w-0 border-b border-primary/10 pb-2">
              <dt className="mb-1 font-semibold text-primary">{title(k)}</dt>
              <dd className="break-words [overflow-wrap:anywhere]">
                <Display value={v} />
              </dd>
            </div>
          ))}
      </dl>
    );
  return <span>{String(value ?? "—")}</span>;
}
export function Command({
  lang,
  operation,
  id = 0,
  body = {},
  children,
  label,
  done,
  refresh = false,
  confirm = false,
  destructive = false,
  buttonClassName,
}: {
  lang: Locale;
  operation: string;
  id?: number;
  body?: Row;
  children?: React.ReactNode;
  label: string;
  done?: (r: Row) => void;
  refresh?: boolean;
  confirm?: boolean;
  destructive?: boolean;
  buttonClassName?: string;
}) {
  const [message, set] = useState(""),
    [busy, start] = useTransition(),
    router = useRouter(),
    de = lang === "de";
  return (
    <form
      className="grid min-w-0 gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(label + "?")) return;
        const form = event.currentTarget,
          values: Row = { ...body };
        for (const [k, v] of new FormData(form)) {
          if (
            operation.includes("addresses") &&
            ["company", "address_line2", "region"].includes(k)
          ) {
            values[k] = String(v).trim() || null;
            continue;
          }
          if (k === "is_default") {
            values[k] = true;
            continue;
          }
          if (k === "postal_code") {
            values[k] = String(v).trim().toUpperCase().replace(/\s+/g, " ");
            continue;
          }
          if (v === "") continue;
          const field = form.elements.namedItem(k);
          values[k] =
            field instanceof HTMLSelectElement &&
            (k === "id" || k === "variant_id")
              ? Number(v)
              : field instanceof HTMLInputElement &&
                  field.type === "number" &&
                  k !== "unit_price_net"
                ? field.valueAsNumber
                : v;
        }
        set("");
        start(async () => {
          try {
            const res = await invoke(lang, operation, id, values);
            if (!res.ok) {
              set(res.error);
              return;
            }
            if (operation === "POST auth/change-password") form.reset();
            set(de ? "Erfolgreich" : "Success");
            await done?.(record(res.data));
            if (refresh) router.refresh();
          } catch {
            set(de ? "Dienst nicht verfügbar" : "Service unavailable");
          }
        });
      }}
    >
      {children}
      <Button
        className={
          buttonClassName ??
          (destructive ? "w-fit bg-red-800 hover:bg-red-900" : "w-fit")
        }
        disabled={busy}
      >
        {busy ? "…" : label}
      </Button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </form>
  );
}
const labels: Record<string, string> = {
  first_name: "Vorname",
  last_name: "Nachname",
  mobile_number: "Telefon",
  email: "E-Mail",
  password: "Passwort",
  password_confirmation: "Passwort bestätigen",
  company_name: "Firma",
  vat_number: "USt-IdNr.",
  company: "Firma",
  address_line2: "Adresszusatz",
  region: "Region",
  recipient: "Empfänger",
  street: "Straße",
  postal_code: "PLZ",
  city: "Stadt",
  country_code: "Ländercode",
  quantity: "Menge",
  current_password: "Aktuelles Passwort",
  new_password: "Neues Passwort",
  new_password_confirmation: "Neues Passwort bestätigen",
};
export function Fields({
  names,
  lang,
  defaults = {},
}: {
  names: string;
  lang: Locale;
  defaults?: Row;
}) {
  return (
    <>
      {names
        .split(" ")
        .filter(Boolean)
        .map((name) => {
          const k = name.replace("?", "");
          const type = k.includes("password")
            ? "password"
            : k === "email"
              ? "email"
              : k.endsWith("_at")
                ? "datetime-local"
                : /^(quantity|capacity|minimum_quantity|id|variant_id)$/.test(k)
                  ? "number"
                  : "text";
          return (
            <label key={k} className="text-sm">
              {(lang === "de" && labels[k]) || title(k)}
              <input
                name={k}
                type={type}
                min={type === "number" ? 1 : undefined}
                defaultValue={String(defaults[k] ?? "")}
                required={!name.endsWith("?")}
              />
            </label>
          );
        })}
    </>
  );
}
