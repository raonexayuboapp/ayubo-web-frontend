import { locale, type PageProps } from "@/i18n/locale";
import { Registration } from "@/components/registration";
export default async function Register({
  params,
  searchParams,
}: PageProps & { searchParams: Promise<{ step?: string }> }) {
  const lang = await locale(params),
    { step } = await searchParams;
  const initial = step === "forgot" || step === "verify" ? step : "register";
  return <Registration key={initial} lang={lang} initial={initial} />;
}
