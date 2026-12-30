import { invoke } from "@/app/commerce";
import { Customer } from "@/components/customer";
import Link from "next/link";
import { viewer } from "@/services/api";
import { copy, locale, type PageProps } from "@/i18n/locale";
import { Login } from "@/components/login";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/actions";

export default async function Account({
  params,
  searchParams,
}: PageProps & {
  searchParams: Promise<{ local?: string; tab?: string; plan?: string }>;
}) {
  const lang = await locale(params),
    t = copy[lang];
  const user = await viewer().catch(() => undefined);
  const { local, tab, plan } = await searchParams;
  const activity = tab === "vouchers" || tab === "loyalty" ? tab : undefined;
  const [profile, initialActivity] = await Promise.all([
    user ? invoke(lang, "GET profile") : null,
    user && activity ? invoke(lang, "GET " + activity) : null,
  ]);
  const destination =
    tab === "vouchers"
      ? lang === "de"
        ? "Melde dich an, um dein Wallet zu öffnen."
        : "Sign in to open your wallet."
      : tab === "loyalty"
        ? lang === "de"
          ? "Melde dich an, um deine Treuepunkte zu sehen."
          : "Sign in to see your loyalty points."
        : tab === "membership"
          ? lang === "de"
            ? "Melde dich an, um der Ayubo Family beizutreten."
            : "Sign in to join Ayubo Family."
          : null;
  return (
    <section className={user ? "wrap space-y-6" : "panel"}>
      <h1>
        {user === null
          ? lang === "de"
            ? "Willkommen zurück"
            : "Welcome back"
          : lang === "de"
            ? "Mein Profil"
            : "My profile"}
      </h1>
      {local === "1" && <p role="alert">{t.revoked}</p>}
      {user === null ? (
        <>
          {destination && <p>{destination}</p>}
          <Login
            lang={lang}
            tab={activity ?? (tab === "membership" ? tab : undefined)}
            plan={tab === "membership" ? plan : undefined}
          />
          <div className="border-t border-primary/15 pt-5 text-center text-sm">
            {lang === "de" ? "Neu bei Ayubo?" : "New to Ayubo?"}{" "}
            <Link href={"/" + lang + "/register"}>
              {lang === "de" ? "Konto erstellen" : "Create account"} →
            </Link>
          </div>
        </>
      ) : (
        <>
          {user ? (
            <>
              <Customer
                key={activity ?? "profile"}
                initialTab={activity}
                activity={initialActivity}
                lang={lang}
                viewer={user}
                initial={profile?.ok ? profile.data : null}
              />{" "}
            </>
          ) : (
            <p role="alert">{t.offline}</p>
          )}
          {!user && (
            <form action={signOut.bind(null, lang)}>
              <Button>{t.logout}</Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
