"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError, sessionCookie } from "@/services/api";
import {
  addGuest,
  guestLines,
  saveLines,
  postItem,
  transferGuest,
} from "@/services/guest-cart";
import type { Locale } from "@/i18n/locale";

export async function addItem(
  lang: Locale,
  variant: number,
  quantity: number,
  company?: number,
  product?: number,
) {
  if (
    !Number.isSafeInteger(variant) ||
    variant < 1 ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 99
  )
    return "failed" as const;
  const token = (await cookies()).get(sessionCookie)?.value;
  const code = lang === "de" ? "de" : "en";
  if (!token) {
    if (company || product === undefined) return "sign" as const;
    try {
      if (!(await addGuest(code, product, variant, quantity)))
        return "failed" as const;
    } catch {
      return "failed" as const;
    }
  } else {
    try {
      await postItem(code, token, variant, quantity);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return "sign" as const;
      if (e instanceof ApiError && e.status < 500) return "failed" as const;
      return "cartCheck" as const;
    }
  }
  redirect(
    "/" +
      code +
      (company && Number.isSafeInteger(company) && company > 0
        ? "/checkout?company=" + company
        : "/cart"),
  );
}

export async function editGuest(lang: Locale, variant: number, form: FormData) {
  const lines = await guestLines();
  const line = lines.find((row) => row.variant === variant);
  if (!line) return;
  if (form.get("action") === "remove")
    await saveLines(lines.filter((row) => row !== line));
  else {
    const quantity = Number(form.get("quantity"));
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    line.quantity = quantity;
    await saveLines(lines);
  }
  redirect(lang === "de" ? "/de/cart" : "/en/cart");
}

export async function retryGuest(lang: Locale) {
  const token = (await cookies()).get(sessionCookie)?.value;
  const code = lang === "de" ? "de" : "en";
  if (token) await transferGuest(code, token, true);
  redirect("/" + code + "/cart");
}
