import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMe } from "@/lib/me";
import { teamList } from "@/lib/data";
import { eventDate, kindPill, type EventRow } from "@/lib/events";
import type { FileRow } from "@/lib/files";
import { Avatar } from "@/components/avatar";
import { Upload } from "@/components/upload";
import { FileList } from "@/components/file-row";
import { saveEvent, deleteEvent, addRow, deleteRow, rsvp, saveTravel, togglePromo, savePromo, saveContingency, addReceipt, deleteReceipt } from "../actions";
import { PLAYBOOK, SUPPORT } from "@/lib/promo";
import { money } from "@/lib/data";
import { CopyButton } from "@/components/copy-button";

type Extra = { promo: { done?: Record<string, boolean>; ambassadors?: string } | null; host_registration_url: string | null; contingency_fund: number | null; contingency_returned: boolean };
type Travel = { user_id: string; origin: string | null; mode: string; arrive: string | null; depart: string | null; ticket_url: string | null; notes: string | null };

type Tab = "overview" | "availability" | "travel" | "promo" | "setlist" | "dayof" | "docs" | "contingency" | "debrief";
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
    ? [["overview", "Overview"], ...(ev.status === "upcoming" ? [["availability", "Availability"], ["travel", "Travel"], ["promo", "Promo"]] as [Tab, string][] : []), ["setlist", "Set List"], ["dayof", "Day Of"], ["docs", "Docs"], ["contingency", "Contingency"], ["debrief", "Debrief"]]
    : [["overview", "Overview"], ...(ev.status === "upcoming" ? [["travel", "Travel"] as [Tab, string]] : []), ["setlist", "Set List"], ["dayof", "Day Of"], ["docs", "Docs"]];
  const want = (await searchParams).tab as Tab;
  const tab: Tab = tabs.some((t) => t[0] === want) ? want : "overview";

  const x = ev as unknown as EventRow & Extra;
  const [travel, receipts] = await Promise.all([
    tab === "travel" ? sb.from("event_travel").select("*").eq("event_id", id).then((r) => (r.data || []) as Travel[]) : Promise.resolve([] as Travel[]),
    tab === "contingency" && isAdmin ? sb.from("event_receipts").select("*").eq("event_id", id).order("on_date").then((r) => r.data || []) : Promise.resolve([]),
  ]);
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


      {tab === "travel" && (() => {
        const T = new Map(travel.map((r) => [r.user_id, r]));
        const ans = new Map(rsvps.map((r) => [r.user_id, r.answer]));
        const going = isAdmin ? team.filter((p) => ans.get(p.id) === "Yes" || ans.get(p.id) === "Maybe" || T.has(p.id)) : team.filter((p) => p.id === me.user.id);
        const line = (r?: Travel) => r ? [r.mode === "Fly" ? "Flying" : r.mode === "Drive" ? "Driving" : "Local", r.origin && `from ${r.origin}`].filter(Boolean).join(" ") : "Not booked yet";
        if (!isAdmin) {
          const r = T.get(me.user.id);
          return (
            <div className="card" style={{ maxWidth: 560 }}>
              <p className="eb">My Travel</p>
              {r ? (
                <dl className="kv"><dt>How</dt><dd>{line(r)}</dd><dt>Arrive</dt><dd>{r.arrive || "To be added"}</dd><dt>Leave</dt><dd>{r.depart || "To be added"}</dd>{r.notes && <><dt>Notes</dt><dd>{r.notes}</dd></>}</dl>
              ) : <p className="mut">Your travel shows here once it&apos;s booked.</p>}
              {r?.ticket_url && <a className="btn b-ol" style={{ marginTop: 14 }} href={r.ticket_url} target="_blank" rel="noreferrer">Open Ticket</a>}
            </div>
          );
        }
        return (
          <div className="card">
            {going.length ? going.map((p) => {
              const r = T.get(p.id);
              const confirm = /danya/i.test(p.full_name) && !r?.origin;
              return (
                <details className="rowd" key={p.id}>
                  <summary className="rowx">
                    <Avatar p={p} size={32} />
                    <span className="grow">{p.full_name}<br /><span className="mut">{line(r)}{r?.arrive ? ` · in ${r.arrive}` : ""}</span></span>
                    {confirm && <span className="pill p-ln">Confirm Huntsville or Toronto</span>}
                    <span className={"pill " + (r?.ticket_url || r?.mode === "Local" ? "p-ol" : "p-ln")}>{r?.ticket_url || r?.mode === "Local" ? "Set" : "To Book"}</span>
                  </summary>
                  <form action={saveTravel.bind(null, id, p.id)} className="g2f" style={{ padding: "6px 0 18px" }}>
                    <label>From<input name="origin" defaultValue={r?.origin || p.home_airport || ""} placeholder="HSV" /></label>
                    <label>How<select name="mode" defaultValue={r?.mode || "Fly"}><option>Fly</option><option>Drive</option><option>Local</option></select></label>
                    <label>Arrive<input name="arrive" defaultValue={r?.arrive || ""} placeholder="Fri 2:15 PM, DL 1234" /></label>
                    <label>Leave<input name="depart" defaultValue={r?.depart || ""} placeholder="Sun 4:40 PM" /></label>
                    <label>Ticket Link<input name="ticket_url" type="url" defaultValue={r?.ticket_url || ""} /></label>
                    <label>Notes<input name="notes" defaultValue={r?.notes || ""} /></label>
                    <button className="btn b-ol" style={{ justifySelf: "start" }}>Save</button>
                  </form>
                </details>
              );
            }) : <div className="empty">Travel fills in as people say yes.</div>}
          </div>
        );
      })()}

      {tab === "promo" && isAdmin && (() => {
        const full = !/pop|artist/i.test(ev.kind);
        const d = x.promo?.done || {};
        const list: [string, string, string?][] = full ? PLAYBOOK.map(([k, a, b]) => [k, a, b]) : SUPPORT.map(([k, a]) => [k, a]);
        const n = list.filter(([k]) => d[k]).length;
        return (
          <div className="split">
            <div className="card">
              <p className="eb">{full ? "6-Week Playbook" : "ROAR Promo Support"}</p>
              <p className="mut" style={{ marginBottom: 8 }}>{n} of {list.length} done{full ? " · led by Jordyn" : " · the host runs marketing and registration"}</p>
              {list.map(([k, a, b]) => (
                <form key={k} action={togglePromo.bind(null, id, k)} className="tk">
                  <button className={"tkc" + (d[k] ? " on" : "")} aria-label={`${d[k] ? "Undo" : "Done"}: ${a}`} />
                  <span className="tt" style={d[k] ? { opacity: 0.5 } : undefined}><b style={{ fontWeight: 500 }}>{a}</b>{b && <><br /><span className="mut">{b}</span></>}</span>
                </form>
              ))}
            </div>
            <form action={savePromo.bind(null, id)} className="card" style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <p className="eb" style={{ margin: 0 }}>{full ? "Ambassadors" : "Host Registration"}</p>
              {!full && <label>Registration Link<input name="host_registration_url" type="url" defaultValue={x.host_registration_url || ""} /></label>}
              {full ? <textarea name="ambassadors" defaultValue={x.promo?.ambassadors || ""} placeholder="One per line: name, city, @handle" aria-label="Ambassadors" style={{ minHeight: 160 }} /> : <input type="hidden" name="ambassadors" value={x.promo?.ambassadors || ""} />}
              {full && <input type="hidden" name="host_registration_url" value={x.host_registration_url || ""} />}
              <button className="btn b-ol" style={{ justifySelf: "start" }}>Save</button>
            </form>
          </div>
        );
      })()}

      {tab === "contingency" && isAdmin && (() => {
        const fund = Number(x.contingency_fund || 0);
        const used = receipts.reduce((a, r) => a + Number(r.amount), 0);
        const back = fund - used;
        const summary = `${ev.name} travel contingency\nFund: ${money(fund)}\nUsed: ${money(used)}\n${receipts.map((r) => `- ${r.item}: ${money(Number(r.amount))}`).join("\n")}\n${back >= 0 ? `To return or credit: ${money(back)}` : `Over by: ${money(-back)}`}\nItemized receipts attached.`;
        return (
          <div className="grid">
            <div className="grid g3">
              <div className="card"><p className="eb">Fund</p><h2>{money(fund)}</h2></div>
              <div className="card"><p className="eb">Used</p><h2>{money(used)}</h2></div>
              <div className="card"><p className="eb">{back >= 0 ? "To Return" : "Over"}</p><h2 style={back < 0 ? { color: "var(--orange)" } : undefined}>{money(Math.abs(back))}</h2>{x.contingency_returned && <span className="pill p-ol">Returned</span>}</div>
            </div>
            <div className="split">
              <div className="card">
                <p className="eb">Receipts</p>
                {receipts.length ? receipts.map((r) => (
                  <div className="rowx" key={r.id}><span className="grow">{r.item}<br /><span className="mut">{new Date(r.on_date + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></span>
                    {r.link && <a className="pill p-ln" href={r.link} target="_blank" rel="noreferrer">Receipt</a>}
                    <span>{money(Number(r.amount))}</span><X action={deleteReceipt.bind(null, id, r.id)} label={`Remove ${r.item}`} /></div>
                )) : <div className="empty">No receipts yet.</div>}
                <form action={addReceipt.bind(null, id)} className="addf">
                  <input name="item" placeholder="What, e.g. Checked bags" required aria-label="Item" />
                  <input name="amount" inputMode="decimal" placeholder="$" required aria-label="Amount" />
                  <input name="link" type="url" placeholder="Receipt link" aria-label="Receipt link" />
                  <button className="btn b-sa">Add</button>
                </form>
              </div>
              <div className="grid" style={{ alignContent: "start" }}>
                <form action={saveContingency.bind(null, id)} className="card" style={{ display: "grid", gap: 12 }}>
                  <label>Contingency Fund<input name="contingency_fund" inputMode="decimal" defaultValue={x.contingency_fund ?? ""} placeholder="10% of travel" /></label>
                  <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" name="contingency_returned" defaultChecked={x.contingency_returned} style={{ width: 20, minHeight: 0 }} />Returned or credited to host</label>
                  <button className="btn b-ol" style={{ justifySelf: "start" }}>Save</button>
                </form>
                <div className="card"><p className="eb">Host Summary</p><pre className="mut" style={{ whiteSpace: "pre-wrap", font: "inherit", margin: "0 0 12px" }}>{summary}</pre><CopyButton text={summary} /></div>
              </div>
            </div>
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
