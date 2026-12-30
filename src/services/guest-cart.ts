import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import type { Locale } from "@/i18n/locale";
import { request } from "./api";
import { detail, giftOptions } from "./catalogue";

const key = "ayubo_guest_cart";
const integer = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const schema = z.object({
  product: integer.or(z.literal(0)), // zero denotes a gift voucher
  variant: integer,
  quantity: integer.max(99),
  held: z.boolean().optional(),
});
export type GuestLine = z.infer<typeof schema>;

export async function guestLines(): Promise<GuestLine[]> {
  const raw = (await cookies()).get(key)?.value;
  if (!raw || raw.length > 3800) return [];
  try {
    const rows = schema.array().max(40).parse(JSON.parse(raw));
    return [...new Map(rows.map((row) => [row.variant, row])).values()];
  } catch {
    return [];
  }
}

export async function saveLines(lines: GuestLine[]) {
  const jar = await cookies();
  if (!lines.length) {
    jar.delete(key);
    return;
  }
  const raw = JSON.stringify(lines);
  if (
    lines.length > 40 ||
    encodeURIComponent(
      JSON.stringify(lines.map((line) => ({ ...line, held: true }))),
    ).length > 3800
  )
    throw new Error("Guest cart full");
  jar.set(key, raw, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 86400,
  });
}

export async function guestProduct(lang: Locale, line: GuestLine) {
  if (!line.product) {
    const gift = (await giftOptions(lang)).find(
      (v) => v.variant_id === line.variant,
    );
    if (!gift) return null;
    return {
      name: gift.name,
      image: undefined,
      price: gift.price_cents,
      currency: gift.currency,
      max: 10,
    };
  }
  const product = await detail(lang, String(line.product));
  const v = product.variants.find((v) => v.id === line.variant);
  if (!v || !v.in_stock) return null;
  const pack =
    v.pack_quantity != null
      ? v.pack_quantity.toLocaleString(lang) + " " + (v.unit ?? "")
      : v.sku;
  return {
    name: product.name + " · " + pack,
    image: product.images[0]?.url,
    price: v.price_cents,
    currency: v.currency,
    max:
      product.product_type === "physical"
        ? 99
        : product.product_type === "membership"
          ? 1
          : 10,
  };
}

export async function addGuest(
  lang: Locale,
  product: number,
  variant: number,
  quantity: number,
) {
  const line = schema.parse({ product, variant, quantity });
  const lines = await guestLines();
  const existing = lines.find((row) => row.variant === variant);
  const info = await guestProduct(lang, line);
  line.quantity += existing?.quantity ?? 0;
  if (!info || line.quantity > info.max || existing?.held) return false;
  await saveLines([...lines.filter((row) => row.variant !== variant), line]);
  return true;
}

export async function postItem(
  lang: Locale,
  token: string,
  variant: number,
  quantity: number,
) {
  await request(
    "/cart/items?lang=" + lang,
    z.object({
      status: z.literal("ok"),
      data: z.object({ cart: z.object({ items: z.array(z.unknown()) }) }),
    }),
    token,
    { variant_id: variant, quantity },
  );
}

// Only replay new lines. A network failure can mean the write succeeded,
// so leave uncertain lines for explicit review instead of replaying on login.
export async function transferGuest(
  lang: Locale,
  token: string,
  retry = false,
) {
  const lines = await guestLines();
  if (!lines.length) return { changed: false, pending: false };
  const pending: GuestLine[] = [];
  for (const line of lines) {
    if (line.held && !retry) {
      pending.push(line);
      continue;
    }
    try {
      await postItem(lang, token, line.variant, line.quantity);
    } catch {
      pending.push({ ...line, held: true });
    }
  }
  await saveLines(pending);
  return { changed: true, pending: pending.length > 0 };
}
