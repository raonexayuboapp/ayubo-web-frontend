import { notFound } from "next/navigation";
import { options } from "@/lib/catalogue";
import { copy, locale } from "@/lib/locale";
import { price, words } from "@/lib/store";
import { Unavailable } from "@/components/catalogue";
import { Add } from "@/components/purchase";
export default async function Collection({
  params,
}: {
  params: Promise<{ lang: string; collection: string }>;
}) {
  const { collection } = await params,
    lang = await locale(params);
  if (collection !== "membership" && collection !== "gifts") notFound();
  const items = await options(lang, collection === "membership").catch(
    () => null,
  );
  return (
    <section className="wrap">
      <h1>
        {collection === "membership" ? "Ayubo Family" : words[lang][collection]}
      </h1>
      {collection === "membership" && (
        <h2 className="mb-6 font-serif text-3xl">
          {lang === "en" ? "Memberships" : "Mitgliedschaften"}
        </h2>
      )}
      {!items ? (
        <Unavailable lang={lang} href={"/" + lang + "/" + collection} />
      ) : !items.length ? (
        <p>{copy[lang].empty}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => (
            <article
              key={i.variant_id}
              className="flex flex-col rounded-2xl bg-white p-7"
            >
              <h2 className="mb-4 font-serif text-2xl">{i.name}</h2>
              <p className="grow">{i.description}</p>
              <strong className="mt-4">
                {price(i.price_cents, i.currency, lang)}
              </strong>
              <Add id={i.variant_id} lang={lang} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
