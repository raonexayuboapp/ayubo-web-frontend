import { AdminPage } from "@/views/admin/admin-page";
import type { PageProps } from "@/i18n/locale";

export default function Page(props: PageProps) {
  return <AdminPage {...props} section="gift-voucher-amounts" />;
}
