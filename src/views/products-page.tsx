import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  categories,
  filters,
  flatten,
  list,
  sorts,
  type Query,
} from "@/services/catalogue";
import { copy, locale, type PageProps } from "@/i18n/locale";
import { words } from "@/utils/store";
import { Products, Unavailable } from "@/components/catalogue";
import { Button } from "@/components/ui/button";

export default async function Shop({
  params,
  searchParams,
}: PageProps & { searchParams: Promise<Query> }) {
  const lang = await locale(params),
    t = copy[lang],
    w = words[lang],
    query = await searchParams;
  const [data, tree] = await Promise.all([
    list(lang, query).catch(() => null),
    categories(lang).catch(() => null),
  ]);
  const q = filters(query),
    page = Number(q.get("page") || 1),
    base = "/" + lang + "/shop";
  const cats = flatten(tree ?? []),
    category = cats.find((c) => String(c.id) === q.get("category_id"));
  const href = (n: number) => {
    const next = new URLSearchParams(q);
    next.set("page", String(n));
    return base + "?" + next;
  };
  return (
    <section className="wrap">
      {q.size === 0 ? (
        <div className="mb-7 flex items-center justify-between gap-3 overflow-hidden rounded-3xl bg-white pl-5 sm:pl-10 lg:pl-14">
          <div className="py-4 sm:py-6">
            <h1 className="mb-0 max-sm:text-[min(7vw,2rem)]">{w.all}</h1>
            <p className="mt-2 hidden max-w-lg leading-relaxed sm:block">
              {w.intro}
            </p>
          </div>
          <Image
            src="/assets/images/shop.webp"
            width={500}
            height={313}
            unoptimized
            className="h-auto w-[45%] max-w-[340px] shrink-0 self-end mask-l-from-85%"
            alt=""
          />
        </div>
      ) : (
        <h1>{category?.name ?? (q.has("offers") ? w.offers : w.all)}</h1>
      )}
      <form action={base} key={q.toString()} className="filters">
        <label className="relative flex-1">
          <Search className="absolute top-4 left-4" size={18} />
          <input
            className="pl-11"
            maxLength={100}
            name="search"
            type="search"
            aria-label={w.search}
            placeholder={w.search}
            defaultValue={q.get("search") ?? ""}
          />
        </label>
        <select
          aria-label={w.categories}
          name="category_id"
          defaultValue={q.get("category_id") ?? ""}
        >
          <option value="">{w.allCats}</option>
          {!category && q.has("category_id") && (
            <option value={q.get("category_id")!}>
              #{q.get("category_id")}
            </option>
          )}
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="sort"
          aria-label={w.sort}
          defaultValue={q.get("sort") ?? "newest"}
        >
          {sorts.map((s, i) => (
            <option key={s} value={s}>
              {[w.latest, "A – Z", w.low, w.high][i]}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="offers"
            value="1"
            defaultChecked={q.has("offers")}
            className="m-0 size-5 accent-primary"
          />
          {w.offers}
        </label>
        <Button>{w.apply}</Button>
      </form>
      <div className="my-6 flex justify-between gap-3 text-sm">
        <span>{data && w.results + " · " + data.meta.total}</span>
        <Link className="underline" href={base}>
          {w.reset}
        </Link>
      </div>
      {!tree && data && (
        <p className="mb-5">
          {w.categories} · {t.offline}
        </p>
      )}
      {!data ? (
        <Unavailable lang={lang} href={href(page)} />
      ) : (
        <>
          {data.products.length ? (
            <Products items={data.products} lang={lang} />
          ) : (
            <p>{t.empty}</p>
          )}
          <nav className="mt-12 flex justify-center gap-6">
            {page > 1 && (
              <Link href={href(Math.min(page - 1, data.meta.total_pages))}>
                ← {t.prev}
              </Link>
            )}
            {page <= data.meta.total_pages && (
              <span>
                {page} / {data.meta.total_pages}
              </span>
            )}
            {page < data.meta.total_pages && (
              <Link href={href(page + 1)}>{t.next} →</Link>
            )}
          </nav>
        </>
      )}
    </section>
  );
}
