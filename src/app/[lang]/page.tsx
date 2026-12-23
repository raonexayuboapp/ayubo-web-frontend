import { mobileApi } from "@/lib/hosted";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Globe2, Scale, Smartphone } from "lucide-react";
import { Hero } from "@/components/hero";
import { Products, CategoryGrid, Unavailable } from "@/components/catalogue";
import { best, categories, list } from "@/lib/catalogue";
import { locale, type PageProps } from "@/lib/locale";
import { words } from "@/lib/store";
import { Suspense } from "react";

async function Shelves({ lang }: { lang: "de" | "en" }) {
  const w = words[lang],
    base = "/" + lang;
  const [cats, recent, top, sale] = await Promise.all([
    categories(lang).catch(() => null),
    list(lang, { sort: "newest" }, 4).catch(() => null),
    best(lang).catch(() => null),
    list(lang, { offers: "1" }, 4).catch(() => null),
  ]);
  const groups = [
    { name: w.latest, items: recent?.products, href: "?sort=newest" },
    { name: w.best, items: top, href: null },
    { name: w.offers, items: sale?.products, href: "?offers=1" },
  ];
  return (
    <>
      {cats?.length ? (
        <section className="wrap">
          <div className="row">
            <h2>{w.by}</h2>
            <Link href={base + "/categories"}>{w.view} →</Link>
          </div>
          <CategoryGrid items={cats.slice(0, 8)} lang={lang} />
        </section>
      ) : null}
      {groups.map((g) =>
        g.items?.length ? (
          <section key={g.name} className="wrap">
            <div className="row">
              <h2>{g.name}</h2>
              {g.href && <Link href={base + "/shop" + g.href}>{w.view} →</Link>}
            </div>
            <Products items={g.items.slice(0, 4)} lang={lang} />
          </section>
        ) : null,
      )}
      {!recent && !top && !sale && (
        <div className="wrap">
          <Unavailable lang={lang} href={base} />
        </div>
      )}
    </>
  );
}
export default async function Home({ params }: PageProps) {
  const lang = await locale(params),
    w = words[lang];
  return (
    <>
      <Hero lang={lang} />
      <Suspense
        fallback={
          <div
            className="wrap h-44 animate-pulse rounded-3xl bg-white"
            aria-busy="true"
          />
        }
      >
        <Shelves lang={lang} />
      </Suspense>
      <section className="wrap grid gap-5 md:grid-cols-2">
        {(["membership", "gifts", "courses", "trade"] as const).map(
          (key, i) => {
            const href = "/" + lang + "/" + key;
            return (
              <article
                key={key}
                id={key}
                className="relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl bg-forest p-7 text-white sm:p-10"
              >
                <Image
                  fill
                  sizes="(max-width:768px) 100vw, 50vw"
                  className="-z-20 object-cover"
                  src={
                    "/" +
                    ["cinnamon", "spices", "kitchen", "pepper"][i] +
                    ".jpg"
                  }
                  alt=""
                />
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 to-black/10" />
                <h2 className="font-serif text-4xl">
                  {key === "membership" ? "Ayubo Family" : w[key]}
                </h2>
                <p className="mt-3 max-w-md">
                  {mobileApi && key === "courses"
                    ? lang === "de"
                      ? "Frag uns nach Terminen für unsere Kochkurse."
                      : "Contact us for Sri Lankan cooking course dates."
                    : mobileApi && key === "trade"
                      ? lang === "de"
                        ? "Frag uns nach Preisen und Mindestmengen."
                        : "Ask us about wholesale prices and minimum quantities."
                      : [w.plans, w.giftText, w.courseInfo, w.tradeInfo][i]}
                </p>
                {href && (
                  <Link
                    className="mt-6 flex items-center gap-2 font-semibold"
                    href={href}
                  >
                    {w.more}
                    <ArrowUpRight size={18} />
                  </Link>
                )}
              </article>
            );
          },
        )}
      </section>
      <section id="about" className="wrap text-center">
        <h2 className="headline">{w.why}</h2>
        <p className="mx-auto max-w-2xl text-lg">{w.story}</p>
        <div className="mt-9 grid gap-8 sm:grid-cols-3">
          {[Globe2, Scale, Smartphone].map((Icon, i) => (
            <div key={i} className="mx-auto max-w-60">
              <Icon
                className="mx-auto mb-4 text-primary"
                size={32}
                strokeWidth={1.4}
              />
              {w.benefits[i]}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
