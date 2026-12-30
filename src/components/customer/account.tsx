"use client";

import { AccountList, Summary } from "../account-list";

import { useMobileApi } from "@/providers/api-profile";

import { useRef, useState } from "react";

import { ProfileNav, ProfileEditor, Security } from "../profile";

import { Command, Fields, record, rows, type Row } from "../forms";

import type { Locale } from "@/i18n/locale";

import { price } from "@/utils/store";

import { invoke } from "@/app/commerce";

import { Pay } from "./payment";

import { Address } from "./address";

export function Customer({
  lang,
  viewer,
  initial,
  initialTab,
  activity,
}: {
  lang: Locale;
  viewer: Row;
  initial: unknown;
  initialTab?: "vouchers" | "loyalty";
  activity?: Awaited<ReturnType<typeof invoke>> | null;
}) {
  const de = lang === "de",
    mobile = useMobileApi();
  const [profile, update] = useState(record(record(initial).user));
  const [data, set] = useState<Row>(activity?.ok ? record(activity.data) : {}),
    [tab, choose] = useState<string>(
      initialTab ? (activity?.ok ? initialTab : "") : "profile",
    ),
    [error, show] = useState(activity && !activity.ok ? activity.error : ""),
    [loading, wait] = useState(false);
  const sequence = useRef(0);
  async function load(key: string, params: Row = {}) {
    const current = ++sequence.current;
    show("");
    wait(false);
    if (
      key === "security" ||
      key === "delete" ||
      (key === "profile" && profile.email)
    ) {
      choose(key);
      return;
    }
    wait(true);
    if (key === "orders") setDetails({});
    if (key !== tab) {
      choose("");
      set({});
    }
    show("");
    const result = await invoke(lang, "GET " + key, 0, params).catch(() => ({
      ok: false as const,
      error: de ? "Dienst nicht verfügbar" : "Service unavailable",
    }));
    if (current !== sequence.current) return;
    wait(false);
    if (!result.ok) {
      show(result.error);
      return;
    }
    choose(key);
    if (key === "profile") update(record(record(result.data).user));
    set(record(result.data));
  }
  const [details, setDetails] = useState<Row>({});
  return (
    <section className="grid min-w-0 items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <ProfileNav
        lang={lang}
        user={{ ...viewer, ...profile }}
        tab={tab}
        mobile={mobile}
        select={(key) => {
          setDetails({});
          void load(key);
          if (window.innerWidth < 1024)
            document
              .getElementById("profile-panel")
              ?.scrollIntoView({ block: "start" });
        }}
      />
      <div
        id="profile-panel"
        className="work min-w-0 scroll-mt-6"
        aria-busy={loading}
      >
        {error && <p role="alert">{error}</p>}
        {loading && <p role="status">{de ? "Wird geladen…" : "Loading…"}</p>}
        {tab === "profile" ? (
          profile.email ? (
            <ProfileEditor lang={lang} user={profile} update={update} />
          ) : (
            <article>
              <p>
                {de
                  ? "Profil konnte nicht geladen werden."
                  : "Could not load profile."}
              </p>
              <button className="pill" onClick={() => load("profile")}>
                {de ? "Erneut versuchen" : "Try again"}
              </button>
            </article>
          )
        ) : tab === "security" || tab === "delete" ? (
          <Security key={tab} lang={lang} remove={tab === "delete"} />
        ) : (
          tab && (
            <>
              <h2 className="font-serif text-3xl">
                {
                  (
                    {
                      orders: de ? "Bestellungen" : "Orders",
                      addresses: de ? "Adressen" : "Addresses",
                      favourites: de ? "Favoriten" : "Favourites",
                      loyalty: de ? "Treuepunkte" : "Loyalty points",
                      notifications: de ? "Postfach" : "Inbox",
                      vouchers: de ? "Gutscheine" : "Vouchers",
                      memberships: de ? "Mitgliedschaft" : "Membership",
                    } as Record<string, string>
                  )[tab]
                }
              </h2>
              {tab === "notifications" && (
                <div className="flex flex-wrap gap-2">
                  <button className="pill" onClick={() => load(tab)}>
                    {de ? "Alle" : "All messages"}
                  </button>
                  <button
                    className="pill"
                    onClick={() => load(tab, { unread: 1 })}
                  >
                    {de ? "Ungelesen" : "Unread"} · {Number(data.unread ?? 0)}
                  </button>
                </div>
              )}
              {tab === "orders" ? (
                <>
                  {Object.keys(details).length > 0 && (
                    <article>
                      <button className="pill" onClick={() => setDetails({})}>
                        {de ? "Schließen" : "Close"}
                      </button>
                      <Summary lang={lang} value={details.order ?? details} />
                    </article>
                  )}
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
                        done={(value) => {
                          setDetails(value);
                          document
                            .getElementById("profile-panel")
                            ?.scrollIntoView({ block: "start" });
                        }}
                      />
                      {o.payment_status === "unpaid" &&
                        o.status !== "cancelled" && (
                          <>
                            <Pay
                              lang={lang}
                              id={Number(o.id)}
                              onPaid={() => load(tab)}
                            />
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
                    <details
                      className="rounded-2xl bg-white p-5 border border-primary/10"
                      key={String(a.id)}
                    >
                      <summary>
                        {String(a.recipient)} · {String(a.street)},{" "}
                        {String(a.city)}{" "}
                        {a.is_default
                          ? de
                            ? " · Standard"
                            : " · Default"
                          : ""}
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
                  <article>
                    <h3>{de ? "Neue Adresse" : "New address"}</h3>
                    <Address lang={lang} done={() => load(tab)} />
                  </article>
                </>
              ) : (
                <AccountList
                  key={tab + String(record(data.meta).page ?? data.next ?? "")}
                  tab={tab}
                  data={data}
                  lang={lang}
                  reload={() => void load(tab)}
                />
              )}
              {Number(record(data.meta).total_pages) > 1 && (
                <div className="flex items-center gap-3">
                  {[-1, 1].map((d) => (
                    <button
                      key={d}
                      className="pill"
                      disabled={
                        d < 0
                          ? Number(record(data.meta).page) <= 1
                          : Number(record(data.meta).page) >=
                            Number(record(data.meta).total_pages)
                      }
                      onClick={() =>
                        load(tab, { page: Number(record(data.meta).page) + d })
                      }
                    >
                      {d < 0
                        ? de
                          ? "Zurück"
                          : "Previous"
                        : de
                          ? "Weiter"
                          : "Next"}
                    </button>
                  ))}
                </div>
              )}
              {tab === "notifications" && !!data.next && (
                <button
                  className="pill"
                  onClick={() => load(tab, { before: data.next })}
                >
                  {de ? "Ältere Nachrichten" : "Older messages"}
                </button>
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
            </>
          )
        )}
      </div>
    </section>
  );
}
