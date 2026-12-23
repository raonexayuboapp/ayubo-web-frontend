"use client";
import { Command } from "./forms";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ShoppingBag } from "lucide-react";
import { addItem } from "@/app/cart-action";
import type { Product } from "@/lib/catalogue";
import { copy, type Locale } from "@/lib/locale";
import { price, words } from "@/lib/store";
import { Button } from "./ui/button";
import { Photo } from "./photo";

export function Add({
  lang,
  id,
  max = 1,
  min = 1,
  company,
}: {
  lang: Locale;
  id: number;
  max?: number;
  min?: number;
  company?: number;
}) {
  const [error, setError] = useState<"sign" | "failed" | "basketCheck">();
  const [pending, start] = useTransition(),
    w = words[lang];
  return (
    <form
      className="mt-5 flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(new FormData(e.currentTarget).get("quantity") ?? 1);
        setError(undefined);
        start(async () => {
          try {
            setError(await addItem(lang, id, n, company));
          } catch {
            setError("basketCheck");
          }
        });
      }}
    >
      {max > 1 && (
        <label className="text-sm">
          {w.quantity}
          <input
            name="quantity"
            required
            className="h-12 w-24 text-base"
            type="number"
            defaultValue={min}
            min={min}
            max={max}
          />
        </label>
      )}
      <Button disabled={pending} className="grow">
        <ShoppingBag size={18} />
        {pending ? "…" : w.add}
      </Button>
      {error && (
        <div role="alert" className="basis-full">
          {w[error]}{" "}
          {error === "sign" && (
            <Link className="underline" href={"/" + lang + "/account"}>
              {copy[lang].login}
            </Link>
          )}
          {error === "basketCheck" && (
            <Link className="underline" href={"/" + lang + "/cart"}>
              {w.cart}
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
export function Purchase({ item, lang }: { item: Product; lang: Locale }) {
  const w = words[lang],
    images = item.images.flatMap((i) => (i.url ? [i.url] : []));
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
          operation="POST products/{id}/favourite"
          id={item.id}
          label={lang === "de" ? "Als Favorit speichern" : "Save favourite"}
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
