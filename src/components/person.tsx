"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { Person } from "@/lib/brand";

type P = Partial<Person>;
const AGE: Record<string, string> = { "Under 18": "u18", "18 to 24": "a18", "25 to 34": "a25", "35 to 44": "a35", "45 and Up": "a45" };

/** Which picture fits. Every mix of clothes, something on the back and something in hand was rendered ahead of time. */
function picture(who: "w" | "m", p: P) {
  const has = (x: string) => !!p.life?.includes(x);
  const back = has("Creative") ? "guitar" : has("In College") || has("In High School") ? "pack" : "";
  const hand = has("In Ministry") ? "book" : has("Entrepreneur") ? "laptop" : "";
  return `/img/person/${[who, AGE[p.age || ""] || "a25", has("Working") ? "suit" : "", back, hand].filter(Boolean).join("-")}.webp`;
}

/** One body. The last picture stays up until the next one has loaded, so nothing blinks. */
function Body({ src, className }: { src: string; className: string }) {
  const [up, setUp] = useState(src);
  return (
    <span className={"pb " + className}>
      <img src={up} alt="" />
      {up !== src && <img key={src} className="in" src={src} alt="" onAnimationEnd={() => setUp(src)} />}
    </span>
  );
}

/** The person ROAR is made for, standing in the light. Faces stay in shadow so it can be anyone. */
export function PersonFigure({ p }: { p: P }) {
  const who = p.who === "Man" ? "m" : "w";
  const pair = !!p.home?.some((x) => x === "Married" || x === "Dating");
  const label = [p.who, p.age, ...(p.life || []), ...(p.home || [])].filter(Boolean).join(", ");
  return (
    <div className={"pf" + (p.who ? "" : " both")} role="img" aria-label={label || "Two people in shadow, waiting to be picked"}>
      {!p.who ? (
        <>
          <Body key="m" className="l" src={picture("m", p)} />
          <Body key="w" className="r" src={picture("w", p)} />
        </>
      ) : (
        <>
          {pair && <Body key={"with" + who} className="with" src={picture(who === "w" ? "m" : "w", { age: p.age })} />}
          <Body key={who} className="me" src={picture(who, p)} />
          {p.home?.includes("Raising Kids") && <Body key="kid" className="kid" src="/img/person/kid.webp" />}
        </>
      )}
    </div>
  );
}
