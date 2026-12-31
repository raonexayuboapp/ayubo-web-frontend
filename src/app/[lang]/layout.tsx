import { cookies } from "next/headers";
import { sessionCookie, viewer } from "@/services/api";
import { mobileApi } from "@/services/hosted";
import { ApiProfile } from "@/providers/api-profile";
import "@/styles/globals.css";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, ArrowUpRight, Mail } from "lucide-react";
import { Header } from "@/components/header";
import { copy, locale, type PageProps } from "@/i18n/locale";
import { words } from "@/utils/store";
export const metadata = {
  title: "Ayubo Organics",
  icons: { icon: "/ayubo-organics-2cc0c9c5.png" },
};
export default async function Layout({
  children,
  params,
}: PageProps & { children: React.ReactNode }) {
  const lang = await locale(params),
    base = "/" + lang,
    de = lang === "de",
    t = copy[lang],
    w = words[lang],
    email = process.env.AYUBO_CONTACT_EMAIL?.trim();
  const signedIn = Boolean((await cookies()).get(sessionCookie)?.value);
  const user = signedIn ? await viewer().catch(() => null) : null;
  const menus = [
    {
      title: de ? "Entdecken" : "Explore",
      links: [
        ["", t.home],
        ["/shop", t.shop],
        ["/categories", w.categories],
        ["/membership", "Ayubo Family"],
        ["/gifts", w.gifts],
        ["/courses", w.courses],
      ],
    },
    {
      title: t.account,
      links: [
        ["/account", t.account],
        ["/register", de ? "Registrieren" : "Create account"],
        ["/cart", w.cart],
        ["/trade", w.trade],
        [
          "/register?step=forgot",
          de ? "Passwort vergessen?" : "Forgot password?",
        ],
      ],
    },
  ];
  return (
    <html lang={lang}>
      <body id="top" className="flex min-h-screen flex-col">
        <Header
          lang={lang}
          signedIn={signedIn}
          isAdmin={user?.role === "admin"}
        />
        <main className="grow">
          <ApiProfile value={mobileApi}>{children}</ApiProfile>
        </main>
        <footer className="mt-16 bg-forest px-[6vw] text-sm text-cream">
          <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
              <div className="col-span-2 lg:col-span-1">
                <Link
                  href={base}
                  className="brand-mark inline-flex rounded-2xl bg-cream px-5 py-3"
                >
                  <Image
                    unoptimized
                    src="/ayubo-organics-2cc0c9c5.png"
                    alt="Ayubo Organics"
                    width={132}
                    height={75}
                  />
                </Link>
                <p className="mt-5 max-w-56 text-base leading-relaxed text-cream/80">
                  {t.intro}
                </p>
              </div>
              {menus.map((menu) => (
                <nav
                  key={menu.title}
                  aria-label={menu.title}
                  className="flex min-w-0 flex-col items-start gap-3 [overflow-wrap:anywhere]"
                >
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-[#e8cb7c]">
                    {menu.title}
                  </h2>
                  {menu.links.map(([path, label]) => (
                    <Link
                      className="text-cream/90 hover:text-white"
                      key={path}
                      href={base + path}
                    >
                      {label}
                    </Link>
                  ))}
                </nav>
              ))}
              <div className="col-span-2 lg:col-span-1" id="contact">
                <h2 className="text-xs font-semibold uppercase tracking-[.16em] text-[#e8cb7c]">
                  {de ? "Kontakt" : "Contact us"}
                </h2>
                <p className="my-5 font-serif text-2xl">
                  {de
                    ? "Fragen zu deiner Bestellung?"
                    : "Questions about your order?"}
                </p>
                <a
                  className="inline-flex max-w-full items-center gap-2 rounded-full border border-cream/40 px-4 py-3 hover:bg-white/10"
                  href={
                    email ? "mailto:" + email : "https://ayubo-organics.de/"
                  }
                >
                  {email ? <Mail size={16} /> : null}
                  <span className="break-all">
                    {email || "ayubo-organics.de"}
                  </span>
                  <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/20 py-6 text-xs text-cream/80">
              <span>© {new Date().getFullYear()} Ayubo Organics</span>
              <a href="#top" className="flex items-center gap-2">
                {de ? "Nach oben" : "Back to top"}
                <ArrowUp size={16} />
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
