"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isAnswered, MAX_TEXT, PARTS, questionsFor, type Answer, type Answers, type Entry, type Question, type Version } from "@/lib/brand";
import { begin, save, submit } from "./actions";
import "./heart.css";

type Props = { version: Version; code?: string; token?: string; name?: string; initial?: Answers; sent?: boolean; preview?: boolean };
type SaveState = "idle" | "saving" | "saved" | "failed";

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: the server copy still works */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* same */ } },
};

function Frame({ img, pos, size, eyebrow, title, progress, tall, children }: { img: string; pos: string; size?: string; eyebrow: string; title: string; progress?: [number, number]; tall?: boolean; children: React.ReactNode }) {
  return (
    <div className={"hq" + (tall ? " tall" : "")}>
      <aside style={{ backgroundImage: `linear-gradient(180deg,rgba(31,8,0,.72),rgba(31,8,0,.3) 38%,rgba(31,8,0,.92)),url(${img})`, backgroundPosition: `center,${pos}`, backgroundSize: `cover,${size || "cover"}` }}>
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

export function Heart(p: Props) {
  const [playing, setPlaying] = useState(false);
  const [sent, setSent] = useState(!!p.sent);
  if (sent) return (
    <Frame tall img="/img/ev-group.jpg" pos="42% 40%" eyebrow="The Heart of ROAR" title="Thank You">
      <div className="hc"><h1>{p.name ? `Thank you, ${p.name.split(" ")[0]}` : "Thank you"}</h1><p>Your answers are in. We&apos;ll talk through them together soon.</p></div>
    </Frame>
  );
  if (p.token || playing) return <Quiz {...p} onSent={() => setSent(true)} />;
  return <Cover {...p} onPreview={() => setPlaying(true)} />;
}

function Cover({ version, code, preview, onPreview }: Props & { onPreview: () => void }) {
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
    <Frame tall img="/img/room-crowd.jpg" pos="50% 60%" eyebrow="For the ROAR Team" title="The Heart of ROAR">
      <div className="hc">
        <h1>We need your honest voice</h1>
        <p>We&apos;re getting clear on why ROAR exists and who we&apos;re called to reach.{version === "team" && " Your answers will help shape this, and leadership will make the final call."}</p>
        <ul>
          <li>{questionsFor(version).length} questions, one at a time</li>
          <li>Saves as you go, so you can stop and come back</li>
          <li>Please answer on your own before talking about it</li>
        </ul>
        {mine ? (
          <div className="go">
            <button className="btn b-ol" onClick={() => router.push(`/heart/r/${mine}`)}>Pick Up Where You Left Off</button>
            <button className="lnk" onClick={() => setMine(null)}>I&apos;m someone else</button>
          </div>
        ) : (
          <form className="go" onSubmit={start}>
            {!preview && <label className="ul">First and Last Name<input name="name" autoComplete="name" maxLength={80} required /></label>}
            {err && <p className="err" role="alert">{err}</p>}
            <button className="btn b-ol" disabled={busy || !ready}>{busy ? "Opening…" : "Begin"}</button>
          </form>
        )}
      </div>
    </Frame>
  );
}

function Quiz({ version, token, initial, onSent }: Props & { onSent: () => void }) {
  const qs = questionsFor(version);
  const [answers, setAnswers] = useState<Answers>(initial || {});
  const [at, setAt] = useState(0); // qs.length = the review screen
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
  const go = (n: number) => {
    void flush(); setAt(n); setErr("");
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
  const missing = qs.map((x, i) => ({ x, i })).filter(({ x }) => !isAnswered(answers[x.id]));
  const part = PARTS[q ? q.part : PARTS.length - 1];
  return (
    <Frame img={part.img} pos={part.pos} size={part.size} eyebrow={q ? `Question ${at + 1} of ${qs.length}` : "Last Step"} title={q ? part.title : "Send It In"} progress={[at, qs.length]}>
      <div className="tb">
        {token ? <span className={state === "failed" ? "bad" : ""} role="status">{state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "failed" ? "Not saved yet. Trying again." : ""}</span> : <span>Preview. Nothing is saved.</span>}
        {token && <button className="lnk" onClick={() => { void flush(); setPause(true); }}>Finish Later</button>}
      </div>
      {q ? (
        <div className="hc qn" key={q.id}>
          <h1 ref={head} tabIndex={-1} id="q">{q.q}</h1>
          {q.hint && <p>{q.hint}</p>}
          <Field q={q} e={answers[q.id]} set={(a) => set(q.id, { ...answers[q.id], a })} />
          {q.unnamed && (
            <label className="un"><input type="checkbox" checked={!!answers[q.id]?.unnamed} onChange={(ev) => set(q.id, { a: answers[q.id]?.a ?? (q.kind === "ssk" ? { start: "", stop: "", keep: "" } : ""), unnamed: ev.target.checked })} /><span>Leave my name off this answer</span></label>
          )}
        </div>
      ) : (
        <div className="hc">
          <h1 ref={head} tabIndex={-1}>{missing.length ? "Almost there" : "You answered everything"}</h1>
          <p>{missing.length ? `You skipped ${missing.length}. Tap one to answer it, or send what you have.` : "Go back to change anything, or send it in. You can't edit after you send."}</p>
          {!!missing.length && <div className="ms">{missing.map(({ x, i }) => <button key={x.id} onClick={() => go(i)}><span>{x.kind === "text" && x.lead ? x.lead : x.q}</span><i aria-hidden>→</i></button>)}</div>}
          {!!missing.length && <p className="sm">You can&apos;t edit after you send.</p>}
          {err && <p className="err" role="alert">{err}</p>}
        </div>
      )}
      <div className="nv">
        <button className="btn b-ln" onClick={() => go(at - 1)} disabled={at === 0 || sending}>Back</button>
        {q ? <button className={"btn " + (isAnswered(answers[q.id]) ? "b-ol" : "b-sa")} onClick={() => go(at + 1)}>{isAnswered(answers[q.id]) ? "Next" : "Skip for Now"}</button>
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

function Grow({ value, onChange, label, big }: { value: string; onChange: (v: string) => void; label?: string; big?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current; if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; } }, [value]);
  return <textarea ref={ref} rows={big ? 4 : 1} maxLength={MAX_TEXT} value={value} onChange={(e) => onChange(e.target.value)} {...(label ? {} : { "aria-labelledby": "q" })} />;
}

function Field({ q, e, set }: { q: Question; e?: Entry; set: (a: Answer) => void }) {
  const [own, setOwn] = useState("");
  if (q.kind === "text") return (
    <div className="ul">
      {q.lead && <span className="ld">{q.lead}</span>}
      <Grow big value={typeof e?.a === "string" ? e.a : ""} onChange={set} />
      <small>Type, or tap the mic on your keyboard and talk.</small>
    </div>
  );
  if (q.kind === "ssk") {
    const a = e?.a && typeof e.a === "object" && !Array.isArray(e.a) ? e.a : { start: "", stop: "", keep: "" };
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
      {q.own && !full && (
        <form className="ow" onSubmit={(ev) => { ev.preventDefault(); const w = own.trim(); if (w && !on.includes(w)) set([...on, w]); setOwn(""); }}>
          <label className="ul">Or Add Your Own<input value={own} maxLength={30} onChange={(ev) => setOwn(ev.target.value)} /></label>
          <button className="btn b-sa" disabled={!own.trim()}>Add</button>
        </form>
      )}
      {q.max > 1 && <p className="sm" aria-live="polite">{on.length} of {q.max} picked</p>}
    </>
  );
}
