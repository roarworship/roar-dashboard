"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from "react";
import { AP } from "@/lib/airports";
import { calc, money, TIERS, INCL, ASK, type Proposal, type Person, type Tier } from "@/lib/proposal";
import { saveProposal } from "../../actions";

const IMPACT = { cities: "5", room: "1,500+", bap: "55+" };

export function Editor({ id, init, team, sent }: { id: string; init: Proposal; team: Person[]; sent: string | null }) {
  const [p, setP] = useState<Proposal>(init);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(sent ? `Sent ${new Date(sent).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : null);
  const set = (patch: Partial<Proposal>) => { setP((x) => ({ ...x, ...patch })); setDirty(true); };
  const c = calc(p, team);
  const numF = (k: keyof Proposal, label: string) => (
    <label>{label}<input inputMode="numeric" value={String(p[k] ?? "")} onChange={(e) => set({ [k]: +e.target.value.replace(/[^0-9.]/g, "") || 0 } as Partial<Proposal>)} /></label>
  );
  const save = (markSent: boolean) => start(async () => {
    await saveProposal(id, p, markSent);
    setDirty(false);
    setMsg(markSent ? "Marked sent" : "Saved");
  });
  const summary = () => {
    const lines = [`ROAR X ${p.short} PROPOSAL`, `Prepared for ${p.who}`, `${p.dates} · ${p.loc}`, "", `${TIERS[p.tier].n}`, `Ministry: ${money(c.ministry)}`, `Travel, lodging and meals (at cost, estimated): ${money(c.travel)}`];
    if (c.other) lines.push(`Other: ${money(c.other)}`);
    lines.push(`TOTAL: ${money(c.total)}`, "", `Date hold: ${money(p.hold)} (non-refundable, credited toward the total)`);
    navigator.clipboard.writeText(lines.join("\n"));
    setMsg("Summary copied");
  };
  const line = (t: string, d: string, a: number | null, k?: string) => (
    <div className="rl" key={k || t + d}><span><b>{t}</b> <em>{d}</em></span><span>{a === null ? "TBD" : money(a)}</span></div>
  );

  return (
    <>
      <div className="head noprint">
        <h1>Proposal</h1>
        <div className="chips">
          {msg && <span className="mut" style={{ alignSelf: "center" }}>{msg}</span>}
          <button className="btn b-ln" disabled={pending} onClick={() => save(false)}>{dirty ? "Save" : "Saved"}</button>
          <button className="btn b-ol" disabled={pending} onClick={() => save(true)}>Mark Sent</button>
        </div>
      </div>
      <div className="split sp2">
        <div className="acc-list noprint" style={{ marginTop: 0 }}>
          <details className="acc" open><summary>Who It&apos;s For</summary>
            <div className="grid" style={{ gap: 14 }}>
              <div className="g2f">
                <label>Prepared for<input value={p.who} onChange={(e) => set({ who: e.target.value })} /></label>
                <label>Short name<input value={p.short} onChange={(e) => set({ short: e.target.value })} /></label>
              </div>
              <label>Organization<input value={p.org} onChange={(e) => set({ org: e.target.value })} /></label>
              <div className="g2f">
                <label>Dates<input value={p.dates} onChange={(e) => set({ dates: e.target.value })} /></label>
                <label>Location<input value={p.loc} onChange={(e) => set({ loc: e.target.value })} /></label>
                <label>Nearest airport<select value={p.dest} onChange={(e) => set({ dest: e.target.value })}><option value="">Choose</option>{Object.keys(AP).sort().map((k) => <option key={k} value={k}>{k} · {AP[k][2]}</option>)}</select></label>
                <label>Days<input type="number" min={1} value={p.days} onChange={(e) => set({ days: Math.max(1, +e.target.value || 1) })} /></label>
              </div>
              <label className="check"><input type="checkbox" checked={p.intro} onChange={(e) => set({ intro: e.target.checked })} /><span style={{ color: "var(--fg)" }}>Deck pages up front</span></label>
              <label className="check"><input type="checkbox" checked={p.teamPg} onChange={(e) => set({ teamPg: e.target.checked })} /><span style={{ color: "var(--fg)" }}>Team page</span></label>
            </div>
          </details>
          <details className="acc"><summary>Booking · {TIERS[p.tier].n}</summary>
            <div className="grid" style={{ gap: 12 }}>
              {(Object.keys(TIERS) as Tier[]).map((k) => (
                <label key={k} className="check" style={{ border: `1px solid ${p.tier === k ? "var(--olt)" : "var(--line)"}`, borderRadius: 14, padding: "12px 14px" }}>
                  <input type="radio" name="tier" checked={p.tier === k} onChange={() => set({ tier: k })} />
                  <span style={{ color: "var(--fg)" }}>{TIERS[k].n}<br /><span className="mut">{TIERS[k].d}</span></span>
                </label>
              ))}
            </div>
          </details>
          <details className="acc"><summary>Ministry · {money(c.ministry)}</summary>
            <div className="g2f">
              {numF("honor", "Honorarium per person")}
              {numF("md", "Music direction and rehearsal")}
              {p.tier === "full" && numF("coord", "Creative Direction & Production %")}
              <label className="check" style={{ paddingTop: 26 }}><input type="checkbox" checked={p.pace} onChange={(e) => set({ pace: e.target.checked })} /><span style={{ color: "var(--fg)" }}>Pace preaching</span></label>
              {p.pace && <label>Pace preaching fee<input inputMode="numeric" placeholder="Add amount" value={p.paceFee} onChange={(e) => set({ paceFee: e.target.value.replace(/[^0-9.]/g, "") })} /></label>}
            </div>
          </details>
          <details className="acc"><summary>Who&apos;s Traveling · {c.N} · {money(c.air)}</summary>
            {team.map((t) => {
              const on = p.travelers.includes(t.id);
              const ap = p.apOverride[t.id] || t.home_airport || "";
              return (
                <div className="rowx" key={t.id}>
                  <input type="checkbox" checked={on} style={{ width: 20, minHeight: 0 }} aria-label={`${t.full_name} traveling`}
                    onChange={(e) => set({ travelers: e.target.checked ? [...p.travelers, t.id] : p.travelers.filter((x) => x !== t.id) })} />
                  <span className="grow">{t.full_name}</span>
                  <select value={ap} style={{ width: "auto", minHeight: 36 }} aria-label={`${t.full_name} flies from`}
                    onChange={(e) => set({ apOverride: { ...p.apOverride, [t.id]: e.target.value } })}>
                    <option value="">Airport?</option>{Object.keys(AP).sort().map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
              );
            })}
            {c.unknown.length > 0 && <p className="err" style={{ marginTop: 10 }}>Add an airport for {c.unknown.map((t) => t.full_name.split(" ")[0]).join(", ")}.</p>}
            {c.legs.length > 0 && <p className="eb" style={{ marginTop: 16 }}>How They Get There</p>}
            {[...c.legs].sort((a, b) => b.cost - a.cost).map((l) => (
              <div className="rowx" key={l.ap}>
                <span className="grow"><b style={{ fontWeight: 500 }}>{AP[l.ap][2]} · {l.n}</b><br /><span className="mut">{money(l.cost)}</span></span>
                {l.mode === "Local" ? <span className="pill">Local</span> : (["Fly", "Drive"] as const).map((m) => <button key={m} type="button" className={"chip" + (l.mode === m ? " on" : "")} onClick={() => set({ mode: { ...p.mode, [l.ap]: m } })}>{m}</button>)}
              </div>
            ))}
          </details>
          <details className="acc"><summary>Lodging and Meals · {money(c.lodging + c.meals)}</summary>
            <div className="grid" style={{ gap: 12 }}>
              <div className="g2f">{numF("rate", "Room rate")}{numF("diem", "Meals per person per day")}</div>
              <label>Note to the host<textarea value={p.accom} onChange={(e) => set({ accom: e.target.value })} /></label>
            </div>
          </details>
          <details className="acc"><summary>Hold and Contingency</summary>
            <div className="g2f">{numF("hold", "Date hold")}{numF("cont", "Travel contingency %")}</div>
          </details>
          <details className="acc"><summary>Other Costs{c.other ? ` · ${money(c.other)}` : ""}</summary>
            <div className="grid" style={{ gap: 14 }}>
              {p.groups.map((g, gi) => (
                <div className="pgp" key={gi}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <input value={g.name} aria-label="Section name" style={{ fontWeight: 500 }} onChange={(e) => set({ groups: p.groups.map((x, i) => (i === gi ? { ...x, name: e.target.value } : x)) })} />
                    <button type="button" className="chip" onClick={() => set({ groups: p.groups.filter((_, i) => i !== gi) })}>Remove</button>
                  </div>
                  {g.items.map((it, ii) => (
                    <div className="li" key={ii}>
                      {(["t", "d", "a"] as const).map((f) => (
                        <input key={f} value={it[f]} placeholder={f === "t" ? "Item" : f === "d" ? "Detail" : "$"} aria-label={f === "t" ? "Item" : f === "d" ? "Detail" : "Amount"}
                          inputMode={f === "a" ? "numeric" : undefined}
                          onChange={(e) => set({ groups: p.groups.map((x, i) => (i === gi ? { ...x, items: x.items.map((y, j) => (j === ii ? { ...y, [f]: f === "a" ? e.target.value.replace(/[^0-9.]/g, "") : e.target.value } : y)) } : x)) })} />
                      ))}
                      <button type="button" className="x" aria-label="Remove line" onClick={() => set({ groups: p.groups.map((x, i) => (i === gi ? { ...x, items: x.items.filter((_, j) => j !== ii) } : x)) })}>×</button>
                    </div>
                  ))}
                  <button type="button" className="chip" onClick={() => set({ groups: p.groups.map((x, i) => (i === gi ? { ...x, items: [...x.items, { t: "", d: "", a: "" }] } : x)) })}>+ Line</button>
                </div>
              ))}
              <button type="button" className="btn b-sa" onClick={() => set({ groups: [...p.groups, { name: "Production", items: [{ t: "", d: "", a: "" }] }] })}>Add Section</button>
            </div>
          </details>
        </div>

        <div className="grid pvcol">
          <div className="card pvcard" style={{ padding: 16 }}>
            <div className="tot3 noprint"><span><b>{money(c.total)}</b>Total</span><span><b>{money(c.ministry)}</b>Ministry</span><span><b>{money(c.travel)}</b>Travel</span></div>
            <div className="pv">
              {p.intro && (
                <>
                  <div className="pg dk"><img className="lg" src="/img/logo-light.png" alt="ROAR" /><small>Partnership Proposal</small><h3>Prepared for {p.who}</h3><p>{p.org}</p></div>
                  <div className="pg tb"><small>Who we are</small><h3>A Sound Like a Roar</h3><p>ROAR is a traveling worship and evangelistic collective founded in 2022 by two friends who knew God was calling them to something they couldn&apos;t do alone.</p><p>We come into a city, gather young people into one room, and make space for them to meet God for themselves. Then we hand them back to the church that&apos;s going to keep them.</p></div>
                  <div className="pg dk"><small>Since 2022</small><div className="sts"><span><b>{IMPACT.cities}</b>Cities</span><span><b>{IMPACT.room}</b>In the room</span><span><b>{IMPACT.bap}</b>Baptisms</span></div></div>
                  {p.teamPg && (
                    <div className="pg tb"><small>The team</small><h3>Who&apos;s Coming</h3>
                      <div className="tp">{c.tv.filter((t) => t.headshot).slice(0, 5).map((t) => <span key={t.id}><img src={t.headshot!} alt="" /><b>{t.full_name}</b></span>)}</div>
                      <p>{c.N} traveling.</p></div>
                  )}
                  <div className="pg tb"><small>What we&apos;d bring</small><h3>{TIERS[p.tier].n}</h3><p>{p.tier === "art" ? "A ROAR worship leader and music director, working with your local musicians and praise team." : p.tier === "pop" ? "The full ROAR experience inside your event: the team, the worship set, the reflective thought and a clear moment of commitment." : "The team, the production, the branding and the registration: a full worship and evangelistic night, put behind work you are already doing."}{p.pace ? " Pace Fordham preaching." : ""}</p></div>
                </>
              )}
              <div className="req">
                <h3>ROAR X {p.short} PROPOSAL</h3><p className="pf">Prepared for {p.who}</p>
                <div className="rm"><span><b>Event Dates</b> {p.dates}</span><span><b>Event Location</b> {p.loc}</span></div>
                <h4>What&apos;s Included</h4><ul className="inc">{INCL[p.tier].map((t) => <li key={t}>{t}</li>)}</ul>
                <h4>What We Ask of You</h4><ul className="inc">{ASK[p.tier].map((t) => <li key={t}>{t}</li>)}</ul>
                <h4>Ministry</h4>
                {line("Ministry honorarium", `${c.N} team members at ${money(p.honor)} each`, c.honor)}
                {c.md > 0 && line("Music direction and rehearsal", "", c.md)}
                {c.coord > 0 && line("Creative Direction & Production", "Theme, set list, order of service, run of show and day-of direction", c.coord)}
                {p.pace && line("Pace Fordham preaching", "Add-on", p.paceFee ? c.pace : null)}
                <h4>Travel, Lodging and Meals</h4><p className="sm">At cost. Estimates, including airfare, are confirmed with vendors once dates are locked.</p>
                {c.trans.length > 0 && (<><p className="gh">TRANSPORTATION — {c.N} TRAVELING</p>{c.trans.map((i, k) => line(i.t, i.d, i.a, "t" + k))}</>)}
                <p className="gh">LODGING AND MEALS</p>
                {line("Hotel rooms", `${c.rooms} rooms × ${c.nights} nights at approx. ${money(p.rate)}`, c.lodging)}
                {p.accom && <p className="sm">{p.accom}</p>}
                {line("Meals", `${c.N} people × ${p.days} days at ${money(p.diem)}`, c.meals)}
                {line("Travel contingency", `${p.cont}% of travel. Unused funds are refunded or credited, with an itemized summary after the event`, c.cont)}
                {p.groups.filter((g) => g.items.length).map((g, gi) => (
                  <div key={gi}><p className="gh">{g.name.toUpperCase()}</p>{g.items.map((i, k) => line(i.t, i.d, +i.a || 0, `g${gi}${k}`))}</div>
                ))}
                <div className="rt"><span>TOTAL</span><b>{money(c.total)}</b></div>
                <h4>Payment</h4>
                {line("Date hold", "Non-refundable, credited toward the total", p.hold)}
                {line("Remaining ministry", "Due 30 days before the event", Math.max(0, c.ministry + c.other - p.hold))}
                {line("Travel funds", "Due before flights are booked", c.travel)}
                <div className="rf"><b>ROAR</b><span>roarworship.com · connect@roarworship.com</span></div>
              </div>
            </div>
            <div className="noprint" style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
              <button className="btn b-ln" onClick={summary}>Copy Summary</button>
              <button className="btn b-ol" onClick={() => window.print()}>Export PDF</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
