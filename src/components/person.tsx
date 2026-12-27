"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { Person } from "@/lib/brand";

type P = Partial<Person>;
const AGE: Record<string, string> = { "Under 18": "u18", "18 to 24": "a18", "25 to 34": "a25", "35 to 44": "a35", "45 and Up": "a45" };

/** Photos of real people (Pexels License). Who and age choose the person, home can bring in a couple or a family. */
export function picture(p: P) {
  if (!p.who) return "both";
  const age = AGE[p.age || ""] || "a25";
  const home = (x: string) => !!p.home?.includes(x);
  const pair = home("Married") || home("Dating");
  if (age !== "u18") {
    if (home("Raising Kids")) return pair ? "family" : p.who === "Man" ? "dad" : "mom";
    if (pair) return age === "a45" ? "couple-a45" : "couple";
  }
  const who = `${p.who === "Man" ? "m" : "w"}-${age}`;
  return who === "w-a18" && p.life?.includes("Entrepreneur") ? "w-a18-laptop" : who;
}

/** The person ROAR is made for. The last photo stays up until the next one has loaded, then they cross over. */
export function PersonFigure({ p }: { p: P }) {
  const src = `/img/people/${picture(p)}.webp`;
  const [up, setUp] = useState(src);
  const [ready, setReady] = useState("");
  const label = [p.who, p.age, ...(p.life || []), ...(p.home || [])].filter(Boolean).join(", ");
  return (
    <div className="pf" role="img" aria-label={label || "A woman and a man, waiting to be picked"}>
      <img key={up} src={up} alt="" className={up !== src && ready === src ? "out" : ""} />
      {up !== src && <img key={src} src={src} alt="" className={ready === src ? "in" : "wait"} onLoad={() => setReady(src)} onAnimationEnd={() => setUp(src)} />}
    </div>
  );
}
