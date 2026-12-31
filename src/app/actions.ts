"use server";
import { transferGuest } from "@/services/guest-cart";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  request,
  ApiError,
  login,
  logout,
  sessionCookie,
} from "@/services/api";
import { credentials } from "@/services/credentials";
import type { Locale } from "@/i18n/locale";

export async function signIn(
  lang: Locale,
  input: unknown,
  tab?: string,
  plan?: string,
) {
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return "invalid" as const;
  try {
    const { data } = await login(parsed.data.email, parsed.data.password);
    (await cookies()).set(sessionCookie, data.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: data.expires_in,
    });
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) return "slow" as const;
    if (e instanceof ApiError && [401, 422].includes(e.status))
      return "invalid" as const;
    if (e instanceof ApiError && e.status === 403) return "denied" as const;
    return "offline" as const;
  }
  const base = lang === "en" ? "/en" : "/de";
  const token = (await cookies()).get(sessionCookie)!.value;
  const merge = await transferGuest(lang === "de" ? "de" : "en", token);
  if (merge.pending || (merge.changed && !tab)) redirect(base + "/cart");
  // Setting the session cookie refreshes the current page without losing an open voucher dialog.
  if (tab === "inline") return;
  if (tab === "membership") {
    if (typeof plan === "string" && /^[1-9]\d{0,15}$/.test(plan))
      redirect(`${base}/membership?plan=${plan}#plan-${plan}`);
    redirect(base + "/membership#plans");
  }
  if (tab === "vouchers" || tab === "loyalty" || tab === "notifications")
    redirect(base + "/account?tab=" + tab + "#profile-panel");
  redirect(base + "/account");
}
export async function signOut(lang: Locale) {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  let warning = false;
  if (token) {
    try {
      await logout(token);
    } catch (e) {
      warning = !(e instanceof ApiError && e.status === 401);
    }
  }
  jar.delete(sessionCookie);
  redirect(
    (lang === "en" ? "/en/account" : "/de/account") +
      (warning ? "?local=1" : ""),
  );
}

export async function closeAccount(lang: Locale, password: string) {
  const jar = await cookies(),
    token = jar.get(sessionCookie)?.value;
  if (!token) return 401;
  if (typeof password !== "string" || !password) return 422;
  try {
    await request(
      "/profile",
      z.object({ status: z.literal("ok") }),
      token,
      { password },
      "DELETE",
      lang,
    );
  } catch (error) {
    return error instanceof ApiError ? error.status : 503;
  }
  jar.delete(sessionCookie);
  redirect(lang === "de" ? "/de" : "/en");
}
