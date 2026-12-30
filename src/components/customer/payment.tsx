"use client";

import { useState } from "react";

import { Command, Display, record, type Row } from "../forms";

import type { Locale } from "@/i18n/locale";

import { invoke } from "@/app/commerce";

export function Pay({
  id,
  lang,
  onPaid,
}: {
  id: number;
  lang: Locale;
  onPaid: (order: Row) => void;
}) {
  const [result, set] = useState<Row>({}),
    de = lang === "de",
    action = record(result.action);
  const url = String(action.approval_url ?? "");
  async function update(response: Row) {
    set(response);
    const latest = await invoke(lang, "GET orders/{id}", id);
    if (latest.ok) {
      const order = record(record(latest.data).order);
      if (order.payment_status === "paid") onPaid(order);
    }
  }
  return (
    <div className="space-y-3">
      <Command
        lang={lang}
        operation="POST orders/{id}/pay"
        id={id}
        label={de ? "Bezahlen" : "Pay order"}
        done={update}
      />
      {/^https:\/\/(www\.)?(sandbox\.)?paypal\.com\//i.test(url) && (
        <>
          <a
            className="underline"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            PayPal ↗
          </a>
          <Command
            lang={lang}
            id={Number(record(result.payment).id)}
            operation="POST payments/{id}/paypal/capture"
            label={
              de
                ? "Nach Freigabe Zahlung bestätigen"
                : "Confirm after PayPal approval"
            }
            done={update}
            refresh
          />
        </>
      )}
      {result.payment !== undefined && <Display value={result.payment} />}
      {result.result !== undefined && <Display value={result.result} />}
    </div>
  );
}
