"use client";
import { useMobileApi } from "./api-profile";
import { useRef, useState } from "react";
import { PasswordField } from "./password-field";
import Link from "next/link";
import { Command, Fields, Display, record, rows, type Row } from "./forms";
import type { Locale } from "@/lib/locale";
import { price } from "@/lib/store";
import { invoke } from "@/app/commerce";

export function CartEdit({
  lang,
  id,
  quantity,
}: {
  lang: Locale;
  id: number;
  quantity: number;
}) {
  const de = lang === "de";
  return (
    <details>
      <summary>{de ? "Bearbeiten" : "Edit"}</summary>
      <Command
        lang={lang}
        id={id}
        operation="PATCH cart/items/{id}"
        label={de ? "Speichern" : "Save"}
        refresh
      >
        <Fields names="quantity" defaults={{ quantity }} lang={lang} />
      </Command>
      <Command
        lang={lang}
        id={id}
        operation="DELETE cart/items/{id}"
        label={de ? "Entfernen" : "Remove"}
        confirm
        refresh
      />
    </details>
  );
}
export function Pay({
  id,
  lang,
  onPaid,
}: {
  id: number;
  lang: Locale;
  onPaid: (order: Row) => void;
}) {
  const [result, set] = useState<Row>({}),
    de = lang === "de",
    action = record(result.action);
  const url = String(action.approval_url ?? "");
  async function update(response: Row) {
    set(response);
    const latest = await invoke(lang, "GET orders/{id}", id);
    if (latest.ok) {
      const order = record(record(latest.data).order);
      if (order.payment_status === "paid") onPaid(order);
    }
  }
  return (
    <div className="space-y-3">
      <Command
        lang={lang}
        operation="POST orders/{id}/pay"
        id={id}
        label={de ? "Bezahlen" : "Pay order"}
        done={update}
      />
      {/^https:\/\/(www\.)?(sandbox\.)?paypal\.com\//i.test(url) && (
        <>
          <a
            className="underline"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            PayPal ↗
          </a>
          <Command
            lang={lang}
            id={Number(record(result.payment).id)}
            operation="POST payments/{id}/paypal/capture"
            label={
              de
                ? "Nach Freigabe Zahlung bestätigen"
                : "Confirm after PayPal approval"
            }
            done={update}
            refresh
          />
        </>
      )}
      {result.payment !== undefined && <Display value={result.payment} />}
      {result.result !== undefined && <Display value={result.result} />}
    </div>
  );
}
export function Address({
  lang,
  done,
  id,
  defaults,
}: {
  lang: Locale;
  done?: (v: Row) => void;
  id?: number;
  defaults?: Row;
}) {
  const de = lang === "de";
  return (
    <Command
      lang={lang}
      id={id}
      done={done}
      refresh
      operation={id ? "PATCH addresses/{id}" : "POST addresses"}
      label={de ? "Adresse speichern" : "Save address"}
    >
      <Fields
        lang={lang}
        defaults={defaults}
        names="recipient street postal_code city country_code"
      />
    </Command>
  );
}
export function Customer({ lang }: { lang: Locale }) {
  const de = lang === "de";
  const [data, set] = useState<Row>({}),
    [tab, choose] = useState(""),
    [error, show] = useState("");
  const mobile = useMobileApi();
  const tabs = [
    ["orders", "Orders", "Bestellungen"],
    ...(mobile ? [] : [["course-bookings", "Bookings", "Buchungen"]]),
    ["addresses", "Addresses", "Adressen"],
    ["memberships", "Membership", "Mitgliedschaft"],
    ["vouchers", "Vouchers", "Gutscheine"],
    ["loyalty", "Points", "Punkte"],
    ["notifications", "Inbox", "Postfach"],
    ["favourites", "Favourites", "Favoriten"],
    ["profile", "Profile", "Profil"],
  ];
  const sequence = useRef(0);
  async function load(key: string) {
    const current = ++sequence.current;
    if (key !== tab) {
      choose("");
      set({});
    }
    show("");
    const result = await invoke(lang, "GET " + key);
    if (current !== sequence.current) return;
    if (!result.ok) {
      show(result.error);
      return;
    }
    choose(key);
    set(record(result.data));
  }
  const [details, setDetails] = useState<Row>({});
  return (
    <section className="work">
      <nav className="flex flex-wrap gap-2">
        {tabs.map(([k, en, g]) => (
          <button
            key={k}
            className="pill"
            aria-pressed={tab === k}
            onClick={() => {
              setDetails({});
              void load(k);
            }}
          >
            {de ? g : en}
          </button>
        ))}
        <Link className="pill" href={"/" + lang + "/trade"}>
          {de ? "Großhandel" : "Wholesale"}
        </Link>
      </nav>
      {error && <p role="alert">{error}</p>}
      {tab === "orders" ? (
        <>
          <Display value={details} />
          {!rows(data.orders).length && (
            <p>{de ? "Keine Bestellungen" : "No orders yet"}</p>
          )}
          {rows(data.orders).map((o) => (
            <article key={String(o.id)}>
              <h3>
                {String(o.number)} ·{" "}
                {price(Number(o.total_cents), String(o.currency), lang)}
              </h3>
              <p>
                {String(o.payment_status)} · {String(o.status)}
              </p>
              <Command
                lang={lang}
                operation="GET orders/{id}"
                id={Number(o.id)}
                label="Details"
                done={setDetails}
              />
              {o.payment_status === "unpaid" && o.status !== "cancelled" && (
                <>
                  <Pay lang={lang} id={Number(o.id)} onPaid={() => load(tab)} />
                  <Command
                    confirm
                    lang={lang}
                    operation="POST orders/{id}/cancel"
                    id={Number(o.id)}
                    label={de ? "Stornieren" : "Cancel order"}
                    done={() => load(tab)}
                  />
                </>
              )}
              {o.payment_status === "paid" && (
                <a
                  className="underline"
                  href={"/receipt/" + o.id + "?lang=" + lang}
                >
                  {de ? "Beleg" : "Receipt"} ↓
                </a>
              )}
            </article>
          ))}
        </>
      ) : tab === "addresses" ? (
        <>
          {rows(data.addresses).map((a) => (
            <details key={String(a.id)}>
              <summary>
                {String(a.recipient)} · {String(a.street)}
              </summary>
              <Address
                lang={lang}
                id={Number(a.id)}
                defaults={a}
                done={() => load(tab)}
              />
              <Command
                lang={lang}
                id={Number(a.id)}
                operation="DELETE addresses/{id}"
                label={de ? "Löschen" : "Delete"}
                confirm
                done={() => load(tab)}
              />
            </details>
          ))}
          <Address lang={lang} done={() => load(tab)} />
        </>
      ) : (
        <Display value={data} />
      )}
      {tab === "notifications" && (
        <Command
          lang={lang}
          operation="POST notifications/read-all"
          label={de ? "Alle gelesen" : "Mark all read"}
          done={() => load(tab)}
        />
      )}
      {tab === "vouchers" && (
        <Command
          lang={lang}
          operation="POST vouchers/claim"
          label={de ? "Einlösen" : "Claim voucher"}
          done={() => load(tab)}
        >
          <Fields lang={lang} names="code" />
        </Command>
      )}
      {tab === "profile" && (
        <>
          <Command
            lang={lang}
            operation="PATCH profile"
            label={de ? "Speichern" : "Save"}
            done={() => load(tab)}
          >
            <Fields
              lang={lang}
              names="first_name last_name mobile_number"
              defaults={record(data.user)}
            />
          </Command>
          <Command
            lang={lang}
            operation="POST auth/change-password"
            label={de ? "Passwort ändern" : "Change password"}
          >
            <PasswordField lang={lang} name="current_password" current />
            <PasswordField lang={lang} name="new_password" />
            <p className="text-sm text-primary">
              {de
                ? "Mindestens 8 Zeichen mit Buchstaben und Zahl. Andere Sitzungen werden beendet."
                : "Use at least 8 characters with a letter and a number. Other sessions will be signed out."}
            </p>
            <PasswordField lang={lang} name="new_password_confirmation" />
          </Command>
        </>
      )}
    </section>
  );
}
