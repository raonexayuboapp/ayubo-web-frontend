"use client";

import { Plus, Eye, Pencil, Trash2, List, ArrowRight } from "lucide-react";

import { title } from "../forms";

export function taskName(op: string, de: boolean) {
  const [method, path] = op.split(" ");
  const [, section, , suffix] = path.split("/");
  const action = suffix ?? path.split("/")[2];
  const labels: Record<string, string[]> = {
    "mark-paid": ["Mark as paid", "Als bezahlt markieren"],
    cancel: ["Cancel", "Stornieren"],
    refund: ["Issue refund", "Rückerstattung"],
    status: ["Update status", "Status ändern"],
    notes: ["Add note", "Notiz hinzufügen"],
    shipments: ["Add shipment", "Sendung hinzufügen"],
    "voucher-codes": ["View voucher codes", "Gutscheincodes anzeigen"],
    "resend-vouchers": ["Resend vouchers", "Gutscheine erneut senden"],
    images: ["Manage images", "Bilder verwalten"],
    customers: ["Find recipients", "Empfänger suchen"],
    send: ["Send notification", "Nachricht senden"],
    assign: ["Assign owner", "Inhaber zuweisen"],
    rates: ["Add rate", "Tarif hinzufügen"],
    stock: ["View inventory", "Bestand anzeigen"],
    "stock-movements": ["Stock history", "Bestandsverlauf"],
    receive: ["Receive stock", "Wareneingang"],
    adjust: ["Adjust stock", "Bestand anpassen"],
    count: ["Stock count", "Inventur"],
    register: ["Register file", "Datei registrieren"],
  };
  const last = path.split("/").at(-1)!;
  const specific = action && labels[last];
  if (specific) return specific[de ? 1 : 0];
  if (method === "GET")
    return path.includes("{id}")
      ? de
        ? "Details anzeigen"
        : "View details"
      : de
        ? "Liste anzeigen"
        : "Browse records";
  if (method === "POST" && section === "media")
    return de ? "Datei hochladen" : "Upload file";
  return (
    (
      {
        POST: de ? "Neu erstellen" : "Create new",
        PATCH: de ? "Eintrag bearbeiten" : "Edit record",
        DELETE: de ? "Eintrag entfernen" : "Remove record",
      } as Record<string, string>
    )[method] ?? title(section)
  );
}

const createLabels: Record<string, [string, string]> = {
  products: ["Add product", "Produkt hinzufügen"],
  categories: ["Add category", "Kategorie hinzufügen"],
  notifications: ["Create notification", "Mitteilung erstellen"],
  "membership-plans": ["Add plan", "Tarif anlegen"],
  "shipping-methods": ["Add shipping method", "Versandart hinzufügen"],
  "tax-rates": ["Add tax rate", "Steuersatz hinzufügen"],
  "stock-locations": ["Add location", "Lagerort hinzufügen"],
  vouchers: ["Issue voucher", "Gutschein ausstellen"],
  "gift-voucher-amounts": ["Add voucher amount", "Gutscheinwert hinzufügen"],
};

export function actionText(op: string, de: boolean) {
  const section = op.split("/")[1];
  if (op === "POST admin/" + section && createLabels[section])
    return createLabels[section][de ? 1 : 0];
  if (op.startsWith("PATCH") && op.endsWith("/{id}"))
    return de ? "Änderungen speichern" : "Save changes";
  if (op.startsWith("DELETE"))
    return section === "products"
      ? de
        ? "Entfernen oder archivieren"
        : "Remove or archive"
      : de
        ? "Löschen"
        : "Delete";
  return taskName(op, de);
}

export function ActionIcon({ op }: { op: string }) {
  const Icon = op.startsWith("DELETE")
    ? Trash2
    : op.startsWith("PATCH")
      ? Pencil
      : op.startsWith("GET")
        ? op.includes("{id}")
          ? Eye
          : List
        : op.includes("{id}")
          ? ArrowRight
          : Plus;
  return <Icon aria-hidden size={16} className="shrink-0" />;
}
