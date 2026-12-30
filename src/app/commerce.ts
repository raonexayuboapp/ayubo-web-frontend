"use server";
import { mobileApi } from "@/services/hosted";
import { cookies } from "next/headers";
import { z } from "zod";
import { adminRoutes } from "@/services/operations";
import { request, ApiError, viewer, sessionCookie } from "@/services/api";
import type { Locale } from "@/i18n/locale";
const publicActions = [
  "POST auth/register",
  "POST auth/verify-email",
  "POST auth/resend-verification",
  "POST auth/forgot-password",
  "POST auth/reset-password",
  "GET courses",
];
const customerActions = [
  "GET profile",
  "PATCH profile",
  "POST auth/change-password",
  "GET addresses",
  "POST addresses",
  "PATCH addresses/{id}",
  "DELETE addresses/{id}",
  "GET orders",
  "GET orders/{id}",
  "POST orders/{id}/pay",
  "POST orders/{id}/cancel",
  "POST payments/{id}/paypal/capture",
  "GET notifications",
  "GET notifications/{id}",
  "GET checkout/vouchers",
  "POST notifications/read-all",
  "POST notifications/{id}/read",
  "GET favourites",
  "POST products/{id}/favourite",
  "DELETE products/{id}/favourite",
  "GET memberships",
  "GET loyalty",
  "GET vouchers",
  "GET vouchers/{id}",
  "POST vouchers/claim",
  "GET course-bookings",
  "GET business/accounts",
  "POST business/applications",
  "POST business/quote",
  "GET shipping/quote",
  "POST checkout/preview",
  "POST checkout",
  "PATCH cart/items/{id}",
  "DELETE cart/items/{id}",
];
export async function invoke(
  lang: Locale,
  operation: string,
  id = 0,
  values: Record<string, unknown> | FormData = {},
) {
  const de = lang === "de";
  try {
    const admin =
      adminRoutes.includes(operation) ||
      operation === "POST admin/products/discount-preview";
    const anonymous = publicActions.includes(operation);
    if (!admin && !anonymous && !customerActions.includes(operation))
      throw new ApiError(403);
    const token = anonymous
      ? undefined
      : (await cookies()).get(sessionCookie)?.value;
    if (!anonymous && !token) throw new ApiError(401);
    if (admin && (await viewer())?.role !== "admin") throw new ApiError(403);
    const [verb, route] = operation.split(" ");
    const method = mobileApi && route === "checkout/preview" ? "GET" : verb;
    if (
      mobileApi &&
      ([
        "admin/commerce",
        "courses",
        "course-bookings",
        "admin/products/discount-preview",
      ].includes(route) ||
        route.startsWith("business/") ||
        (route === "auth/register" &&
          "account_type" in values &&
          values.account_type === "b2b") ||
        (route === "checkout" && "business_account_id" in values))
    )
      throw new ApiError(422);
    if (route.includes("{id}") && (!Number.isSafeInteger(id) || id <= 0))
      throw new ApiError(422);
    const params = new URLSearchParams({ lang: de ? "de" : "en" });
    if (method === "GET")
      for (const [k, v] of Object.entries(values))
        if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
    const body =
      method === "GET" || method === "DELETE"
        ? undefined
        : route === "checkout"
          ? {
              ...values,
              ...(mobileApi ? {} : { channel: "web" }),
              lang: de ? "de" : "en",
            }
          : values;
    const data = await request(
      "/" + route.replace("{id}", String(id)) + "?" + params,
      z.object({ status: z.literal("ok"), data: z.unknown().optional() }),
      token,
      body,
      method,
      lang,
    );
    return { ok: true as const, data: data.data ?? {} };
  } catch (e) {
    const code = e instanceof ApiError ? e.status : 503;
    const error =
      code === 401
        ? de
          ? "Bitte anmelden."
          : "Please sign in."
        : code === 403
          ? de
            ? "Kein Zugriff."
            : "Access denied."
          : e instanceof ApiError &&
              [409, 422].includes(code) &&
              e.message !== "Ayubo API request failed"
            ? e.message
            : (de ? "Anfrage fehlgeschlagen." : "Request failed.") +
              " (" +
              code +
              ")";
    return { ok: false as const, error, code };
  }
}
