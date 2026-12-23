"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError, request, sessionCookie } from "@/lib/api";
import type { Locale } from "@/lib/locale";

export async function addItem(
  lang: Locale,
  variant: number,
  quantity: number,
  company?: number,
) {
  const body = z
    .object({
      variant_id: z.number().int().positive(),
      quantity: z.number().int().min(1).max(99),
    })
    .safeParse({ variant_id: variant, quantity });
  if (!body.success) return "failed" as const;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return "sign" as const;
  const code = lang === "de" ? "de" : "en";
  try {
    await request(
      "/cart/items?lang=" + code,
      z.object({
        status: z.literal("ok"),
        data: z.object({ cart: z.object({ items: z.array(z.unknown()) }) }),
      }),
      token,
      body.data,
    );
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return "sign" as const;
    if (e instanceof ApiError && e.status < 500) return "failed" as const;
    return "basketCheck" as const;
  }
  redirect(
    "/" +
      code +
      (company && Number.isSafeInteger(company) && company > 0
        ? "/checkout?company=" + company
        : "/cart"),
  );
}
