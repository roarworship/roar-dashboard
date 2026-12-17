"use client";
import { useState, useTransition } from "react";
import { YearPicker, ranges } from "@/app/welcome/calendar";
import { saveMyDates } from "../actions";

export function MyDates({ initial }: { initial: string[] }) {
  const [days, setDays] = useState(new Set(initial));
  const [saved, setSaved] = useState(true);
  const [pending, start] = useTransition();
  const toggle = (d: string) => { setSaved(false); setDays((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n; }); };
  return (
    <div className="card" style={{ display: "grid", gap: 14 }}>
      <h2>Dates I&apos;m Out</h2>
      <p className="mut">Only admins see these.</p>
      <div className="lightcal"><YearPicker days={days} onToggle={toggle} /></div>
      {days.size > 0 && <div className="chosen lt">{ranges(days).map((r) => <span key={r}>{r}</span>)}</div>}
      <button className="btn b-ol" style={{ justifySelf: "start" }} disabled={saved || pending} onClick={() => start(async () => { await saveMyDates([...days]); setSaved(true); })}>{saved ? "Saved" : "Save Dates"}</button>
    </div>
  );
}
