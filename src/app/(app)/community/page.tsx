import { redirect } from "next/navigation";
import { requireMe } from "@/lib/me";
import { teamList, shortDate } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import { ModalForm } from "@/components/modal-form";
import * as A from "./actions";

type PR = { id: string; name: string; request: string; city: string | null; phone: string | null; wants_call: boolean; status: string; assignee: string | null; created_at: string };

export default async function Community() {
  const me = await requireMe();
  const isAdmin = me.profile.is_admin;
  const sb = me.supabase;
  const [{ data: reqs }, team, { data: c }] = await Promise.all([
    sb.from("prayer_requests").select("*").order("created_at", { ascending: false }),
    teamList(sb),
    sb.from("settings").select("value").eq("key", "prayer_caller").maybeSingle(),
  ]);
  const R = (reqs || []) as PR[];
  if (!isAdmin && !R.length) redirect("/");
  const P = new Map(team.map((p) => [p.id, p]));
  const pace = team.find((p) => /^pace\b/i.test(p.full_name));
  const callerId = c?.value || pace?.id || "";
  const caller = P.get(callerId);
  const toCall = R.filter((r) => r.wants_call && r.status === "To Call");
  const rest = R.filter((r) => !(r.wants_call && r.status === "To Call"));

  const card = (r: PR) => {
    const a = r.assignee ? P.get(r.assignee) : null;
    const open = r.wants_call && r.status === "To Call";
    return (
      <div className="card" key={r.id} style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
          <h3 style={{ margin: 0 }}>{r.name}</h3>
          <span className="mut" style={{ fontSize: 13 }}>{[r.city, shortDate(r.created_at)].filter(Boolean).join(" · ")}</span>
        </div>
        <p style={{ margin: 0 }}>{r.request}</p>
        {r.wants_call && (
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {a && <span className="pill" style={{ gap: 6 }}><Avatar p={a} size={20} />{a.full_name.split(" ")[0]}</span>}
            {open && r.phone && <a className="btn b-ol" href={`tel:${r.phone.replace(/[^0-9+]/g, "")}`}>Call {r.name.split(" ")[0]}</a>}
            {open ? (
              <form action={A.markCalled.bind(null, r.id, true)}><button className="btn b-ln">Mark Called</button></form>
            ) : (
              <><span className="pill p-ol">✓ Called</span><form action={A.markCalled.bind(null, r.id, false)}><button className="lnk" style={{ fontSize: 13 }}>Undo</button></form></>
            )}
          </div>
        )}
        {isAdmin && (
          <details className="more" style={{ fontSize: 13 }}>
            <summary className="mut">More</summary>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10, alignItems: "center" }}>
              {r.wants_call && (
                <form action={A.reassign.bind(null, r.id)} style={{ display: "flex", gap: 8 }}>
                  <select name="assignee" defaultValue={r.assignee || ""} aria-label="Who calls">{team.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
                  <button className="btn b-ln">Move</button>
                </form>
              )}
              <form action={A.deleteRequest.bind(null, r.id)}><button className="lnk">Delete</button></form>
            </div>
          </details>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="head">
        <h1>{isAdmin ? "Prayer" : "Prayer Calls"}</h1>
        {isAdmin && (
          <ModalForm label="+ Add Request" title="Prayer Request" action={A.addRequest} submit="Add">
            <label>Name<input name="name" required /></label>
            <label>Request<textarea name="request" required /></label>
            <label>City<input name="city" /></label>
            <label>Phone<input name="phone" type="tel" /></label>
            <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" name="wants_call" style={{ width: 20, minHeight: 0 }} defaultChecked />Call and pray with me</label>
          </ModalForm>
        )}
      </div>
      {isAdmin && (
        <form action={A.setCaller} className="card calm" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 18 }}>
          {caller && <Avatar p={caller} size={36} />}
          <span style={{ flex: 1, minWidth: 160 }}>Calling this week: <b>{caller?.full_name || "Not set"}</b></span>
          <select name="caller" defaultValue={callerId} aria-label="Calling this week" style={{ width: "auto" }}>{team.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
          <button className="btn b-ln">Change</button>
        </form>
      )}
      <h2 style={{ marginBottom: 12 }}>To Call {toCall.length > 0 && <span className="pill p-ol">{toCall.length}</span>}</h2>
      <div className="grid">{toCall.length ? toCall.map(card) : <div className="empty">No calls to make.</div>}</div>
      {rest.length > 0 && (
        <details className="acc" style={{ marginTop: 22 }}>
          <summary>{isAdmin ? "All Requests" : "Called"} · {rest.length}</summary>
          <div className="grid">{rest.map(card)}</div>
        </details>
      )}
    </>
  );
}
