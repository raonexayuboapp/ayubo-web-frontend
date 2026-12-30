import { cookies } from "next/headers";
import { request, sessionCookie, viewer } from "@/services/api";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params,
    admin = new URL(req.url).searchParams.get("admin") === "1";
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^\d{1,18}$/.test(id))
    return new Response(null, { status: 401 });
  try {
    if (admin && (await viewer())?.role !== "admin")
      return new Response(null, { status: 403 });
    const pdf = await request(
      (admin ? "/admin" : "") + "/orders/" + id + "/receipt",
      z.instanceof(ArrayBuffer),
      token,
      undefined,
      "GET",
      new URL(req.url).searchParams.get("lang") === "en" ? "en" : "de",
    );
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=receipt-" + id + ".pdf",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
