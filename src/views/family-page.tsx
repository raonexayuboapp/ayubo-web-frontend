import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronRight,
  Crown,
  Gift,
  Medal,
  Wallet,
} from "lucide-react";
import {
  MembershipCard,
  MemberPass,
  percent,
} from "@/components/membership-card";
import { Unavailable } from "@/components/catalogue";
import { viewer } from "@/services/api";
import { familyOverview, type Membership } from "@/services/catalogue";
import { locale, type Locale, type PageProps } from "@/i18n/locale";
import { price, words } from "@/utils/store";

function statusInfo(member: Membership, de: boolean) {
  switch (member.status) {
    case "active":
      return [
        de ? "Aktiv" : "Active",
        de
          ? "Du kannst dein Guthaben an der Kasse einlösen."
          : "Use your available shopping credit at checkout.",
      ];
    case "inactive":
      return [
        de ? "Inaktiv" : "Inactive",
        de
          ? "Dein Guthaben ist aufgebraucht. Du kannst deine Mitgliedschaft erneuern."
          : "You’ve used your shopping credit. Renew your membership to start again.",
      ];
    case "expired":
      return [
        de ? "Abgelaufen" : "Expired",
        de
          ? "Deine Mitgliedschaft ist abgelaufen. Wähle einen neuen Plan."
          : "Your membership has expired. Choose a new plan to rejoin.",
      ];
    case "paused":
      return [
        de ? "Pausiert" : "Paused",
        de
          ? "Während der Pause kannst du keine weitere Mitgliedschaft kaufen."
          : "You can’t join another plan while your membership is paused.",
      ];
    case "cancelled":
      return [
        de ? "Gekündigt" : "Cancelled",
        de
          ? "Bei Fragen zu deiner gekündigten Mitgliedschaft helfen wir dir gerne."
          : "Contact us for help with your cancelled membership.",
      ];
    default:
      return [
        de ? "Status unklar" : "Status unavailable",
        de
          ? "Deine Mitgliedschaft konnte nicht bestätigt werden."
          : "We couldn’t confirm your membership status.",
      ];
  }
}

