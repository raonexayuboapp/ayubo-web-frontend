"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { signIn } from "@/app/actions";
import { copy, type Locale } from "@/i18n/locale";
import { credentials, type Credentials } from "@/services/credentials";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { PasswordField } from "./password-field";
import { Button } from "./ui/button";

export function Login({
  lang,
  tab,
  plan,
}: {
  lang: Locale;
  tab?: string;
  plan?: string;
}) {
  const t = copy[lang];
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Credentials>({ resolver: zodResolver(credentials) });
  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        async (values) => {
          setError("");
          try {
            const code = await signIn(lang, values, tab, plan);
            if (code) setError(t[code]);
          } catch {
            setError(t.offline);
          }
        },
        () => setError(t.invalid),
      )}
      className="grid gap-5 [&_label]:text-sm [&_label]:font-semibold [&_input]:text-base [&_input]:font-normal [&_input]:border-primary/30"
    >
      <label>
        {t.email}
        <input
          {...register("email")}
          type="email"
          placeholder={lang === "de" ? "name@beispiel.de" : "name@example.com"}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </label>
      <PasswordField
        lang={lang}
        {...register("password")}
        current
        placeholder="••••••••"
      />
      <Link
        className="-mt-2 justify-self-end text-sm font-semibold text-primary hover:underline"
        href={"/" + lang + "/register?step=forgot"}
      >
        {lang === "de" ? "Passwort vergessen?" : "Forgot password?"}
      </Link>
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      <Button
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="min-h-13 text-base"
      >
        {t.login}
        {isSubmitting ? (
          <LoaderCircle
            aria-hidden
            size={18}
            className="motion-safe:animate-spin"
          />
        ) : (
          <ArrowRight aria-hidden size={18} />
        )}
      </Button>
    </form>
  );
}
