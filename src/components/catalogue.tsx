import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Card } from "@/lib/catalogue";
import { copy, type Locale } from "@/lib/locale";
import { price, words } from "@/lib/store";
import { Photo } from "./photo";

export function Products({ items, lang }: { items: Card[]; lang: Locale }) {
  const w = words[lang];
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-7">
      {items.map((item) => (
        <Link
          className="group min-w-0"
          key={item.id}
          href={"/" + lang + "/shop/" + item.id}
        >
          <div className="relative aspect-[5/6] overflow-hidden rounded-2xl bg-white">
            <Photo src={item.image_url} alt={item.name} />
            {!item.in_stock && (
              <span className="absolute bottom-3 left-3 rounded-full bg-forest px-3 py-2 text-xs text-white">
                {w.out}
              </span>
            )}
          </div>
          <h3 className="mt-4 mb-2 font-serif text-lg leading-tight break-words sm:text-2xl">
            {item.name}
          </h3>
          {item.price_cents !== null && (
            <p className="text-sm font-semibold">
              {(item.variant_count ?? 0) > 1 && w.from + " "}
              {price(item.price_cents, item.currency, lang)}
              {(item.original_price_cents ?? 0) > item.price_cents && (
                <del className="ml-2 font-normal text-gray-600">
                  {price(item.original_price_cents!, item.currency, lang)}
                </del>
              )}
            </p>
          )}
        </Link>
      ))}
    </div>
  );
}
export function CategoryGrid({
  items,
  lang,
}: {
  items: { name: string; id: number; image_url?: string | null }[];
  lang: Locale;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((c) => (
        <Link
          key={c.id}
          href={"/" + lang + "/shop?category_id=" + c.id}
          className="group flex items-center gap-4 rounded-2xl bg-white p-4"
        >
          <div className="relative size-16 shrink-0 overflow-hidden rounded-full">
            <Photo src={c.image_url} alt="" />
          </div>
          <span className="min-w-0 flex-1 font-serif text-xl break-words">
            {c.name}
          </span>
          <ArrowUpRight className="shrink-0" size={17} />
        </Link>
      ))}
    </div>
  );
}
export function Unavailable({ lang, href }: { lang: Locale; href: string }) {
  return (
    <div role="alert" className="rounded-xl bg-white px-6 py-8">
      <p>{copy[lang].offline}</p>
      <a className="mt-3 inline-block underline" href={href}>
        {copy[lang].retry} →
      </a>
    </div>
  );
}
