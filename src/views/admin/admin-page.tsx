import { mobileApi } from "@/services/hosted";
import { AdminPanel } from "@/components/admin";
import { invoke } from "@/app/commerce";
import type { Row } from "@/components/forms";
import { redirect } from "next/navigation";
import { viewer } from "@/services/api";
import { copy, locale, type PageProps } from "@/i18n/locale";

export async function AdminPage({
  params,
  section = "commerce",
}: PageProps & { section?: string }) {
  const lang = await locale(params),
    t = copy[lang];
  const user = await viewer().catch(() => undefined);
  if (user === null) redirect("/" + lang + "/account");
  if (!user || user.role !== "admin")
    return (
      <section className="panel" role="alert">
        {user ? t.limited : t.offline}
      </section>
    );
  const dashboard = mobileApi
    ? {
        ok: true as const,
        data: {
          summary: Object.fromEntries(
            await Promise.all(
              ["orders", "products"].map(async (section) => {
                const response = await invoke(lang, "GET admin/" + section, 0, {
                  per_page: 1,
                });
                const total = response.ok
                  ? (response.data as { meta?: { total?: number } }).meta?.total
                  : null;
                return [section, typeof total === "number" ? total : null];
              }),
            ),
          ),
        },
      }
    : await invoke(lang, "GET admin/commerce");
  return (
    <section className="wrap">
      <h1>
        {mobileApi
          ? lang === "de"
            ? "Admin-Konsole"
            : "Admin Console"
          : t.admin}
      </h1>
      <p className="mb-5">{user.email}</p>
      {dashboard.ok ? (
        <AdminPanel
          key={section}
          initialSection={section}
          actor={{ id: user.id, email: user.email }}
          lang={lang}
          initial={dashboard.data as Row}
        />
      ) : (
        <p role="alert">{dashboard.error}</p>
      )}
    </section>
  );
}
