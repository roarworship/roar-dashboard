"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { finishVideo, setPassword, saveHeadshot, saveDates } from "./actions";
import { YearPicker, ranges } from "./calendar";

type Props = {
  userId: string;
  name: string;
  email: string;
  videoUrl: string | null;
  done: { video: boolean; login: boolean; headshot: boolean; dates: boolean };
  headshot: string | null;
  days: string[];
};

export default function Onboarding(p: Props) {
  const first = !p.done.video ? 1 : !p.done.login ? 2 : !p.done.headshot ? 3 : !p.done.dates ? 4 : 5;
  const [step, setStep] = useState(first);
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  const top = (
    <div className="top">
      <img src="/img/logo-light.png" alt="ROAR" />
      <div className="prog" aria-label={`Step ${Math.min(step, 4)} of 4`}>
        {[1, 2, 3, 4].map((i) => <i key={i} className={i < step ? "d" : i === step ? "c" : ""} />)}
      </div>
    </div>
  );
  const head = (n: number, title: string, sub?: string) => (
    <div>
      <p className="eb">Step {n} of 4</p>
      <h1>{title}</h1>
      {sub && <p className="sub">{sub}</p>}
    </div>
  );

  return (
    <div className="ob">
      {top}
      <div className={"box" + (step === 5 ? " done" : "")}>
        {step === 1 && <VideoStep name={p.name} url={p.videoUrl} busy={busy} onDone={() => start(async () => { await finishVideo(); setStep(2); })} head={head} />}
        {step === 2 && (
          <form
            style={{ display: "grid", gap: 22 }}
            onSubmit={(e) => {
              e.preventDefault();
              const pw = String(new FormData(e.currentTarget).get("password") || "");
              start(async () => {
                const r = await setPassword(pw);
                if (r) setErr(r);
                else { setErr(null); setStep(3); }
              });
            }}
          >
            {head(2, "Create Your Login")}
            <label className="fld">Email<input readOnly value={p.email} /></label>
            <label className="fld">Create a Password<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
            {err && <p className="err">{err}</p>}
            <button className="btn b-cr" disabled={busy}>Continue</button>
          </form>
        )}
        {step === 3 && <HeadshotStep userId={p.userId} initial={p.headshot} busy={busy} head={head} onSaved={(path) => start(async () => {
          const r = await saveHeadshot(path);
          if (r) setErr(r); else setStep(4);
        })} err={err} />}
        {step === 4 && <DatesStep initial={p.days} busy={busy} head={head} onSave={(d, finish) => start(async () => { await saveDates(d, finish); setStep(5); })} />}
        {step === 5 && (
          <>
            <h1>You&apos;re All Set</h1>
            <button className="btn b-cr" style={{ maxWidth: 320 }} onClick={() => { router.push("/"); router.refresh(); }}>Go to My Home</button>
          </>
        )}
      </div>
    </div>
  );
}

function VideoStep({ name, url, busy, onDone, head }: { name: string; url: string | null; busy: boolean; onDone: () => void; head: (n: number, t: string, s?: string) => React.ReactNode }) {
  const [ended, setEnded] = useState(!url);
  const maxT = useRef(0);
  return (
    <>
      {head(1, `Welcome, ${name}`)}
      {url ? (
        <div className="vid">
          <video
            src={url}
            controls
            playsInline
            controlsList="nodownload noplaybackrate"
            onTimeUpdate={(e) => { const v = e.currentTarget; if (v.currentTime > maxT.current && v.currentTime - maxT.current < 2) maxT.current = v.currentTime; }}
            onSeeking={(e) => { const v = e.currentTarget; if (v.currentTime > maxT.current + 1) v.currentTime = maxT.current; }}
            onEnded={() => setEnded(true)}
          />
        </div>
      ) : (
        <div className="vid ph"><p>The training video is coming soon.</p></div>
      )}
      <button className="btn b-cr" disabled={!ended || busy} onClick={onDone}>Continue</button>
      {!ended && <p className="hint">Unlocks when the video ends</p>}
    </>
  );
}

async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.88));
}

function HeadshotStep({ userId, initial, busy, head, onSaved, err }: { userId: string; initial: string | null; busy: boolean; head: (n: number, t: string) => React.ReactNode; onSaved: (path: string) => void; err: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initial);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [up, setUp] = useState(false);
  const [upErr, setUpErr] = useState<string | null>(null);
  const pick = async (f?: File) => {
    if (!f) return;
    const b = await shrink(f);
    setBlob(b);
    setPreview(URL.createObjectURL(b));
  };
  const save = async () => {
    if (!blob) return;
    setUp(true);
    setUpErr(null);
    const path = `${userId}/${Date.now()}.jpg`;
    const { error } = await createClient().storage.from("headshots").upload(path, blob, { contentType: "image/jpeg" });
    setUp(false);
    if (error) setUpErr("Upload failed. Try again.");
    else onSaved(path);
  };
  return (
    <>
      {head(3, "Add Your Headshot")}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="shot">
        <button type="button" className="ph" onClick={() => input.current?.click()}>
          {preview ? <img src={preview} alt="" /> : "Tap to choose a photo"}
        </button>
        <div style={{ display: "grid", gap: 16 }}>
          <ul><li>Shoulders up</li><li>Good light, plain background</li><li>No filters</li></ul>
          {preview && <button type="button" className="lnk" style={{ justifySelf: "start" }} onClick={() => input.current?.click()}>Choose a different photo</button>}
        </div>
      </div>
      {(upErr || err) && <p className="err">{upErr || err}</p>}
      <button className="btn b-cr" disabled={!blob || up || busy} onClick={save}>{up ? "Uploading…" : "Continue"}</button>
    </>
  );
}

function DatesStep({ initial, busy, head, onSave }: { initial: string[]; busy: boolean; head: (n: number, t: string, s?: string) => React.ReactNode; onSave: (d: string[], finish: boolean) => void }) {
  const [days, setDays] = useState(new Set(initial));
  const toggle = (d: string) => setDays((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n; });
  return (
    <>
      {head(4, "Dates You're Out in 2027", "Tap any day you already know you can't serve. Only admins see this.")}
      <YearPicker days={days} onToggle={toggle} />
      {days.size > 0 && <div className="chosen">{ranges(days).map((r) => <span key={r}>{r}</span>)}</div>}
      <div className="row2">
        <button className="btn b-gl" disabled={busy} onClick={() => onSave([], true)}>{days.size ? "Clear and Skip" : "Skip for Now"}</button>
        <button className="btn b-cr" disabled={busy || !days.size} onClick={() => onSave([...days], true)}>Finish</button>
      </div>
    </>
  );
}
