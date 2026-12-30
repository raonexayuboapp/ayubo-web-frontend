import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/services/api";
import { detail, list } from "@/services/catalogue";
import { locale } from "@/i18n/locale";
import { words } from "@/utils/store";
import { Products, Unavailable } from "@/components/catalogue";
import { Purchase } from "@/components/purchase";

export default async function Item({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const lang = await locale(params),
    { id } = await params,
    w = words[lang];
  const item = await detail(lang, id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    return null;
  });
  if (!item)
    return (
      <div className="wrap">
        <Unavailable lang={lang} href={"/" + lang + "/shop/" + id} />
      </div>
    );
  const category = item.categories[0];
  const related = category
    ? await list(lang, { category_id: String(category.id) }, 5)
        .then((r) => r.products.filter((i) => i.id !== item.id).slice(0, 4))
        .catch(() => [])
    : [];
  return (
    <section className="wrap">
      <Link className="mb-7 inline-block" href={"/" + lang + "/shop"}>
        ← {w.back}
      </Link>
      <Purchase item={item} lang={lang} />
      {related.length > 0 && (
        <>
          <h2 className="headline mt-16">{w.related}</h2>
          <Products lang={lang} items={related} />
        </>
      )}
    </section>
  );
}
