"use client";

import { Command, Fields, type Row } from "../forms";

import type { Locale } from "@/i18n/locale";

export function Address({
  lang,
  done,
  id,
  defaults,
}: {
  lang: Locale;
  done?: (v: Row) => void;
  id?: number;
  defaults?: Row;
}) {
  const de = lang === "de";
  const countries = new Intl.DisplayNames([lang], { type: "region" });
  const country = String(defaults?.country_code ?? "DE");
  return (
    <Command
      lang={lang}
      id={id}
      done={done}
      refresh
      operation={id ? "PATCH addresses/{id}" : "POST addresses"}
      label={de ? "Adresse speichern" : "Save address"}
    >
      <Fields
        lang={lang}
        defaults={defaults}
        names="recipient company? street address_line2? postal_code city region?"
      />
      <label>
        {de ? "Land" : "Country"}
        <select name="country_code" defaultValue={country}>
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
      <label className="flex items-center gap-2">
        <input
          className="!m-0 !w-auto"
          type="checkbox"
          name="is_default"
          defaultChecked={!!defaults?.is_default}
        />
        {de ? "Standardadresse" : "Default address"}
      </label>
    </Command>
  );
}
