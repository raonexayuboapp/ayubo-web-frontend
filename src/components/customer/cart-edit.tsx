"use client";

import { Command, Fields } from "../forms";

import type { Locale } from "@/i18n/locale";

export function CartEdit({
  lang,
  id,
  quantity,
}: {
  lang: Locale;
  id: number;
  quantity: number;
}) {
  const de = lang === "de";
  return (
    <details>
      <summary>{de ? "Bearbeiten" : "Edit"}</summary>
      <Command
        lang={lang}
        id={id}
        operation="PATCH cart/items/{id}"
        label={de ? "Speichern" : "Save"}
        refresh
      >
        <Fields names="quantity" defaults={{ quantity }} lang={lang} />
      </Command>
      <Command
        lang={lang}
        id={id}
        operation="DELETE cart/items/{id}"
        label={de ? "Entfernen" : "Remove"}
        confirm
        refresh
      />
    </details>
  );
}
