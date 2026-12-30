import { AccountGate } from "./cart-page";
import { guestLines } from "@/services/guest-cart";
import { redirect } from "next/navigation";
import { mobileApi } from "@/services/hosted";
import Link from "next/link";
import { invoke } from "@/app/commerce";
import { locale, copy, type PageProps } from "@/i18n/locale";
import { Checkout } from "@/components/checkout";
import type { Row } from "@/components/forms";
export default async function Order({
  params,
  searchParams,
}: PageProps & { searchParams: Promise<{ company?: string }> }) {
  const lang = await locale(params),
    result = await invoke(lang, "GET addresses"),
    company = (await searchParams).company;
  if (result.ok && (await guestLines()).length) redirect("/" + lang + "/cart");
  return (
    <section className="wrap">
      <h1>{lang === "de" ? "Kasse" : "Checkout"}</h1>
      {company && (mobileApi || !/^[1-9]\d{0,14}$/.test(company)) ? (
        <Link href={"/" + lang + "/trade"}>← B2B</Link>
      ) : result.ok ? (
        <Checkout
          lang={lang}
          company={Number(company ?? 0)}
          addresses={(result.data as { addresses: Row[] }).addresses}
        />
      ) : result.code === 401 ? (
        <AccountGate lang={lang} />
      ) : (
        <>
          <p>{result.error}</p>
          <Link href={"/" + lang + "/account"}>{copy[lang].login} →</Link>
        </>
      )}
    </section>
  );
}
