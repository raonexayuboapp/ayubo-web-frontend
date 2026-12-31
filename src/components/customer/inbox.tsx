"use client";

import { useEffect, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Mail,
  MailOpen,
} from "lucide-react";
import { invoke } from "@/app/commerce";
import type { Locale } from "@/i18n/locale";
import { Summary } from "../account-list";
import { record, rows, type Row } from "../forms";
import { Button } from "../ui/button";

import { inboxChanged } from "@/utils/inbox-events";

function localizedText(value: unknown, lang: Locale): string {
  if (typeof value === "string") return value;
  const translations = record(value);
  const selected = translations[lang];
  if (typeof selected === "string" && selected.trim()) return selected;
  return typeof translations.fallback === "string" ? translations.fallback : "";
}

const germanStatus: Record<string, string> = {
  received: "Eingegangen",
  processing: "In Bearbeitung",
  shipped: "Versandt",
  delivered: "Zugestellt",
  cancelled: "Storniert",
  on_hold: "In Prüfung",
  unpaid: "Unbezahlt",
  paid: "Bezahlt",
  refunded: "Erstattet",
  partially_refunded: "Teilweise erstattet",
  pending: "Ausstehend",
  active: "Aktiv",
  expired: "Abgelaufen",
  failed: "Fehlgeschlagen",
};

function localizeDetails(value: unknown, lang: Locale): unknown {
  if (Array.isArray(value))
    return value.map((item) => localizeDetails(item, lang));
  if (!value || typeof value !== "object") return value;
  const row = record(value);
  if ("en" in row || "de" in row) return localizedText(row, lang);

  // Order snapshots have a historical name alongside a map of translated names.
  // Use the localized name once, including the historical name as a fallback.
  const result: Row = {};
  for (const [key, item] of Object.entries(row)) {
    if (key === "names" && ("name" in row || typeof item === "object")) {
      const name = localizedText(item, lang);
      if (name) result.name = name;
      continue;
    }
    if (key === "name" && localizedText(row.names, lang)) {
      result.name = localizedText(row.names, lang);
      continue;
    }
    result[key] =
      lang === "de" &&
      (key === "status" || key === "payment_status" || key === "state") &&
      typeof item === "string"
        ? (germanStatus[item] ?? item)
        : localizeDetails(item, lang);
  }
  return result;
}

function messageDate(value: unknown, lang: Locale) {
  if (!value) return "";
  const raw = String(value);
  const parsed = new Date(
    raw.includes(" ") ? raw.replace(" ", "T") + "Z" : raw,
  );
  return Number.isNaN(parsed.getTime())
    ? raw
    : new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(parsed);
}

