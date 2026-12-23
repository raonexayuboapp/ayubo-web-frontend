import "server-only";
import { z } from "zod";
import { cookies } from "next/headers";
import { request, sessionCookie, ApiError } from "./api";
import type { Locale } from "./locale";

const id = z.number().int().positive(),
  cents = z.number().int().nonnegative(),
  currency = z.string().regex(/^[A-Z]{3}$/);
const named = z.object({ id, name: z.string() });
const priced = z.object({
  price_cents: cents,
  original_price_cents: cents.nullish(),
  currency,
  in_stock: z.boolean(),
});
const card = named.extend({
  ...priced.shape,
  price_cents: cents.nullable(),
  image_url: z.string().nullish(),
  variant_count: z.number().optional(),
});
export type Card = z.infer<typeof card>;
type Category = {
  id: number;
  name: string;
  image_url?: string | null;
  children: Category[];
};
const category: z.ZodType<Category> = z.lazy(() =>
  named.extend({
    image_url: z.string().nullish(),
    children: z.array(category),
  }),
);
export function flatten(nodes: Category[]): Category[] {
  return nodes.flatMap((n) => [n, ...flatten(n.children)]);
}
const variant = priced.extend({
  id,
  sku: z.string(),
  pack_quantity: z.number().nullish(),
  unit: z.string().nullish(),
});
const product = named.extend({
  product_type: z.string(),
  description: z.string().nullish(),
  ingredients: z.string().nullish(),
  allergens: z.string().nullish(),
  tax_rate_percent: z.number(),
  variants: z.array(variant),
  images: z.array(z.object({ url: z.string().nullish() })),
  categories: z.array(named),
});
export type Product = z.infer<typeof product>;
const envelope = <T extends z.ZodType>(data: T) =>
  z.object({ status: z.literal("ok"), data });
const cards = z.object({ products: z.array(card) });
export const sorts = ["newest", "name", "price_asc", "price_desc"] as const;
export type Query = Record<string, string | string[] | undefined>;
export function filters(query: Query) {
  const params = new URLSearchParams();
  const { search, category_id, sort, offers, page } = query;
  if (typeof search === "string" && search.trim())
    params.set("search", Array.from(search.trim()).slice(0, 100).join(""));
  if (typeof category_id === "string" && /^[1-9]\d{0,17}$/.test(category_id))
    params.set("category_id", category_id);
  if (typeof sort === "string" && sorts.some((s) => s === sort))
    params.set("sort", sort);
  if (offers === "1") params.set("offers", "1");
  if (typeof page === "string" && /^[1-9]\d{0,4}$/.test(page))
    params.set("page", page);
  return params;
}
export async function list(lang: Locale, query: Query = {}, limit = 12) {
  const params = filters(query);
  params.set("lang", lang);
  params.set("per_page", String(limit));
  return (
    await request(
      "/products?" + params,
      envelope(
        cards.extend({ meta: z.object({ total_pages: id, total: cents }) }),
      ),
    )
  ).data;
}
export async function best(lang: Locale) {
  return (await request("/products/best-sellers?lang=" + lang, envelope(cards)))
    .data.products;
}
export async function categories(lang: Locale) {
  return (
    await request(
      "/categories?lang=" + lang,
      envelope(z.object({ categories: z.array(category) })),
    )
  ).data.categories;
}
export async function detail(lang: Locale, item: string) {
  if (!/^[1-9]\d{0,17}$/.test(item)) throw new ApiError(404);
  return (
    await request(
      "/products/" + item + "?lang=" + lang,
      envelope(z.object({ product })),
    )
  ).data.product;
}
const option = z.object({
  name: z.string(),
  variant_id: id,
  price_cents: cents,
  currency,
  description: z.string().nullish(),
});
export async function options(lang: Locale, membership: boolean) {
  const params = "?lang=" + lang;
  return membership
    ? (
        await request(
          "/membership-plans" + params,
          envelope(z.object({ plans: z.array(option) })),
        )
      ).data.plans
    : (
        await request(
          "/gift-vouchers" + params,
          envelope(z.object({ amounts: z.array(option) })),
        )
      ).data.amounts;
}
export async function basket(lang: Locale) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) throw new ApiError(401);
  const cart = z.object({
    currency,
    items: z.array(
      named.extend({
        quantity: id,
        pack: z.string().nullish(),
        line_total_cents: cents,
      }),
    ),
    totals: z.object({ subtotal_cents: cents }),
  });
  return (
    await request("/cart?lang=" + lang, envelope(z.object({ cart })), token)
  ).data.cart;
}
