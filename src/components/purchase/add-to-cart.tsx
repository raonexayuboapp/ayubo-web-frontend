"use client";
import Link from "next/link";

import { useState, useTransition } from "react";

import { ShoppingBag } from "lucide-react";

import { addItem } from "@/app/cart-action";

import { copy, type Locale } from "@/i18n/locale";

import { words } from "@/utils/store";

import { Button } from "../ui/button";

export function Add({
  lang,
  id,
  max = 1,
  min = 1,
  company,
  product,
  label,
}: {
  lang: Locale;
  id: number;
  max?: number;
  min?: number;
  company?: number;
  product?: number;
  label?: string;
}) {
  const [error, setError] = useState<"sign" | "failed" | "cartCheck">();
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
            setError(await addItem(lang, id, n, company, product));
          } catch {
            setError("cartCheck");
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
        {pending ? "…" : (label ?? w.add)}
      </Button>
      {error && (
        <div role="alert" className="basis-full">
          {w[error]}{" "}
          {error === "sign" && (
            <Link className="underline" href={"/" + lang + "/account"}>
              {copy[lang].login}
            </Link>
          )}
          {error === "cartCheck" && (
            <Link className="underline" href={"/" + lang + "/cart"}>
              {w.cart}
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
