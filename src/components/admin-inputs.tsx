"use client";
import { useState } from "react";
import type { Row } from "./forms";

export function Money({
  name,
  value,
  label,
  de,
  required,
  min = 0,
  max,
}: {
  name: string;
  value: unknown;
  label: string;
  de: boolean;
  required?: boolean;
  min?: number;
  max?: number;
}) {
  const [cents, set] = useState(String(value ?? ""));
  const [euros, enter] = useState(
    cents ? (Number(cents) / 100).toFixed(2) : "",
  );
  return (
    <div className="grid min-w-0 gap-1">
      <label className="text-sm">
        {label}
        <input
          name={name}
          type="number"
          value={cents}
          min={min}
          max={max}
          required={required}
          onChange={(e) => {
            set(e.target.value);
            enter(
              e.target.value ? (Number(e.target.value) / 100).toFixed(2) : "",
            );
          }}
        />
      </label>
      <label className="flex items-center gap-2 text-xs">
        {de ? "Euro" : "EUR"}
        <input
          className="mt-0 min-w-0 py-2"
          inputMode="decimal"
          value={euros}
          placeholder="0.00"
          pattern="[0-9]+([.,][0-9]{1,2})?"
          onChange={(e) => {
            const input = e.target.value;
            enter(input);
            const [units, part = ""] = input.replace(",", ".").split(".");
            set(
              input
                ? String(Number(units) * 100 + Number(part.padEnd(2, "0")))
                : "",
            );
          }}
        />
      </label>
    </div>
  );
}

export function Benefits({ initial, de }: { initial: Row[]; de: boolean }) {
  const t = (en: string, ger: string) => (de ? ger : en);
  const [list, update] = useState<Row[]>(() =>
    initial.length
      ? initial.map((b, i) => ({ ...b, key: i }))
      : [
          { kind: "credit", key: 0 },
          { kind: "discount", key: 1 },
        ],
  );
  function move(i: number, delta: number) {
    const next = [...list];
    next.splice(i + delta, 0, ...next.splice(i, 1));
    update(next);
  }
  return (
    <fieldset className="grid min-w-0 gap-4 rounded-2xl border border-primary/20 p-4">
      <legend>
        {t("Membership benefits", "Mitgliedsvorteile")} · {list.length}/20
      </legend>
      {list.map((b, i) => (
        <div
          key={String(b.key)}
          className="grid min-w-0 gap-3 border-b border-primary/10 pb-3"
        >
          <input type="hidden" name="benefit_order" value={String(b.kind)} />
          {b.kind === "credit" ? (
            <Money
              name="credit_cents"
              label={t("Shopping credit (cents)", "Einkaufsguthaben (Cent)")}
              min={1}
              required
              de={de}
              value={b.credit_cents}
            />
          ) : b.kind === "discount" ? (
            <label>
              {t("Discount (%)", "Rabatt (%)")}
              <input
                type="number"
                step=".01"
                min=".01"
                max="100"
                name="discount_percent"
                defaultValue={String(b.discount_percent ?? "")}
              />
            </label>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="hidden"
                name="perk_code"
                value={String(b.code ?? "")}
              />
              {["de", "en"].map((lang) => (
                <label key={lang}>
                  {lang === "de" ? "Vorteil · DE" : "Benefit · EN"}
                  <input
                    name={"perk_" + lang}
                    required
                    maxLength={300}
                    defaultValue={String(b["description_" + lang] ?? "")}
                  />
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="pill"
              disabled={!i}
              aria-label={t("Move up", "Nach oben") + " " + (i + 1)}
              onClick={() => move(i, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              className="pill"
              disabled={i === list.length - 1}
              aria-label={t("Move down", "Nach unten") + " " + (i + 1)}
              onClick={() => move(i, 1)}
            >
              ↓
            </button>
            {b.kind !== "credit" && (
              <button
                type="button"
                className="text-sm underline"
                onClick={() => update(list.filter((_, j) => i !== j))}
              >
                {t("Remove benefit", "Vorteil entfernen")}
              </button>
            )}
          </div>
        </div>
      ))}
      {["credit", "discount", "perk"].map((kind) =>
        kind !== "perk" && list.some((b) => b.kind === kind) ? null : (
          <button
            key={kind}
            type="button"
            className="pill justify-self-start"
            disabled={list.length >= 20}
            onClick={() =>
              update([...list, { kind, key: crypto.randomUUID() }])
            }
          >
            +{" "}
            {kind === "perk"
              ? t("Add bilingual benefit", "Zweisprachigen Vorteil hinzufügen")
              : kind === "credit"
                ? t("Shopping credit", "Guthaben")
                : t("Discount", "Rabatt")}
          </button>
        ),
      )}
    </fieldset>
  );
}
