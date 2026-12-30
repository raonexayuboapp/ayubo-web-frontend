"use client";
import { useState } from "react";
import Image from "next/image";
import { Leaf } from "lucide-react";
export function Photo({
  src,
  alt,
  cover = false,
}: {
  src?: string | null;
  alt: string;
  cover?: boolean;
}) {
  const [broken, setBroken] = useState("");
  const valid = src && (/^https?:\/\//i.test(src) || /^\/(?!\/)/.test(src));
  return valid && broken !== src ? (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      referrerPolicy="no-referrer"
      className={`${cover ? "object-cover" : "object-contain"} transition-transform duration-500 group-hover:scale-105`}
      onError={() => setBroken(src)}
    />
  ) : (
    <span className="absolute inset-0 grid place-items-center bg-[#e8eee3] text-primary/50">
      <Leaf size={42} strokeWidth={1} />
    </span>
  );
}
