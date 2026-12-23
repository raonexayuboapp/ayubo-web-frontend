import { notFound } from "next/navigation";

export type Locale = "de" | "en";
export type PageProps = { params: Promise<{ lang: string }> };
export async function locale(params: PageProps["params"]) {
  const { lang } = await params;
  if (lang !== "de" && lang !== "en") notFound();
  return lang;
}
export const copy = {
  de: {
    home: "Startseite",
    shop: "Sortiment",
    account: "Mein Konto",
    admin: "Verwaltung",
    title: "Ein Stück",
    accent: "Sri Lanka.",
    intro: "Entdecke die Aromen Sri Lankas mit Ayubo Organics.",
    browse: "Sortiment entdecken",
    origin: "Teegärten · Sri Lanka",
    switch: "Switch to English",
    login: "Anmelden",
    slow: "Zu viele Versuche. Bitte warte 10 Minuten.",
    logout: "Abmelden",
    email: "E-Mail-Adresse",
    password: "Passwort",
    invalid: "Bitte prüfe deine E-Mail-Adresse und dein Passwort.",
    denied: "Der Zugang ist gesperrt oder noch nicht bestätigt.",
    offline: "Der Dienst ist gerade nicht erreichbar.",
    retry: "Erneut versuchen",
    empty: "Aktuell sind keine Produkte verfügbar.",
    next: "Weiter",
    prev: "Zurück",
    welcome: "Willkommen",
    limited: "Dieses Konto hat keinen Verwaltungszugang.",
    revoked:
      "Lokal abgemeldet. Die Sitzung auf dem Server konnte nicht beendet werden.",
  },
  en: {
    home: "Home",
    shop: "Shop",
    account: "My account",
    admin: "Administration",
    title: "A taste of",
    accent: "Sri Lanka.",
    intro: "Explore the flavours of Sri Lanka with Ayubo Organics.",
    browse: "Explore the shop",
    origin: "Tea gardens · Sri Lanka",
    switch: "Auf Deutsch wechseln",
    login: "Sign in",
    slow: "Too many attempts. Please wait 10 minutes.",
    logout: "Sign out",
    email: "Email address",
    password: "Password",
    invalid: "Check your email address and password.",
    denied: "Access is disabled or your email is not verified.",
    offline: "This service is unavailable right now.",
    retry: "Try again",
    empty: "No products are available right now.",
    next: "Next",
    prev: "Previous",
    welcome: "Welcome",
    limited: "This account has no administrative access.",
    revoked: "Signed out locally. The server session could not be revoked.",
  },
};
