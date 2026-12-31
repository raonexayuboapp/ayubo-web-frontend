"use client";

import { AccountList } from "../account-list";

import { useMobileApi } from "@/providers/api-profile";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { ProfileNav, ProfileEditor, Security } from "../profile";

import { record, rows, type Row } from "../forms";

import type { Locale } from "@/i18n/locale";

import {
  invoke,
  walletVouchers,
  loyaltyHistory,
  membershipProfile,
} from "@/app/commerce";

import { MembershipProfile } from "./membership";
import { LoyaltyPoints } from "./loyalty";
import { VoucherWallet } from "./vouchers";
import { MyOrders } from "./orders";
import { Inbox } from "./inbox";
import { openInbox } from "@/utils/inbox-events";

import { ShippingAddresses } from "./address";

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
  initialTab?: "vouchers" | "loyalty" | "notifications";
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
  const [inboxVisit, setInboxVisit] = useState(0);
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
    if (key !== tab) {
      choose("");
      set({});
    }
    show("");
    const result = await (
      key === "vouchers"
        ? walletVouchers(lang)
        : key === "loyalty"
          ? loyaltyHistory(lang)
          : key === "memberships"
            ? membershipProfile(lang)
            : invoke(lang, "GET " + key, 0, params)
    ).catch(() => ({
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
  const showInbox = useEffectEvent(() => {
    setInboxVisit((visit) => visit + 1);
    void load("notifications");
  });
  useEffect(() => {
    const open = () => showInbox();
    window.addEventListener(openInbox, open);
    return () => window.removeEventListener(openInbox, open);
  }, []);
  return (
    <section className="grid min-w-0 items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <ProfileNav
        lang={lang}
        user={{ ...viewer, ...profile }}
        tab={tab}
        mobile={mobile}
        select={(key) => {
          if (key === "notifications") setInboxVisit((visit) => visit + 1);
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
        ) : tab === "addresses" ? (
          <ShippingAddresses
            lang={lang}
            addresses={rows(data.addresses)}
            reload={() => load("addresses")}
          />
        ) : tab === "memberships" ? (
          <MembershipProfile lang={lang} data={data} />
        ) : tab === "loyalty" ? (
          <LoyaltyPoints lang={lang} data={data} />
        ) : tab === "vouchers" ? (
          <VoucherWallet
            lang={lang}
            vouchers={rows(data.vouchers)}
            reload={() => void load("vouchers")}
          />
        ) : tab === "notifications" ? (
          <Inbox
            key={inboxVisit}
            lang={lang}
            data={data}
            loading={loading}
            load={(params = {}) => load("notifications", params)}
          />
        ) : tab === "security" || tab === "delete" ? (
          <Security key={tab} lang={lang} remove={tab === "delete"} />
        ) : (
          tab && (
            <>
              {tab !== "favourites" && tab !== "orders" && (
                <h2 className="font-serif text-3xl">
                  {
                    (
                      {
                        favourites: de ? "Favoriten" : "Favourites",
                        loyalty: de ? "Treuepunkte" : "Loyalty points",
                        memberships: de ? "Mitgliedschaft" : "Membership",
                      } as Record<string, string>
                    )[tab]
                  }
                </h2>
              )}
              {tab === "orders" ? (
                <MyOrders
                  key={String(record(data.meta).page ?? 1)}
                  lang={lang}
                  orders={rows(data.orders)}
                  reload={() => void load(tab)}
                />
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
            </>
          )
        )}
      </div>
    </section>
  );
}
