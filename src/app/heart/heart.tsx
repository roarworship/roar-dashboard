"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { asPerson, isAnswered, MAX_TEXT, NOBODY, PARTS, PERSON_STEPS, personStepDone, questionsFor, togglePerson, type Person, type Answer, type Answers, type Entry, type Question, type Version } from "@/lib/brand";
import { PersonFigure } from "@/components/person";
import { begin, save, submit } from "./actions";
import "./heart.css";

type Props = { version: Version; code?: string; token?: string; name?: string; initial?: Answers; sent?: boolean; preview?: boolean };
type SaveState = "idle" | "saving" | "saved" | "failed";

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: the server copy still works */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* same */ } },
};

function Frame({ img, pos, size, eyebrow, title, progress, person, children }: { img: string; pos: string; size?: string; eyebrow: string; title: string; progress?: [number, number]; person?: Person; children: React.ReactNode }) {
  return (
    <div className={"hq" + (person ? " stage" : "")}>
      <aside style={{ backgroundImage: `linear-gradient(180deg,rgba(31,8,0,.72),rgba(31,8,0,.3) 38%,rgba(31,8,0,.92)),url(${img})`, backgroundPosition: `center,${pos}`, backgroundSize: `cover,${size || "cover"}` }}>
        {person && (
          <div className="fig">
            <PersonFigure p={person} />
            {person.carry.map((c, i) => <span key={c} className={"cw c" + i}>{c}</span>)}
          </div>
        )}
        <img src="/img/logo-light.png" alt="ROAR" />
        <div>
          <p className="eb">{eyebrow}</p>
          <p className="ti">{title}</p>
          {progress && <div className="pr" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={progress[1]} aria-valuenow={progress[0]}><i style={{ width: `${(progress[0] / progress[1]) * 100}%` }} /></div>}
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}

/** Full-screen photo with the light following the pointer. Used first and last. */
function Opener({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    ref.current?.style.setProperty("--x", `${(e.clientX / innerWidth) * 100}%`);
    ref.current?.style.setProperty("--y", `${(e.clientY / innerHeight) * 100}%`);
  };
  return (
    <div className="cv" ref={ref} onPointerMove={move}>
      <picture><source media="(max-width:820px)" srcSet="/img/room-crowd.jpg" /><img className="bg" src="/img/heart-cover.jpg" alt="" /></picture>
      <img className="lg" src="/img/logo-light.png" alt="ROAR" />
      <main>
        <p className="eb">{eyebrow}</p>
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}

export function Heart(p: Props) {
  const [playing, setPlaying] = useState(false);
  const [sent, setSent] = useState(!!p.sent);
  if (sent) return <Opener eyebrow="The Heart of ROAR" title={p.name ? `Thank You, ${p.name.split(" ")[0]}` : "Thank You"}><p className="say">Your answers are in. We&apos;ll talk through them together soon.</p></Opener>;
  if (p.token || playing) return <Quiz {...p} onSent={() => setSent(true)} />;
  return <Cover {...p} onPreview={() => setPlaying(true)} />;
}

function Cover({ code, preview, onPreview }: Props & { onPreview: () => void }) {
  const router = useRouter();
  const [mine, setMine] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  // On a slow connection the page shows before it can respond, so hold the button until it can.
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const key = `roar-heart-${code}`;
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!preview) setMine(store.get(key)); }, [key, preview]);
  const start = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview) return onPreview();
    setBusy(true); setErr("");
    try {
      const r = await begin(code!, String(new FormData(e.currentTarget).get("name") || ""));
      if (r.token) { store.set(key, r.token); router.push(`/heart/r/${r.token}`); return; }
      setErr(r.error || "Something went wrong. Please try again.");
    } catch { setErr("You seem to be offline. Please try again."); }
    setBusy(false);
  };
  return (
    <Opener eyebrow="For the ROAR Team" title="The Heart of ROAR">
      <p className="say">We&apos;re getting clear on why ROAR exists and who we&apos;re called to reach. Please fill out this questionnaire to help us set the vision for what&apos;s next.</p>
      {mine ? (
        <div className="go">
          <button className="btn b-cr" onClick={() => router.push(`/heart/r/${mine}`)}>Pick Up Where You Left Off</button>
          <button className="lnk" onClick={() => setMine(null)}>I&apos;m someone else</button>
        </div>
      ) : (
        <form className="go" onSubmit={start}>
          {!preview && <label>First and Last Name<input name="name" autoComplete="name" maxLength={80} required /></label>}
          <button className="btn b-cr" disabled={busy || !ready}>{busy ? "Opening…" : "Begin"}</button>
        </form>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </Opener>
  );
}

function Quiz({ version, token, initial, onSent }: Props & { onSent: () => void }) {
  const qs = questionsFor(version);
  const [answers, setAnswers] = useState<Answers>(initial || {});
  const [at, setAt] = useState(0); // qs.length = the review screen
  const [sub, setSub] = useState(0); // step inside the person builder
  const [state, setState] = useState<SaveState>("idle");
  const [pause, setPause] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const local = `roar-heart-draft-${token}`;
  const latest = useRef(answers);
  const dirty = useRef(false);
  const running = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const head = useRef<HTMLHeadingElement>(null);

  // One save at a time, so an older copy can never land on top of a newer one.
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!token) return;
    if (running.current) return running.current;
    const work = async () => {
      while (dirty.current) {
        dirty.current = false;
        setState("saving");
        if (!(await save(token, latest.current).catch(() => false))) { dirty.current = true; setState("failed"); return; }
      }
      store.del(local);
      setState((s) => (s === "idle" ? s : "saved"));
    };
    running.current = work().finally(() => { running.current = null; });
    return running.current;
  }, [token, local]);

  // Keep trying while the last save hasn't gone through.
  useEffect(() => {
    if (state !== "failed") return;
    const t = setInterval(() => void flush(), 8000);
    return () => clearInterval(t);
  }, [state, flush]);

  useEffect(() => {
    // Anything typed while offline is still on this device. Then open at the first unanswered question.
    let from = initial || {};
    const kept = token && store.get(local);
    if (kept) { try { from = JSON.parse(kept); latest.current = from; dirty.current = true; } catch { /* ignore a broken copy */ } }
    const next = qs.findIndex((q) => !isAnswered(from[q.id]));
    const any = qs.some((q) => isAnswered(from[q.id]));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnswers(from); if (any) setAt(next < 0 ? qs.length : next);
    if (kept) void flush();
    const hide = () => { if (document.visibilityState === "hidden") void flush(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (id: number, e: Entry) => {
    const n = { ...latest.current, [id]: e };
    latest.current = n; dirty.current = true;
    setAnswers(n);
    if (!token) return;
    store.set(local, JSON.stringify(n));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 900);
  };
  const go = (n: number, step = 0) => {
    void flush(); setAt(n); setSub(step); setErr("");
    requestAnimationFrame(() => { scrollTo(0, 0); head.current?.focus({ preventScroll: true }); });
  };
  const send = async () => {
    if (!token) return onSent();
    setSending(true); setErr("");
    await flush();
    const ok = await submit(token, latest.current).catch(() => false);
    if (ok) { clearTimeout(timer.current); dirty.current = false; store.del(local); return onSent(); }
    setErr("That didn't go through. Your answers are still here, so please try again."); setSending(false);
  };

  const q = qs[at];
  const building = q?.kind === "person";
  const person = asPerson(q && answers[q.id]?.a);
  const step = PERSON_STEPS[sub];
  const back = () => {
    if (building && sub > 0) return go(at, sub - 1);
    go(at - 1, qs[at - 1]?.kind === "person" ? PERSON_STEPS.length - 1 : 0);
  };
  const next = () => (building && sub < PERSON_STEPS.length - 1 ? go(at, sub + 1) : go(at + 1));
  const done = building ? personStepDone(person, sub) : isAnswered(answers[q?.id]);
  const missing = qs.map((x, i) => ({ x, i })).filter(({ x }) => !isAnswered(answers[x.id]));
  // The builder stands its person in front of the stage lights.
  const part = building ? { ...PARTS[PARTS.length - 1], title: PARTS[q.part].title } : PARTS[q ? q.part : PARTS.length - 1];
  return (
    <Frame img={part.img} pos={part.pos} size={part.size} eyebrow={q ? `Question ${at + 1} of ${qs.length}` : "Last Step"} title={q ? (building && person.name.trim()) || part.title : "Send It In"} person={building ? person : undefined} progress={[at, qs.length]}>
      <div className="tb">
        {token ? <span className={state === "failed" ? "bad" : ""} role="status">{state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "failed" ? "Not saved yet. Trying again." : ""}</span> : <span>Preview. Nothing is saved.</span>}
        {token && <button className="lnk" onClick={() => { void flush(); setPause(true); }}>Finish Later</button>}
      </div>
      {q ? (
        <div className="hc qn" key={building ? `p${sub}` : q.id}>
          {building && <div className="st" role="group" aria-label="Build this person">{PERSON_STEPS.map((x, i) => <button key={x.tab} className={(i === sub ? "on" : "") + (personStepDone(person, i) ? " ok" : "")} aria-current={i === sub ? "step" : undefined} onClick={() => go(at, i)}>{x.tab}</button>)}</div>}
          <h1 ref={head} tabIndex={-1} id="q">{building ? step.q : q.q}</h1>
          {(building ? step.hint : q.hint) && <p>{building ? step.hint : q.hint}</p>}
          {building ? <Build sub={sub} p={person} set={(a) => set(q.id, { a })} /> : <Field q={q} e={answers[q.id]} set={(a) => set(q.id, { ...answers[q.id], a })} />}
          {q.unnamed && (
            <label className="un"><input type="checkbox" checked={!!answers[q.id]?.unnamed} onChange={(ev) => set(q.id, { a: answers[q.id]?.a ?? (q.kind === "ssk" ? { start: "", stop: "", keep: "" } : ""), unnamed: ev.target.checked })} /><span>Leave my name off this answer</span></label>
          )}
        </div>
      ) : (
        <div className="hc">
          <h1 ref={head} tabIndex={-1}>{missing.length ? "Almost There" : "You Answered Everything"}</h1>
          <p>{missing.length ? `You skipped ${missing.length}. Tap one to answer it, or send what you have.` : "Go back to change anything, or send it in. You can't edit after you send."}</p>
          {!!missing.length && <div className="ms">{missing.map(({ x, i }) => <button key={x.id} onClick={() => go(i)}><span>{x.kind === "text" && x.lead ? x.lead : x.q}</span><i aria-hidden>→</i></button>)}</div>}
          {!!missing.length && <p className="sm">You can&apos;t edit after you send.</p>}
          {err && <p className="err" role="alert">{err}</p>}
        </div>
      )}
      <div className="nv">
        <button className="btn b-ln" onClick={back} disabled={(at === 0 && !(building && sub > 0)) || sending}>Back</button>
        {q ? <button className={"btn " + (done ? "b-ol" : "b-sa")} onClick={next}>{done ? "Next" : "Skip for Now"}</button>
          : <button className="btn b-ol" onClick={send} disabled={sending || missing.length === qs.length}>{sending ? "Sending…" : "Send My Answers"}</button>}
      </div>
      {pause && <Pause failed={state === "failed"} close={() => setPause(false)} />}
    </Frame>
  );
}

function Pause({ close, failed }: { close: () => void; failed: boolean }) {
  const [ok, setOk] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="pz" onClose={close} aria-labelledby="pz">
      <h2 id="pz">{failed ? "Stay on This Page" : "Your Answers Are Saved"}</h2>
      <p>{failed ? "Your last answer hasn't saved yet. Check your connection first." : "Come back with your own link. Keep it to yourself, since it opens your answers."}</p>
      <input readOnly aria-label="Your private link" value={location.href} onFocus={(e) => e.target.select()} />
      <div className="row2">
        <button className="btn b-ol" onClick={() => navigator.clipboard.writeText(location.href).then(() => setOk(true), () => {})}>{ok ? "Copied" : "Copy My Link"}</button>
        <button className="btn b-ln" onClick={() => ref.current?.close()}>Keep Going</button>
      </div>
    </dialog>
  );
}

function Grow({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string; }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current; if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; } }, [value]);
  return <textarea ref={ref} rows={1} placeholder={label ? undefined : "Your answer"} maxLength={MAX_TEXT} value={value} onChange={(e) => onChange(e.target.value)} {...(label ? {} : { "aria-labelledby": "q" })} />;
}

