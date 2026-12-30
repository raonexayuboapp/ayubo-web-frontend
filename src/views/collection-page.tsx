import { notFound } from "next/navigation";

// Memberships and gifts have their own routes. Unknown collections are unavailable.
export default function CollectionPage() {
  notFound();
}
