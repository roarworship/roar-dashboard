import Link from "next/link";
import { requireMe, firstName } from "@/lib/me";
import { teamList, announcements, shortDate } from "@/lib/data";
import { eventImg, eventDate } from "@/lib/events";
import { heartStatus } from "@/lib/heart";
import { addTask, completeTask, ackAnnouncement, startHeart } from "./actions";

type Task = { id: string; title: string; assignee: string; created_by: string; due_on: string | null; link: string | null };
const PER = 5;

function greeting(name: string) {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/New_York" }));
  return `${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${name}`;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireMe();
  const sb = me.supabase;
  const isAdmin = me.profile.is_admin;
  const page = Math.max(0, Number((await searchParams).p || 0));

  const [team, anns, { data: tasks }, { data: setup }, { data: nextEv }, { data: dated }, { data: myRsvps }, { data: calls }, { data: newLeads }, { data: datedAll }, heart] = await Promise.all([
    teamList(sb),
    announcements(sb, 3),
    sb.from("tasks").select("*").eq("assignee", me.user.id).is("done_at", null).order("due_on", { ascending: true, nullsFirst: false }).order("created_at"),
    isAdmin ? sb.from("onboarding").select("id, dates_done_at") : Promise.resolve({ data: null }),
    sb.from("events").select("*").eq("status", "upcoming").order("starts_on", { ascending: true, nullsFirst: false }).limit(1).maybeSingle(),
    isAdmin ? Promise.resolve({ data: null }) : sb.from("events").select("id, name, city").eq("status", "upcoming").not("starts_on", "is", null),
    isAdmin ? Promise.resolve({ data: null }) : sb.from("event_rsvps").select("event_id").eq("user_id", me.user.id),
    sb.from("prayer_requests").select("id, name").eq("assignee", me.user.id).eq("wants_call", true).eq("status", "To Call"),
    isAdmin ? sb.from("inquiries").select("id, org, stage").in("stage", ["Inquiry"]) : Promise.resolve({ data: null }),
    isAdmin ? sb.from("events").select("id, name, starts_on, kind").eq("status", "upcoming").not("starts_on", "is", null) : Promise.resolve({ data: null }),
    heartStatus(me.user.id, me.profile.full_name),
  ]);

  const items: { key: string; title: string; href?: string; id?: string; start?: string }[] = [];
  if (heart !== "done") items.push({ key: "heart", title: "Fill Out The Heart of ROAR", start: heart === "new" ? "Begin" : "Continue" });
  const settingUp = (setup || []).filter((o) => !o.dates_done_at).length;
  if (isAdmin && settingUp) items.push({ key: "setup", title: `${settingUp} ${settingUp > 1 ? "people are" : "person is"} still setting up`, href: "/team" });
  for (const c of calls || []) items.push({ key: "call" + c.id, title: `Call ${c.name.split(" ")[0]} to pray`, href: "/community" });
  if (newLeads?.length) items.push({ key: "leads", title: `${newLeads.length} new ${newLeads.length > 1 ? "inquiries" : "inquiry"} to review`, href: "/pipeline" });
  const full = ((datedAll || []) as { id: string; name: string; starts_on: string; kind: string | null }[]).filter((e) => !e.kind || /full/i.test(e.kind)).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  for (let i = 1; i < full.length; i++) {
    const gap = (new Date(full[i].starts_on).getTime() - new Date(full[i - 1].starts_on).getTime()) / 864e5;
    if (gap < 42) { items.push({ key: "promo" + full[i].id, title: `${full[i - 1].name} and ${full[i].name} are under 6 weeks apart. Stagger the promo?`, href: `/events/${full[i].id}?tab=promo` }); break; }
  }
  const answered = new Set((myRsvps || []).map((r) => r.event_id));
  for (const e of dated || []) if (!answered.has(e.id)) items.push({ key: "rsvp" + e.id, title: `Can you make ${e.city?.split(",")[0] || e.name}?`, href: `/events/${e.id}` });
  for (const t of (tasks || []) as Task[]) items.push({ key: t.id, id: t.id, title: t.title, href: t.link || undefined });
  const pages = Math.max(1, Math.ceil(items.length / PER));
  const shown = items.slice(page * PER, page * PER + PER);
  const n = team.length;

  return (
    <div className="hC">
      <aside className="pan" style={{ backgroundImage: "linear-gradient(180deg,rgba(31,8,0,.92),rgba(31,8,0,.35) 40%,rgba(31,8,0,.1)),url(/img/room-crowd.jpg)" }}>
        <div>
          <p className="eb" style={{ color: "var(--tan)" }}>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" })}</p>
          <h1>{greeting(firstName(me.profile))}</h1>
        </div>
      </aside>
      <div className="main2">
        <h2 style={{ marginBottom: 14 }}>To-Do</h2>
        <div className="card calm">
          {shown.length ? shown.map((t) => (
            <div className="tk" key={t.key}>
              {t.id ? (
                <form action={completeTask.bind(null, t.id)}><button className="tkc" aria-label={`Mark "${t.title}" done`} /></form>
              ) : !t.start && <span style={{ width: 22 }} />}
              {t.start ? <form className="tkgo" action={startHeart}><span className="tt">{t.title}</span><button className="btn b-ol sbtn">{t.start}</button></form> : t.href ? <Link className="tt" href={t.href} style={{ textDecoration: "none" }}>{t.title}</Link> : <span className="tt">{t.title}</span>}
            </div>
          )) : <p className="mut">You&apos;re all caught up.</p>}
          <div className="tkbar">
            <details className="more add" style={{ flex: 1 }}>
              <summary>+ Add a To-Do</summary>
              <form action={addTask} className="tkf">
                <input name="title" placeholder="What needs doing?" aria-label="To-do" required />
                {isAdmin && (
                  <select name="assignee" defaultValue={me.user.id} aria-label="For">
                    {team.map((p) => <option key={p.id} value={p.id}>{p.id === me.user.id ? "Me" : p.full_name}</option>)}
                  </select>
                )}
                <button className="btn b-ol">Add</button>
              </form>
            </details>
            {pages > 1 && (
              <div className="pager">
                <Link href={`/?p=${page - 1}`} aria-disabled={page === 0} style={page === 0 ? { pointerEvents: "none", opacity: 0.3 } : undefined}><button tabIndex={-1}>‹</button></Link>
                <span>{page + 1} of {pages}</span>
                <Link href={`/?p=${page + 1}`} aria-disabled={page >= pages - 1} style={page >= pages - 1 ? { pointerEvents: "none", opacity: 0.3 } : undefined}><button tabIndex={-1}>›</button></Link>
              </div>
            )}
          </div>
        </div>

        <div className="hd2"><h2>Announcements</h2><Link className="mut" href="/updates">See All →</Link></div>
        <div className="card calm board">
          {anns.length ? anns.map((a) => {
            const got = a.acks.length;
            return (
              <div className="brow" key={a.id}>
                <time>{shortDate(a.created_at)}</time>
                <Link className="grow" href="/updates"><b>{a.headline}</b><span>{a.body}</span></Link>
                {isAdmin ? (
                  <Link href="/updates" className={`pill ${got >= n ? "p-ol" : "p-ln"}`}>✓ {got} of {n}</Link>
                ) : a.acks.includes(me.user.id) ? (
                  <span className="mut gotit">✓ Got it</span>
                ) : (
                  <form action={ackAnnouncement.bind(null, a.id)}><button className="btn b-ol">Got It</button></form>
                )}
              </div>
            );
          }) : <p className="mut" style={{ padding: "14px 0" }}>No announcements yet.</p>}
        </div>

        {nextEv && (
          <>
            <p className="eb" style={{ marginTop: 30 }}>Next Event</p>
            <Link className="nxe" href={`/events/${nextEv.id}`} style={{ backgroundImage: `linear-gradient(90deg,rgba(31,8,0,.85),rgba(31,8,0,.15)),url(${eventImg(nextEv)})` }}>
              <span><b>{nextEv.name}</b><small>{eventDate(nextEv)}{nextEv.city ? ` · ${nextEv.city}` : ""}</small></span><span aria-hidden="true">→</span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
