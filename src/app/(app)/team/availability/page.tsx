import Link from "next/link";
import { requireAdmin } from "@/lib/me";
import { teamList } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import { TeamHead } from "../head";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const pad = (n: number) => String(n).padStart(2, "0");

export default async function Availability({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const now = new Date();
  const def = now.getFullYear() < 2027 ? "2027-01" : `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const ym = /^\d{4}-\d{2}$/.test(sp.m || "") ? sp.m! : def;
  const [y, m] = ym.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  const lead = new Date(y, m - 1, 1).getDay();
  const from = `${ym}-01`, to = `${ym}-${pad(count)}`;
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;

  const [team, { data: blocks }, { data: events }, { data: ob }] = await Promise.all([
    teamList(me.supabase),
    me.supabase.from("blocked_dates").select("user_id, day").gte("day", from).lte("day", to),
    me.supabase.from("events").select("name, starts_on, ends_on").lte("starts_on", to).gte("starts_on", new Date(new Date(from).getTime() - 31 * 864e5).toISOString().slice(0, 10)),
    me.supabase.from("onboarding").select("id, dates_done_at"),
  ]);
  const byId = new Map(team.map((p) => [p.id, p]));
  const out = new Map<string, string[]>();
  for (const b of blocks || []) out.set(b.day, [...(out.get(b.day) || []), b.user_id]);
  const evOn = (d: string) => (events || []).find((e) => e.starts_on && e.starts_on <= d && (e.ends_on || e.starts_on) >= d);
  const sel = sp.d && sp.d.startsWith(ym) ? sp.d : null;
  const selOut = sel ? (out.get(sel) || []).map((id) => byId.get(id)).filter(Boolean) : [];
  const noDates = (ob || []).filter((o) => !o.dates_done_at).length;

  return (
    <>
      <TeamHead tab="a" admin />
      <div className="av2">
        <div className="card mg">
          <div className="mh">
            <Link href={`/team/availability?m=${prev}`} aria-label="Previous month">‹</Link>
            <h2>{MONTHS[m - 1]} {y}</h2>
            <Link href={`/team/availability?m=${next}`} aria-label="Next month">›</Link>
          </div>
          <div className="dw">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <span key={d}>{d}</span>)}</div>
          <div className="dd">
            {Array.from({ length: lead }, (_, i) => <span key={"e" + i} />)}
            {Array.from({ length: count }, (_, i) => {
              const d = `${ym}-${pad(i + 1)}`;
              const ids = out.get(d) || [];
              const ev = evOn(d);
              return (
                <Link key={d} href={`/team/availability?m=${ym}&d=${d}`} className={sel === d ? "sel" : ""} scroll={false}>
                  <span className="n">{i + 1}</span>
                  {ev && <span className="ev">{ev.name}</span>}
                  <div className="fc">
                    {ids.slice(0, 3).map((id) => byId.get(id) && <Avatar key={id} p={byId.get(id)!} size={24} />)}
                    {ids.length > 3 && <span className="more">+{ids.length - 3}</span>}
                  </div>
                  <div className="dotc">{ev && <i className="e" />}{ids.slice(0, 4).map((id) => <i key={id} />)}</div>
                </Link>
              );
            })}
          </div>
        </div>
        <div className="card dayp">
          {sel ? (
            <>
              <p className="eb">{new Date(sel + "T12:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
              {evOn(sel) && <h3>{evOn(sel)!.name}</h3>}
              <p className="mut" style={{ marginBottom: 12 }}>{selOut.length ? `${selOut.length} out` : "Everyone's available"}</p>
              {selOut.map((p) => (
                <div className="who2" key={p!.id}><Avatar p={p!} size={40} /><div><b style={{ fontWeight: 500 }}>{p!.full_name}</b><div className="mut">{p!.role_title}</div></div></div>
              ))}
              <div className="ok"><span>{team.length - selOut.length} available</span>{noDates > 0 && <span>{noDates} haven&apos;t added dates yet</span>}</div>
            </>
          ) : (
            <p className="mut">Tap a day to see who&apos;s out.</p>
          )}
        </div>
      </div>
    </>
  );
}
