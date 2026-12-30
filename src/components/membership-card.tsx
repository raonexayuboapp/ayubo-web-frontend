import Image from "next/image";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  Gem,
  Leaf,
  Sprout,
  Wallet,
} from "lucide-react";
import type { FamilyPlan, Membership } from "@/services/catalogue";
import type { Locale } from "@/i18n/locale";
import { price } from "@/utils/store";
import { Add } from "./purchase";
import { Button } from "./ui/button";

const designs = [
  {
    image: "/assets/images/cinnamon-plantation.jpg",
    position: "50% 65%",
    ink: "#123f30",
    icon: Sprout,
  },
  {
    image: "/assets/images/pepper-plantation.jpg",
    position: "50% 46%",
    ink: "#143653",
    icon: Gem,
  },
  {
    image: "/assets/images/tea-plantation.jpg",
    position: "65% 50%",
    ink: "#452846",
    icon: Crown,
  },
];

export function percent(value: number, lang: Locale) {
  return new Intl.NumberFormat(lang, {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(value / 100);
}

export function MemberPass({
  member,
  name,
  rank,
  lang,
}: {
  member: Membership;
  name: string;
  rank: number;
  lang: Locale;
}) {
  const { ink } = designs[rank % designs.length];
  const validTo = member.expires_at?.slice(0, 10);
  const de = lang === "de";
  return (
    <div
      className="relative isolate flex min-h-48 w-full max-w-[24rem] flex-col justify-between gap-6 self-center overflow-hidden rounded-[1.35rem] border border-[#f1d998]/70 p-6 text-white shadow-2xl md:w-[43%] md:shrink-0 lg:min-h-56 lg:p-7"
      style={{
        background: `linear-gradient(120deg, ${ink} 18%, #0a211f 135%)`,
      }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 -z-10 size-full opacity-30"
        viewBox="0 0 380 216"
        fill="none"
        preserveAspectRatio="none"
      >
        {Array.from({ length: 18 }, (_, i) => (
          <path
            key={i}
            d={`M-10 ${165 + i * 6} C125 ${80 + i * 11} 240 ${245 + i * 5} 410 ${20 + i * 7}`}
            stroke="#f3dba0"
            strokeWidth=".8"
          />
        ))}
      </svg>
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[.2em] text-[#f5db9c]">
        Ayubo Family
        <Leaf size={23} strokeWidth={1.4} />
      </div>
      <p className="font-serif text-3xl leading-tight tracking-tight [overflow-wrap:anywhere]">
        {name}
      </p>
      <dl className="flex flex-wrap justify-between gap-3 text-sm">
        {member.member_number && (
          <div>
            <dt className="mb-1 text-[.625rem] font-semibold tracking-widest text-[#f5db9c] uppercase">
              {de ? "Mitgliedsnummer" : "Member number"}
            </dt>
            <dd className="font-mono tracking-wider [overflow-wrap:anywhere]">
              {member.member_number}
            </dd>
          </div>
        )}
        {validTo && !Number.isNaN(Date.parse(validTo)) && (
          <div>
            <dt className="mb-1 text-[.625rem] font-semibold tracking-widest text-[#f5db9c] uppercase">
              {de ? "Gültig bis" : "Valid until"}
            </dt>
            <dd>
              <time dateTime={validTo}>
                {new Date(validTo).toLocaleDateString(de ? "de-DE" : "en-GB", {
                  dateStyle: "medium",
                  timeZone: "UTC",
                })}
              </time>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function BenefitList({ benefits }: { benefits: string[] }) {
  return (
    <ul className="grid gap-3 text-sm leading-relaxed">
      {benefits.map((benefit, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <Check
            size={17}
            strokeWidth={2}
            className="mt-0.5 shrink-0 text-primary"
          />
          {benefit}
        </li>
      ))}
    </ul>
  );
}

export function MembershipCard({
  item,
  lang,
  rank,
  current,
  selected,
  signedIn,
  canJoin,
  renew,
}: {
  item: FamilyPlan;
  lang: Locale;
  rank: number;
  current: boolean;
  selected: boolean;
  signedIn: boolean;
  canJoin: boolean;
  renew: boolean;
}) {
  const de = lang === "de";
  const { image, position, ink, icon: Icon } = designs[rank % designs.length];
  const benefits = (item.benefits ?? [])
    .filter((b) => !(b.kind === "credit" && item.credit_cents != null))
    .flatMap((b) => (b.description ? [b.description] : []));
  const currentLabel = de ? "Dein aktueller Plan" : "Current plan";
  const joinLabel = renew
    ? de
      ? "Erneuern"
      : "Renew membership"
    : de
      ? "Mitglied werden"
      : "Join plan";
  return (
    <article
      id={`plan-${item.variant_id}`}
      data-selected={selected || undefined}
      className={`flex min-w-0 scroll-mt-6 flex-col overflow-hidden rounded-[1.4rem] border bg-white shadow-[0_8px_32px_-22px_#173f3444] ${current ? "border-gold ring-2 ring-gold/50" : selected ? "border-primary ring-2 ring-primary/60" : "border-primary/10"}`}
    >
      <div
        className="relative isolate flex min-h-48 flex-col justify-between gap-8 p-6 text-white xl:min-h-52 xl:p-7"
        style={{ backgroundColor: ink }}
      >
        <Image
          fill
          alt=""
          src={image}
          sizes="(min-width: 1460px) 422px, (min-width: 1024px) 30vw, (min-width: 768px) 45vw, 92vw"
          className="-z-20 object-cover"
          style={{ objectPosition: position }}
        />
        <div
          className="absolute inset-0 -z-10"
          style={{
            background: `linear-gradient(100deg, ${ink}f7, ${ink}70 80%), linear-gradient(0deg, ${ink}c9, transparent 80%)`,
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="grid size-11 place-items-center rounded-full border border-[#f2d598]/70 bg-black/10 text-[#f7dfa8]">
            <Icon size={23} strokeWidth={1.6} />
          </span>
          {current ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f6df98] px-3 py-1 text-xs font-semibold text-[#153d2b]">
              <CheckCircle2 size={14} />
              {currentLabel}
            </span>
          ) : (
            <span className="text-[0.67rem] font-semibold uppercase tracking-[.2em] text-[#f7e1b3]">
              Ayubo Family
            </span>
          )}
        </div>
        <div>
          <h3 className="font-serif text-[clamp(1.65rem,2.2vw,2.2rem)] leading-tight tracking-tight [overflow-wrap:anywhere]">
            {item.name}
          </h3>
          {item.duration_months != null && item.duration_months > 0 && (
            <p className="mt-1 text-sm text-white/90">
              {item.duration_months}{" "}
              {item.duration_months === 1
                ? de
                  ? "Monat"
                  : "month"
                : de
                  ? "Monate"
                  : "months"}
            </p>
          )}
        </div>
      </div>

      <div className="flex grow flex-col p-5 xl:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="font-serif text-4xl font-normal tracking-tight">
            {price(item.price_cents, item.currency, lang)}
          </strong>
          {!!item.discount_percent && (
            <span className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
              {percent(item.discount_percent, lang)} {de ? "Rabatt" : "off"}
            </span>
          )}
        </div>
        {item.description && (
          <p className="mt-2 leading-relaxed text-forest/75">
            {item.description}
          </p>
        )}
        {item.credit_cents != null && (
          <p className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f4e9] px-3.5 py-3 text-sm">
            <span className="flex items-center gap-2">
              <Wallet size={17} className="text-primary" />
              {de ? "Einkaufsguthaben" : "Shopping credit"}
            </span>
            <strong>{price(item.credit_cents, item.currency, lang)}</strong>
          </p>
        )}
        {benefits.length > 0 && (
          <div className="mt-5">
            <BenefitList benefits={benefits.slice(0, 3)} />
            {benefits.length > 3 && (
              <details className="group mt-2">
                <summary className="mb-0 flex cursor-pointer list-none items-center gap-1 text-sm text-primary">
                  <span className="group-open:hidden">
                    {de ? "Alle Vorteile anzeigen" : "View all benefits"}
                  </span>
                  <span className="hidden group-open:inline">
                    {de ? "Weniger anzeigen" : "Show fewer"}
                  </span>
                  <ChevronDown size={16} className="group-open:rotate-180" />
                </summary>
                <BenefitList benefits={benefits.slice(3)} />
              </details>
            )}
          </div>
        )}
        <div className="mt-auto">
          {!canJoin ? (
            <Button disabled className="mt-5 w-full" variant="outline">
              {current ? currentLabel : de ? "Nicht verfügbar" : "Unavailable"}
            </Button>
          ) : signedIn ? (
            <Add id={item.variant_id} lang={lang} label={joinLabel} />
          ) : (
            <Button asChild className="mt-5 w-full">
              <Link
                href={`/${lang}/account?tab=membership&plan=${item.variant_id}`}
              >
                {de ? "Anmelden und beitreten" : "Sign in to join"}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
