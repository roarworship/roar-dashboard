import Link from "next/link";
import { requireAdmin } from "@/lib/me";
import { teamList, money } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import { ModalForm } from "@/components/modal-form";
import * as A from "./actions";

type Tx = { id: string; on_date: string; direction: "in" | "out"; category: string; description: string; amount: number; event_id: string | null; supporter_id: string | null };
type Sup = { id: string; name: string; kind: string; asked_via: string | null; status: string; pledged: number | null; email: string | null; notes: string | null; updated_at: string };
const CATS_IN = ["Donations", "Sponsorships", "Bookings", "Tickets", "Merch", "Other"];
const CATS_OUT = ["Travel", "Lodging", "Food", "Team Pay", "Equipment", "Production", "Marketing", "Materials", "Software", "Other"];
const fmtD = (d: string) => new Date(d + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function Finances({ searchParams }: { searchParams: Promise<{ tab?: string; f?: string; y?: string }> }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "giving" ? "giving" : sp.tab === "pay" ? "pay" : "books";
  const sb = me.supabase;
  const [{ data: txs }, { data: evs }, { data: sups }, { data: settings }, { data: contracts }, { data: payouts }, team, { data: w9 }] = await Promise.all([
    sb.from("transactions").select("*").order("on_date", { ascending: false }),
    sb.from("events").select("id, name").order("starts_on", { ascending: false, nullsFirst: false }),
    sb.from("supporters").select("*").order("updated_at", { ascending: false }),
    sb.from("settings").select("*").in("key", ["giving_goal", "giving_campaign"]),
    sb.from("host_contracts").select("*").order("created_at", { ascending: false }),
    sb.from("payouts").select("*").order("created_at", { ascending: false }),
    teamList(sb),
    sb.from("files").select("person_id").eq("subgroup", "W-9s").not("person_id", "is", null),
  ]);
  const T = (txs || []) as Tx[];
  const E = new Map((evs || []).map((e) => [e.id, e.name as string]));
  const S = (sups || []) as Sup[];
  const tabs = (
    <nav className="tabs2">
      {[["books", "Accounting"], ["giving", "Giving"], ["pay", "Contracts and Pay"]].map(([k, l]) => <Link key={k} href={`/finances?tab=${k}`} className={tab === k ? "on" : ""}>{l}</Link>)}
    </nav>
  );
  const evOptions = <><option value="">No event</option>{(evs || []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</>;

  if (tab === "books") {
    const years = [...new Set(T.map((t) => t.on_date.slice(0, 4)))].sort().reverse();
    const yr = sp.y && years.includes(sp.y) ? sp.y : years[0] || String(new Date().getFullYear());
    const Y = T.filter((t) => t.on_date.startsWith(yr));
    const sum = (r: Tx[]) => r.reduce((a, t) => a + Number(t.amount), 0);
    const inn = sum(Y.filter((t) => t.direction === "in")), out = sum(Y.filter((t) => t.direction === "out"));
    const months = Array.from({ length: 12 }, (_, i) => { const m = String(i + 1).padStart(2, "0"); const r = Y.filter((t) => t.on_date.slice(5, 7) === m); return { m: new Date(2000, i, 1).toLocaleDateString("en-US", { month: "short" }), i: sum(r.filter((t) => t.direction === "in")), o: sum(r.filter((t) => t.direction === "out")) }; }).filter((m, i, a) => m.i || m.o || a.slice(0, i).some((x) => x.i || x.o));
    const mx = Math.max(1, ...months.flatMap((m) => [m.i, m.o]));
    const cats = [...new Set(Y.filter((t) => t.direction === "out").map((t) => t.category))].map((c) => ({ c, a: sum(Y.filter((t) => t.direction === "out" && t.category === c)) })).sort((a, b) => b.a - a.a);
    const byEv = [...new Set(Y.filter((t) => t.event_id).map((t) => t.event_id!))].map((e) => { const r = Y.filter((t) => t.event_id === e); return { e: E.get(e) || "Event", i: sum(r.filter((t) => t.direction === "in")), o: sum(r.filter((t) => t.direction === "out")) }; });
    const f = sp.f === "in" || sp.f === "out" ? sp.f : "all";
    const list = Y.filter((t) => f === "all" || t.direction === f);
    return (
      <>
        <div className="head"><h1>Finances</h1>
          <ModalForm label="Add Entry" title="Add Entry" action={A.addEntry}>
            <div className="g2f">
              <label>Type<select name="direction" defaultValue="out"><option value="in">Money in</option><option value="out">Money out</option></select></label>
              <label>Date<input name="on_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></label>
              <label>Amount<input name="amount" inputMode="decimal" placeholder="$" required /></label>
              <label>Category<select name="category">{[...CATS_OUT, ...CATS_IN.filter((c) => !CATS_OUT.includes(c))].map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <label>What it was<input name="description" required /></label>
            <label>Event<select name="event_id">{evOptions}</select></label>
          </ModalForm>
        </div>
        {tabs}
        {years.length > 1 && <div className="chips" style={{ marginBottom: 14 }}>{years.map((y) => <Link key={y} href={`/finances?tab=books&y=${y}`} className={"chip" + (y === yr ? " on" : "")} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>{y}</Link>)}</div>}
        <div className="grid g3" style={{ marginBottom: 18 }}>
          <div className="card stat"><p className="eb">Coming In</p><b>{money(inn)}</b></div>
          <div className="card stat"><p className="eb">Going Out</p><b>{money(out)}</b></div>
          <div className="card stat"><p className="eb">Net</p><b style={{ color: inn - out < 0 ? "var(--orange)" : "var(--olt)" }}>{money(inn - out)}</b></div>
        </div>
        <div className="grid" style={{ gap: 18 }}>
          <div className="card">
            <p className="eb">By Month</p>
            <div style={{ display: "flex", gap: 16, fontSize: 13, marginBottom: 12 }}><span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--olt)", marginRight: 6 }} />In</span><span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--tan)", marginRight: 6 }} />Out</span></div>
            {months.length ? <div className="mbars">{months.map((m) => (
              <div key={m.m} title={`${m.m}: in ${money(m.i)}, out ${money(m.o)}`}>
                <div className="mb"><i style={{ height: `${(m.i / mx) * 100}%`, background: "var(--olt)" }} /><i style={{ height: `${(m.o / mx) * 100}%`, background: "var(--tan)" }} /></div>
                <small>{m.m}</small>
              </div>
            ))}</div> : <div className="empty">No entries yet.</div>}
          </div>
          <div className="split">
            <div className="card"><p className="eb">Where It Goes</p>
              {cats.length ? cats.map((c) => (
                <div key={c.c} style={{ margin: "10px 0" }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 6 }}><span>{c.c}</span><span>{money(c.a)}</span></div><div className="bar"><i style={{ width: `${(c.a / (cats[0].a || 1)) * 100}%`, background: "var(--tan)" }} /></div></div>
              )) : <div className="empty">Nothing spent yet.</div>}
            </div>
            <div className="card"><p className="eb">By Event</p>
              {byEv.length ? byEv.map((e) => <div className="rowx" key={e.e}><span className="grow">{e.e}</span><span className="mut">in {money(e.i)} · out {money(e.o)}</span></div>) : <div className="empty">Tag entries with an event to see them here.</div>}
            </div>
          </div>
          <div className="card">
            <div className="chips" style={{ marginBottom: 6 }}>{[["all", "All"], ["in", "In"], ["out", "Out"]].map(([k, l]) => <Link key={k} href={`/finances?tab=books&y=${yr}&f=${k}`} className={"chip" + (f === k ? " on" : "")} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>{l}</Link>)}</div>
            {list.length ? list.map((t) => (
              <div className="rowx" key={t.id}>
                <span className="grow"><span style={{ fontWeight: 500 }}>{t.description}</span><br /><span className="mut">{fmtD(t.on_date)} · {t.category}{t.event_id ? ` · ${E.get(t.event_id)}` : ""}</span></span>
                <span style={{ color: t.direction === "in" ? "var(--olt)" : "var(--fg)", fontVariantNumeric: "tabular-nums" }}>{t.direction === "in" ? "+" : "−"}{money(Number(t.amount))}</span>
                <form action={A.deleteEntry.bind(null, t.id)}><button className="lnk" style={{ fontSize: 13 }} aria-label="Delete entry">×</button></form>
              </div>
            )) : <div className="empty">No entries yet.</div>}
          </div>
        </div>
      </>
    );
  }

  if (tab === "giving") {
    const kv = new Map((settings || []).map((x) => [x.key, x.value]));
    const goal = Number(kv.get("giving_goal") || 25000), campaign = kv.get("giving_campaign") || "Giving Goal";
    const yr = String(new Date().getFullYear());
    const got = T.filter((t) => t.direction === "in" && ["Donations", "Sponsorships"].includes(t.category) && t.on_date.startsWith(yr)).reduce((a, t) => a + Number(t.amount), 0);
    const pledged = S.filter((s) => s.status === "Pledged").reduce((a, s) => a + Number(s.pledged || 0), 0);
    const recv = (id: string) => T.filter((t) => t.supporter_id === id).reduce((a, t) => a + Number(t.amount), 0);
    const f = ["Asked", "Follow up", "Pledged", "Received"].includes(sp.f || "") ? sp.f! : "All";
    const list = S.filter((s) => f === "All" || s.status === f);
    return (
      <>
        <div className="head"><h1>Finances</h1>
          <div className="chips">
            <ModalForm label="Add Supporter" title="Add Supporter" action={A.addSupporter} btn="btn b-sa">
              <label>Name<input name="name" required /></label>
              <div className="g2f">
                <label>Type<select name="kind"><option>Individual</option><option>Church</option><option>Business sponsor</option><option>Foundation</option></select></label>
                <label>Asked by<select name="asked_via"><option>Letter</option><option>Meeting</option><option>Text</option><option>Email</option><option>Application</option></select></label>
                <label>Status<select name="status"><option>Asked</option><option>Follow up</option><option>Pledged</option><option>Received</option></select></label>
                <label>Pledged<input name="pledged" inputMode="decimal" placeholder="$" /></label>
              </div>
              <label>Email (for their statement)<input name="email" type="email" /></label>
            </ModalForm>
            <ModalForm label="Log a Gift" title="Log a Gift" action={A.logGift}>
              <label>From<select name="supporter_id"><option value="">Online or anonymous</option>{S.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <div className="g2f">
                <label>Amount<input name="amount" inputMode="decimal" placeholder="$" required /></label>
                <label>Date<input name="on_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></label>
                <label>Kind<select name="category"><option>Donations</option><option>Sponsorships</option></select></label>
              </div>
            </ModalForm>
          </div>
        </div>
        {tabs}
        <div className="card dkc" style={{ marginBottom: 18 }}>
          <h2>{campaign}</h2>
          <p style={{ margin: "14px 0 12px" }}><b style={{ font: "500 34px/1 Oswald,sans-serif" }}>{money(got)}</b> <span style={{ opacity: 0.7 }}>of {money(goal)} in {yr} · {money(pledged)} pledged</span></p>
          <div style={{ height: 10, borderRadius: 9, background: "rgba(244,232,225,.15)", overflow: "hidden", display: "flex" }}>
            <i style={{ width: `${Math.min(100, (got / goal) * 100)}%`, background: "var(--orange)" }} />
            <i style={{ width: `${Math.min(100 - Math.min(100, (got / goal) * 100), (pledged / goal) * 100)}%`, background: "var(--tan)" }} />
          </div>
          <details style={{ marginTop: 14 }}><summary style={{ cursor: "pointer", opacity: 0.75, fontSize: 14 }}>Edit goal</summary>
            <form action={A.saveGoal} className="addf"><input name="campaign" defaultValue={campaign} aria-label="Campaign name" /><input name="goal" defaultValue={goal} inputMode="numeric" aria-label="Goal" /><button className="btn b-sa">Save</button></form>
          </details>
        </div>
        <div className="card">
          <div className="chips" style={{ marginBottom: 10 }}>{["All", "Asked", "Follow up", "Pledged", "Received"].map((c) => <Link key={c} href={`/finances?tab=giving&f=${encodeURIComponent(c)}`} className={"chip" + (c === f ? " on" : "")} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>{c}</Link>)}</div>
          {list.length ? list.map((s) => (
            <details className="sup" key={s.id}>
              <summary className="rowx">
                <span className="grow"><span style={{ fontWeight: 500 }}>{s.name}</span><br /><span className="mut">{s.kind}{s.asked_via ? ` · asked by ${s.asked_via.toLowerCase()}` : ""}</span></span>
                <span style={{ textAlign: "right" }}><span className={"pill " + (s.status === "Received" ? "p-ol" : s.status === "Follow up" ? "p-new" : "")}>{s.status}</span><br /><span className="mut">{recv(s.id) ? money(recv(s.id)) : s.pledged ? `${money(Number(s.pledged))} pledged` : ""}</span></span>
              </summary>
              <form action={A.updateSupporter.bind(null, s.id)} className="addf" style={{ paddingBottom: 14 }}>
                <select name="status" defaultValue={s.status} aria-label="Status"><option>Asked</option><option>Follow up</option><option>Pledged</option><option>Received</option></select>
                <input name="pledged" defaultValue={s.pledged ?? ""} placeholder="Pledged $" aria-label="Pledged" />
                <input name="email" defaultValue={s.email ?? ""} placeholder="Email" aria-label="Email" />
                <input name="notes" defaultValue={s.notes ?? ""} placeholder="Notes" aria-label="Notes" />
                <button className="btn b-sa">Save</button>
                <Link className="btn b-ln" href={`/finances/statement/${s.id}?y=${yr}`}>{yr} Statement</Link>
              </form>
            </details>
          )) : <div className="empty">No supporters yet.</div>}
        </div>
      </>
    );
  }

  const byId = new Map(team.map((p) => [p.id, p]));
  const hasW9 = new Set((w9 || []).map((x) => x.person_id));
  return (
    <>
      <div className="head"><h1>Finances</h1>
        <div className="chips">
          <ModalForm label="Add Contract" title="Add Host Contract" action={A.addContract} btn="btn b-sa">
            <label>Event<select name="event_id">{evOptions}</select></label>
            <label>Host<input name="host" required /></label>
            <div className="g2f"><label>Total<input name="total" inputMode="decimal" placeholder="$" /></label><label>Status<select name="status"><option>Draft</option><option>Sent</option><option>Signed</option></select></label></div>
          </ModalForm>
          <ModalForm label="Add Payout" title="Add Team Payout" action={A.addPayout}>
            <label>Who<select name="user_id" required>{team.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>
            <label>Event<select name="event_id">{evOptions}</select></label>
            <label>Amount<input name="amount" inputMode="decimal" placeholder="$" required /></label>
          </ModalForm>
        </div>
      </div>
      {tabs}
      <div className="card" style={{ marginBottom: 18 }}>
        <p className="eb">Host Contracts</p>
        {(contracts || []).length ? (contracts || []).map((c) => (
          <details className="sup" key={c.id}>
            <summary className="rowx">
              <span className="grow"><span style={{ fontWeight: 500 }}>{c.host}</span><br /><span className="mut">{c.event_id ? E.get(c.event_id) : "No event"}{c.balance_note ? ` · ${c.balance_note}` : ""}</span></span>
              <span className="mut">{c.total ? money(Number(c.total)) : ""}</span>
              <span className={"pill " + (c.status === "Signed" ? "p-ol" : "")}>{c.status}</span>
              <span className={"pill " + (c.deposit === "Paid" ? "p-ol" : "p-ln")}>Deposit {c.deposit === "Paid" ? "paid" : "not yet"}</span>
            </summary>
            <form action={A.updateContract.bind(null, c.id)} className="addf" style={{ paddingBottom: 14 }}>
              <select name="status" defaultValue={c.status} aria-label="Contract"><option>Draft</option><option>Sent</option><option>Signed</option></select>
              <select name="deposit" defaultValue={c.deposit} aria-label="Deposit"><option>Not yet</option><option>Paid</option></select>
              <input name="total" defaultValue={c.total ?? ""} placeholder="Total $" aria-label="Total" />
              <input name="balance_note" defaultValue={c.balance_note ?? ""} placeholder="Balance, e.g. Due Jan 9" aria-label="Balance" />
              <button className="btn b-sa">Save</button>
            </form>
            <form action={A.deleteContract.bind(null, c.id)} style={{ paddingBottom: 12 }}><button className="lnk" style={{ fontSize: 13 }}>Delete</button></form>
          </details>
        )) : <div className="empty">No contracts yet.</div>}
      </div>
      <div className="split">
        <div className="card"><p className="eb">Team Payouts</p>
          {(payouts || []).length ? (payouts || []).map((p) => {
            const who = byId.get(p.user_id);
            return (
              <div className="rowx" key={p.id}>
                {who && <Avatar p={who} size={32} />}
                <span className="grow"><span style={{ fontWeight: 500 }}>{who?.full_name}</span><br /><span className="mut">{p.event_id ? `${E.get(p.event_id)} · ` : ""}{money(Number(p.amount))}</span></span>
                {p.status === "Paid" ? <span className="pill p-ol">Paid</span> : <form action={A.markPaid.bind(null, p.id)}><button className="btn b-sa sbtn">Mark as Paid</button></form>}
                <form action={A.deletePayout.bind(null, p.id)}><button className="lnk" style={{ fontSize: 13 }} aria-label="Delete payout">×</button></form>
              </div>
            );
          }) : <div className="empty">No payouts yet.</div>}
          <p className="mut" style={{ marginTop: 10, fontSize: 13 }}>Mark as Paid records a payment you made. It doesn&apos;t send money.</p>
        </div>
        <div className="card"><p className="eb">W-9 on File</p>
          {team.filter((t) => !t.is_admin).map((t) => <div className="rowx" key={t.id}><span className="grow">{t.full_name}</span>{hasW9.has(t.id) ? <span className="pill p-ol">On file</span> : <Link className="pill" href={`/team/${t.id}`}>Missing</Link>}</div>)}
          {!team.some((t) => !t.is_admin) && <div className="empty">No team members yet.</div>}
        </div>
      </div>
    </>
  );
}