export function Inbox({
  lang,
  data,
  load,
  loading,
}: {
  lang: Locale;
  data: Row;
  load: (params?: Row) => Promise<void>;
  loading: boolean;
}) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const messages = rows(data.items);
  const unread = Number(
    data.unread ?? messages.filter((message) => !message.read_at).length,
  );
  const through = Math.max(
    0,
    ...messages.map((message) => Number(message.id) || 0),
  );
  const [filter, setFilter] = useState(false),
    [detail, select] = useState<Row | null>(null),
    [error, fail] = useState(""),
    [busy, start] = useTransition();

  // Acknowledge the visible inbox snapshot without changing any message's read status.
  useEffect(() => {
    if (!through) return;
    void invoke(lang, "POST notifications/acknowledge", 0, {
      through_id: through,
    })
      .then((result) => {
        if (result.ok) window.dispatchEvent(new Event(inboxChanged));
      })
      .catch(() => {});
  }, [lang, through]);

  function changeFilter(value: boolean) {
    setFilter(value);
    select(null);
    fail("");
    void load(value ? { unread: 1 } : {});
  }

  function mark(id?: number) {
    fail("");
    start(async () => {
      try {
        const result = await invoke(
          lang,
          id ? "POST notifications/{id}/read" : "POST notifications/read-all",
          id ?? 0,
        );
        if (!result.ok) {
          fail(result.error);
          return;
        }
        window.dispatchEvent(new Event(inboxChanged));
        await load(filter ? { unread: 1 } : {});
      } catch {
        fail(
          t(
            "Could not update messages.",
            "Nachrichten konnten nicht aktualisiert werden.",
          ),
        );
      }
    });
  }
  function open(message: Row) {
    fail("");
    start(async () => {
      try {
        const id = Number(message.id);
        const result = await invoke(lang, "GET notifications/{id}", id);
        if (!result.ok) {
          fail(result.error);
          return;
        }
        let full = {
          ...message,
          ...record(result.data),
          ...record(record(result.data).detail),
        };
        if (!full.read_at) {
          const read = await invoke(lang, "POST notifications/{id}/read", id);
          if (read.ok) {
            full = { ...full, read_at: new Date().toISOString() };
            window.dispatchEvent(new Event(inboxChanged));
            await load(filter ? { unread: 1 } : {});
          } else fail(read.error);
        }
        select(full);
      } catch {
        fail(
          t(
            "Could not open message.",
            "Nachricht konnte nicht geöffnet werden.",
          ),
        );
      }
    });
  }

  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <Bell size={22} aria-hidden />
          </span>
          <div>
            <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
              {t("Inbox", "Postfach")}
            </h2>
            <p className="mt-1 text-sm text-forest/70">
              {unread} {t("unread", "ungelesen")}
            </p>
          </div>
        </div>
        {!detail && unread > 0 && (
          <button
            type="button"
            disabled={busy || loading}
            className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-primary hover:underline"
            onClick={() => mark()}
          >
            <Check size={16} aria-hidden />
            {t("Mark all read", "Alle als gelesen markieren")}
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {detail ? (
        <div className="grid gap-4">
          <button
            type="button"
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary"
            onClick={() => {
              select(null);
              fail("");
            }}
          >
            <ArrowLeft size={16} aria-hidden />
            {t("Back to inbox", "Zurück zum Postfach")}
          </button>
          <div className="grid gap-2 border-b border-primary/15 pb-4">
            <p className="text-xs text-forest/60">
              {messageDate(detail.created_at, lang)}
            </p>
            <h3 className="[overflow-wrap:anywhere]">
              {localizedText(detail.title, lang)}
            </h3>
          </div>
          <p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">
            {localizedText(detail.message, lang)}
          </p>
          {!!Object.keys(record(detail.details)).length && (
            <div className="rounded-xl bg-primary/5 p-4">
              <Summary
                lang={lang}
                value={localizeDetails(detail.details, lang)}
              />
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="pill"
              aria-pressed={!filter}
              disabled={busy || loading}
              onClick={() => changeFilter(false)}
            >
              {t("All messages", "Alle Nachrichten")}
            </button>
            <button
              type="button"
              className="pill"
              aria-pressed={filter}
              disabled={busy || loading}
              onClick={() => changeFilter(true)}
            >
              {t("Unread", "Ungelesen")} · {unread}
            </button>
          </div>
          {messages.length ? (
            <div className="grid gap-3">
              {messages.map((message) => {
                const isRead = !!message.read_at;
                const Icon = isRead ? MailOpen : Mail;
                return (
                  <div
                    key={String(message.id)}
                    className={
                      "grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border p-4 " +
                      (isRead
                        ? "border-primary/15"
                        : "border-primary/35 bg-primary/5")
                    }
                  >
                    <span
                      className={
                        "grid size-10 place-items-center rounded-full " +
                        (isRead
                          ? "bg-primary/5 text-forest/60"
                          : "bg-primary/15 text-primary")
                      }
                    >
                      <Icon size={19} aria-hidden />
                    </span>
                    <div className="grid min-w-0 gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={
                            "inline-flex items-center gap-1.5 text-xs font-semibold " +
                            (isRead ? "text-forest/60" : "text-primary")
                          }
                        >
                          {!isRead && (
                            <span
                              className="size-2 rounded-full bg-primary"
                              aria-hidden
                            />
                          )}
                          {isRead
                            ? t("Read", "Gelesen")
                            : t("Unread", "Ungelesen")}
                        </span>
                        <span className="text-xs text-forest/60">
                          {messageDate(message.created_at, lang)}
                        </span>
                      </div>
                      <h4
                        className={
                          "leading-snug [overflow-wrap:anywhere] " +
                          (isRead ? "font-medium" : "font-bold")
                        }
                      >
                        {localizedText(message.title, lang)}
                      </h4>
                      <p className="line-clamp-2 text-sm leading-relaxed text-forest/75 [overflow-wrap:anywhere]">
                        {localizedText(message.message, lang)}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                          disabled={busy || loading}
                          onClick={() => open(message)}
                        >
                          {t("Open message", "Nachricht öffnen")}
                          <ArrowRight size={15} aria-hidden />
                        </button>
                        {!isRead && (
                          <button
                            type="button"
                            className="text-xs text-forest/70 hover:underline"
                            disabled={busy || loading}
                            onClick={() => mark(Number(message.id))}
                          >
                            {t("Mark as read", "Als gelesen markieren")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid justify-items-center gap-3 rounded-2xl bg-primary/5 p-8 text-center">
              <MailOpen size={32} className="text-primary" aria-hidden />
              <p className="font-serif text-xl">
                {filter
                  ? t("No unread messages", "Keine ungelesenen Nachrichten")
                  : t("No messages yet", "Noch keine Nachrichten")}
              </p>
            </div>
          )}
          {!!data.next && (
            <Button
              variant="outline"
              type="button"
              disabled={busy || loading}
              className="w-fit"
              onClick={() =>
                void load({
                  ...(filter ? { unread: 1 } : {}),
                  before: data.next,
                })
              }
            >
              {t("Older messages", "Ältere Nachrichten")}
            </Button>
          )}
          {!!data.next || messages.length > 0 ? (
            <button
              className="w-fit text-sm font-semibold text-primary hover:underline"
              type="button"
              disabled={busy || loading}
              onClick={() => void load(filter ? { unread: 1 } : {})}
            >
              {t("Refresh messages", "Nachrichten aktualisieren")}
            </button>
          ) : null}
        </>
      )}
    </article>
  );
}
