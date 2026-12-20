"use client";
import Link from "next/link";
import { useOptimistic, useState, startTransition } from "react";
import { setStage } from "./actions";
import { STAGES, type Stage } from "@/lib/pipeline";

export type Card = { id: string; org: string; place: string; when: string; score: number; stage: Stage };

export function Board({ cards }: { cards: Card[] }) {
  const [list, move] = useOptimistic(cards, (s, m: { id: string; stage: Stage }) => s.map((c) => (c.id === m.id ? { ...c, stage: m.stage } : c)));
  const [over, setOver] = useState<string | null>(null);
  const drop = (stage: Stage, id: string) => {
    setOver(null);
    startTransition(async () => { move({ id, stage }); await setStage(id, stage); });
  };
  return (
    <div className="kan">
      {STAGES.map((st) => {
        const col = list.filter((c) => c.stage === st).sort((a, b) => b.score - a.score);
        return (
          <div key={st} className={"kcol" + (over === st ? " over" : "")}
            onDragOver={(e) => { e.preventDefault(); setOver(st); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) drop(st, id); }}>
            <p className="eb">{st} <span className="mut">{col.length}</span></p>
            {col.map((c) => (
              <Link key={c.id} className="kcard" href={`/pipeline/${c.id}`} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}>
                <span className="t">{c.org}</span>
                <span className="mut">{c.place}</span>
                <span className="kf"><span className="mut">{c.when}</span><span className={"score sm" + (c.score >= 75 ? " hi" : "")}>{c.score}</span></span>
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}
