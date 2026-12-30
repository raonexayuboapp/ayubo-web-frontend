import { categories, flatten } from "@/services/catalogue";
import { copy, locale, type PageProps } from "@/i18n/locale";
import { words } from "@/utils/store";
import { CategoryGrid, Unavailable } from "@/components/catalogue";
export default async function Categories({ params }: PageProps) {
  const lang = await locale(params),
    items = await categories(lang).catch(() => null);
  return (
    <section className="wrap">
      <h1>{words[lang].categories}</h1>
      {!items ? (
        <Unavailable lang={lang} href={"/" + lang + "/categories"} />
      ) : !items.length ? (
        <p>{copy[lang].empty}</p>
      ) : (
        items.map((c) => (
          <div key={c.id} className="mb-10">
            {c.children.length > 0 && (
              <h2 className="mb-4 font-serif text-2xl">{c.name}</h2>
            )}
            <CategoryGrid lang={lang} items={flatten([c])} />
          </div>
        ))
      )}
    </section>
  );
}
