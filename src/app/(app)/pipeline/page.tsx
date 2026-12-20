import { requireAdmin } from "@/lib/me";
import { score, type Inquiry } from "@/lib/pipeline";
import { Board } from "./board";
import { NewInquiry } from "./new-inquiry";
import { InquiryFields } from "./inquiry-form";
import Link from "next/link";
import { visitedCities } from "@/lib/data";

export default async function Pipeline() {
  const me = await requireAdmin();
  const [{ data }, visited] = await Promise.all([me.supabase.from("inquiries").select("*").order("created_at", { ascending: false }), visitedCities(me.supabase)]);
  const all = (data || []) as Inquiry[];
  const cards = all.filter((q) => q.stage !== "Passed").map((q) => ({
    id: q.id, org: q.org, stage: q.stage, when: q.timeframe || "",
    place: [q.city, q.state].filter(Boolean).join(", "), score: score(q, visited).total,
  }));
  const passed = all.filter((q) => q.stage === "Passed");
  return (
    <>
      <div className="head"><h1>Pipeline</h1><NewInquiry><InquiryFields /></NewInquiry></div>
      <Board cards={cards} />
      {passed.length > 0 && (
        <details className="acc" style={{ marginTop: 18 }}><summary>Passed · {passed.length}</summary>
          {passed.map((q) => <div className="rowx" key={q.id}><Link className="grow" href={`/pipeline/${q.id}`}>{q.org}</Link><span className="mut">{q.city}</span></div>)}
        </details>
      )}
    </>
  );
}
