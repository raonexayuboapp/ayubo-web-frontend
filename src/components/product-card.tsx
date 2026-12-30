import Link from "next/link";
import type { Card } from "@/services/catalogue";
import type { Locale } from "@/i18n/locale";
import { price, words } from "@/utils/store";
import { Photo } from "./photo";

export function ProductCard({ item, lang }: { item: Card; lang: Locale }) {
  const w = words[lang];
  return (
    <Link className="group min-w-0" href={"/" + lang + "/shop/" + item.id}>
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
  );
}
