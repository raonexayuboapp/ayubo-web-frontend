"use client";
import { useMobileApi } from "@/providers/api-profile";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { Store, UserRound, CheckCircle2, Mail } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { invoke } from "@/app/commerce";
import { PasswordField } from "./password-field";
import { Button } from "./ui/button";

const operations = {
  register: "register",
  verify: "verify-email",
  forgot: "forgot-password",
  reset: "reset-password",
  done: "",
} as const;
type Step = keyof typeof operations;
export function Registration({
  lang,
  initial,
}: {
  lang: Locale;
  initial: Step;
}) {
  const mobile = useMobileApi();
  const t = copy[lang],
    de = lang === "de",
    l = (en: string, ger: string) => (de ? ger : en);
  const [step, move] = useState(initial),
    [business, choose] = useState(false),
    [email, setEmail] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, say] = useState(""),
    [seconds, count] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step !== initial) heading.current?.focus();
  }, [step, initial]);
  useEffect(() => {
    if (seconds > 0) {
      const timer = setTimeout(() => count(seconds - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [seconds]);
  const register = step === "register",
    reset = step === "reset",
    code = step === "verify" || reset,
    signup = register || reset;
  const title = {
    register: l("Create account", "Konto erstellen"),
    verify: l("Verify email", "E-Mail bestätigen"),
    forgot: l("Forgot password?", "Passwort vergessen?"),
    reset: l("Set a new password", "Neues Passwort festlegen"),
    done: l("All set", "Alles erledigt"),
  }[step];
  const policy = l(
    "Use at least 8 characters with a letter and a number. Avoid your email address.",
    "Mindestens 8 Zeichen mit Buchstaben und Zahl. Verwende nicht deine E-Mail-Adresse.",
  );
  const sent = l(
    "If the address is eligible, check your inbox and spam folder for a code. It expires in 10 minutes.",
    "Wenn die Adresse berechtigt ist, findest du einen Code im Posteingang oder Spamordner. Er gilt 10 Minuten.",
  );
  async function submit(form: HTMLFormElement, resend: boolean) {
    if (busy) return;
    fail("");
    say("");
    const data = Object.fromEntries(new FormData(form)),
      address = email.trim();
    if (
      register &&
      !/^\+?[0-9]{9,15}$/.test(
        String(data.mobile_number).replace(/[\s()-]/g, ""),
      )
    )
      return fail(
        l(
          "Enter a phone number with 9–15 digits.",
          "Gib eine Telefonnummer mit 9–15 Ziffern ein.",
        ),
      );
    if (signup && !resend) {
      const pw = String(data.password),
        bytes = new TextEncoder().encode(pw).length;
      if (
        [...pw].length < 8 ||
        bytes < 8 ||
        bytes > 72 ||
        !/\p{L}/u.test(pw) ||
        !/\p{N}/u.test(pw) ||
        pw.toLowerCase() === address.toLowerCase()
      )
        return fail(
          l(
            "Use at least 8 characters (maximum 72 bytes), including a letter and a number. Your password must differ from your email.",
            "Verwende mindestens 8 Zeichen (maximal 72 Bytes) mit Buchstaben und Zahl. Das Passwort darf nicht deine E-Mail-Adresse sein.",
          ),
        );
      if (pw !== data.password_confirmation)
        return fail(
          l(
            "The passwords don’t match.",
            "Die Passwörter stimmen nicht überein.",
          ),
        );
    }
    const route = resend
      ? reset
        ? "forgot-password"
        : "resend-verification"
      : operations[step];
    wait(true);
    try {
      const result = await invoke(
        lang,
        "POST auth/" + route,
        0,
        resend
          ? { email: address }
          : {
              ...data,
              email: address,
              ...(register ? { preferred_language: lang } : {}),
            },
      );
      if (!result.ok) {
        if (result.code === 429) return fail(t.slow);
        if (result.code === 400 && code)
          return fail(
            l(
              "This code is invalid or expired. Check your latest email or request a new code.",
              "Der Code ist ungültig oder abgelaufen. Prüfe die letzte E-Mail oder fordere einen neuen Code an.",
            ),
          );
        if (result.code === 409 && register)
          return fail(
            l(
              "Couldn’t create this account. Try signing in or recovering your password.",
              "Konto konnte nicht erstellt werden. Versuche dich anzumelden oder dein Passwort zurückzusetzen.",
            ),
          );
        if (result.code === 422)
          return fail(
            l(
              "Check the details and try again.",
              "Prüfe deine Angaben und versuche es erneut.",
            ),
          );
        return fail(t.offline);
      }
      if (resend || register || step === "forgot") {
        count(60);
        say(
          register
            ? l(
                "Check your inbox for a six-digit code. It expires in 10 minutes.",
                "Prüfe deine E-Mails. Der sechsstellige Code gilt 10 Minuten.",
              ) +
                (business
                  ? l(
                      " Your business application is pending.",
                      " Dein Firmenantrag wird geprüft.",
                    )
                  : "")
            : sent,
        );
        if (!resend) move(register ? "verify" : "reset");
      } else {
        say(
          reset
            ? l(
                "Password updated. Sign in with your new password.",
                "Passwort aktualisiert. Melde dich mit deinem neuen Passwort an.",
              )
            : l(
                "Your email is verified. You can sign in now.",
                "E-Mail bestätigt. Du kannst dich jetzt anmelden.",
              ),
        );
        move("done");
      }
    } catch {
      fail(t.offline);
    } finally {
      wait(false);
    }
  }
  return (
    <section
      className={
        "panel border border-primary/10 shadow-sm " +
        (register ? "max-w-2xl" : "max-w-lg")
      }
    >
      <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-primary">
        {step === "done" ? <CheckCircle2 /> : <Mail size={18} />} Ayubo Organics
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {step === "forgot" && (
        <p>
          {l(
            "Enter your account email to request a six-digit reset code.",
            "Gib deine E-Mail-Adresse ein, um einen sechsstelligen Code anzufordern.",
          )}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl bg-primary/10 p-4 text-sm leading-relaxed"
        >
          {notice}
        </p>
      )}
      {step !== "done" && (
        <form
          key={step}
          onSubmit={(e) => {
            e.preventDefault();
            void submit(e.currentTarget, false);
          }}
        >
          <fieldset disabled={busy} className="grid min-w-0 gap-5">
            {register && (
              <>
                <fieldset>
                  <legend className="mb-3 font-semibold">
                    {l("How will you shop?", "Wie möchtest du einkaufen?")}
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    {[false, true].map((b) => {
                      const Icon = b ? Store : UserRound;
                      return mobile && b ? (
                        <a
                          className="min-w-0 rounded-2xl border border-primary/20 p-4 [overflow-wrap:anywhere]"
                          key="business"
                          href={"/" + lang + "/trade"}
                        >
                          <Store size={22} />
                          <strong className="mt-3 block">B2B</strong>
                          {l("Enquire", "Anfragen")} →
                        </a>
                      ) : (
                        <label
                          key={String(b)}
                          className="cursor-pointer rounded-2xl border border-primary/20 p-4 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2"
                        >
                          <input
                            className="float-right m-0 size-4 accent-primary"
                            type="radio"
                            name="account_type"
                            value={b ? "b2b" : "b2c"}
                            checked={business === b}
                            onChange={() => choose(b)}
                          />
                          <Icon size={22} />
                          <strong className="mt-3 block">
                            {b ? "B2B" : "B2C"}
                          </strong>
                          <span className="text-sm">
                            {b
                              ? l("Wholesale", "Großhandel")
                              : l("Personal", "Privat")}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                {business && (
                  <>
                    <p className="text-sm">
                      {l(
                        "After approval, find net prices and minimum orders under Wholesale.",
                        "Nach Freigabe findest du Nettopreise und Mindestmengen im Großhandel.",
                      )}
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label>
                        {l("Company name", "Firma")}
                        <input
                          required
                          name="company_name"
                          autoComplete="organization"
                          maxLength={190}
                        />
                      </label>
                      <label>
                        {l("VAT ID (optional)", "USt-IdNr. (optional)")}
                        <input name="vat_number" maxLength={40} />
                      </label>
                    </div>
                  </>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    {l("First name", "Vorname")}
                    <input
                      name="first_name"
                      autoComplete="given-name"
                      required
                      maxLength={50}
                    />
                  </label>
                  <label>
                    {l("Last name", "Nachname")}
                    <input
                      name="last_name"
                      autoComplete="family-name"
                      required
                      maxLength={50}
                    />
                  </label>
                </div>
                <label>
                  {l("Mobile number", "Mobilnummer")}
                  <input
                    type="tel"
                    required
                    name="mobile_number"
                    autoComplete="tel"
                    placeholder="+49 151 12345678"
                  />
                </label>
              </>
            )}
            <label>
              {t.email}
              <input
                name="email"
                required
                type="email"
                autoComplete="email"
                maxLength={254}
                spellCheck={false}
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {code && (
              <>
                <label>
                  {l("Six-digit code", "Sechsstelliger Code")}
                  <input
                    className="text-center text-xl tracking-[.3em]"
                    required
                    name="code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                  />
                </label>
                <button
                  className="justify-self-start text-sm font-semibold text-primary disabled:opacity-60"
                  type="button"
                  disabled={seconds > 0}
                  onClick={(e) => {
                    const f = e.currentTarget.form!;
                    if (
                      (
                        f.elements.namedItem("email") as HTMLInputElement
                      ).reportValidity()
                    )
                      void submit(f, true);
                  }}
                >
                  {l("Resend code", "Code erneut senden")}
                  {seconds > 0 ? " (" + seconds + "s)" : ""}
                </button>
              </>
            )}
            {signup && (
              <>
                <PasswordField lang={lang} name="password" />
                <p className="-mt-3 text-sm text-primary">{policy}</p>
                <PasswordField lang={lang} name="password_confirmation" />
              </>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-900"
              >
                {error}
              </p>
            )}
            <Button disabled={busy}>
              {busy
                ? l("Please wait…", "Bitte warten…")
                : step === "forgot"
                  ? l("Send reset code", "Code anfordern")
                  : title}
            </Button>
          </fieldset>
        </form>
      )}
      <div className="flex flex-wrap justify-between gap-4 border-t border-primary/15 pt-5 text-sm">
        <Link href={"/" + lang + "/account"}>← {t.login}</Link>
        {register && (
          <Link href={"/" + lang + "/register?step=verify"}>
            {l("I have a verification code", "Ich habe einen Bestätigungscode")}
          </Link>
        )}
        {step === "forgot" && (
          <button
            onClick={() => {
              fail("");
              move("reset");
            }}
          >
            {l("I have a reset code", "Ich habe einen Code")}
          </button>
        )}
      </div>
    </section>
  );
}
