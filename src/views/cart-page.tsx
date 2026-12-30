import { guestLines, guestProduct } from "@/services/guest-cart";
import { editGuest, retryGuest } from "@/app/cart-action";
import type { Locale } from "@/i18n/locale";
import { Photo } from "@/components/photo";
import { CartEdit } from "@/components/customer";
import Link from "next/link";
import { getCart } from "@/services/catalogue";
import { ApiError } from "@/services/api";
import { copy, locale, type PageProps } from "@/i18n/locale";
import { price, words } from "@/utils/store";
import { Unavailable } from "@/components/catalogue";

export function AccountGate({ lang }: { lang: Locale }) {
  const de = lang === "de";
  return (
    <div className="grid gap-4 rounded-2xl bg-primary/5 p-5">
      <h2 className="font-serif text-2xl">
        {de ? "Weiter zur Kasse" : "Continue to checkout"}
      </h2>
      <p className="text-sm leading-relaxed">
        {de
          ? "Melde dich an oder erstelle ein Konto. Wir übernehmen deine Artikel in deinen Warenkorb."
          : "Sign in or create an account to add these items to your account cart and review them before payment."}
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          className="rounded-full bg-forest px-6 py-3 font-semibold text-white"
          href={`/${lang}/account`}
        >
          {copy[lang].login}
        </Link>
        <Link
          className="rounded-full border border-primary/40 px-6 py-3 font-semibold"
          href={`/${lang}/register`}
        >
          {de ? "Konto erstellen" : "Create account"}
        </Link>
      </div>
    </div>
  );
}

export default async function Cart({ params }: PageProps) {
  const lang = await locale(params),
    w = words[lang];
  const cart = await getCart(lang).catch((e) =>
    e instanceof ApiError && e.status === 401 ? null : undefined,
  );
  const lines = await guestLines();
  const de = lang === "de";
  const items = await Promise.all(
    lines.map(async (line) => ({
      line,
      info: await guestProduct(lang, line).catch(() => null),
    })),
  );
  const currency = items[0]?.info?.currency;
  const subtotal = items.reduce(
    (sum, { line, info }) => sum + (info?.price ?? 0) * line.quantity,
    0,
  );
  return (
    <section className="panel max-w-3xl">
      <h1>{w.cart}</h1>
      {lines.length > 0 && (
        <>
          {cart && (
            <p role="alert">
              {de
                ? "Einige Artikel konnten nicht sicher übertragen werden. Prüfe deinen Warenkorb vor einem weiteren Versuch."
                : "Some items could not be confirmed. Check your account cart below before retrying."}
            </p>
          )}
          {items.map(({ line, info }) => (
            <div
              className="flex gap-4 border-b border-primary/15 pb-5"
              key={line.variant}
            >
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl sm:size-24">
                <Photo src={info?.image} alt={info?.name ?? ""} />
              </div>
              <div className="min-w-0 grow">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong>
                    {info?.name ??
                      (de ? "Nicht verfügbar" : "Unavailable") +
                        " #" +
                        line.variant}
                  </strong>
                  {info && (
                    <span>
                      {price(info.price * line.quantity, info.currency, lang)}
                    </span>
                  )}
                </div>
                <form
                  action={editGuest.bind(null, lang, line.variant)}
                  className="mt-3 flex flex-wrap items-center gap-3 text-sm"
                >
                  <input
                    aria-label={w.quantity}
                    className="mt-0 w-20 px-2 py-2"
                    name="quantity"
                    type="number"
                    min={1}
                    max={info?.max ?? 99}
                    defaultValue={line.quantity}
                    required
                  />
                  <button className="font-semibold text-primary">
                    {de ? "Speichern" : "Update"}
                  </button>
                  <button
                    name="action"
                    value="remove"
                    formNoValidate
                    className="underline"
                  >
                    {de ? "Entfernen" : "Remove"}
                  </button>
                </form>
              </div>
            </div>
          ))}
          {cart && (
            <form action={retryGuest.bind(null, lang)}>
              <button className="pill">{copy[lang].retry}</button>
            </form>
          )}
        </>
      )}
      {cart === null ? (
        lines.length ? (
          <>
            {currency && items.every((i) => i.info?.currency === currency) && (
              <strong>
                {w.subtotal} · {price(subtotal, currency, lang)}
              </strong>
            )}
            <AccountGate lang={lang} />
          </>
        ) : (
          <p>{w.empty}</p>
        )
      ) : !cart ? (
        <Unavailable lang={lang} href={"/" + lang + "/cart"} />
      ) : !cart.items.length ? (
        <p>{w.empty}</p>
      ) : (
        <>
          {cart.items.map((i) => (
            <div
              key={i.id}
              className="grid grid-cols-[auto_1fr] gap-4 border-b border-primary/15 pb-5 sm:grid-cols-[auto_1fr_auto]"
            >
              <div className="relative size-16 rounded-xl overflow-hidden sm:size-24">
                <Photo src={i.image_url} alt={i.name} />
              </div>
              <div className="min-w-0">
                <strong>
                  {i.quantity} × {i.name} {i.pack}
                </strong>
                <CartEdit lang={lang} id={i.id} quantity={i.quantity} />
              </div>
              <span className="col-start-2 font-semibold sm:col-start-3">
                {price(i.line_total_cents, cart.currency, lang)}
              </span>
            </div>
          ))}
          {!lines.length && (
            <Link
              className="order-last rounded-full bg-forest px-6 py-4 text-center text-white"
              href={"/" + lang + "/checkout"}
            >
              {lang === "de" ? "Zur Kasse" : "Checkout"} →
            </Link>
          )}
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
