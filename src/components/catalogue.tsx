import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Card } from "@/services/catalogue";
import { copy, type Locale } from "@/i18n/locale";
import { Photo } from "./photo";
import { ProductCard } from "./product-card";

export function Products({ items, lang }: { items: Card[]; lang: Locale }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-7">
      {items.map((item) => (
        <ProductCard key={item.id} item={item} lang={lang} />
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
            <Photo src={c.image_url} alt="" cover />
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
