import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CircleHelp,
  Gift,
  Leaf,
  ShoppingBag,
  Ticket,
  Wallet,
} from "lucide-react";
import { OfferCard } from "@/components/offer-card";
import { VoucherAction } from "@/components/voucher-card";
import { Unavailable } from "@/components/catalogue";
import { viewer } from "@/services/api";
import { giftOptions } from "@/services/catalogue";
import { locale, type Locale, type PageProps } from "@/i18n/locale";
import { price, words } from "@/utils/store";

function GiftHero({ lang }: { lang: Locale }) {
  const de = lang === "de";
  return (
    <section className="relative isolate flex flex-col justify-center overflow-hidden rounded-[1.6rem] bg-[linear-gradient(110deg,#f8e9d8,#f7eae0_60%,#eadacb)] text-forest [[data-theme=dark]_&]:bg-[linear-gradient(110deg,#2c2420,#42322c_60%,#695340)] md:min-h-[clamp(21rem,29vw,26rem)]">
      <div
        aria-hidden="true"
        className="relative h-[clamp(13rem,62vw,19rem)] md:absolute md:inset-0 md:h-auto"
      >
        <Image
          src="/assets/images/harmonie-set-for-her.webp"
          alt=""
          preload
          width={500}
          height={500}
          className="absolute top-0 right-0 h-[107%] w-auto max-w-none [mask-image:linear-gradient(90deg,transparent,black_18%)] max-md:[mask-image:linear-gradient(90deg,transparent,black_22%),linear-gradient(0deg,transparent,black_12%)] max-md:[mask-composite:intersect]"
        />
        <div className="absolute bottom-[10%] left-[6%] aspect-[1.67] w-[43%] -rotate-[11deg] rounded-[1em] text-[min(1.96vw,.9rem)] shadow-[0_16px_25px_-8px_#61391359] md:bottom-[19%] md:left-auto md:right-[26%] md:w-[23%] md:text-[min(1.02vw,.94rem)]">
          <OfferCard lang={lang} />
        </div>
      </div>
      <div className="relative px-6 pt-5 pb-8 sm:px-10 md:w-[53%] md:py-9 md:pr-8 lg:pr-10 lg:pl-14">
        <p className="flex items-center gap-3 text-xs font-bold tracking-[.17em] text-[#875125] uppercase [[data-theme=dark]_&]:text-[#f3cd94]">
          <Gift size={20} strokeWidth={1.7} /> {words[lang].gifts}
        </p>
        <h1 className="mt-4 text-[clamp(1.95rem,9.4vw,2.7rem)] md:text-[min(4.9vw,4.6rem)] leading-[1.04] tracking-[-.045em]">
          {de ? "Freude " : "The gift of "}
          <em className="text-[#96512f] [[data-theme=dark]_&]:text-[#f3cd94]">
            {de ? "schenken" : "wellness"}
          </em>
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-forest/85 lg:text-lg">
          {de
            ? "Mit einem Ayubo-Gutschein wählen deine Liebsten selbst ihre Lieblingstees und Gewürze aus Sri Lanka."
            : "Let them choose their favourite teas, spices and pantry essentials from Sri Lanka."}
        </p>
        <a
          className="mt-6 inline-flex min-h-12 items-center gap-4 rounded-full bg-forest px-6 text-sm font-semibold text-white transition hover:bg-primary"
          href="#vouchers"
        >
          {de ? "Gutscheine entdecken" : "Explore vouchers"}{" "}
          <ArrowDown size={17} />
        </a>
      </div>
    </section>
  );
}

function Guide({ lang }: { lang: Locale }) {
  const de = lang === "de";
  const steps = [
    {
      icon: Ticket,
      title: de ? "Betrag wählen" : "Choose an amount",
      text: de
        ? "Wähle den Gutscheinwert und lege die Anzahl fest."
        : "Pick a value and choose how many vouchers you’d like.",
    },
    {
      icon: ShoppingBag,
      title: de ? "Kauf abschließen" : "Check out",
      text: de
        ? "Lege die Gutscheine in deinen Warenkorb und schließe die Bestellung ab."
        : "Add your vouchers to the cart and complete your purchase.",
    },
    {
      icon: Gift,
      title: de ? "Code verschenken" : "Share the code",
      text: de
        ? "Öffne nach der Zahlung dein Wallet und gib den Gutscheincode an die beschenkte Person weiter."
        : "After payment, open your wallet and share the voucher code with your recipient.",
    },
  ];
  return (
    <section id="how-it-works" className="mt-12 scroll-mt-6 sm:mt-16">
      <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
        {de ? "So funktioniert’s" : "How it works"}
      </h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li className="flex gap-4" key={title}>
            <span className="grid size-12 shrink-0 place-items-center rounded-full border border-primary/20 bg-white text-primary">
              <Icon size={22} strokeWidth={1.6} />
            </span>
            <div>
              <h3 className="text-lg font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-forest/75">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <div className="relative isolate mt-10 overflow-hidden rounded-3xl bg-[#12382c] p-7 text-white sm:mt-14 sm:p-10 lg:px-14">
        <Image
          fill
          src="/assets/images/tea-plantation.jpg"
          alt=""
          sizes="(max-width: 1458px) 92vw, 1312px"
          className="-z-20 object-cover object-[70%_60%]"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#082f25fc,#082f25d9_40%,#082f2522_86%)] max-sm:bg-[#082f25bf]" />
        <Leaf className="mb-4 text-[#f6d892]" size={26} strokeWidth={1.6} />
        <h3 className="font-serif text-3xl tracking-tight sm:text-4xl">
          {de ? "Ein Geschenk nach ihrem Geschmack" : "A gift for every taste"}
        </h3>
        <p className="mt-3 max-w-md leading-relaxed text-white/95">
          {de
            ? "Deine Liebsten wählen zwischen Ceylon-Zimt, Tee und vielem mehr. Restguthaben bleibt für den nächsten Einkauf im Wallet."
            : "From Ceylon cinnamon to a new favourite tea, the choice is theirs. Any unused balance stays in their wallet for another order."}
        </p>
        <a
          href="#vouchers"
          className="mt-5 inline-flex min-h-11 items-center gap-3 rounded-full bg-[#fff0c9] px-5 text-sm font-semibold text-[#103529] transition hover:bg-[#fff9ec]"
        >
          {de ? "Gutschein wählen" : "Choose a voucher"} <ArrowUp size={16} />
        </a>
      </div>
    </section>
  );
}

