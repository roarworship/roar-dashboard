import Link from "next/link";
import { requireMe } from "@/lib/me";
import { eventImg, eventDate, kindPill, type EventRow } from "@/lib/events";
import { NewEvent } from "./new-event";

export default async function Events() {
  const me = await requireMe();
  const { data } = await me.supabase.from("events").select("*").order("starts_on", { ascending: true, nullsFirst: false }).order("created_at");
  const all = (data || []) as EventRow[];
  const up = all.filter((e) => e.status === "upcoming");
  const past = all.filter((e) => e.status === "past").reverse();
  const tile = (e: EventRow) => (
    <Link key={e.id} className="evt" href={`/events/${e.id}`} style={{ backgroundImage: `linear-gradient(180deg,rgba(31,8,0,0) 30%,rgba(31,8,0,.85)),url(${eventImg(e)})` }}>
      <span className="pill">{kindPill(e.kind)}</span>
      <span><b>{e.name}</b><small>{eventDate(e)}</small></span>
      {me.profile.is_admin && e.status === "past" && e.attendance == null && <i className="dot" aria-label="Debrief needed" />}
    </Link>
  );
  return (
    <>
      <div className="head"><h1>Events</h1>{me.profile.is_admin && <NewEvent />}</div>
      <div className="evg">{up.map(tile)}</div>
      {past.length > 0 && (<><h2 style={{ margin: "48px 0 16px" }}>Past Events</h2><div className="evg">{past.map(tile)}</div></>)}
    </>
  );
}
