import { CartEdit } from "@/components/customer";
import Link from "next/link";
import { basket } from "@/lib/catalogue";
import { ApiError } from "@/lib/api";
import { copy, locale, type PageProps } from "@/lib/locale";
import { price, words } from "@/lib/store";
import { Unavailable } from "@/components/catalogue";

export default async function Cart({ params }: PageProps) {
  const lang = await locale(params),
    w = words[lang];
  const cart = await basket(lang).catch((e) =>
    e instanceof ApiError && e.status === 401 ? null : undefined,
  );
  return (
    <section className="panel max-w-2xl">
      <h1>{w.cart}</h1>
      {cart === null ? (
        <>
          <p>{w.sign}</p>
          <Link href={"/" + lang + "/account"}>{copy[lang].login} →</Link>
        </>
      ) : !cart ? (
        <Unavailable lang={lang} href={"/" + lang + "/cart"} />
      ) : !cart.items.length ? (
        <p>{w.empty}</p>
      ) : (
        <>
          {cart.items.map((i) => (
            <div
              key={i.id}
              className="flex justify-between gap-5 border-b border-primary/20 pb-4"
            >
              <div>
                <CartEdit lang={lang} id={i.id} quantity={i.quantity} />{" "}
                {i.quantity} × {i.name} {i.pack}
              </div>
              <span>{price(i.line_total_cents, cart.currency, lang)}</span>
            </div>
          ))}
          <Link href={"/" + lang + "/checkout"}>
            {lang === "de" ? "Zur Kasse" : "Checkout"} →
          </Link>
          <strong>
            {w.subtotal} ·{" "}
            {price(cart.totals.subtotal_cents, cart.currency, lang)}
          </strong>
        </>
      )}
      <Link href={"/" + lang + "/shop"}>← {w.back}</Link>
    </section>
  );
}
