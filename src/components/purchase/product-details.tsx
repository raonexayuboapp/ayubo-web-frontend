"use client";
import Link from "next/link";

import { Command } from "../forms";

import { useState } from "react";

import type { Product } from "@/services/catalogue";

import { type Locale } from "@/i18n/locale";

import { price, words } from "@/utils/store";

import { Photo } from "../photo";

import { Add } from "./add-to-cart";

export function Purchase({ item, lang }: { item: Product; lang: Locale }) {
  const w = words[lang],
    images = item.images.flatMap((i) => (i.url ? [i.url] : []));
  const [favourite, setFavourite] = useState(!!item.is_favourite);
  const [photo, setPhoto] = useState(0);
  const [selected, select] = useState(
    item.variants.find((v) => v.in_stock) ?? item.variants[0],
  );
  const max = new Map([
    ["physical", 99],
    ["service", 10],
    ["membership", 1],
    ["gift_voucher", 10],
  ]).get(item.product_type);
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-14">
      <div>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-white">
          <Photo src={images[photo]} alt={item.name} />
        </div>
        {images.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {images.map((url, i) => (
              <button
                key={i}
                aria-label={item.name + " " + (i + 1)}
                aria-pressed={i === photo}
                onClick={() => setPhoto(i)}
                className="relative size-16 overflow-hidden rounded-lg bg-white aria-pressed:ring-2"
              >
                <Photo src={url} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-w-0">
        {item.categories.map((c) => (
          <Link
            key={c.id}
            className="mr-4 text-sm underline"
            href={"/" + lang + "/shop?category_id=" + c.id}
          >
            {c.name}
          </Link>
        ))}
        <h1 className="mt-4 break-words">{item.name}</h1>
        <Command
          lang={lang}
          operation={
            favourite
              ? "DELETE products/{id}/favourite"
              : "POST products/{id}/favourite"
          }
          done={() => setFavourite(!favourite)}
          id={item.id}
          label={
            favourite
              ? lang === "de"
                ? "Favorit entfernen"
                : "Remove favourite"
              : lang === "de"
                ? "Als Favorit speichern"
                : "Save favourite"
          }
        />
        {item.description && (
          <p className="mb-6 leading-relaxed whitespace-pre-line">
            {item.description}
          </p>
        )}
        {selected ? (
          <>
            <div className="text-2xl font-semibold">
              {price(selected.price_cents, selected.currency, lang)}{" "}
              {(selected.original_price_cents ?? 0) > selected.price_cents && (
                <del className="text-lg text-gray-600">
                  {price(
                    selected.original_price_cents!,
                    selected.currency,
                    lang,
                  )}
                </del>
              )}
            </div>
            <p className="mt-1 text-sm">
              {w.vat} {item.tax_rate_percent}% · SKU {selected.sku}
            </p>
            <fieldset className="my-6 flex flex-wrap gap-3">
              <legend className="mb-2">{w.pack}</legend>
              {item.variants.map((v) => (
                <button
                  key={v.id}
                  aria-pressed={v.id === selected.id}
                  onClick={() => select(v)}
                  className="rounded-lg border px-4 py-2 aria-pressed:bg-primary aria-pressed:text-white"
                >
                  {v.pack_quantity != null
                    ? v.pack_quantity.toLocaleString(lang) +
                      " " +
                      (v.unit ?? "")
                    : v.sku}
                </button>
              ))}
            </fieldset>
            {max ? (
              <>
                <p aria-live="polite">
                  {selected.in_stock ? w.available : w.out}
                </p>
                {selected.in_stock && (
                  <Add
                    key={selected.id}
                    id={selected.id}
                    product={item.id}
                    max={max}
                    lang={lang}
                  />
                )}
              </>
            ) : (
              <p>
                {item.product_type === "course" ? w.courseInfo : w.noVariant}
              </p>
            )}
          </>
        ) : (
          <p>{w.noVariant}</p>
        )}
        {item.ingredients && (
          <p className="mt-6">
            <strong>{w.ingredients}</strong> · {item.ingredients}
          </p>
        )}
        {item.allergens && (
          <p className="mt-3">
            <strong>{w.allergens}</strong> · {item.allergens}
          </p>
        )}
      </div>
    </div>
  );
}
