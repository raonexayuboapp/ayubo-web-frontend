"use client";
import { useState, useId } from "react";
import { Eye, EyeOff } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
export function PasswordField({
  lang,
  current = false,
  ...props
}: React.ComponentProps<"input"> & { lang: Locale; current?: boolean }) {
  const [visible, toggle] = useState(false),
    id = useId(),
    de = lang === "de",
    confirm = props.name?.endsWith("_confirmation");
  const label = confirm
    ? de
      ? "Passwort bestätigen"
      : "Confirm password"
    : props.name === "current_password"
      ? de
        ? "Aktuelles Passwort"
        : "Current password"
      : props.name === "new_password"
        ? de
          ? "Neues Passwort"
          : "New password"
        : copy[lang].password;
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          {...props}
          id={id}
          required
          className="pr-14"
          type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"}
        />
        <button
          type="button"
          aria-label={
            label +
            " " +
            (visible ? (de ? "verbergen" : "hide") : de ? "anzeigen" : "show")
          }
          aria-controls={id}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-primary"
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}
