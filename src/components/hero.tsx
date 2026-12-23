"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowLeft, MapPin } from "lucide-react";
import { copy, type Locale } from "@/lib/locale";
import { words } from "@/lib/store";
import { Button } from "./ui/button";

export function Hero({ lang }: { lang: Locale }) {
  const [index, set] = useState(0),
    t = copy[lang],
    w = words[lang];
  const slides = [
    ["tea", w.pickup],
    ["spices", w.spices],
    ["pepper", w.pepper],
  ];
  return (
    <section className="hero">
      <Image
        key={index}
        src={"/" + slides[index][0] + ".jpg"}
        alt=""
        fill
        sizes="100vw"
        preload
        className="scene object-cover"
      />
      <div className="relative z-10 max-w-3xl">
        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[.27em]">
          <span className="h-px w-10 bg-gold" />
          Ayubo Organics
        </p>
        <h1 className="my-6 text-[clamp(3.45rem,8.1vw,8.5rem)] leading-[.94] tracking-[-.045em]">
          {t.title}
          <br />
          <em className="text-[#f6df98]">{t.accent}</em>
        </h1>
        <p className="mb-7 max-w-sm text-lg leading-relaxed text-white/95">
          {w.intro}
        </p>
        <Button asChild variant="light" className="min-h-14 px-7">
          <Link href={"/" + lang + "/shop"}>
            {w.browse}
            <ArrowRight size={19} />
          </Link>
        </Button>
      </div>
      <div className="absolute inset-x-[7vw] bottom-6 z-10 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            className="rounded-full border border-white/70 p-2"
            onClick={() => set((index + 2) % 3)}
            aria-label={t.prev}
          >
            <ArrowLeft size={17} />
          </button>
          <button
            className="rounded-full border border-white/70 p-2"
            onClick={() => set((index + 1) % 3)}
            aria-label={t.next}
          >
            <ArrowRight size={17} />
          </button>
          <span className="ml-2 hidden tracking-widest sm:block">
            0{index + 1} / 03
          </span>
        </div>
        <p aria-live="polite" className="flex items-center gap-2 text-right">
          <MapPin size={15} />
          {slides[index][1]} · Sri Lanka
        </p>
      </div>
    </section>
  );
}
