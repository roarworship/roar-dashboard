"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { Person } from "@/lib/brand";

type P = Partial<Person>;
const AGE: Record<string, string> = { "Under 18": "u18", "18 to 24": "a18", "25 to 34": "a25", "35 to 44": "a35", "45 and Up": "a45" };

/** Photos of people from Pexels and Unsplash. Who and age choose the person, and home can bring in a couple or a family.
    The couples and families were made with AI from the same people: keep them inside this quiz. */
export function picture(p: P) {
  if (!p.who) return "both";
  const age = AGE[p.age || ""] || "a25";
  const home = (x: string) => !!p.home?.includes(x);
  const pair = home("Married") || home("Dating");
  if (age !== "u18") {
    if (home("Raising Kids")) return pair ? `family-${age}` : p.who === "Man" ? "dad" : "mom";
    if (pair) return `couple-${age}`;
  }
  return `${p.who === "Man" ? "m" : "w"}-${age}`;
}

/** Families are framed wider on phones so the kids stay in view (.fam in heart.css). */
const fam = (src: string, state: string) => `${src.includes("/family-") ? "fam " : ""}${state}`.trim();

/** The person ROAR is made for. The last photo stays up until the next one has loaded, then they cross over. */
export function PersonFigure({ p }: { p: P }) {
  const src = `/img/people/${picture(p)}.webp`;
  const [up, setUp] = useState(src);
  const [ready, setReady] = useState("");
  const label = [p.who, p.age, ...(p.life || []), ...(p.home || [])].filter(Boolean).join(", ");
  return (
    <div className="pf" role="img" aria-label={label || "A woman and a man, waiting to be picked"}>
      <img key={up} src={up} alt="" className={fam(up, up !== src && ready === src ? "out" : "")} />
      {up !== src && <img key={src} src={src} alt="" className={fam(src, ready === src ? "in" : "wait")} onLoad={() => setReady(src)} onAnimationEnd={() => setUp(src)} />}
    </div>
  );
}
