/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { requireMe, headshotUrl, initials, ONBOARDING_STEPS, type Onboarding } from "@/lib/me";
import { teamList } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import { TeamHead } from "./head";
import { InviteForm, ResendButton } from "./invite";

const LABEL = ["Watching video", "Creating login", "Adding photo", "Adding dates"];
const ago = (d: string) => {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 864e5);
  return days < 1 ? "Invited today" : days === 1 ? "Invited yesterday" : `Invited ${days} days ago`;
};

export default async function Team() {
  const me = await requireMe();
  const isAdmin = me.profile.is_admin;
  const team = await teamList(me.supabase);
  let pending: { p: (typeof team)[number]; o: Onboarding; s: number }[] = [];
  if (isAdmin) {
    const { data } = await me.supabase.from("onboarding").select("*");
    const byId = new Map((data as Onboarding[] | null || []).map((o) => [o.id, o]));
    pending = team
      .map((p) => { const o = byId.get(p.id); return o ? { p, o, s: ONBOARDING_STEPS.filter((k) => o[k]).length } : null; })
      .filter((x): x is NonNullable<typeof x> => !!x && x.s < 4)
      .sort((a, b) => b.s - a.s);
  }
  const ready = isAdmin ? team.filter((p) => !pending.some((x) => x.p.id === p.id)) : team;

  return (
    <>
      <TeamHead tab="p" admin={isAdmin} />
      {isAdmin && (
        <div className="card" style={{ marginBottom: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: pending.length ? 8 : 0 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <h2>{pending.length ? "Setting Up" : "Everyone's Set Up"}</h2>
              {pending.length > 0 && <span className="pill">{team.length - pending.length} of {team.length} done</span>}
            </div>
            <InviteForm />
          </div>
          {pending.map(({ p, o, s }) => (
            <div className="prow" key={p.id}>
              <Avatar p={p} size={44} />
              <div><Link href={`/team/${p.id}`} style={{ textDecoration: "none" }}><b>{p.full_name || p.email}</b></Link>{!o.opened_at && <span className="mut">{ago(o.invited_at)}</span>}</div>
              <div className="stp">{[0, 1, 2, 3].map((i) => <i key={i} className={i < s ? "d" : ""} />)}<em>{o.opened_at ? LABEL[s] : "Not opened"}</em></div>
              {s < 2 ? <ResendButton id={p.id} label={o.opened_at ? "New Link" : "Resend"} /> : <span />}
            </div>
          ))}
        </div>
      )}
      <div className="pgrid">
        {ready.map((p) => {
          const url = headshotUrl(p.headshot_path);
          return (
            <Link key={p.id} href={`/team/${p.id}`} className="pcard" style={{ textDecoration: "none" }}>
              <span className="ph">{url ? <img src={url} alt="" /> : <i>{initials(p.full_name || p.email)}</i>}</span>
              <b>{p.full_name || p.email}</b>
              {p.role_title && <span className="pill">{p.role_title}</span>}
            </Link>
          );
        })}
      </div>
    </>
  );
}
