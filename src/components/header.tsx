"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Moon,
  Sun,
  UserRound,
  ShoppingBag,
  Search,
  Menu,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { words } from "@/utils/store";

export function Header({ lang }: { lang: Locale }) {
  const path = usePathname(),
    t = copy[lang],
    w = words[lang],
    base = "/" + lang;
  const [panel, set] = useState(""),
    other = lang === "en" ? "de" : "en";
  useEffect(() => {
    try {
      document.documentElement.dataset.theme =
        localStorage.getItem("ayubo-theme") ?? "light";
    } catch {}
  }, []);
  const toggle = (key: string) => set(panel === key ? "" : key);
  const links = [
    ["", t.home],
    ["/shop", t.shop],
    ["/membership", "Ayubo Family"],
    ["/gifts", lang === "en" ? "Gift Vouchers" : w.gifts],
    ["/courses", lang === "en" ? "Cooking Courses" : w.courses],
    ["#contact", lang === "en" ? "Contact Us" : "Kontakt"],
  ];
  return (
    <header
      className="relative z-30 flex h-20 items-center justify-between gap-2 px-[5vw] text-sm font-semibold lg:h-24"
      onKeyDown={(e) => {
        if (e.key === "Escape") set("");
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) set("");
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set("");
      }}
    >
      <button
        aria-label={w.menu}
        aria-expanded={panel === "mobile"}
        className="lg:hidden"
        onClick={() => toggle("mobile")}
      >
        {panel === "mobile" ? <X /> : <Menu />}
      </button>
      <Link href={base} aria-label={"Ayubo Organics · " + t.home}>
        <Image
          unoptimized
          src="/ayubo-organics-2cc0c9c5.png"
          alt="Ayubo Organics"
          width={110}
          height={62}
          className="w-20 lg:w-28"
          priority
        />
      </Link>
      <nav className="hidden items-center gap-4 whitespace-nowrap lg:flex xl:gap-8">
        {links.map(([route, label]) => (
          <Link
            key={route}
            href={route === "#contact" ? route : base + route}
            aria-current={path === base + route ? "page" : undefined}
            className="py-2 decoration-gold decoration-2 underline-offset-8 aria-[current]:underline"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-2 sm:gap-3 xl:gap-5">
        <button
          aria-label={t.switch}
          lang={other}
          className="uppercase"
          onClick={() =>
            location.assign(
              path.replace(/^\/(de|en)/, "/" + other) +
                location.search +
                location.hash,
            )
          }
        >
          {other}
        </button>
        <button
          aria-label={w.search}
          aria-expanded={panel === "search"}
          onClick={() => toggle("search")}
        >
          <Search size={20} />
        </button>
        <button
          className="theme-toggle"
          aria-label={lang === "de" ? "Farbschema wechseln" : "Switch theme"}
          onClick={() => {
            const root = document.documentElement;
            root.dataset.theme =
              root.dataset.theme === "dark" ? "light" : "dark";
            try {
              localStorage.setItem("ayubo-theme", root.dataset.theme);
            } catch {}
          }}
        >
          <Moon size={18} />
          <Sun size={18} />
        </button>
        <Link aria-label={t.account} href={base + "/account"}>
          <UserRound size={20} />
        </Link>
        <Link aria-label={w.cart} href={base + "/cart"}>
          <ShoppingBag size={21} />
        </Link>
      </div>
      {panel && (
        <div className="absolute inset-x-0 top-full max-h-[75vh] overflow-auto bg-cream px-[6vw] pt-4 pb-8 shadow-xl">
          {panel === "search" ? (
            <form
              action={base + "/shop"}
              className="mx-auto flex max-w-3xl items-center gap-4"
            >
              <input
                autoFocus
                required
                name="search"
                type="search"
                aria-label={w.search}
                placeholder={w.search}
                maxLength={100}
              />
              <button aria-label={w.search}>
                <Search />
              </button>
            </form>
          ) : (
            <nav className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-3">
              {panel === "mobile" &&
                links.map(([route, label]) => (
                  <Link
                    key={route}
                    href={route === "#contact" ? route : base + route}
                  >
                    {label}
                  </Link>
                ))}
            </nav>
          )}
        </div>
      )}
    </header>
  );
}
