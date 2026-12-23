import { Customer } from "@/components/customer";
import Link from "next/link";
import { viewer } from "@/lib/api";
import { copy, locale, type PageProps } from "@/lib/locale";
import { Login } from "@/components/login";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/actions";

export default async function Account({
  params,
  searchParams,
}: PageProps & { searchParams: Promise<{ local?: string }> }) {
  const lang = await locale(params),
    t = copy[lang];
  const user = await viewer().catch(() => undefined);
  return (
    <section className={user ? "wrap space-y-6" : "panel"}>
      <h1>
        {user === null
          ? lang === "de"
            ? "Willkommen zurück"
            : "Welcome back"
          : t.account}
      </h1>
      {(await searchParams).local === "1" && <p role="alert">{t.revoked}</p>}
      {user === null ? (
        <>
          <Login lang={lang} />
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
              <p>
                {t.welcome}, {user.first_name || user.email}
              </p>
              <Customer lang={lang} />
              {user.role === "admin" && (
                <Link href={"/" + lang + "/admin"}>{t.admin} →</Link>
              )}
            </>
          ) : (
            <p role="alert">{t.offline}</p>
          )}
          <form action={signOut.bind(null, lang)}>
            <Button>{t.logout}</Button>
          </form>
        </>
      )}
    </section>
  );
}
