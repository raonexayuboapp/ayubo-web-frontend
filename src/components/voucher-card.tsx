"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Wallet,
  X,
} from "lucide-react";
import { addItem } from "@/app/cart-action";
import { invoke } from "@/app/commerce";
import { copy, type Locale } from "@/i18n/locale";
import type { CatalogueOption } from "@/services/catalogue";
import { price, words } from "@/utils/store";
import { Login } from "./login";
import { Button } from "./ui/button";

type VoucherProps = { lang: Locale; signed: boolean; item?: CatalogueOption };

export function VoucherAction({
  lang,
  signed,
  item,
  label,
  children,
  className,
}: VoucherProps & { label?: string; children: ReactNode; className: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        className={className}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open && (
        <VoucherDialog
          lang={lang}
          signed={signed}
          item={item}
          dismiss={() => setOpen(false)}
        />
      )}
    </>
  );
}

function VoucherDialog({
  lang,
  signed,
  item,
  dismiss,
}: VoucherProps & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const de = lang === "de";
  useEffect(() => {
    const element = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      aria-labelledby={id}
      ref={dialog}
      onClose={(event) => {
        if (!event.currentTarget.open) dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-lg overscroll-contain rounded-t-3xl bg-white text-forest shadow-2xl backdrop:bg-[#071f19]/55 backdrop:backdrop-blur-xs sm:inset-0 sm:m-auto sm:rounded-3xl"
    >
      <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-bold tracking-[.14em] text-primary uppercase">
            <Gift size={20} />
            Ayubo Organics
          </span>
          <button
            type="button"
            className="-mr-2 grid size-10 place-items-center rounded-full bg-primary/10 hover:bg-primary/20"
            aria-label={de ? "Schließen" : "Close"}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h2
          id={id}
          className="mb-5 font-serif text-3xl leading-tight tracking-tight"
        >
          {item
            ? item.name
            : de
              ? "Gutschein einlösen"
              : "Claim a gift voucher"}
        </h2>
        {item ? (
          <Purchase lang={lang} item={item} />
        ) : signed ? (
          <Claim lang={lang} />
        ) : (
          <SignIn
            lang={lang}
            message={
              de
                ? "Melde dich an, um einen Gutschein zu deinem Wallet hinzuzufügen."
                : "Sign in to add a gift voucher to your wallet."
            }
          />
        )}
      </div>
    </dialog>
  );
}

function SignIn({ lang, message }: { lang: Locale; message: string }) {
  return (
    <div className="grid gap-5">
      <p className="text-sm text-forest/75">{message}</p>
      <Login lang={lang} tab="inline" />
      <Link
        className="text-center text-sm font-semibold text-primary underline underline-offset-4"
        href={`/${lang}/register`}
      >
        {lang === "de" ? "Konto erstellen" : "Create account"}
      </Link>
    </div>
  );
}

const maximum = 10;

function Purchase({ lang, item }: { lang: Locale; item: CatalogueOption }) {
  const de = lang === "de";
  const w = words[lang];
  const [quantity, setQuantity] = useState(1);
  const [pending, start] = useTransition();
  const [error, setError] = useState<"sign" | "failed" | "cartCheck">();
  const total = price(quantity * item.price_cents, item.currency, lang);
  function add() {
    setError(undefined);
    start(async () => {
      try {
        setError(await addItem(lang, item.variant_id, quantity, undefined, 0));
      } catch {
        setError("cartCheck");
      }
    });
  }
  return (
    <div className="grid gap-5">
      {item.description && <p>{item.description}</p>}
      {item.benefits?.map(
        (benefit, i) =>
          benefit.description && (
            <p className="text-sm" key={i}>
              {benefit.description}
            </p>
          ),
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary/5 p-4">
        <div>
          <p className="font-semibold">{w.quantity}</p>
          <p className="text-sm text-forest/75">
            {de ? `Max. ${maximum} pro Bestellung` : `Max ${maximum} per order`}
          </p>
        </div>
        <div className="flex items-center rounded-full border border-primary/20 bg-white">
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full enabled:hover:bg-primary/10 disabled:cursor-default disabled:opacity-35"
            disabled={pending || quantity <= 1}
            aria-label={de ? "Menge verringern" : "Decrease quantity"}
            onClick={() => setQuantity(quantity - 1)}
          >
            <Minus size={17} />
          </button>
          <span className="min-w-8 text-center font-semibold tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full enabled:hover:bg-primary/10 disabled:cursor-default disabled:opacity-35"
            disabled={pending || quantity >= maximum}
            aria-label={de ? "Menge erhöhen" : "Increase quantity"}
            onClick={() => setQuantity(quantity + 1)}
          >
            <Plus size={17} />
          </button>
        </div>
      </div>
      <div
        className="flex items-center justify-between gap-3"
        aria-live="polite"
        aria-atomic="true"
      >
        <span>
          {de ? "Gesamt" : "Total"}{" "}
          <span className="text-sm text-forest/70">
            ({quantity} × {price(item.price_cents, item.currency, lang)})
          </span>
        </span>
        <strong className="font-serif text-2xl">{total}</strong>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {w[error]}{" "}
          {error === "sign" && (
            <Link href={`/${lang}/account`} className="underline">
              {copy[lang].login}
            </Link>
          )}
          {error === "cartCheck" && (
            <Link href={`/${lang}/cart`} className="underline">
              {w.cart}
            </Link>
          )}
        </p>
      )}
      <Button type="button" disabled={pending} onClick={add}>
        <ShoppingBag size={18} /> {pending ? "…" : w.add}
      </Button>
    </div>
  );
}

function Claim({ lang }: { lang: Locale }) {
  const de = lang === "de";
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  if (balance !== null) {
    return (
      <div className="grid gap-5">
        <div role="status" className="rounded-2xl bg-primary/10 p-5">
          <CheckCircle2 size={28} className="mb-3 text-primary" />
          <p className="font-semibold">
            {de
              ? "Der Gutschein ist in deinem Wallet."
              : "Your voucher is in your wallet."}
          </p>
          <p className="mt-2">
            {de ? "Gutscheinguthaben" : "Voucher balance"} ·{" "}
            {price(balance, "EUR", lang)}
          </p>
        </div>
        <Button asChild>
          <Link href={`/${lang}/account?tab=vouchers#profile-panel`}>
            <Wallet size={18} />
            {de ? "Wallet öffnen" : "Open my wallet"}
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const code = String(
          new FormData(event.currentTarget).get("code") ?? "",
        ).trim();
        if (!code || pending) return;
        setError("");
        start(async () => {
          try {
            const result = await invoke(lang, "POST vouchers/claim", 0, {
              code,
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            const data = result.data;
            if (
              typeof data === "object" &&
              "claimed" in data &&
              data.claimed === true &&
              "balance_cents" in data &&
              typeof data.balance_cents === "number"
            ) {
              setBalance(data.balance_cents);
            } else
              setError(
                de ? "Bitte prüfe dein Wallet." : "Please check your wallet.",
              );
          } catch {
            setError(copy[lang].offline);
          }
        });
      }}
    >
      <p className="text-sm text-forest/75">
        {de
          ? "Gib deinen Code ein, um den Gutschein zu deinem Wallet hinzuzufügen."
          : "Enter the code you received to add this voucher to your wallet."}
      </p>
      <label>
        {de ? "Gutscheincode" : "Voucher code"}
        <input
          name="code"
          required
          maxLength={40}
          pattern=".*\S.*"
          spellCheck={false}
          autoComplete="off"
          readOnly={pending}
          className="font-mono uppercase tracking-wide"
          placeholder="XXXX-XXXX-XXXX-XXXX"
        />
      </label>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <Button disabled={pending}>
        {pending ? "…" : de ? "Gutschein einlösen" : "Claim voucher"}
      </Button>
    </form>
  );
}
