"use client";
import { Add } from "./purchase";
import Link from "next/link";
import { useState, useTransition } from "react";
import { type Row, rows, record, Command, Fields } from "./forms";
import { Pay, Address } from "./customer";
import { invoke } from "@/app/commerce";
import type { Locale } from "@/lib/locale";
import { price } from "@/lib/store";
import { Button } from "./ui/button";

export function Place({
  lang,
  input,
  total,
  currency,
}: {
  lang: Locale;
  input: Row;
  total: number;
  currency: string;
}) {
  const [order, setOrder] = useState<Row>({}),
    [busy, start] = useTransition(),
    [error, setError] = useState("");
  const [key, setKey] = useState(""),
    de = lang === "de";
  if (order.id)
    return (
      <article>
        <h3>{String(order.number)}</h3>
        <p>{String(order.payment_status)}</p>
        {order.payment_status === "unpaid" && (
          <Pay lang={lang} id={Number(order.id)} onPaid={setOrder} />
        )}
        <Link href={"/" + lang + "/account"}>
          {de ? "Mein Konto" : "My account"} →
        </Link>
      </article>
    );
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const checkout_key = key || crypto.randomUUID();
        setKey(checkout_key);
        start(async () => {
          try {
            const res = await invoke(lang, "POST checkout", 0, {
              ...input,
              checkout_key,
              accept_terms: true,
              expected_total_cents: total,
            });
            if (res.ok) setOrder(record(record(res.data).order));
            else setError(res.error);
          } catch {
            setError(
              de
                ? "Bitte Bestellungen prüfen."
                : "Check your orders before retrying.",
            );
          }
        });
      }}
    >
      <strong className="text-xl">
        {de ? "Gesamt" : "Total"} · {price(total, currency, lang)}
      </strong>
      <label className="flex items-center gap-3">
        <input type="checkbox" className="m-0 size-5 shrink-0" required />
        {de
          ? "Ich akzeptiere die AGB und Widerrufsbedingungen."
          : "I accept the terms and cancellation policy."}
      </label>
      <Button disabled={busy}>
        {busy ? "…" : de ? "Zahlungspflichtig bestellen" : "Place order"}
      </Button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function ClassBooking({
  lang,
  session,
  signed,
}: {
  lang: Locale;
  session: Row;
  signed: boolean;
}) {
  const [seats, set] = useState(1),
    de = lang === "de";
  const remaining = Number(session.remaining);
  return (
    <article>
      <h3>{String(session.name)}</h3>
      <p>{String(session.description ?? "")}</p>
      <p>
        {String(session.venue)} · {String(session.starts_at)} UTC
      </p>
      <p>
        {price(Number(session.price_cents), String(session.currency), lang)} ·{" "}
        {remaining} {de ? "freie Plätze" : "seats left"}
      </p>
      {!remaining ? null : !signed ? (
        <Link href={"/" + lang + "/account"}>
          {de ? "Anmelden" : "Sign in"} →
        </Link>
      ) : (
        <>
          <label>
            {de ? "Plätze" : "Seats"}
            <select value={seats} onChange={(e) => set(Number(e.target.value))}>
              {Array.from({ length: Math.min(remaining, 99) }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          <Place
            key={seats}
            input={{ session_id: session.id, seats }}
            total={seats * Number(session.price_cents)}
            currency={String(session.currency)}
            lang={lang}
          />
        </>
      )}
    </article>
  );
}
export function Trade({ lang, accounts }: { lang: Locale; accounts: Row[] }) {
  const de = lang === "de";
  return (
    <div className="work">
      {accounts.map((a) => (
        <article key={String(a.id)}>
          <h3>{String(a.company_name)}</h3>
          <p>{String(a.status)}</p>
          {a.status === "approved" && (
            <div className="my-5 grid gap-4">
              {rows(a.tiers).length === 0 ? (
                <p>
                  {de
                    ? "Noch keine Preise hinterlegt."
                    : "No wholesale prices assigned yet."}
                </p>
              ) : (
                rows(a.tiers).map((t) => (
                  <div
                    key={String(t.variant_id) + "-" + t.minimum_quantity}
                    className="rounded-2xl border border-primary/20 p-5"
                  >
                    <Link
                      className="font-semibold underline"
                      href={"/" + lang + "/shop/" + t.product_id}
                    >
                      {String(t.name)}
                    </Link>{" "}
                    · {String(t.sku)}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-xl">
                        {price(Number(t.cents), String(t.currency), lang)}{" "}
                        {de ? "netto / Stück" : "net per unit"}
                      </strong>
                      <span className="rounded-full bg-primary/10 px-4 py-2 text-sm">
                        {de ? "Mindestmenge" : "Minimum order"} ·{" "}
                        {Number(t.minimum_quantity)}
                      </span>
                    </div>
                    <Add
                      lang={lang}
                      id={Number(t.variant_id)}
                      min={Number(t.minimum_quantity)}
                      max={99}
                      company={Number(a.id)}
                    />
                  </div>
                ))
              )}
            </div>
          )}
          {a.status === "approved" && (
            <Link
              className="underline"
              href={"/" + lang + "/checkout?company=" + a.id}
            >
              {de
                ? "Großhandelspreise für den Warenkorb"
                : "Quote my basket at wholesale prices"}{" "}
              →
            </Link>
          )}
        </article>
      ))}
      <article>
        <h3>{de ? "Antrag stellen" : "Apply for a wholesale account"}</h3>
        <Command
          lang={lang}
          operation="POST business/applications"
          refresh
          label={de ? "Antrag senden" : "Submit application"}
        >
          <Fields lang={lang} names="company_name vat_number?" />
        </Command>
      </article>
    </div>
  );
}
export function Checkout({
  lang,
  company,
  addresses,
}: {
  lang: Locale;
  company: number;
  addresses: Row[];
}) {
  const de = lang === "de",
    [address, setAddress] = useState(Number(addresses[0]?.id) || 0);
  const [source, choose] = useState("transaction"),
    [code, setCode] = useState("");
  const [quote, save] = useState<Row>(),
    [error, show] = useState(""),
    [pending, start] = useTransition();
  const input: Row = {
    payment_source: source,
    ...(address ? { shipping_address_id: address } : {}),
    ...(company ? { business_account_id: company } : {}),
    ...(source === "gift_voucher" ? { voucher_code: code } : {}),
  };
  const reset = () => {
    save(undefined);
    show("");
  };
  function review() {
    reset();
    start(async () => {
      const r = await invoke(
        lang,
        company ? "POST business/quote" : "GET shipping/quote",
        0,
        company ? input : { address_id: address || undefined },
      );
      if (!r.ok) {
        show(r.error);
        return;
      }
      const details = company ? record(r.data) : record(record(r.data).quote);
      const options = rows(details.options);
      if (
        (company || details.requires_shipping) &&
        (!address || !options.length)
      ) {
        show(
          de ? "Bitte Lieferadresse prüfen." : "Check your delivery address.",
        );
        return;
      }
      save(details);
    });
  }
  return (
    <section className="work max-w-2xl">
      <article>
        <label>
          {de ? "Lieferadresse" : "Delivery address"}
          <select
            value={address}
            onChange={(e) => {
              reset();
              setAddress(Number(e.target.value));
            }}
          >
            <option value={0}>—</option>
            {addresses.map((a) => (
              <option key={Number(a.id)} value={Number(a.id)}>
                {String(a.street)}, {String(a.city)}
              </option>
            ))}
          </select>
        </label>
        <details>
          <summary>{de ? "Neue Adresse" : "New address"}</summary>
          <Address
            lang={lang}
            done={(r) => {
              reset();
              setAddress(Number(record(r.address).id));
            }}
          />
        </details>
        {!company ? (
          <label>
            {de ? "Zahlungsart" : "Payment source"}
            <select
              value={source}
              onChange={(e) => {
                reset();
                choose(e.target.value);
              }}
            >
              <option value="transaction">
                {de ? "Online bezahlen" : "Online payment"}
              </option>
              <option value="membership_credit">
                {de ? "Mitgliedsguthaben" : "Membership credit"}
              </option>
              <option value="gift_voucher">
                {de ? "Gutschein" : "Voucher"}
              </option>
            </select>
          </label>
        ) : (
          <p>
            {de ? "Geschäftskonto" : "Business account"} #{company} ·{" "}
            <Link className="underline" href={"/" + lang + "/trade"}>
              {de ? "Weitere Artikel" : "Add more items"}
            </Link>
          </p>
        )}
        {source === "gift_voucher" && (
          <label>
            {de ? "Gutscheincode" : "Voucher code"}
            <input
              value={code}
              onChange={(e) => {
                reset();
                setCode(e.target.value);
              }}
            />
          </label>
        )}
        <Button disabled={pending} onClick={review}>
          {de ? "Angebot prüfen" : "Review quote"}
        </Button>
        {error && <p role="alert">{error}</p>}
      </article>
      {quote && <Review lang={lang} quote={quote} input={input} />}
    </section>
  );
}
function Review({
  lang,
  quote,
  input,
}: {
  lang: Locale;
  quote: Row;
  input: Row;
}) {
  const currency = String(quote.currency),
    opts = rows(quote.options),
    de = lang === "de";
  const [idx, set] = useState(0),
    [pricing, save] = useState<Row>(),
    [error, show] = useState("");
  const chosen = opts[idx],
    values = {
      ...input,
      ...(chosen ? { shipping_method_id: chosen.method_id } : {}),
    };
  const total = Number(quote.goods_cents) + Number(chosen?.price_cents ?? 0);
  return (
    <article>
      {rows(quote.items).map((i) => (
        <p key={String(i.sku)}>
          {String(i.name)} · {String(i.quantity)} ×{" "}
          {price(Number(i.price_cents), currency, lang)}
        </p>
      ))}
      {opts.length > 0 && (
        <label>
          {de ? "Versand" : "Shipping"}
          <select
            value={idx}
            onChange={(e) => {
              set(Number(e.target.value));
              save(undefined);
              show("");
            }}
          >
            {opts.map((o, i) => (
              <option key={i} value={i}>
                {String(o.name)} ·{" "}
                {price(Number(o.price_cents), currency, lang)}
              </option>
            ))}
          </select>
        </label>
      )}
      {input.business_account_id ? (
        <Place
          lang={lang}
          key={idx}
          currency={currency}
          total={total}
          input={values}
        />
      ) : (
        <>
          <Command
            lang={lang}
            operation="POST checkout/preview"
            body={values}
            label={de ? "Betrag berechnen" : "Calculate total"}
            done={(r) => {
              const preview = record(r.preview);
              const plan =
                input.payment_source === "membership_credit"
                  ? record(preview.membership)
                  : input.payment_source === "gift_voucher"
                    ? record(preview.voucher)
                    : { pricing: preview.standalone };
              const p = record(plan.pricing);
              if (
                !preview.can_checkout ||
                !p.total_cents ||
                plan.available === false
              ) {
                show(
                  String(
                    plan.reason ?? (de ? "Warenkorb prüfen" : "Check basket"),
                  ),
                );
                save(undefined);
                return;
              }
              save(p);
              show("");
            }}
          />
          {error && <p role="alert">{error}</p>}
          {pricing && (
            <>
              <p>
                {de ? "Offener Betrag" : "Amount due"} ·{" "}
                {price(Number(pricing.pay_cents), currency, lang)}
              </p>
              <Place
                lang={lang}
                currency={currency}
                total={Number(pricing.total_cents)}
                input={{ ...values, expected_pay_cents: pricing.pay_cents }}
              />
            </>
          )}
        </>
      )}
    </article>
  );
}
