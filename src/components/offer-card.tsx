import { ArrowRight, Gift } from "lucide-react";
import type { Locale } from "@/i18n/locale";
import type { CatalogueOption } from "@/services/catalogue";

const palettes = [
  { paper: "#fff5dc", shade: "#edd4a3", ink: "#674414" },
  { paper: "#ecf4e6", shade: "#bdd8c2", ink: "#1b4937" },
  { paper: "#fff0e8", shade: "#eac1b7", ink: "#783e37" },
  { paper: "#f5f0fa", shade: "#d5c6e3", ink: "#543962" },
];
const cover = { paper: "#255543", shade: "#0a3027", ink: "#ffe6ab" };

function TeaBranch() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 220"
      fill="none"
      stroke="currentColor"
      strokeWidth=".85"
      strokeLinecap="round"
      className="pointer-events-none absolute -right-[5%] -bottom-[9%] h-[106%] max-w-[54%] opacity-40 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
    >
      <path d="M152 227Q80 166 82 47M83 97Q103 77 113 51M96 150Q113 137 132 138M113 184Q77 172 58 149" />
      {[
        "translate(82 55) rotate(-8) scale(.7)",
        "translate(83 97) rotate(-48)",
        "translate(90 133) rotate(56) scale(1.1)",
        "translate(97 151) rotate(-56) scale(1.15)",
        "translate(112 182) rotate(63)",
        "translate(125 199) rotate(-74) scale(1.12)",
      ].map((transform) => (
        <g key={transform} transform={transform}>
          <path
            d="M0 0C-29-22 -12-53 3-77C6-59 35-30 0 0Z"
            fill="currentColor"
            fillOpacity=".12"
          />
          <path d="M0 0Q-5-36 3-77M-1-12Q-8-19-14-20M-2-21Q-8-29-14-31M-2-31L-12-43M-1-42L-8-54M-1-12Q2-21 13-26M-2-23Q3-32 15-37M-2-35Q4-42 12-48M0-48L9-57" />
        </g>
      ))}
      <g transform="translate(121 40)">
        {[0, 72, 144, 216, 288].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle})`}
            d="M-3-4C-32-32 25-39 4-4M0-6L-4-17M1-6L3-19"
          />
        ))}
        <circle r="6" />
        <circle r="3" fill="currentColor" />
      </g>
    </svg>
  );
}

// The hero uses the unpriced cover. Each offer below it uses a catalogue amount.
export function OfferCard({
  lang,
  item,
  index = 0,
}: {
  lang: Locale;
  item?: CatalogueOption;
  index?: number;
}) {
  const de = lang === "de";
  const { paper, shade, ink } = item
    ? palettes[index % palettes.length]
    : cover;
  const label = de ? "Geschenkgutschein" : "Gift voucher";
  const amount =
    item &&
    new Intl.NumberFormat(de ? "de-DE" : "en-IE", {
      style: "currency",
      currency: item.currency,
      minimumFractionDigits: 0,
    }).format(item.price_cents / 100);
  return (
    <span
      className="relative isolate block h-full overflow-hidden rounded-[inherit] text-left"
      style={{
        background: `linear-gradient(118deg, ${paper} 8%, ${shade})`,
        color: ink,
      }}
    >
      <TeaBranch />
      <span className="pointer-events-none absolute inset-[.5em] rounded-[.8em] border border-current opacity-35" />
      <span
        className={`relative flex h-full flex-col items-start ${item ? "p-6 md:max-lg:p-5 lg:p-7 xl:p-8" : "justify-between p-[1.6em]"}`}
      >
        <span className="flex items-center gap-[.7em] text-[.7em] font-bold tracking-[.18em] uppercase">
          <Gift size="1.65em" strokeWidth={1.5} />
          Ayubo Organics
        </span>
        {item ? (
          <>
            <span className="mt-5 font-serif text-[clamp(3.25rem,5vw,4.75rem)] leading-none tracking-[-.045em]">
              {amount}
            </span>
            <span className="mt-1 mb-6 font-serif text-[1.35rem] italic md:max-lg:text-lg">
              {label}
            </span>
            <span
              className="mt-auto inline-flex min-h-11 items-center justify-center gap-3 rounded-full px-5 text-sm font-semibold text-white transition group-hover:brightness-125 md:max-lg:gap-2 md:max-lg:px-4"
              style={{ backgroundColor: ink }}
            >
              {de ? "Auswählen" : "Select voucher"} <ArrowRight size={16} />
            </span>
          </>
        ) : (
          <span
            className={`font-serif leading-tight tracking-tight italic ${de ? "text-[1.94em]" : "text-[2.55em]"}`}
          >
            {label}
          </span>
        )}
      </span>
    </span>
  );
}
