import Link from "next/link";
import { requireAdmin } from "@/lib/me";
import { siteUrl } from "@/lib/invite";
import { asPerson, PARTS, PERSON_STEPS, QUESTIONS, UNNAMED_MIN, VERSION_LABEL, questionsFor, type Answer, type Answers, type Question, type Version } from "@/lib/brand";
import { CopyButton } from "@/components/copy-button";
import { PersonFigure } from "@/components/person";
import { ModalForm } from "@/components/modal-form";
import { removeResponse } from "./actions";
import "../../heart/heart.css";

type Person = { id: string; version: Version; name: string; submitted_at: string | null };
type Finished = { id: string; version: Version; name: string; answers: Answers };
type Row = { by: string; a: Answer };

const asText = (a: Answer, ranked = false) =>
  typeof a === "string" ? a : Array.isArray(a) ? a.map((x, i) => (ranked ? `${i + 1}. ${x}` : x)).join(ranked ? "\n" : ", ")
    : "carry" in a ? [[a.name, a.who, a.age].filter(Boolean).join(", "), [...a.life, ...a.home].join(", "), a.carry.length ? `Carrying: ${a.carry.join(", ")}` : "", a.need && `Needs most: ${a.need}`].filter(Boolean).join("\n")
    : [["Start", a.start], ["Stop", a.stop], ["Keep", a.keep]].filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`).join("\n");

const Bars = ({ list }: { list: string[] }) => {
  const count = new Map<string, number>();
  list.forEach((x) => count.set(x, (count.get(x) || 0) + 1));
  const top = Math.max(...count.values());
  return [...count].sort((a, b) => b[1] - a[1]).map(([o, c]) => <div className="tly" key={o}><span>{o}</span><div className="bar"><i style={{ width: `${(c / top) * 100}%` }} /></div><span className="num">{c}</span></div>);
};

/** Everyone's person side by side, then how often each choice came up. */
function People({ rows }: { rows: Row[] }) {
  const all = rows.filter((r) => typeof r.a === "object" && "carry" in r.a).map((r) => ({ by: r.by, p: asPerson(r.a) }));
  if (!all.length) return null;
  return (
    <>
      <div className="mini">{all.map(({ by, p }, i) => <figure key={i}><PersonFigure p={p} /><figcaption>{[p.who, p.age].filter(Boolean).join(", ") || "Not picked"}<br /><small>{by}</small></figcaption></figure>)}</div>
      {PERSON_STEPS.map(({ trait, q }) => {
        const list = all.flatMap(({ p }) => p[trait]).filter(Boolean);
        return !!list.length && <div key={q} style={{ paddingBottom: 14 }}><p className="mut">{trait === "who" ? "Who They Are" : q}</p><Bars list={list} /></div>;
      })}
    </>
  );
}

/** Picks: how many people chose each. Ranking: average place, best first. */
function Tally({ q, rows }: { q: Question; rows: Row[] }) {
  if (q.kind === "person") return <People rows={rows} />;
  if (q.kind !== "pick" && q.kind !== "rank") return null;
  const lists = rows.map((r) => r.a).filter(Array.isArray);
  if (!lists.length) return null;
  if (q.kind === "rank") {
    const n = q.options.length;
    // Anything left out counts as last place.
    const avg = q.options.map((o) => ({ o, v: lists.reduce((s, l) => s + (l.includes(o) ? l.indexOf(o) + 1 : n), 0) / lists.length })).sort((a, b) => a.v - b.v);
    return <div style={{ paddingBottom: 14 }}><p className="mut">Average place</p>{avg.map(({ o, v }) => <div className="tly" key={o}><span>{o}</span><div className="bar"><i style={{ width: `${((n + 1 - v) / n) * 100}%` }} /></div><span className="num">{v.toFixed(1)}</span></div>)}</div>;
  }
  return <div style={{ paddingBottom: 14 }}><Bars list={lists.flat()} /></div>;
}

export default async function Brand({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const me = await requireAdmin();
  const want = (await searchParams).v;
  const v = want === "leadership" || want === "team" ? want : null;
  const [{ data: links }, { data: people }, { data: fin }, { data: un }] = await Promise.all([
    me.supabase.from("brand_links").select("version, code").order("version"),
    me.supabase.from("brand_responses").select("id, version, name, submitted_at").order("created_at"),
    me.supabase.rpc("brand_finished"),
    me.supabase.from("brand_unnamed").select("question, answer").order("id"),
  ]);
  const everyone = (people || []) as Person[];
  const finished = (fin || []) as Finished[];
  const showUnnamed = finished.length >= UNNAMED_MIN;
  const shown = finished.filter((f) => !v || f.version === v);
  const rowsFor = (id: number): Row[] => [
    ...shown.filter((f) => f.answers[id]).map((f) => ({ by: `${f.name}, ${VERSION_LABEL[f.version]}`, a: f.answers[id].a })),
    // Unnamed answers carry no version, so they only appear under Everyone.
    ...(showUnnamed && !v ? (un || []).filter((x) => x.question === id).map((x) => ({ by: "Name left off", a: x.answer as Answer })) : []),
  ];
  // Questions we stopped asking only show if someone answered them.
  const asked = v ? questionsFor(v) : QUESTIONS.filter((q) => !q.retired);
  const earlier = QUESTIONS.filter((q) => q.retired && rowsFor(q.id).length);
  const sections = [...PARTS.map((title, i) => ({ title, list: asked.filter((q) => q.part === i) })), { title: "Earlier Questions", list: earlier }];
  const all = [...asked, ...earlier].map((q, i) => `${i + 1}. ${q.kind === "text" && q.lead ? q.lead : q.q}\n${rowsFor(q.id).map((r) => `- ${r.by}: ${asText(r.a, q.kind === "rank")}`).join("\n") || "- No answers yet"}`).join("\n\n");

  return (
    <>
      <Link className="back" href="/library?folder=Brand">← Brand</Link>
      <div className="head"><h1>The Heart of ROAR</h1>{!!finished.length && <CopyButton text={all} label="Copy All Answers" />}</div>
      <div className="grid g2" style={{ marginBottom: 34 }}>
        {(links || []).map((l) => {
          const ver = l.version as Version;
          const url = `${siteUrl()}/heart/${l.code}`;
          const group = everyone.filter((p) => p.version === ver);
          return (
            <div className="card" key={ver}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div><h2>{VERSION_LABEL[ver]}</h2><p className="mut">{questionsFor(ver).length} questions</p></div>
                <div style={{ display: "flex", gap: 8 }}><a className="btn b-ln" href={`${url}?preview=1`} target="_blank" rel="noreferrer">Preview</a><CopyButton text={url} label="Copy Link" /></div>
              </div>
              {!!group.length && <div style={{ marginTop: 16 }}>{group.map((p) => (
                <div className="rowx" key={p.id}>
                  <span className="grow">{p.name}</span>
                  <span className={"pill" + (p.submitted_at ? " p-ol" : "")}>{p.submitted_at ? "Finished" : "Started"}</span>
                  <ModalForm label="Remove" title={`Remove ${p.name}?`} btn="lnk" submit="Remove" action={removeResponse.bind(null, p.id)}><p className="mut">This deletes their named answers for good.</p></ModalForm>
                </div>
              ))}</div>}
            </div>
          );
        })}
      </div>
      {!finished.length ? <div className="empty">Answers show up here once someone finishes.</div> : (
        <>
          <nav className="seg" style={{ marginBottom: 26 }}>
            <Link href="/brand" className={v ? "" : "on"}>Everyone</Link>
            <Link href="/brand?v=leadership" className={v === "leadership" ? "on" : ""}>Leadership</Link>
            <Link href="/brand?v=team" className={v === "team" ? "on" : ""}>Team</Link>
          </nav>
          {sections.map(({ title, list }) => {
            return !!list.length && (
              <section key={title} style={{ marginBottom: 30 }}>
                <h2 style={{ marginBottom: 14 }}>{title}</h2>
                {list.map((q) => {
                  const rows = rowsFor(q.id);
                  return (
                    <details className="ansq" key={q.id}>
                      <summary><span>{q.kind === "text" && q.lead ? q.lead : q.q}</span><small>{rows.length} {rows.length === 1 ? "answer" : "answers"}</small></summary>
                      <Tally q={q} rows={rows} />
                      {rows.map((r, n) => <div className="ans" key={n}><p>{asText(r.a, q.kind === "rank")}</p><p className="by">{r.by}</p></div>)}
                      {q.unnamed && !showUnnamed && <p className="mut" style={{ padding: "0 0 16px" }}>Answers with the name left off appear once {UNNAMED_MIN} people have finished.</p>}
                      {q.unnamed && showUnnamed && v && <p className="mut" style={{ padding: "0 0 16px" }}>Answers with the name left off are under Everyone.</p>}
                    </details>
                  );
                })}
              </section>
            );
          })}
        </>
      )}
    </>
  );
}
