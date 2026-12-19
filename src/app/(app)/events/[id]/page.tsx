import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMe } from "@/lib/me";
import { teamList } from "@/lib/data";
import { eventDate, kindPill, type EventRow } from "@/lib/events";
import type { FileRow } from "@/lib/files";
import { Avatar } from "@/components/avatar";
import { Upload } from "@/components/upload";
import { FileList } from "@/components/file-row";
import { saveEvent, deleteEvent, addRow, deleteRow, rsvp } from "../actions";

type Tab = "overview" | "availability" | "setlist" | "dayof" | "docs" | "debrief";
const X = ({ action, label }: { action: () => Promise<void>; label: string }) => (
  <form action={action}><button className="lnk" style={{ fontSize: 13 }} aria-label={label}>Remove</button></form>
);

export default async function EventHub({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const me = await requireMe();
  const sb = me.supabase;
  const isAdmin = me.profile.is_admin;
  const { data: ev } = await sb.from("events").select("*").eq("id", id).maybeSingle<EventRow>();
  if (!ev) notFound();
  const tabs: [Tab, string][] = isAdmin
    ? [["overview", "Overview"], ...(ev.status === "upcoming" ? [["availability", "Availability"] as [Tab, string]] : []), ["setlist", "Set List"], ["dayof", "Day Of"], ["docs", "Docs"], ["debrief", "Debrief"]]
    : [["overview", "Overview"], ["setlist", "Set List"], ["dayof", "Day Of"], ["docs", "Docs"]];
  const want = (await searchParams).tab as Tab;
  const tab: Tab = tabs.some((t) => t[0] === want) ? want : "overview";

  const [team, flow, songs, itin, contacts, rsvps, files, testimonies, blocked] = await Promise.all([
    teamList(sb),
    sb.from("event_flow").select("*").eq("event_id", id).order("position").then((r) => r.data || []),
    sb.from("event_songs").select("*").eq("event_id", id).order("position").then((r) => r.data || []),
    sb.from("event_itinerary").select("*").eq("event_id", id).order("position").then((r) => r.data || []),
    sb.from("event_contacts").select("*").eq("event_id", id).then((r) => r.data || []),
    sb.from("event_rsvps").select("*").eq("event_id", id).then((r) => r.data || []),
    sb.from("files").select("*").eq("event_id", id).order("created_at", { ascending: false }).then((r) => (r.data || []) as FileRow[]),
    isAdmin ? sb.from("event_testimonies").select("*").eq("event_id", id).order("created_at").then((r) => r.data || []) : Promise.resolve([]),
    isAdmin && ev.starts_on ? sb.from("blocked_dates").select("user_id").gte("day", ev.starts_on).lte("day", ev.ends_on || ev.starts_on).then((r) => r.data || []) : Promise.resolve([]),
  ]);
  const byId = new Map(team.map((p) => [p.id, p]));
  const mine = rsvps.find((r) => r.user_id === me.user.id)?.answer;
  const save = saveEvent.bind(null, id);

  return (
    <>
      <Link className="back" href="/events">← Events</Link>
      <div className="head">
        <div>
          <h1>{ev.name}</h1>
          <p className="mut" style={{ marginTop: 6 }}>{eventDate(ev)}{ev.city ? ` · ${ev.city}` : ""} · {kindPill(ev.kind)}</p>
        </div>
        {!isAdmin && ev.status === "upcoming" && (
          <div className="rsvp"><span className="mut">Can you make it?</span>
            {(["Yes", "Maybe", "No"] as const).map((a) => <form key={a} action={rsvp.bind(null, id, a)}><button className={"chip" + (mine === a ? " on" : "")}>{a}</button></form>)}
          </div>
        )}
      </div>
      <nav className="tabs2">{tabs.map(([k, l]) => <Link key={k} href={`/events/${id}?tab=${k}`} className={tab === k ? "on" : ""} scroll={false}>{l}</Link>)}</nav>

      {tab === "overview" && (
        <div className="grid">
          <div className="card dkc">
            <p className="eb" style={{ color: "var(--tan)" }}>Theme</p>
            {ev.theme ? (<><h1 style={{ fontSize: "clamp(30px,4vw,44px)" }}>{ev.theme}</h1>{ev.verse && <p className="verse" style={{ marginTop: 12, maxWidth: "40ch" }}>{ev.verse}</p>}{ev.verse_ref && <p style={{ opacity: 0.7, marginTop: 6 }}>{ev.verse_ref}</p>}</>) : <p style={{ opacity: 0.8 }}>No theme yet.</p>}
          </div>
          <div className="card">
            <h2 style={{ marginBottom: 8 }}>The Flow</h2>
            {flow.length ? <div className="steps">{flow.map((o, i) => (
              <div className="step" key={o.id}><span className="n">{i + 1}</span><span>{o.item}</span><span className="mut" style={{ display: "flex", gap: 12 }}>{o.lead}{isAdmin && <X action={deleteRow.bind(null, "event_flow", id, o.id)} label={`Remove ${o.item}`} />}</span></div>
            ))}</div> : <div className="empty">Not planned yet.</div>}
            {isAdmin && (
              <form action={addRow.bind(null, "event_flow", id)} className="addf">
                <input name="item" placeholder="Moment, e.g. Prayer of Invitation" required aria-label="Moment" />
                <input name="lead" placeholder="Who leads" aria-label="Who leads" />
                <button className="btn b-sa">Add</button>
              </form>
            )}
          </div>
          {isAdmin && (
            <details className="card">
              <summary style={{ cursor: "pointer", listStyle: "none" }}><h2 style={{ display: "inline" }}>Edit Details</h2></summary>
              <form action={save} style={{ display: "grid", gap: 12, marginTop: 14 }}>
                <div className="g2f">
                  <label>Name<input name="name" defaultValue={ev.name} /></label>
                  <label>City<input name="city" defaultValue={ev.city || ""} /></label>
                  <label>Type<select name="kind" defaultValue={ev.kind}><option>Full ROAR Experience</option><option>Pop-up</option><option>ROAR Artists</option></select></label>
                  <label>Status<select name="status" defaultValue={ev.status}><option value="upcoming">Upcoming</option><option value="past">Past</option></select></label>
                  <label>Starts<input name="starts_on" type="date" defaultValue={ev.starts_on || ""} /></label>
                  <label>Ends<input name="ends_on" type="date" defaultValue={ev.ends_on || ""} /></label>
                  <label>Host<input name="host" defaultValue={ev.host || ""} /></label>
                  <label>Venue<input name="venue" defaultValue={ev.venue || ""} /></label>
                  <label>Theme<input name="theme" defaultValue={ev.theme || ""} /></label>
                  <label>Verse reference<input name="verse_ref" defaultValue={ev.verse_ref || ""} placeholder="Acts 2:4" /></label>
                </div>
                <label>Verse<textarea name="verse" defaultValue={ev.verse || ""} /></label>
                <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}><button className="btn b-ol">Save</button></div>
              </form>
              <details className="more" style={{ marginTop: 18 }}><summary>Delete Event</summary>
                <form action={deleteEvent.bind(null, id)} style={{ marginTop: 10 }}><p className="mut" style={{ marginBottom: 10 }}>This removes the event and everything in it. It can&apos;t be undone.</p><button className="btn b-sa">Yes, Delete</button></form>
              </details>
            </details>
          )}
        </div>
      )}

      {tab === "availability" && isAdmin && (() => {
        const out = new Set(blocked.map((b) => b.user_id));
        const ans = new Map(rsvps.map((r) => [r.user_id, r.answer]));
        const c = (v: string) => team.filter((p) => ans.get(p.id) === v).length;
        return (
          <div className="card">
            <p className="mut" style={{ marginBottom: 8 }}>{c("Yes")} yes · {c("Maybe")} maybe · {c("No")} no · {team.filter((p) => !ans.has(p.id)).length} waiting{ev.starts_on ? ` · ${out.size} blocked these dates` : ""}</p>
            {team.map((p) => (
              <div className="rowx" key={p.id}>
                <Avatar p={p} size={32} />
                <span className="grow">{p.full_name}</span>
                {out.has(p.id) && <span className="pill">Out</span>}
                <span className={"pill " + (ans.get(p.id) === "Yes" ? "p-ol" : "p-ln")}>{ans.get(p.id) || "Waiting"}</span>
              </div>
            ))}
          </div>
        );
      })()}

      {tab === "setlist" && (
        <div className="card">
          <h2 style={{ marginBottom: 8 }}>Songs</h2>
          {songs.length ? songs.map((s) => {
            const lead = s.lead_id ? byId.get(s.lead_id) : null;
            return (
              <div className="rowx" key={s.id} style={s.lead_id === me.user.id ? { background: "rgba(82,99,82,.08)", borderRadius: 12, padding: "12px 10px" } : undefined}>
                <span className="grow"><span style={{ fontWeight: 500 }}>{s.title}</span><br /><span className="mut">{[lead?.full_name, s.song_key && `Key of ${s.song_key}`].filter(Boolean).join(" · ")}</span></span>
                {s.link && <a className="pill p-ln" href={s.link} target="_blank" rel="noreferrer">Chart</a>}
                {isAdmin && <X action={deleteRow.bind(null, "event_songs", id, s.id)} label={`Remove ${s.title}`} />}
              </div>
            );
          }) : <div className="empty">No songs yet.</div>}
          {isAdmin && (
            <form action={addRow.bind(null, "event_songs", id)} className="addf">
              <input name="title" placeholder="Song" required aria-label="Song" />
              <select name="lead_id" aria-label="Lead" defaultValue=""><option value="">Lead</option>{team.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
              <input name="song_key" placeholder="Key" aria-label="Key" />
              <input name="link" type="url" placeholder="Chart or reference link" aria-label="Link" />
              <button className="btn b-sa">Add</button>
            </form>
          )}
        </div>
      )}

      {tab === "dayof" && (
        <div className="split">
          <div className="card">
            <p className="eb">Itinerary</p>
            {itin.length ? [...new Set(itin.map((i) => i.day_label))].map((d) => (
              <div key={d}><h3 style={{ margin: "14px 0 6px" }}>{d}</h3>
                {itin.filter((i) => i.day_label === d).map((i) => <div className="tl" key={i.id}><span className="mut">{i.time_label}</span><span>{i.item}</span>{isAdmin ? <X action={deleteRow.bind(null, "event_itinerary", id, i.id)} label="Remove" /> : <span />}</div>)}
              </div>
            )) : <div className="empty">The itinerary fills in once travel and call times are set.</div>}
            {isAdmin && (
              <form action={addRow.bind(null, "event_itinerary", id)} className="addf">
                <input name="day_label" placeholder="Day, e.g. Friday" required aria-label="Day" />
                <input name="time_label" placeholder="Time" aria-label="Time" />
                <input name="item" placeholder="What" required aria-label="What" />
                <button className="btn b-sa">Add</button>
              </form>
            )}
          </div>
          <div className="grid">
            <div className="card">
              <p className="eb">Where</p>
              <dl className="kv" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
                <dt>Venue</dt><dd>{ev.venue || "To be added"}</dd>
                <dt>Hotel</dt><dd>{ev.hotel || "To be added"}</dd>
                <dt>Call time</dt><dd>{ev.call_time || "To be added"}</dd>
                <dt>Dress code</dt><dd>{ev.dress_code || "To be added"}</dd>
              </dl>
              {isAdmin && (
                <details className="more"><summary>Edit</summary>
                  <form action={save} style={{ display: "grid", gap: 10, marginTop: 10 }}>
                    <label>Venue<input name="venue" defaultValue={ev.venue || ""} /></label>
                    <label>Hotel<input name="hotel" defaultValue={ev.hotel || ""} /></label>
                    <label>Call time<input name="call_time" defaultValue={ev.call_time || ""} placeholder="3:00 PM sound check · 7:00 PM doors" /></label>
                    <label>Dress code<textarea name="dress_code" defaultValue={ev.dress_code || ""} /></label>
                    <button className="btn b-ol" style={{ justifySelf: "start" }}>Save</button>
                  </form>
                </details>
              )}
            </div>
            <div className="card">
              <p className="eb">Who to Call</p>
              {contacts.length ? contacts.map((c) => (
                <div className="rowx" key={c.id}><span className="grow"><span style={{ fontWeight: 500 }}>{c.name}</span><br /><span className="mut">{c.role}</span></span>
                  {c.phone && <a className="pill p-ln" href={`tel:${c.phone.replace(/[^0-9+]/g, "")}`}>Call</a>}
                  {isAdmin && <X action={deleteRow.bind(null, "event_contacts", id, c.id)} label={`Remove ${c.name}`} />}</div>
              )) : <div className="empty">No contacts yet.</div>}
              {isAdmin && (
                <form action={addRow.bind(null, "event_contacts", id)} className="addf">
                  <input name="name" placeholder="Name" required aria-label="Name" />
                  <input name="role" placeholder="Role" aria-label="Role" />
                  <input name="phone" type="tel" placeholder="Phone" aria-label="Phone" />
                  <button className="btn b-sa">Add</button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "docs" && (
        <div className="card lcard">
          {isAdmin && <div style={{ display: "flex", justifyContent: "flex-end", padding: "10px 0" }}><Upload folder="Events" eventId={id} label="Add Document" /></div>}
          <FileList files={files} admin={isAdmin} />
        </div>
      )}

      {tab === "debrief" && isAdmin && (
        <div className="split">
          <form action={save} className="card grid" style={{ gap: 14 }}>
            <p className="eb" style={{ margin: 0 }}>After the Room</p>
            <div className="grid g3" style={{ gap: 12 }}>
              <label>In the room<input name="attendance" inputMode="numeric" defaultValue={ev.attendance ?? ""} /></label>
              <label>Baptisms<input name="baptisms" inputMode="numeric" defaultValue={ev.baptisms ?? ""} /></label>
              <label>Decisions<input name="decisions" inputMode="numeric" defaultValue={ev.decisions ?? ""} /></label>
            </div>
            <button className="btn b-ol" style={{ justifySelf: "start" }}>Save Debrief</button>
          </form>
          <div className="card grid" style={{ gap: 12 }}>
            <p className="eb" style={{ margin: 0 }}>Testimonies</p>
            {testimonies.map((t) => <div key={t.id} style={{ display: "grid", gap: 6 }}><blockquote className="qt">{t.body}</blockquote><X action={deleteRow.bind(null, "event_testimonies", id, t.id)} label="Remove testimony" /></div>)}
            <form action={addRow.bind(null, "event_testimonies", id)} style={{ display: "grid", gap: 10 }}>
              <textarea name="body" placeholder="What someone shared, in their words" required aria-label="Testimony" />
              <button className="btn b-sa" style={{ justifySelf: "start" }}>Add Testimony</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