function AccountShortcuts({ lang }: { lang: Locale }) {
  const de = lang === "de";
  const shortcuts = [
    {
      tab: "vouchers",
      icon: Wallet,
      title: de ? "Mein Wallet" : "My wallet",
      description: de
        ? "Guthaben und Gutscheine"
        : "Shopping credit and vouchers",
      tone: "bg-primary/10 text-primary",
    },
    {
      tab: "loyalty",
      icon: Medal,
      title: de ? "Treuepunkte" : "Loyalty points",
      description: de
        ? "Punktestand und Verlauf"
        : "Points balance and history",
      tone: "bg-[#f8edcf] text-[#916617]",
    },
  ];
  return (
    <nav
      aria-label={de ? "Mein Mitgliedsbereich" : "Membership shortcuts"}
      className="mt-4 grid grid-cols-2 gap-3 sm:gap-5"
    >
      {shortcuts.map(({ tab, icon: Icon, title, description, tone }) => (
        <Link
          key={tab}
          href={`/${lang}/account?tab=${tab}#profile-panel`}
          className="group relative flex min-w-0 flex-col gap-3 rounded-2xl border border-primary/15 bg-white p-4 transition hover:border-primary/40 hover:shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-5"
        >
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-full sm:size-12 ${tone}`}
          >
            <Icon size={23} strokeWidth={1.7} />
          </span>
          <span>
            <span className="block font-semibold sm:text-lg">{title}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-forest/70 sm:text-sm">
              {description}
            </span>
          </span>
          <ChevronRight
            size={19}
            className="ml-auto shrink-0 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-1 max-sm:absolute max-sm:top-6 max-sm:right-3"
          />
        </Link>
      ))}
    </nav>
  );
}

export default async function MembershipPage({
  params,
  searchParams,
}: PageProps & { searchParams: Promise<{ plan?: string }> }) {
  const lang = await locale(params);
  const de = lang === "de";
  const [overview, user, query] = await Promise.all([
    familyOverview(lang).catch(() => null),
    viewer().catch(() => null),
    searchParams,
  ]);
  const plans = overview?.plans ?? [];
  const member = overview?.membership;
  const status = member && statusInfo(member, de);
  const active = member?.status === "active";
  const canJoin =
    !member || member.status === "inactive" || member.status === "expired";
  const currentIndex = plans.findIndex(
    (plan) => member?.plan_id != null && plan.id === member.plan_id,
  );
  const current = plans[currentIndex];
  const renew = member?.status === "inactive" && current;
  const wallet = `/${lang}/account?tab=vouchers#profile-panel`;
  const action = active
    ? {
        href: wallet,
        label: de ? "Wallet öffnen" : "Open wallet",
        icon: Wallet,
      }
    : !canJoin
      ? { href: "#contact", label: words[lang].contactUs, icon: ArrowDown }
      : renew
        ? {
            href: "#plan-" + renew.variant_id,
            label: de ? "Mitgliedschaft erneuern" : "Renew membership",
            icon: ArrowDown,
          }
        : {
            href: "#plans",
            label: de ? "Pläne entdecken" : "Explore plans",
            icon: ArrowDown,
          };
  return (
    <div className="mx-auto mb-12 w-[92%] max-w-[82rem] sm:w-[90%] lg:mt-3">
      <section className="relative isolate flex flex-col justify-between gap-7 overflow-hidden rounded-[1.6rem] bg-[#12382c] p-6 text-white sm:p-10 md:flex-row md:items-center lg:px-14 lg:py-12">
        <Image
          fill
          preload
          src="/assets/images/tea-plantation.jpg"
          alt=""
          sizes="(max-width: 640px) 800px, (min-width: 1458px) 1312px, 90vw"
          className="-z-20 object-cover object-[72%_49%]"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(105deg,#072d24f7_3%,#072d24ce_36%,#072d2426_81%)] max-md:bg-[linear-gradient(115deg,#06291ff5,#06291fa3_65%,#06291f55)]" />
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-[.18em] text-[#f5db9c] uppercase">
            <Crown size={20} strokeWidth={1.6} />
            {de ? "Mitgliederclub" : "Members’ club"}
            {status && (
              <span className="rounded-full border border-[#f3da96]/50 bg-black/20 px-3 py-1 text-[.68rem] tracking-widest">
                {status[0]}
              </span>
            )}
          </div>
          <h1 className="mt-4 text-[clamp(2.45rem,5.4vw,5.2rem)] leading-none tracking-[-.045em]">
            Ayubo <em className="text-[#f6df98]">Family</em>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/95 sm:text-lg">
            {status
              ? status[1]
              : de
                ? "Wähle deine Mitgliedschaft und entdecke Einkaufsguthaben, Rabatte und exklusive Angebote."
                : "Join Ayubo Family for shopping credit, member discounts and exclusive offers."}
          </p>
          {active && (
            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
              {member.credit_cents != null && (
                <div>
                  <dt className="text-sm text-white/85">
                    {de ? "Verfügbares Guthaben" : "Available credit"}
                  </dt>
                  <dd className="mt-1 font-serif text-3xl">
                    {price(
                      member.credit_cents,
                      member.currency ?? current?.currency ?? "EUR",
                      lang,
                    )}
                  </dd>
                </div>
              )}
              {member.discount_percent != null && (
                <div>
                  <dt className="text-sm text-white/85">
                    {de ? "Mitgliederrabatt" : "Member discount"}
                  </dt>
                  <dd className="mt-1 font-serif text-3xl">
                    {percent(member.discount_percent, lang)}
                  </dd>
                </div>
              )}
            </dl>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm font-semibold">
            <Link
              href={action.href}
              className="inline-flex min-h-12 items-center gap-3 rounded-full bg-amber-100 px-5 text-[#12382c] transition hover:bg-white"
            >
              {action.label}
              <action.icon size={17} />
            </Link>
            <Link
              href={`/${lang}/gifts`}
              className="inline-flex items-center gap-2 py-1 text-white hover:underline"
            >
              <Gift size={18} />
              {words[lang].gifts}
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
        {member && (
          <MemberPass
            member={member}
            name={current?.name ?? member.plan_name ?? "Ayubo Family"}
            rank={Math.max(0, currentIndex)}
            lang={lang}
          />
        )}
      </section>
      <AccountShortcuts lang={lang} />
      <section id="plans" className="mt-10 scroll-mt-6 sm:mt-12">
        <h2 className="mb-6 font-serif text-[clamp(2rem,3.5vw,3.5rem)] leading-tight tracking-tight">
          {de ? "Mitgliedschaften" : "Memberships"}
        </h2>
        {!overview ? (
          <Unavailable lang={lang} href={`/${lang}/membership`} />
        ) : !plans.length ? (
          <p>
            {de
              ? "Derzeit sind keine Pläne verfügbar."
              : "No membership plans are available right now."}
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((item, i) => (
              <MembershipCard
                key={item.variant_id}
                item={item}
                lang={lang}
                rank={i}
                signedIn={!!user || !!member}
                canJoin={canJoin}
                current={active && i === currentIndex}
                selected={canJoin && query.plan === String(item.variant_id)}
                renew={!!renew && i === currentIndex}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
