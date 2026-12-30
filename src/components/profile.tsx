"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import {
  UserRound,
  MapPin,
  Heart,
  ReceiptText,
  Gift,
  Star,
  KeyRound,
  LogOut,
  Trash2,
  Bell,
  IdCard,
  Calendar,
  LockKeyhole,
  type LucideIcon,
} from "lucide-react";
import { closeAccount, signOut } from "@/app/actions";
import { invoke } from "@/app/commerce";
import { copy, type Locale } from "@/i18n/locale";
import { type Row, record } from "./forms";
import { Button } from "./ui/button";
import { PasswordField } from "./password-field";

export function ProfileNav({
  lang,
  user,
  tab,
  select,
  mobile,
}: {
  lang: Locale;
  user: Row;
  tab: string;
  select: (key: string) => void;
  mobile: boolean;
}) {
  const de = lang === "de",
    name = [user.first_name, user.last_name].filter(Boolean).join(" ");
  function item(k: string, Icon: LucideIcon, en: string, ger: string) {
    return (
      <button
        type="button"
        aria-pressed={tab === k}
        key={k}
        onClick={() => select(k)}
        className={
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-primary/5 aria-pressed:bg-primary/10 " +
          (k === "delete" ? "text-red-800" : "")
        }
      >
        <Icon size={17} />
        {de ? ger : en}
      </button>
    );
  }
  const heading =
    "px-3 pt-4 pb-2 text-xs font-semibold uppercase tracking-widest text-[#74623a]";
  return (
    <aside className="contents lg:block min-w-0 overflow-hidden rounded-3xl border border-primary/10 bg-white">
      <div className="flex items-center gap-3 rounded-2xl lg:rounded-none bg-forest p-5 text-white">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#f6e6b9] font-serif text-xl text-forest">
          {(name || String(user.email))
            .split(" ")
            .map((v) => v[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </span>
        <div className="min-w-0 break-words">
          <strong>{name || copy[lang].account}</strong>
          <p className="break-all text-xs">{String(user.email)}</p>
        </div>
      </div>
      <nav
        className="max-lg:order-2 rounded-2xl bg-white p-3"
        aria-label={copy[lang].account}
      >
        {item("profile", UserRound, "Personal details", "Persönliche Daten")}
        <h2 className={heading}>{de ? "Aktivitäten" : "Account activity"}</h2>
        {item("addresses", MapPin, "Addresses", "Adressen")}
        {item("favourites", Heart, "Favourites", "Favoriten")}
        {item("orders", ReceiptText, "Orders", "Bestellungen")}
        {!mobile && item("course-bookings", Calendar, "Bookings", "Buchungen")}
        {item("notifications", Bell, "Inbox", "Postfach")}
        <h2 className={heading}>{de ? "Prämien" : "Rewards"}</h2>
        {item("vouchers", Gift, "Vouchers", "Gutscheine")}
        {item("loyalty", Star, "Loyalty points", "Treuepunkte")}
        {item("memberships", IdCard, "Membership", "Mitgliedschaft")}
        <h2 className={heading}>{de ? "Einstellungen" : "Account settings"}</h2>
        {item("security", KeyRound, "Change password", "Passwort ändern")}
        <form action={signOut.bind(null, lang)}>
          <button className="flex items-center gap-3 px-3 py-2.5 text-sm">
            <LogOut size={17} />
            {copy[lang].logout}
          </button>
        </form>
        {user.role !== "admin" &&
          item("delete", Trash2, "Delete account", "Konto löschen")}
      </nav>
      <div className="max-lg:order-3 grid gap-3 border-t border-primary/10 p-5 text-sm font-semibold">
        {user.role === "admin" && (
          <Link href={"/" + lang + "/admin"}>{copy[lang].admin} →</Link>
        )}
        <Link href={"/" + lang + "/trade"}>
          {de ? "Großhandel" : "Wholesale"} →
        </Link>
      </div>
    </aside>
  );
}

type Props = { lang: Locale; user: Row; update: (value: Row) => void };
export function ProfileEditor({ lang, user, update }: Props) {
  const de = lang === "de",
    t = (en: string, ger: string) => (de ? ger : en);
  const [busy, start] = useTransition(),
    [error, fail] = useState(""),
    [saved, save] = useState(false);
  const today = new Date();
  const [date, setDate] = useState(String(user.birthday ?? ""));
  return (
    <article>
      <h3>{t("Personal details", "Persönliche Daten")}</h3>
      <form
        onInput={() => {
          save(false);
          fail("");
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const values = {
            first_name: String(f.get("first_name")).trim(),
            last_name: String(f.get("last_name")).trim(),
            mobile_number: String(f.get("mobile_number")).trim(),
            birthday: date || null,
            preferred_language: String(f.get("preferred_language")),
          };
          if (!values.first_name || !values.last_name)
            return fail(t("Enter both names.", "Bitte beide Namen eingeben."));
          if (
            !/^\+?\d{9,15}$/.test(values.mobile_number.replace(/[\s()-]/g, ""))
          )
            return fail(
              t(
                "Enter a phone number with 9–15 digits.",
                "Bitte 9–15 Ziffern eingeben.",
              ),
            );
          fail("");
          save(false);
          start(async () => {
            try {
              const r = await invoke(lang, "PATCH profile", 0, values);
              if (!r.ok) return fail(r.error);
              update({ ...user, ...values, ...record(record(r.data).user) });
              save(true);
            } catch {
              fail(t("Could not save changes.", "Speichern fehlgeschlagen."));
            }
          });
        }}
      >
        <fieldset disabled={busy} className="grid min-w-0 gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="flex items-center gap-2">
              <LockKeyhole size={16} /> {de ? "E-Mail" : "Email"}
            </span>
            <input
              className="bg-primary/5"
              type="email"
              readOnly
              value={String(user.email)}
            />
          </label>
          <label>
            {t("First name", "Vorname")}
            <input
              required
              maxLength={50}
              autoComplete="given-name"
              name="first_name"
              defaultValue={String(user.first_name ?? "")}
            />
          </label>
          <label>
            {t("Last name", "Nachname")}
            <input
              required
              maxLength={50}
              autoComplete="family-name"
              name="last_name"
              defaultValue={String(user.last_name ?? "")}
            />
          </label>
          <label>
            {t("Mobile number", "Mobilnummer")}
            <input
              required
              type="tel"
              autoComplete="tel"
              name="mobile_number"
              defaultValue={String(user.mobile_number ?? "")}
            />
          </label>
          <div>
            <label>
              {t("Birthday (optional)", "Geburtstag (optional)")}
              <input
                type="date"
                min="1900-01-01"
                max={new Date(
                  today.getTime() - today.getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 10)}
                name="birthday"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            {date && (
              <button
                type="button"
                className="text-xs underline"
                onClick={() => {
                  setDate("");
                  save(false);
                }}
              >
                {t("Clear birthday", "Geburtstag entfernen")}
              </button>
            )}
          </div>
          <label>
            {t("Preferred language", "Bevorzugte Sprache")}
            <select
              name="preferred_language"
              defaultValue={String(user.preferred_language ?? lang)}
            >
              <option value="de">Deutsch</option>
              <option value="en">English</option>
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <Button>
              {busy ? "…" : t("Save changes", "Änderungen speichern")}
            </Button>
            {saved && (
              <span role="status">
                {t("Profile updated.", "Profil aktualisiert.")}
              </span>
            )}
            {error && <span role="alert">{error}</span>}
          </div>
        </fieldset>
      </form>
    </article>
  );
}

export function Security({ lang, remove }: { lang: Locale; remove: boolean }) {
  const t = (en: string, ger: string) => (lang === "de" ? ger : en);
  const [busy, start] = useTransition(),
    [error, fail] = useState(""),
    [saved, save] = useState(false);
  const label = remove
    ? t("Delete account", "Konto löschen")
    : t("Change password", "Passwort ändern");
  return (
    <article>
      <h3>{label}</h3>
      <form
        className="grid max-w-lg gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            values = Object.fromEntries(new FormData(form));
          fail("");
          save(false);
          if (
            remove &&
            !window.confirm(
              t("Permanently delete your account?", "Konto endgültig löschen?"),
            )
          )
            return;
          if (
            !remove &&
            values.new_password !== values.new_password_confirmation
          )
            return fail(
              t("Passwords do not match.", "Passwörter stimmen nicht überein."),
            );
          start(async () => {
            if (remove) {
              const status = await closeAccount(
                lang,
                String(values.current_password),
              );
              fail(
                status === 422
                  ? t("Check your password.", "Bitte Passwort prüfen.")
                  : t(
                      "Could not delete account.",
                      "Konto konnte nicht gelöscht werden.",
                    ),
              );
              return;
            }
            const r = await invoke(
              lang,
              "POST auth/change-password",
              0,
              values,
            );
            if (!r.ok) return fail(r.error);
            form.reset();
            save(true);
          });
        }}
      >
        {remove && (
          <p className="rounded-xl bg-red-50 p-4 text-red-900">
            {t(
              "This action is permanent. Enter your password to confirm.",
              "Dieser Schritt ist endgültig. Bestätige ihn mit deinem Passwort.",
            )}
          </p>
        )}
        <PasswordField lang={lang} name="current_password" current />
        {!remove && (
          <>
            <PasswordField lang={lang} name="new_password" minLength={8} />
            <p className="text-sm">
              {t(
                "Use at least 8 characters with a letter and a number. Other sessions will be signed out.",
                "Mindestens 8 Zeichen mit Buchstaben und Zahl. Andere Sitzungen werden beendet.",
              )}
            </p>
            <PasswordField lang={lang} name="new_password_confirmation" />
          </>
        )}
        <Button
          className={remove ? "bg-red-800 hover:bg-red-900" : ""}
          disabled={busy}
        >
          {busy ? "…" : label}
        </Button>
        {error && <p role="alert">{error}</p>}
        {saved && (
          <p role="status">{t("Password changed.", "Passwort geändert.")}</p>
        )}
      </form>
    </article>
  );
}
