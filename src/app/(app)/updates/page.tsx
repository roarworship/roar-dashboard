import { requireMe } from "@/lib/me";
import { teamList, announcements, shortDate } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import Link from "next/link";
import { ackAnnouncement, postAnnouncement, deleteAnnouncement, askQuestion, answerQuestion, deleteQuestion, deleteAnswer } from "../actions";

const CATS = ["General", "Events", "Travel", "Music", "Pay"];
type Q = { id: string; category: string; body: string; author: string | null; created_at: string };
type An = Q & { question_id: string };

export default async function Updates({ searchParams }: { searchParams: Promise<{ tab?: string; c?: string }> }) {
  const me = await requireMe();
  const isAdmin = me.profile.is_admin;
  const sp = await searchParams;
  const qa = sp.tab === "qa";
  const tabs = <nav className="tabs2"><Link href="/updates" className={qa ? "" : "on"}>Announcements</Link><Link href="/updates?tab=qa" className={qa ? "on" : ""}>Q&amp;A</Link></nav>;
  if (qa) {
    const [team, { data: qs }, { data: as }] = await Promise.all([
      teamList(me.supabase),
      me.supabase.from("questions").select("*").order("created_at", { ascending: false }),
      me.supabase.from("answers").select("*").order("created_at"),
    ]);
    const P = new Map(team.map((p) => [p.id, p]));
    const cat = CATS.includes(sp.c || "") ? sp.c : null;
    const Qs = ((qs || []) as Q[]).filter((q) => !cat || q.category === cat);
    const As = (as || []) as An[];
    const who = (id: string | null) => { const p = id ? P.get(id) : null; return p ? <span className="pill" style={{ gap: 6 }}><Avatar p={p} size={20} />{p.full_name.split(" ")[0]}</span> : null; };
    return (
      <>
        <div className="head"><h1>Updates</h1></div>
        {tabs}
        <form action={askQuestion} className="card" style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          <textarea name="body" placeholder="Ask the team a question" aria-label="Question" required style={{ minHeight: 70 }} />
          <div style={{ display: "flex", gap: 10 }}>
            <select name="category" aria-label="Topic" style={{ width: "auto" }}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
            <button className="btn b-ol">Ask</button>
          </div>
        </form>
        <div className="chips" style={{ marginBottom: 14 }}>
          <Link href="/updates?tab=qa" className={"chip" + (!cat ? " on" : "")}>All</Link>
          {CATS.map((c) => <Link key={c} href={`/updates?tab=qa&c=${c}`} className={"chip" + (cat === c ? " on" : "")}>{c}</Link>)}
        </div>
        <div className="grid">
          {Qs.length ? Qs.map((q) => {
            const replies = As.filter((a) => a.question_id === q.id);
            return (
              <div className="card" key={q.id} style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{who(q.author)}<span className="pill p-ln">{q.category}</span><span className="mut" style={{ marginLeft: "auto", fontSize: 13 }}>{shortDate(q.created_at)}</span></div>
                <h3 style={{ margin: 0, fontWeight: 500 }}>{q.body}</h3>
                {replies.map((a) => (
                  <div key={a.id} className="reply">
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{who(a.author)}{(isAdmin || a.author === me.user.id) && <form action={deleteAnswer.bind(null, a.id)} style={{ marginLeft: "auto" }}><button className="lnk" style={{ fontSize: 12 }}>Delete</button></form>}</div>
                    <p style={{ margin: "6px 0 0" }}>{a.body}</p>
                  </div>
                ))}
                <details className="more add">
                  <summary>{replies.length ? "Reply" : "Answer"}</summary>
                  <form action={answerQuestion.bind(null, q.id)} style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <input name="body" placeholder="Your answer" aria-label="Answer" required />
                    <button className="btn b-ol">Send</button>
                  </form>
                </details>
                {(isAdmin || q.author === me.user.id) && <form action={deleteQuestion.bind(null, q.id)}><button className="lnk" style={{ fontSize: 12 }}>Delete question</button></form>}
              </div>
            );
          }) : <div className="empty">No questions yet.</div>}
        </div>
      </>
    );
  }
  const [team, anns] = await Promise.all([teamList(me.supabase), announcements(me.supabase)]);
  return (
    <>
      <div className="head"><h1>Updates</h1></div>
      {tabs}
      {isAdmin && (
        <details className="card" style={{ marginBottom: 18 }}>
          <summary style={{ cursor: "pointer", listStyle: "none" }}><h2 style={{ display: "inline" }}>+ Post an Update</h2></summary>
          <form action={postAnnouncement} style={{ display: "grid", gap: 12, marginTop: 14 }}>
            <label>Headline<input name="headline" required /></label>
            <label>Details<textarea name="body" /></label>
            <button className="btn b-ol" style={{ justifySelf: "start" }}>Post</button>
          </form>
        </details>
      )}
      <div className="grid">
        {anns.length ? anns.map((a) => {
          const got = team.filter((p) => a.acks.includes(p.id));
          const not = team.filter((p) => !a.acks.includes(p.id));
          return (
            <div className="card ann" key={a.id}>
              <div className="ad">{shortDate(a.created_at)}</div>
              <div>
                <h3>{a.headline}</h3>
                {a.body && <p>{a.body}</p>}
                {isAdmin ? (
                  <details className="ack">
                    <summary><span className={`pill ${not.length ? "p-ln" : "p-ol"}`}>✓ {got.length} of {team.length}</span></summary>
                    {not.length > 0 && <><p className="eb" style={{ marginTop: 14 }}>Not Yet</p><div className="chips">{not.map((p) => <span key={p.id} className="pill p-ln" style={{ gap: 6 }}><Avatar p={p} size={20} />{p.full_name.split(" ")[0]}</span>)}</div></>}
                    {got.length > 0 && <><p className="eb" style={{ marginTop: 14 }}>Got It</p><div className="chips">{got.map((p) => <span key={p.id} className="pill" style={{ gap: 6 }}><Avatar p={p} size={20} />{p.full_name.split(" ")[0]}</span>)}</div></>}
                    <form action={deleteAnnouncement.bind(null, a.id)} style={{ marginTop: 14 }}><button className="lnk" style={{ fontSize: 13 }}>Delete</button></form>
                  </details>
                ) : a.acks.includes(me.user.id) ? (
                  <p className="mut ack">✓ Got it</p>
                ) : (
                  <form action={ackAnnouncement.bind(null, a.id)} className="ack"><button className="btn b-ol">Got It</button></form>
                )}
              </div>
            </div>
          );
        }) : <p className="mut">No updates yet.</p>}
      </div>
    </>
  );
}
