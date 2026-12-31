import Image from "next/image";
import { MapPin, Sprout } from "lucide-react";
import type { Locale } from "@/i18n/locale";
export function AuthPanel({
  lang,
  wide = false,
  title,
  subtitle,
  heading,
  children,
}: {
  lang: Locale;
  wide?: boolean;
  title: string;
  subtitle?: string;
  heading?: React.Ref<HTMLHeadingElement>;
  children: React.ReactNode;
}) {
  const de = lang === "de";
  return (
    <section
      className={
        "panel my-6 max-w-lg gap-0 overflow-hidden p-0 shadow-xl shadow-black/5 md:my-12 " +
        (wide
          ? "sm:max-w-2xl lg:max-w-6xl lg:grid-cols-[38%_1fr]"
          : "md:max-w-5xl md:grid-cols-[45%_1fr]")
      }
    >
      <div className="relative flex min-h-28 items-end bg-forest">
        <Image
          src="/assets/images/pepper-plantation.jpg"
          alt=""
          fill
          sizes={
            wide
              ? "(max-width: 1023px) min(92vw, 672px), 438px"
              : "(max-width: 767px) 92vw, (max-width: 1120px) 42vw, 461px"
          }
          className="object-cover"
          loading="eager"
        />
        <p className="relative flex w-full items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-6 pt-16 pb-4 text-xs font-medium tracking-wide text-white md:p-8 md:pt-32 md:text-sm">
          <MapPin size={16} aria-hidden />
          {de ? "Pfefferplantage · Sri Lanka" : "Pepper plantation · Sri Lanka"}
        </p>
      </div>
      <div
        className={
          "mx-auto grid min-w-0 w-full content-center gap-6 px-5 py-7 sm:p-10 lg:py-12 " +
          (wide ? "max-w-2xl" : "max-w-[30rem]")
        }
      >
        <div className="text-center">
          <div className="mb-3 flex items-center justify-center gap-3 text-primary before:h-px before:w-10 before:bg-gold after:h-px after:w-10 after:bg-gold">
            <Sprout size={30} strokeWidth={1.5} aria-hidden />
          </div>
          <h1
            ref={heading}
            tabIndex={heading ? -1 : undefined}
            className="text-[clamp(2rem,3.5vw,2.75rem)] leading-tight"
          >
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-sm text-forest/75">{subtitle}</p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
