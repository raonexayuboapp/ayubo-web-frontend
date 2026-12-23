import { mobileApi } from "@/lib/hosted";
import { invoke } from "@/app/commerce";
import { viewer } from "@/lib/api";
import { locale, type PageProps } from "@/lib/locale";
import { words } from "@/lib/store";
import { ClassBooking } from "@/components/checkout";
import type { Row } from "@/components/forms";
export default async function Courses({ params }: PageProps) {
  const lang = await locale(params);
  if (mobileApi)
    return (
      <section className="wrap max-w-3xl">
        <h1>{words[lang].courses}</h1>
        <article className="grid gap-4">
          <p>
            {lang === "de"
              ? "Online-Buchungen sind derzeit nicht möglich. Kontaktiere uns für Termine und Reservierungen."
              : "Online booking is unavailable. Contact us for course dates and reservations."}
          </p>
          <a className="underline" href="#contact">
            {lang === "de" ? "Kontakt" : "Contact us"} →
          </a>
        </article>
      </section>
    );
  const [result, user] = await Promise.all([
    invoke(lang, "GET courses"),
    viewer().catch(() => null),
  ]);
  const items = result.ok ? (result.data as { sessions: Row[] }).sessions : [];
  return (
    <section className="wrap">
      <h1>{words[lang].courses}</h1>
      <div className="work md:grid-cols-2">
        {!result.ok
          ? result.error
          : items.length
            ? items.map((session) => (
                <ClassBooking
                  key={Number(session.id)}
                  session={session}
                  lang={lang}
                  signed={!!user}
                />
              ))
            : lang === "de"
              ? "Keine offenen Termine."
              : "No sessions currently open."}
      </div>
    </section>
  );
}
