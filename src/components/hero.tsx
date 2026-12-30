"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowLeft, MapPin, Pause, Play } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { words } from "@/utils/store";
import { Button } from "./ui/button";

const SLIDE_INTERVAL_MS = 5000;

export function Hero({ lang }: { lang: Locale }) {
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: 0 });
  const [playing, setPlaying] = useState(false);
  const t = copy[lang];
  const w = words[lang];
  const slides = [
    {
      src: "/assets/images/tea-plantation.jpg",
      label: w.pickup,
      position: "74% 43%",
    },
    {
      src: "/assets/images/ground-spices.jpg",
      label: w.spices,
      position: "50% 45%",
    },
    {
      src: "/assets/images/pepper-plantation.jpg",
      label: w.pepper,
      position: "50% 48%",
    },
    {
      src: "/assets/images/cinnamon-plantation.jpg",
      label: w.cinnamon,
      position: "42% 65%",
    },
    {
      src: "/assets/images/sandalwood.jpg",
      label: w.sandalwood,
      position: "56% 52%",
    },
  ];
  const arrowClass =
    "grid size-11 place-items-center rounded-full border border-white/70 transition-colors hover:bg-white/20";
  const current = slides[index];
  const next = (index + 1) % slides.length;
  const select = (i: number) => {
    if (i !== index) setSlide({ index: i, previous: index });
  };

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setSlide({ index: next, previous: index });
    }, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, next, playing]);

  return (
    <section className="hero">
      <div className="absolute inset-0 isolate" aria-hidden="true">
        {slides.map((slide, i) => {
          // Keep the previous photo behind the fade and warm up only the next one.
          if (i !== index && i !== previous && !(playing && i === next))
            return null;
          return (
            <Image
              key={slide.src}
              src={slide.src}
              alt=""
              fill
              sizes={i === 0 ? "(max-width: 1000px) 960px, 96vw" : "96vw"}
              preload={i === 0}
              className="hero-photo object-cover"
              data-active={i === index}
              data-previous={i === previous}
              onLoad={(event) => {
                event.currentTarget.dataset.loaded = "true";
              }}
              style={{ objectPosition: slide.position }}
            />
          );
        })}
      </div>
      <div className="relative z-10 mb-auto sm:mt-auto">
        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[.27em]">
          <span className="h-px w-10 bg-gold" />
          Ayubo Organics
        </p>
        <h1 className="my-4 text-[min(14.8vw,4rem)] leading-[.97] tracking-[-.045em] sm:my-5 sm:text-[clamp(3.5rem,7.6vw,8rem)]">
          {t.title}
          <br />
          <em className="text-[#f6df98]">{t.accent}</em>
        </h1>
        <p className="mb-5 max-w-sm leading-relaxed text-white sm:mb-7 sm:text-lg">
          {w.intro}
        </p>
        <Button asChild variant="light" className="px-6 sm:min-h-14 sm:px-7">
          <Link href={"/" + lang + "/shop"}>
            {w.browse}
            <ArrowRight size={19} />
          </Link>
        </Button>
      </div>
      <div className="relative z-10 flex w-full items-center gap-3 sm:gap-6">
        <div className="flex gap-2">
          <button
            className={arrowClass}
            onClick={() => select((index + slides.length - 1) % slides.length)}
            aria-label={t.prev}
          >
            <ArrowLeft size={19} />
          </button>
          <button
            className={arrowClass}
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? w.pauseSlides : w.playSlides}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button
            className={arrowClass}
            onClick={() => select(next)}
            aria-label={t.next}
          >
            <ArrowRight size={19} />
          </button>
        </div>
        <p
          aria-live={playing ? "off" : "polite"}
          aria-atomic="true"
          className="flex items-center gap-2 text-right text-xs max-sm:ml-auto sm:border-l sm:border-white/40 sm:pl-6 sm:text-sm"
        >
          <MapPin size={16} className="shrink-0 text-[#f6df98]" />
          {current.label} · Sri Lanka
        </p>
        <div className="ml-auto hidden gap-3 lg:flex">
          {slides.map((slide, i) => (
            <button
              key={slide.src}
              aria-label={slide.label}
              aria-pressed={index === i}
              onClick={() => select(i)}
              className="relative h-14 w-20 overflow-hidden rounded-lg outline-offset-3 transition hover:outline-1 aria-pressed:outline-2 aria-pressed:outline-[#f6df98]"
            >
              <Image
                src={slide.src}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
                style={{ objectPosition: slide.position }}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
