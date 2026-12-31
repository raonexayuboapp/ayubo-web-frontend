"use client";

import { useState } from "react";
import { MapPin, Pencil, Plus, Check } from "lucide-react";
import { Button } from "../ui/button";
import { Command, type Row } from "../forms";

import type { Locale } from "@/i18n/locale";

export function Address({
  lang,
  done,
  id,
  defaults,
  first = false,
}: {
  lang: Locale;
  done?: (v: Row) => void;
  id?: number;
  defaults?: Row;
  first?: boolean;
}) {
  const de = lang === "de";
  const countries = new Intl.DisplayNames([lang], { type: "region" });
  const country = String(defaults?.country_code ?? "DE");
  function field(
    name: string,
    en: string,
    ger: string,
    autoComplete: string,
    optional = false,
    maxLength = 190,
  ) {
    return (
      <label>
        {de ? ger : en}
        {optional && (
          <span className="font-normal text-forest/70"> (optional)</span>
        )}
        <input
          name={name}
          autoComplete={"shipping " + autoComplete}
          required={!optional}
          maxLength={maxLength}
          defaultValue={String(defaults?.[name] ?? "")}
        />
      </label>
    );
  }
  return (
    <Command
      lang={lang}
      id={id}
      done={done}
      refresh
      operation={id ? "PATCH addresses/{id}" : "POST addresses"}
      label={de ? "Adresse speichern" : "Save address"}
    >
      <div className="@container">
        <div className="grid min-w-0 gap-5 text-sm font-semibold @lg:grid-cols-2 [&_input]:border-primary/30 [&_input]:text-base [&_input]:font-normal [&_select]:font-normal [&_select]:text-base [&_select]:border-primary/30">
          {field("recipient", "Recipient name", "Empfängername", "name")}
          {field("company", "Company", "Firma", "organization", true)}
          {field(
            "street",
            "Street and house number",
            "Straße und Hausnummer",
            "address-line1",
          )}
          {field(
            "address_line2",
            "Address line 2",
            "Adresszusatz",
            "address-line2",
            true,
          )}
          {field(
            "postal_code",
            "Postal code",
            "Postleitzahl",
            "postal-code",
            false,
            20,
          )}
          {field("city", "City", "Ort", "address-level2", false, 100)}
          {field(
            "region",
            "State or region",
            "Bundesland oder Region",
            "address-level1",
            true,
            100,
          )}
          <label>
            {de ? "Land" : "Country"}
            <select
              autoComplete="shipping country"
              name="country_code"
              defaultValue={country}
            >
              {Array.from(
                new Set([
                  "DE",
                  "AT",
                  "BE",
                  "DK",
                  "ES",
                  "FR",
                  "GB",
                  "IT",
                  "LI",
                  "LK",
                  "LU",
                  "NL",
                  "PL",
                  "CH",
                  country,
                ]),
              ).map((c) => (
                <option key={c} value={c}>
                  {countries.of(c)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <label className="my-2 flex items-center gap-3 text-sm font-medium">
        <input
          className="!m-0 !size-4 accent-primary"
          type="checkbox"
          name="is_default"
          disabled={first || !!defaults?.is_default}
          defaultChecked={first || !!defaults?.is_default}
        />
        {de
          ? "Als Standardlieferadresse verwenden"
          : "Use as my default shipping address"}
      </label>
    </Command>
  );
}

export function ShippingAddresses({
  lang,
  addresses,
  reload,
}: {
  lang: Locale;
  addresses: Row[];
  reload: () => Promise<void>;
}) {
  const de = lang === "de";
  const [editing, edit] = useState<number | "new" | null>(null);
  const [notice, setNotice] = useState("");
  const countries = new Intl.DisplayNames([lang], { type: "region" });
  const selected = addresses.find((a) => Number(a.id) === editing);
  const showForm = !addresses.length || editing === "new" || !!selected;
  function open(value: typeof editing) {
    setNotice("");
    edit(value);
  }
  async function finish(message: string) {
    await reload();
    edit(null);
    setNotice(message);
  }
  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-primary/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <MapPin size={22} aria-hidden />
          </span>
          <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
            {de ? "Lieferadressen" : "Shipping addresses"}
          </h2>
        </div>
        {!showForm && (
          <Button type="button" onClick={() => open("new")}>
            <Plus size={17} aria-hidden />
            {de ? "Adresse hinzufügen" : "Add address"}
          </Button>
        )}
      </div>
      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 text-sm font-semibold text-primary"
        >
          <Check size={17} aria-hidden />
          {notice}
        </p>
      )}
      {showForm ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3>
              {selected
                ? de
                  ? "Adresse bearbeiten"
                  : "Edit address"
                : de
                  ? "Neue Lieferadresse"
                  : "New shipping address"}
            </h3>
            {!!addresses.length && (
              <button
                type="button"
                className="text-sm font-semibold text-primary hover:underline"
                onClick={() => open(null)}
              >
                {de ? "Abbrechen" : "Cancel"}
              </button>
            )}
          </div>
          {!addresses.length && (
            <p className="text-sm text-forest/75">
              {de
                ? "Deine erste Lieferadresse wird automatisch als Standard verwendet."
                : "Your first shipping address will be the default at checkout."}
            </p>
          )}
          <Address
            key={String(selected?.id ?? "new")}
            lang={lang}
            id={selected ? Number(selected.id) : undefined}
            defaults={selected}
            first={!addresses.length}
            done={() =>
              finish(
                de ? "Lieferadresse gespeichert." : "Shipping address saved.",
              )
            }
          />
          {selected && (
            <div className="border-t border-primary/15 pt-4">
              <Command
                lang={lang}
                id={Number(selected.id)}
                operation="DELETE addresses/{id}"
                destructive
                label={de ? "Adresse löschen" : "Delete address"}
                confirm
                done={() =>
                  finish(
                    de
                      ? "Lieferadresse gelöscht."
                      : "Shipping address deleted.",
                  )
                }
              />
            </div>
          )}
        </>
      ) : (
        <div className="@container">
          <div className="grid gap-4 @2xl:grid-cols-2">
            {addresses.map((a) => {
              const code = String(a.country_code ?? "").toUpperCase();
              const country = /^[A-Z]{2}$/.test(code)
                ? countries.of(code)
                : code;
              return (
                <div
                  key={String(a.id)}
                  className={
                    "flex min-w-0 flex-col gap-3 rounded-2xl border p-5 " +
                    (a.is_default
                      ? "border-primary/40 bg-primary/5"
                      : "border-primary/15")
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="[overflow-wrap:anywhere]">
                      {String(a.recipient)}
                    </strong>
                    {!!a.is_default && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        <Check size={14} aria-hidden />
                        {de ? "Standard" : "Default"}
                      </span>
                    )}
                  </div>
                  <address className="text-sm leading-relaxed whitespace-pre-line text-forest/80 not-italic [overflow-wrap:anywhere]">
                    {[
                      a.company,
                      a.street,
                      a.address_line2,
                      [a.postal_code, a.city].filter(Boolean).join(" "),
                      a.region,
                      country,
                    ]
                      .filter(Boolean)
                      .join("\n")}
                  </address>
                  <button
                    type="button"
                    className="mt-auto flex items-center gap-2 self-start py-2 text-sm font-semibold text-primary hover:underline"
                    onClick={() => open(Number(a.id))}
                  >
                    <Pencil size={15} aria-hidden />
                    {de ? "Bearbeiten" : "Edit address"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}
