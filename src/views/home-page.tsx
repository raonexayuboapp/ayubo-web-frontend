import { mobileApi } from "@/services/hosted";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Globe2, Scale, Smartphone } from "lucide-react";
import { Hero } from "@/components/hero";
import { Products, CategoryGrid, Unavailable } from "@/components/catalogue";
import { best, categories, list } from "@/services/catalogue";
import { locale, type PageProps } from "@/i18n/locale";
import { words } from "@/utils/store";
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
  const features = [
    {
      key: "membership",
      title: "Ayubo Family",
      description: w.plans,
      image: "/assets/images/cinnamon-plantation.jpg",
      position: "50% 75%",
    },
    {
      key: "gifts",
      title: w.gifts,
      description: w.giftText,
      image: "/assets/images/harmonie-set-for-her.webp",
      position: "center",
    },
    {
      key: "courses",
      title: w.courses,
      description: !mobileApi
        ? w.courseInfo
        : lang === "de"
          ? "Frag uns nach Terminen für unsere Kochkurse."
          : "Contact us for Sri Lankan cooking course dates.",
      image: "/assets/images/whole-spices.jpg",
      position: "50% 32%",
    },
    {
      key: "trade",
      title: w.trade,
      description: !mobileApi
        ? w.tradeInfo
        : lang === "de"
          ? "Frag uns nach Preisen und Mindestmengen."
          : "Ask us about wholesale prices and minimum quantities.",
      image: "/assets/images/pepper-plantation.jpg",
      position: "50% 56%",
    },
  ];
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
      <section className="wrap grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-4">
        {features.map(({ key, title, description, image, position }) => (
          <Link
            key={key}
            id={key}
            href={`/${lang}/${key}`}
            className="group min-w-0"
          >
            <div className="relative aspect-square overflow-hidden rounded-2xl">
              <Image
                fill
                sizes="(min-width: 1550px) 330px, (min-width: 1280px) 22vw, (min-width: 640px) 44vw, 92vw"
                className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                style={{ objectPosition: position }}
                src={image}
                alt=""
              />
            </div>
            <h2 className="mt-5 flex items-center justify-between gap-2 font-serif text-3xl tracking-tight xl:text-[1.65rem]">
              {title}
              <ArrowUpRight
                size={21}
                className="shrink-0 text-primary motion-safe:transition-transform motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:translate-x-1"
              />
            </h2>
            <p className="mt-2 leading-relaxed text-forest/80">{description}</p>
          </Link>
        ))}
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
