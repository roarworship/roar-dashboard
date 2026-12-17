import { requireMe } from "@/lib/me";
import { teamList, announcements, shortDate } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import { ackAnnouncement, postAnnouncement, deleteAnnouncement } from "../actions";

export default async function Updates() {
  const me = await requireMe();
  const isAdmin = me.profile.is_admin;
  const [team, anns] = await Promise.all([teamList(me.supabase), announcements(me.supabase)]);
  return (
    <>
      <div className="head"><h1>Updates</h1></div>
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
