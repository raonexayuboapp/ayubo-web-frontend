"use client";
import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Save,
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
  ShieldCheck,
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
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-primary/5 aria-pressed:bg-primary/10 aria-pressed:font-semibold aria-pressed:text-primary " +
          (k === "delete" ? "text-red-800" : "")
        }
      >
        <Icon size={17} />
        {de ? ger : en}
        {tab === k && (
          <ChevronRight className="ml-auto" size={16} aria-hidden />
        )}
      </button>
    );
  }
  const heading =
    "px-3 pt-4 pb-2 text-xs font-semibold uppercase tracking-widest text-forest/60";
  return (
    <>
      <div className="relative isolate flex flex-wrap items-center gap-4 overflow-hidden rounded-3xl bg-[#103826] p-6 text-white sm:gap-6 sm:px-10 sm:py-8 lg:col-span-2">
        <Image
          fill
          alt=""
          sizes="(max-width: 1536px) 90vw, 1376px"
          src="/assets/images/pepper-plantation.jpg"
          className="-z-20 object-cover object-[50%_45%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#082e20] via-[#082e20]/90 to-[#082e20]/55 sm:to-[#082e20]/20" />
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-full border border-white/50 bg-[#fff3d3] font-serif text-2xl text-[#153d2b] sm:size-20 sm:text-3xl"
        >
          {name ? (
            name
              .split(/\s+/)
              .map((v) => v[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()
          ) : (
            <UserRound />
          )}
        </span>
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere] max-sm:basis-[calc(100%-4.5rem)]">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[.2em] text-[#f1d690]">
            {de ? "Mein Profil" : "My profile"}
          </p>
          <h1 className="mb-0 text-2xl sm:text-4xl">
            {name || copy[lang].account}
          </h1>
          <p className="mt-1 text-sm text-white/85">{String(user.email)}</p>
        </div>
        <a
          href="#account-menu"
          className="flex items-center gap-2 rounded-full border border-white/50 bg-black/25 px-4 py-2 text-sm font-semibold lg:hidden"
        >
          {de ? "Kontomenü" : "Account menu"}
          <ChevronDown size={16} aria-hidden />
        </a>
      </div>
      <aside className="min-w-0 overflow-hidden rounded-3xl border border-primary/10 bg-white shadow-sm shadow-black/5 max-lg:order-2">
        <nav
          id="account-menu"
          className="scroll-mt-6 p-3"
          aria-label={copy[lang].account}
        >
          {item("profile", UserRound, "Personal details", "Persönliche Daten")}
          <h2 className={heading}>{de ? "Aktivitäten" : "Account activity"}</h2>
          {item("addresses", MapPin, "Shipping addresses", "Lieferadressen")}
          {item("favourites", Heart, "Favourites", "Favoriten")}
          {item("orders", ReceiptText, "My orders", "Meine Bestellungen")}
          {!mobile &&
            item("course-bookings", Calendar, "Bookings", "Buchungen")}
          {item("notifications", Bell, "Inbox", "Postfach")}
          <h2 className={heading}>{de ? "Prämien" : "Rewards"}</h2>
          {item("vouchers", Gift, "Vouchers", "Gutscheine")}
          {item("loyalty", Star, "Loyalty points", "Treuepunkte")}
          {item("memberships", IdCard, "Membership", "Mitgliedschaft")}
          <h2 className={heading}>
            {de ? "Einstellungen" : "Account settings"}
          </h2>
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
          <Link href={"/" + lang + "/trade"}>
            {de ? "Großhandel" : "Wholesale"} →
          </Link>
        </div>
      </aside>
    </>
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
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="mb-6 flex items-center gap-3 border-b border-primary/15 pb-5">
        <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
          <UserRound size={22} aria-hidden />
        </span>
        <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
          {t("Personal details", "Persönliche Daten")}
        </h2>
      </div>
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
        <fieldset
          disabled={busy}
          className="grid min-w-0 gap-5 sm:grid-cols-2 sm:gap-6 [&_label]:text-sm [&_label]:font-semibold [&_input]:text-base [&_input]:font-normal [&_input]:border-primary/30 [&_select]:text-base [&_select]:font-normal [&_select]:border-primary/30"
        >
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
          <label>
            <span className="flex items-center gap-2">
              <LockKeyhole size={16} /> {de ? "E-Mail" : "Email"}
            </span>
            <input
              className="bg-primary/5 text-forest/70 cursor-default"
              type="email"
              readOnly
              value={String(user.email)}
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
                className="mt-2 text-xs font-semibold text-primary hover:underline"
                onClick={() => {
                  setDate("");
                  fail("");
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
          <div className="mt-1 flex flex-wrap items-center justify-end gap-4 border-t border-primary/15 pt-6 sm:col-span-2">
            <Button className="max-sm:w-full" aria-busy={busy}>
              <Save size={17} aria-hidden />
              {busy
                ? t("Saving…", "Speichern…")
                : t("Save changes", "Änderungen speichern")}
            </Button>
            {saved && (
              <span
                role="status"
                className="flex items-center gap-2 text-sm font-semibold text-primary sm:order-first"
              >
                <CheckCircle2 size={17} aria-hidden />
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
  const label = remove
    ? t("Delete account", "Konto löschen")
    : t("Change password", "Passwort ändern");
  const [busy, start] = useTransition();
  const [error, fail] = useState("");
  const [saved, save] = useState(false);

  return (
    <article className="rounded-3xl shadow-sm shadow-black/5 sm:p-8">
      <div className="flex items-center gap-3 border-b border-primary/15 pb-5">
        <span
          className={
            "grid size-11 shrink-0 place-items-center rounded-full " +
            (remove ? "bg-red-50 text-red-800" : "bg-primary/10 text-primary")
          }
        >
          {remove ? (
            <Trash2 size={22} aria-hidden />
          ) : (
            <KeyRound size={22} aria-hidden />
          )}
        </span>
        <div>
          <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
            {label}
          </h2>
          <p className="mt-1 text-sm text-forest/70">
            {remove
              ? t(
                  "Confirm your current password to delete your account.",
                  "Bestätige dein aktuelles Passwort, um dein Konto zu löschen.",
                )
              : t(
                  "Update your account password.",
                  "Aktualisiere das Passwort deines Kontos.",
                )}
          </p>
        </div>
      </div>
      {remove && (
        <div className="grid gap-2 rounded-xl border border-red-800/20 bg-red-50 p-4 text-sm text-red-900">
          <strong>
            {t(
              "Account deletion is permanent.",
              "Die Kontolöschung ist endgültig.",
            )}
          </strong>
          <p>
            {t(
              "Your account and access to your profile will be removed. If you have a remaining gift voucher balance, use it first or contact support.",
              "Dein Konto und der Zugriff auf dein Profil werden entfernt. Verwende zuerst ein verbleibendes Gutscheinguthaben oder kontaktiere den Support.",
            )}
          </p>
        </div>
      )}
      <form
        className="grid min-w-0 gap-5 [&_label]:text-sm [&_label]:font-semibold [&_input]:text-base [&_input]:border-primary/30"
        onInput={() => {
          fail("");
          save(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          const form = e.currentTarget,
            values = Object.fromEntries(new FormData(form));
          fail("");
          save(false);
          if (
            !remove &&
            values.new_password !== values.new_password_confirmation
          ) {
            fail(
              t("Passwords do not match.", "Passwörter stimmen nicht überein."),
            );
            return;
          }
          if (!remove) {
            const password = String(values.new_password ?? "");
            if (password === values.current_password) {
              fail(
                t(
                  "Choose a different password.",
                  "Wähle ein anderes Passwort.",
                ),
              );
              return;
            }
            const size = new TextEncoder().encode(password).length;
            if (
              size < 8 ||
              size > 72 ||
              !/\p{L}/u.test(password) ||
              !/\p{N}/u.test(password)
            ) {
              fail(
                t(
                  "Use at least 8 characters including a letter and a number (maximum 72 bytes).",
                  "Verwende mindestens 8 Zeichen mit Buchstaben und Zahl (maximal 72 Bytes).",
                ),
              );
              return;
            }
          }
          if (
            remove &&
            !window.confirm(
              t("Permanently delete your account?", "Konto endgültig löschen?"),
            )
          )
            return;
          start(async () => {
            if (remove) {
              const status = await closeAccount(
                lang,
                String(values.current_password),
              );
              if (status === 409) {
                fail(
                  t(
                    "Use your remaining voucher balance or contact support first.",
                    "Verwende zuerst dein verbleibendes Gutscheinguthaben oder kontaktiere den Support.",
                  ),
                );
                return;
              }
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
            const result = await invoke(
              lang,
              "POST auth/change-password",
              0,
              values,
            ).catch(() => null);
            if (!result) {
              fail(
                t(
                  "Could not change password.",
                  "Passwort konnte nicht geändert werden.",
                ),
              );
              return;
            }
            if (!result.ok) {
              fail(result.error);
              return;
            }
            form.reset();
            save(true);
          });
        }}
      >
        <div className="grid max-w-xl gap-5">
          <PasswordField
            lang={lang}
            name="current_password"
            current
            readOnly={busy}
          />
          {!remove && (
            <>
              <div className="grid gap-5 border-t border-primary/10 pt-5">
                <PasswordField
                  lang={lang}
                  name="new_password"
                  minLength={8}
                  readOnly={busy}
                  aria-describedby="password-requirements"
                />
                <PasswordField
                  lang={lang}
                  name="new_password_confirmation"
                  readOnly={busy}
                />
              </div>
              <div
                id="password-requirements"
                className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4"
              >
                <ShieldCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-primary"
                  aria-hidden
                />
                <div className="grid gap-1 text-sm leading-relaxed text-forest/75">
                  <strong className="text-forest">
                    {t("Password requirements", "Passwortanforderungen")}
                  </strong>
                  <p>
                    {t(
                      "Use at least 8 characters with a letter and a number. Other sessions will be signed out after the change.",
                      "Verwende mindestens 8 Zeichen mit Buchstaben und Zahl. Andere Sitzungen werden nach der Änderung beendet.",
                    )}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {saved && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm font-semibold text-primary"
          >
            <CheckCircle2 size={18} aria-hidden />
            {t("Password changed.", "Passwort geändert.")}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 border-t border-primary/15 pt-5">
          <Button
            className={
              (remove ? "bg-red-800 hover:bg-red-900 " : "") +
              "min-h-13 max-sm:w-full"
            }
            disabled={busy}
            aria-busy={busy}
          >
            {remove ? (
              <Trash2 size={17} aria-hidden />
            ) : (
              <LockKeyhole size={17} aria-hidden />
            )}
            {busy ? t("Please wait…", "Bitte warten…") : label}
          </Button>
        </div>
      </form>
    </article>
  );
}
