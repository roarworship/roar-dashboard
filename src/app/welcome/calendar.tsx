"use client";
import { useState } from "react";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Tap-to-toggle month calendar for 2027. */
export function YearPicker({ days, onToggle, year = 2027 }: { days: Set<string>; onToggle: (d: string) => void; year?: number }) {
  const [m, setM] = useState(0);
  const lead = new Date(year, m, 1).getDay();
  const count = new Date(year, m + 1, 0).getDate();
  return (
    <div className="cal">
      <div className="mh">
        <button type="button" onClick={() => setM(m - 1)} disabled={m === 0} aria-label="Previous month">‹</button>
        <b>{MONTHS[m]} {year}</b>
        <button type="button" onClick={() => setM(m + 1)} disabled={m === 11} aria-label="Next month">›</button>
      </div>
      <div className="dw">{["S","M","T","W","T","F","S"].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="dd">
        {Array.from({ length: lead }, (_, i) => <span key={"e" + i} />)}
        {Array.from({ length: count }, (_, i) => {
          const d = iso(year, m, i + 1);
          return (
            <button type="button" key={d} className={days.has(d) ? "x" : ""} onClick={() => onToggle(d)} aria-pressed={days.has(d)}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** "Jan 9 – 10", "Jan 30" style ranges from a set of ISO days. */
export function ranges(days: Iterable<string>) {
  const s = [...days].sort();
  const out: string[] = [];
  const fmt = (d: string) => new Date(d + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && (new Date(s[j + 1] + "T12:00").getTime() - new Date(s[j] + "T12:00").getTime()) === 864e5) j++;
    out.push(i === j ? fmt(s[i]) : `${fmt(s[i])} – ${s[i].slice(0, 7) === s[j].slice(0, 7) ? Number(s[j].slice(8)) : fmt(s[j])}`);
    i = j;
  }
  return out;
}
