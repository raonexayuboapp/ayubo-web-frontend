import Image from "next/image";
import { mobileApi } from "@/services/hosted";
import Link from "next/link";
import { invoke } from "@/app/commerce";
import { locale, copy, type PageProps } from "@/i18n/locale";
import { words } from "@/utils/store";
import { Trade } from "@/components/checkout";
import type { Row } from "@/components/forms";
export default async function Company({ params }: PageProps) {
  const lang = await locale(params);
  if (mobileApi)
    return (
      <section className="wrap grid overflow-hidden rounded-3xl bg-white shadow-sm md:grid-cols-2">
        <div className="relative min-h-64 md:min-h-[27rem]">
          <Image
            src="/assets/images/ground-spices.jpg"
            alt=""
            fill
            sizes="(min-width:768px) 45vw,100vw"
            className="object-cover object-[50%_43%]"
          />
        </div>
        <div className="self-center p-7 lg:p-14">
          <h1>{words[lang].trade}</h1>
          <article className="grid gap-4">
            <p>
              {lang === "de"
                ? "Kontaktiere uns für Großhandelspreise, Mindestmengen und die Firmenanmeldung."
                : "Contact us for wholesale prices, minimum quantities and business registration."}
            </p>
            <a
              className="mt-4 w-fit rounded-full bg-forest px-6 py-3 font-semibold text-white"
              href="#contact"
            >
              {lang === "de" ? "Kontakt" : "Contact us"} →
            </a>
          </article>
        </div>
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