function OwnWord({ add }: { add: (w: string) => void }) {
  const [own, setOwn] = useState("");
  return (
    <form className="ow" onSubmit={(ev) => { ev.preventDefault(); const w = own.trim(); if (w) add(w); setOwn(""); }}>
      <label className="ul">Or Add Your Own<input value={own} maxLength={30} onChange={(ev) => setOwn(ev.target.value)} /></label>
      <button className="btn b-sa" disabled={!own.trim()}>Add</button>
    </form>
  );
}

function Build({ sub, p, set }: { sub: number; p: Person; set: (p: Person) => void }) {
  const { trait, max = 1, own, options = [] } = PERSON_STEPS[sub];
  const cur = { ...NOBODY, ...p };
  if (!trait) return (
    <>
      <label className="ul">Their First Name<input value={cur.name} maxLength={40} autoComplete="off" onChange={(e) => set({ ...cur, name: e.target.value })} /></label>
      <label className="ul">What Do They Need Most When They Walk In?<Grow label="need" value={cur.need} onChange={(need) => set({ ...cur, need })} /></label>
    </>
  );
  const on = ([] as string[]).concat(cur[trait] || []);
  const full = max > 1 && trait !== "home" && on.length >= max;
  const tap = (o: string) => set(togglePerson(cur, trait, o, max));
  return (
    <>
      <div className={"pk " + (trait === "who" ? "two" : "wd")} role="group" aria-labelledby="q">
        {[...options, ...on.filter((x) => !options.includes(x))].map((o) => <button key={o} className={on.includes(o) ? "on" : ""} aria-pressed={on.includes(o)} disabled={full && !on.includes(o)} onClick={() => tap(o)}>{o}</button>)}
      </div>
      {own && !full && <OwnWord add={(w) => { if (!on.includes(w)) tap(w); }} />}
    </>
  );
}

