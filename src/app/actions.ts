"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError, login, logout, sessionCookie } from "@/lib/api";
import { credentials } from "@/lib/credentials";
import type { Locale } from "@/lib/locale";

export async function signIn(lang: Locale, input: unknown) {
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
  redirect(lang === "en" ? "/en/account" : "/de/account");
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
