import { mobileApi } from "@/lib/hosted";
import Link from "next/link";
import { invoke } from "@/app/commerce";
import { locale, copy, type PageProps } from "@/lib/locale";
import { words } from "@/lib/store";
import { Trade } from "@/components/checkout";
import type { Row } from "@/components/forms";
export default async function Company({ params }: PageProps) {
  const lang = await locale(params);
  if (mobileApi)
    return (
      <section className="wrap max-w-3xl">
        <h1>{words[lang].trade}</h1>
        <article className="grid gap-4">
          <p>
            {lang === "de"
              ? "Kontaktiere uns für Großhandelspreise, Mindestmengen und die Firmenanmeldung."
              : "Contact us for wholesale prices, minimum quantities and business registration."}
          </p>
          <a className="underline" href="#contact">
            {lang === "de" ? "Kontakt" : "Contact us"} →
          </a>
        </article>
      </section>
    );
  const result = await invoke(lang, "GET business/accounts");
  return (
    <section className="wrap max-w-3xl">
      <h1>{words[lang].trade}</h1>
      {result.ok ? (
        <Trade
          lang={lang}
          accounts={(result.data as { accounts: Row[] }).accounts}
        />
      ) : (
        <>
          <p>{result.error}</p>
          <Link href={"/" + lang + "/account"}>{copy[lang].login} →</Link>
        </>
      )}
    </section>
  );
}