function Field({ q, e, set }: { q: Question; e?: Entry; set: (a: Answer) => void }) {
  if (q.kind === "person") return null;
  if (q.kind === "text") return (
    <div className="ul">
      {q.lead && <span className="ld">{q.lead}</span>}
      <Grow value={typeof e?.a === "string" ? e.a : ""} onChange={set} />
      <small>Type, or tap the mic on your keyboard and talk.</small>
    </div>
  );
  if (q.kind === "ssk") {
    const a = e?.a && typeof e.a === "object" && "start" in e.a ? e.a : { start: "", stop: "", keep: "" };
    return <>{(["start", "stop", "keep"] as const).map((k) => <label className="ul" key={k}>{k[0].toUpperCase() + k.slice(1)}<Grow label={k} value={a[k]} onChange={(v) => set({ ...a, [k]: v })} /></label>)}</>;
  }
  const on = Array.isArray(e?.a) ? e.a : [];
  if (q.kind === "rank") return (
    <div className="rk" role="group" aria-labelledby="q">
      {q.options.map((o) => {
        const n = on.indexOf(o);
        return <button key={o} className={n >= 0 ? "on" : ""} aria-pressed={n >= 0} onClick={() => set(n >= 0 ? on.filter((x) => x !== o) : [...on, o])}><b>{n >= 0 ? n + 1 : ""}</b>{o}</button>;
      })}
    </div>
  );
  const full = on.length >= q.max;
  const tap = (o: string) => set(on.includes(o) ? on.filter((x) => x !== o) : q.max === 1 ? [o] : full ? on : [...on, o]);
  const mine = on.filter((x) => !q.options.includes(x));
  return (
    <>
      <div className={"pk" + (q.own ? " wd" : "")} role="group" aria-labelledby="q">
        {[...q.options, ...mine].map((o) => <button key={o} className={on.includes(o) ? "on" : ""} aria-pressed={on.includes(o)} disabled={q.max > 1 && full && !on.includes(o)} onClick={() => tap(o)}>{o}</button>)}
      </div>
      {q.own && !full && <OwnWord add={(w) => { if (!on.includes(w)) set([...on, w]); }} />}
      {q.max > 1 && <p className="sm" aria-live="polite">{on.length} of {q.max} picked</p>}
    </>
  );
}
