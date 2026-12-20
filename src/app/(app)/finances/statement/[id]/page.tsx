/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/me";
import { money } from "@/lib/data";
import { PrintButton } from "@/components/print-button";

export default async function Statement({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ y?: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const year = /^\d{4}$/.test(sp.y || "") ? sp.y! : String(new Date().getFullYear());
  const { data: s } = await me.supabase.from("supporters").select("*").eq("id", id).maybeSingle();
  if (!s) notFound();
  const { data: gifts } = await me.supabase.from("transactions").select("on_date, amount, description").eq("supporter_id", id).eq("direction", "in").gte("on_date", `${year}-01-01`).lte("on_date", `${year}-12-31`).order("on_date");
  const G = gifts || [];
  const total = G.reduce((a, g) => a + Number(g.amount), 0);
  const fmt = (d: string) => new Date(d + "T12:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  return (
    <>
      <div className="head noprint">
        <Link href="/finances?tab=giving" className="lnk">‹ Giving</Link>
        <div style={{ display: "flex", gap: 8 }}>
          {[Number(year) - 1, Number(year)].map((y) => <Link key={y} className={`btn ${String(y) === year ? "b-ol" : "b-ln"}`} href={`?y=${y}`}>{y}</Link>)}
          <PrintButton label="Print or Save PDF" />
        </div>
      </div>
      <article className="card stmt">
        <img src="/img/logo-dark.png" alt="ROAR" className="stmt-logo" />
        <p className="eb">{year} Giving Statement</p>
        <p style={{ marginTop: 26 }}>Dear {s.name},</p>
        <p>Thank you for giving to ROAR Worship in {year}. Your generosity helps us create rooms of worship in more cities. Below is a record of your gifts this year.</p>
        <table className="stmt-t">
          <thead><tr><th>Date</th><th>Fund</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead>
          <tbody>
            {G.length ? G.map((g, i) => <tr key={i}><td>{fmt(g.on_date)}</td><td>General Fund</td><td style={{ textAlign: "right" }}>{money(Number(g.amount))}</td></tr>) : <tr><td colSpan={3} className="mut">No gifts recorded for {year}.</td></tr>}
          </tbody>
          <tfoot><tr><td colSpan={2}>Total</td><td style={{ textAlign: "right" }}>{money(total)}</td></tr></tfoot>
        </table>
        <p className="mut" style={{ fontSize: 13 }}>No goods or services were provided in exchange for these gifts.</p>
        <p style={{ marginTop: 30 }}>With gratitude,</p>
        <p style={{ margin: 0 }}><b>Salima Omwenga</b><br />Co-Founder and Executive Director</p>
        <p className="stmt-foot">roarworship.com · connect@roarworship.com</p>
      </article>
    </>
  );
}
