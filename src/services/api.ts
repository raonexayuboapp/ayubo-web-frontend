import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

export class ApiError extends Error {
  constructor(readonly status: number) {
    super("Ayubo API request failed");
  }
}
export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  token?: string,
  body?: object,
  method = body ? "POST" : "GET",
  language?: "de" | "en",
) {
  try {
    const base = new URL(
      process.env.AYUBO_API_URL || "http://127.0.0.1:8000/api",
    );
    if (
      base.protocol !== "https:" &&
      !(
        base.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(base.hostname)
      )
    )
      throw new ApiError(503);
    const result = await fetch(base.href.replace(/\/$/, "") + path, {
      method,
      headers: {
        Accept: path.endsWith("/receipt")
          ? "application/pdf"
          : "application/json",
        ...(language ? { "Accept-Language": language } : {}),
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body && !(body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) {
      const err = new ApiError(result.status);
      if (result.status === 422 || result.status === 409) {
        const json = await result.json().catch(() => null);
        err.message =
          Object.values(json?.errors ?? {}).join(" ") ||
          json?.message ||
          err.message;
      }
      throw err;
    }
    return schema.parse(
      result.headers.get("content-type")?.includes("application/pdf")
        ? await result.arrayBuffer()
        : await result.json(),
    );
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError(503);
  }
}
const ok = z.object({ status: z.literal("ok") });
export const sessionCookie = "ayubo_session";
export const login = (email: string, password: string) =>
  request(
    "/auth/login",
    ok.extend({
      data: z.object({
        token: z.string().regex(/^[a-f0-9]{64}$/),
        expires_in: z.number().int().positive(),
      }),
    }),
    undefined,
    { email, password },
  );
export const logout = (token: string) => request("/auth/logout", ok, token, {});
export async function viewer() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  try {
    const response = await request(
      "/me",
      ok.extend({
        data: z.object({
          user: z.object({
            id: z.coerce.number().optional(),
            first_name: z.string().nullish(),
            email: z.string(),
            role: z.string(),
          }),
        }),
      }),
      token,
    );
    return response.data.user;
  } catch (e) {
    if (e instanceof ApiError && [401, 403].includes(e.status)) return null;
    throw e;
  }
}
