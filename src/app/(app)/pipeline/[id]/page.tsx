import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/me";
import { visitedCities } from "@/lib/data";
import { STAGES, CALL, score, type Inquiry } from "@/lib/pipeline";
import { setStage, saveCall, updateInquiry, markBooked, deleteInquiry } from "../actions";
import { InquiryFields } from "../inquiry-form";

function Stepper({ q }: { q: Pick<Inquiry, "id" | "stage"> }) {
  const i = STAGES.indexOf(q.stage as (typeof STAGES)[number]);
  return (
    <div className="stp">
      {STAGES.map((s, j) => (
        <form key={s} action={setStage.bind(null, q.id, s)} style={{ flex: "1 0 auto", display: "flex" }}>
          <button className={j < i ? "done" : j === i ? "now" : ""} style={{ width: "100%" }}>{s}</button>
        </form>
      ))}
    </div>
  );
}

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAdmin();
  const [{ data }, visited] = await Promise.all([me.supabase.from("inquiries").select("*").eq("id", id).maybeSingle(), visitedCities(me.supabase)]);
  if (!data) notFound();
  const q = data as Inquiry;
  const s = score(q, visited);
  return (
    <>
      <Link className="back" href="/pipeline">← Pipeline</Link>
      {q.stage === "Passed" ? <p className="pill" style={{ marginBottom: 18 }}>Passed</p> : <Stepper q={q} />}
      <div className="head">
        <div>
          <h1>{q.org}</h1>
          <p className="mut" style={{ marginTop: 6 }}>{[q.contact_name, q.contact_title].filter(Boolean).join(", ")} · {[q.city, q.state].filter(Boolean).join(", ")}{q.source !== "Website" ? ` · by ${q.source.toLowerCase()}` : ""}</p>
        </div>
        <div className="chips">
          {q.event_id ? <Link className="btn b-ol" href={`/events/${q.event_id}`}>Open Event</Link> : (
            <>
              <Link className="btn b-ol" href={`/pipeline/${id}/proposal`}>{q.proposal ? "Open Proposal" : "Start Proposal"}</Link>
              <form action={markBooked.bind(null, id)}><button className="btn b-ln">Mark Booked</button></form>
            </>
          )}
        </div>
      </div>
      <div className="split">
        <div className="card">
          {q.message && <p style={{ fontSize: 18 }}>{q.message}</p>}
          <dl className="kv" style={{ marginTop: q.message ? 20 : 0 }}>
            <dt>Request</dt><dd>{q.request || "—"}</dd>
            <dt>When</dt><dd>{q.timeframe || "—"}</dd>
            <dt>Room size</dt><dd>{q.room_size || "—"}</dd>
            <dt>Who&apos;s coming</dt><dd>{q.audience || "—"}</dd>
            {q.email && (<><dt>Email</dt><dd><a href={`mailto:${q.email}`}>{q.email}</a></dd></>)}
            {q.phone && (<><dt>Phone</dt><dd><a href={`tel:${q.phone.replace(/[^0-9+]/g, "")}`}>{q.phone}</a></dd></>)}
            {q.website && (<><dt>Website</dt><dd>{q.website}</dd></>)}
          </dl>
        </div>
        <div className="card" style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <span className={"score" + (s.total >= 75 ? " hi" : "")} style={{ width: 72, height: 72, fontSize: 30 }}>{s.total}</span>
          <div><h3>{s.label}</h3><p className="mut">{s.been ? "ROAR has been here" : "New city for ROAR"}</p></div>
        </div>
      </div>
      <div className="acc-list">
        <details className="acc"><summary>Why This Score</summary>
          {s.parts.map(([l, v, m]) => (
            <div key={l} style={{ margin: "12px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 6 }}><span>{l}</span><span className="mut">{v}/{m}</span></div>
              <div className="bar"><i style={{ width: `${(v / m) * 100}%` }} /></div>
            </div>
          ))}
        </details>
        <details className="acc"><summary>Discovery Call</summary>
          <form action={saveCall.bind(null, id)}>
            {CALL.map((c, i) => <label className="check" key={i}><input type="checkbox" name={`c${i}`} defaultChecked={!!q.checklist?.[i]} />{c}</label>)}
            <label style={{ marginTop: 12 }}>Notes<textarea name="notes" defaultValue={q.notes || ""} /></label>
            <button className="btn b-sa" style={{ marginTop: 12 }}>Save</button>
          </form>
        </details>
        <details className="acc"><summary>Edit Details</summary>
          <form action={updateInquiry.bind(null, id)} style={{ display: "grid", gap: 12, marginTop: 12 }}>
            <InquiryFields q={q} />
            <button className="btn b-ol" style={{ justifySelf: "start" }}>Save</button>
          </form>
        </details>
        <details className="acc"><summary>More</summary>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            {q.stage !== "Passed" ? <form action={setStage.bind(null, id, "Passed")}><button className="btn b-ln">Mark Passed</button></form> : <form action={setStage.bind(null, id, "Inquiry")}><button className="btn b-ln">Reopen</button></form>}
            <form action={deleteInquiry.bind(null, id)}><button className="btn b-sa">Delete Inquiry</button></form>
          </div>
        </details>
      </div>
    </>
  );
}
