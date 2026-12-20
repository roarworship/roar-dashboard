import { requireMe } from "@/lib/me";
import { ModalForm } from "@/components/modal-form";
import * as A from "./actions";

type M = { id: string; title: string; starts_at: string; join_link: string | null; agenda: string | null; recording_link: string | null; notes_link: string | null; slides_link: string | null };
const TZ = "America/New_York";
const when = (d: string) => new Date(d).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ }) + " ET";
const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: TZ });
const parts = (d: string) => {
  const x = new Date(d);
  return { date: x.toLocaleDateString("en-CA", { timeZone: TZ }), time: x.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) };
};

function Fields({ m }: { m?: M }) {
  const p = m ? parts(m.starts_at) : null;
  return (
    <>
      <label>Title<input name="title" defaultValue={m?.title || "Team Meeting"} required /></label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <label>Date<input name="date" type="date" defaultValue={p?.date} required /></label>
        <label>Time (ET)<input name="time" type="time" defaultValue={p?.time || "19:00"} /></label>
      </div>
      <label>Join Link<input name="join_link" defaultValue={m?.join_link || ""} placeholder="Zoom or Meet link" /></label>
      <label>Agenda<textarea name="agenda" defaultValue={m?.agenda || ""} placeholder="One item per line" /></label>
      {m && <>
        <label>Recording<input name="recording_link" defaultValue={m.recording_link || ""} /></label>
        <label>Notes<input name="notes_link" defaultValue={m.notes_link || ""} /></label>
        <label>Slides<input name="slides_link" defaultValue={m.slides_link || ""} /></label>
      </>}
    </>
  );
}

export default async function Meetings() {
  const me = await requireMe();
  const isAdmin = me.profile.is_admin;
  const { data } = await me.supabase.from("meetings").select("*").order("starts_at");
  const all = (data || []) as M[];
  const cut = new Date().getTime() - 2 * 3600 * 1000;
  const up = all.filter((m) => new Date(m.starts_at).getTime() >= cut);
  const past = all.filter((m) => new Date(m.starts_at).getTime() < cut).reverse();
  const next = up[0];
  const admin = (m: M) => isAdmin && (
    <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
      <ModalForm label="Edit" title="Edit Meeting" action={A.saveMeeting.bind(null, m.id)} btn="lnk"><Fields m={m} /></ModalForm>
      <form action={A.deleteMeeting.bind(null, m.id)}><button className="lnk">Delete</button></form>
    </div>
  );
  const links = (m: M) => {
    const L = [["Recording", m.recording_link], ["Notes", m.notes_link], ["Slides", m.slides_link]].filter(([, u]) => u) as [string, string][];
    return L.length ? <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{L.map(([l, u]) => <a key={l} className="btn b-ln" href={u} target="_blank" rel="noreferrer">{l}</a>)}</div> : <p className="mut">Nothing added yet.</p>;
  };
  return (
    <>
      <div className="head">
        <h1>Meetings</h1>
        {isAdmin && <ModalForm label="+ Schedule" title="Schedule a Meeting" action={A.addMeeting} submit="Schedule"><Fields /></ModalForm>}
      </div>
      {next ? (
        <div className="card meet-next">
          <p className="eb" style={{ color: "var(--tan)" }}>Next Meeting</p>
          <h2>{next.title}</h2>
          <p style={{ opacity: 0.8 }}>{when(next.starts_at)}</p>
          {next.join_link && <a className="btn b-ol" href={next.join_link} target="_blank" rel="noreferrer" style={{ marginTop: 10 }}>Join</a>}
          {next.agenda && (
            <details className="more" style={{ borderColor: "rgba(244,232,225,.15)" }}>
              <summary style={{ color: "var(--tan)" }}>Agenda</summary>
              <ol style={{ margin: "6px 0 0", paddingLeft: 20 }}>{next.agenda.split("\n").filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}</ol>
            </details>
          )}
          {admin(next)}
        </div>
      ) : <div className="empty">No meeting scheduled.</div>}
      {up.length > 1 && (
        <div className="grid" style={{ marginTop: 18 }}>
          {up.slice(1).map((m) => (
            <div className="card" key={m.id}><h3 style={{ margin: 0 }}>{m.title}</h3><p className="mut" style={{ margin: "4px 0 0" }}>{when(m.starts_at)}</p>{admin(m)}</div>
          ))}
        </div>
      )}
      {past.length > 0 && (
        <>
          <h2 style={{ margin: "30px 0 12px" }}>Past Meetings</h2>
          <div className="acc-list" style={{ marginTop: 0 }}>
            {past.map((m) => (
              <details className="acc" key={m.id}>
                <summary><span>{m.title}</span><span className="mut" style={{ marginLeft: "auto" }}>{day(m.starts_at)}</span></summary>
                {links(m)}
                {admin(m)}
              </details>
            ))}
          </div>
        </>
      )}
    </>
  );
}