const shortcut =
  "group relative flex min-w-0 flex-col gap-3 rounded-2xl border border-primary/15 bg-white p-4 text-left transition hover:border-primary/40 hover:shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-5";
const chevron =
  "ml-auto shrink-0 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-1 max-sm:absolute max-sm:top-6 max-sm:right-3";

export default async function GiftsPage({ params }: PageProps) {
  const lang = await locale(params);
  const de = lang === "de";
  const [user, vouchers] = await Promise.all([
    viewer().catch(() => null),
    giftOptions(lang).catch(() => null),
  ]);
  return (
    <div className="mx-auto mb-12 w-[92%] max-w-[82rem] sm:w-[90%] lg:mt-3">
      <GiftHero lang={lang} />
      <nav
        aria-label={de ? "Gutscheinkonto" : "Voucher account"}
        className="mt-4 grid grid-cols-2 gap-3 sm:gap-5"
      >
        <Link
          href={`/${lang}/account?tab=vouchers#profile-panel`}
          className={shortcut}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary sm:size-12">
            <Wallet size={23} strokeWidth={1.7} />
          </span>
          <span>
            <span className="block font-semibold sm:text-lg">
              {de ? "Mein Wallet" : "My wallet"}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-forest/70 sm:text-sm">
              {de
                ? "Gutscheine und Guthaben ansehen"
                : "View your vouchers and balances"}
            </span>
          </span>
          <ChevronRight size={19} className={chevron} />
        </Link>
        <VoucherAction lang={lang} signed={!!user} className={shortcut}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f8edcf] text-[#916617] sm:size-12">
            <Ticket size={23} strokeWidth={1.7} />
          </span>
          <span>
            <span className="block font-semibold sm:text-lg">
              {de ? "Code einlösen" : "Claim a code"}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-forest/70 sm:text-sm">
              {de
                ? "Gutschein zum Wallet hinzufügen"
                : "Add a gift voucher to your wallet"}
            </span>
          </span>
          <ChevronRight size={19} className={chevron} />
        </VoucherAction>
      </nav>
      <section id="vouchers" className="mt-10 scroll-mt-6 sm:mt-12">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 sm:mb-6">
          <h2 className="font-serif text-[clamp(2rem,3.6vw,3.5rem)] leading-tight tracking-tight">
            {de ? "Gutschein wählen" : "Choose your voucher"}
          </h2>
          <a
            className="inline-flex items-center gap-2 py-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            href="#how-it-works"
          >
            <CircleHelp size={16} />
            {de ? "So funktioniert’s" : "How it works"}
          </a>
        </div>
        {!vouchers ? (
          <Unavailable lang={lang} href={`/${lang}/gifts`} />
        ) : !vouchers.length ? (
          <p>
            {de
              ? "Derzeit sind keine Gutscheine verfügbar."
              : "No gift vouchers are available right now."}
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 md:gap-3 lg:gap-5">
            {vouchers.map((item, index) => (
              <VoucherAction
                key={item.variant_id}
                item={item}
                lang={lang}
                signed={!!user}
                label={`${de ? "Gutschein auswählen" : "Select voucher"} · ${price(item.price_cents, item.currency, lang)}`}
                className="group min-w-0 rounded-[1.25rem] shadow-[0_8px_18px_-14px_#502d2055] hover:shadow-md motion-safe:transition motion-safe:hover:-translate-y-1"
              >
                <OfferCard item={item} index={index} lang={lang} />
              </VoucherAction>
            ))}
          </div>
        )}
      </section>
      <Guide lang={lang} />
    </div>
  );
}
