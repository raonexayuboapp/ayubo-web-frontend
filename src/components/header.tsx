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
  Bell,
  ShieldCheck,
  Search,
  Menu,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { words } from "@/utils/store";
import { invoke } from "@/app/commerce";
import { inboxChanged, openInbox } from "@/utils/inbox-events";
import { record } from "./forms";

export function Header({
  lang,
  signedIn,
  isAdmin,
}: {
  lang: Locale;
  signedIn: boolean;
  isAdmin: boolean;
}) {
  const path = usePathname(),
    t = copy[lang],
    w = words[lang],
    base = "/" + lang;
  const [panel, set] = useState(""),
    other = lang === "en" ? "de" : "en";
  const [badge, setBadge] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    let request = 0;
    async function refresh() {
      if (document.visibilityState === "hidden") return;
      const current = ++request;
      const result = await invoke(lang, "GET notifications/unread").catch(
        () => null,
      );
      if (active && current === request && result?.ok) {
        const count = Number(record(result.data).badge ?? 0);
        setBadge(Number.isFinite(count) ? Math.max(0, count) : 0);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20_000);
    window.addEventListener(inboxChanged, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener(inboxChanged, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [lang, signedIn, path]);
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
      className="relative z-30 flex h-20 items-center justify-between gap-2 px-3 sm:px-[5vw] text-sm font-semibold lg:h-24"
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
        className="xl:hidden"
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
          className="w-16 sm:w-20 lg:w-28"
          priority
        />
      </Link>
      <nav className="hidden items-center gap-4 whitespace-nowrap xl:flex 2xl:gap-8">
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
      <div className="flex items-center gap-1.5 sm:gap-3 xl:gap-4">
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
        <Link
          aria-label={
            (lang === "de" ? "Benachrichtigungen" : "Notifications") +
            (signedIn && badge > 0
              ? `, ${badge} ${lang === "de" ? "neu" : "new"}`
              : "")
          }
          href={base + "/account?tab=notifications#profile-panel"}
          className="relative inline-flex shrink-0 items-center justify-center"
          onClick={(event) => {
            if (
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              !event.altKey &&
              path === base + "/account" &&
              document.getElementById("profile-panel")
            ) {
              event.preventDefault();
              window.dispatchEvent(new Event(openInbox));
              document
                .getElementById("profile-panel")
                ?.scrollIntoView({ block: "start" });
            }
          }}
        >
          <Bell size={20} aria-hidden />
          {signedIn && badge > 0 && (
            <span
              aria-hidden
              className="absolute -right-2 -top-2 grid min-w-4 place-items-center rounded-full bg-red-700 px-1 text-[10px] leading-4 font-bold text-white ring-2 ring-cream"
            >
              {badge > 99 ? "99+" : badge}
            </span>
          )}
        </Link>
        <Link aria-label={t.account} href={base + "/account"}>
          <UserRound size={20} />
        </Link>
        <Link aria-label={w.cart} href={base + "/cart"}>
          <ShoppingBag size={21} />
        </Link>
        {isAdmin && (
          <Link
            aria-label={t.admin}
            title={t.admin}
            href={base + "/admin"}
            className="admin-nav-icon ml-1 inline-flex shrink-0 items-center justify-center border-l border-primary/30 pl-3 transition-colors sm:ml-2 sm:pl-4"
            aria-current={path.startsWith(base + "/admin") ? "page" : undefined}
          >
            <ShieldCheck size={21} aria-hidden />
          </Link>
        )}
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
