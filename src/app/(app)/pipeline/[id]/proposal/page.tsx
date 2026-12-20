import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin, headshotUrl } from "@/lib/me";
import { teamList } from "@/lib/data";
import type { Inquiry } from "@/lib/pipeline";
import { abbr, type Proposal } from "@/lib/proposal";
import { Editor } from "./editor";

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAdmin();
  const { data } = await me.supabase.from("inquiries").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const q = data as Inquiry;
  const team = (await teamList(me.supabase)).map((p) => ({ id: p.id, full_name: p.full_name, home_airport: p.home_airport, headshot: headshotUrl(p.headshot_path) }));
  const tier = /worship leader/i.test(q.request || "") ? "art" : /part of/i.test(q.request || "") ? "pop" : "full";
  const init: Proposal = (q.proposal as Proposal) || {
    who: q.contact_name, org: q.org, short: abbr(q.org), dates: q.timeframe || "", loc: [q.city, q.state].filter(Boolean).join(", "),
    dest: q.airport || "", days: 3, tier, pace: tier !== "art", paceFee: "", intro: true, teamPg: true,
    travelers: tier === "art" ? [] : team.filter((t) => t.home_airport).map((t) => t.id), apOverride: {}, mode: {},
    hold: 1250, honor: 200, md: 500, coord: 10, diem: 55, rate: 165, cont: 10,
    accom: "We would prefer to be based close to the venue for setup, rehearsal and event preparation. If you hold preferred rates or a standing hotel partnership nearby, sponsoring rooms would be the most helpful form of support.",
    groups: [],
  };
  return (
    <>
      <Link className="back noprint" href={`/pipeline/${id}`}>← {q.org}</Link>
      <Editor id={id} init={init} team={team} sent={q.proposal_sent_at} />
    </>
  );
}
