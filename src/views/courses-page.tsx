import Image from "next/image";
import { mobileApi } from "@/services/hosted";
import { invoke } from "@/app/commerce";
import { viewer } from "@/services/api";
import { locale, type PageProps } from "@/i18n/locale";
import { words } from "@/utils/store";
import { ClassBooking } from "@/components/checkout";
import type { Row } from "@/components/forms";
export default async function Courses({ params }: PageProps) {
  const lang = await locale(params);
  if (mobileApi)
    return (
      <section className="wrap grid overflow-hidden rounded-3xl bg-white shadow-sm md:grid-cols-2">
        <div className="relative min-h-64 md:min-h-[27rem]">
          <Image
            src="/assets/images/whole-spices.jpg"
            alt=""
            fill
            sizes="(min-width:768px) 45vw,100vw"
            className="object-cover object-[50%_36%]"
          />
        </div>
        <div className="self-center p-7 lg:p-14">
          <h1>{words[lang].courses}</h1>
          <article className="grid gap-4">
            <p>
              {lang === "de"
                ? "Online-Buchungen sind derzeit nicht möglich. Kontaktiere uns für Termine und Reservierungen."
                : "Online booking is unavailable. Contact us for course dates and reservations."}
            </p>
            <a
              className="mt-4 w-fit rounded-full bg-forest px-6 py-3 font-semibold text-white"
              href="#contact"
            >
              {lang === "de" ? "Kontakt" : "Contact us"} →
            </a>
          </article>
        </div>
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
