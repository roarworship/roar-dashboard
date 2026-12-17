"use client";
import { useActionState, useState, useTransition } from "react";
import { invite, resend, type InviteState } from "./actions";

function Result({ s }: { s: InviteState }) {
  if (!s) return null;
  if (s.err) return <p className="err">{s.err}</p>;
  return (
    <div style={{ marginTop: 12 }}>
      <p className="mut">{s.sent ? `Invite sent to ${s.name}.` : `Copy ${s.name}'s personal link and send it to them. It works for 7 days.`}</p>
      {!s.sent && s.link && (
        <div className="copy">
          <input readOnly value={s.link} onFocus={(e) => e.currentTarget.select()} aria-label="Setup link" />
          <button type="button" className="btn b-sa sbtn" onClick={() => navigator.clipboard.writeText(s.link!)}>Copy</button>
        </div>
      )}
    </div>
  );
}

export function InviteForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(invite, null);
  if (!open) return <button className="btn b-ln sbtn" onClick={() => setOpen(true)}>Invite Someone</button>;
  return (
    <div className="modal on" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="card" style={{ display: "grid", gap: 14 }}>
        <h2>Invite Someone</h2>
        <form action={action} style={{ display: "grid", gap: 12 }}>
          <label>Full name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Role<input name="role" placeholder="Singer, Band, Hospitality…" /></label>
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" name="admin" style={{ width: 20, minHeight: 0 }} /> Admin</label>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn b-ol" disabled={pending}>{pending ? "Inviting…" : "Send Invite"}</button>
            <button type="button" className="btn b-ln" onClick={() => setOpen(false)}>Close</button>
          </div>
        </form>
        <Result s={state} />
      </div>
    </div>
  );
}

export function ResendButton({ id, label }: { id: string; label: string }) {
  const [state, setState] = useState<InviteState>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button className="btn b-ln sbtn" disabled={pending} onClick={() => start(async () => setState(await resend(id)))}>{label}</button>
      {state && (
        <div className="modal on" onClick={(e) => e.target === e.currentTarget && setState(null)}>
          <div className="card"><h2>New Link</h2><Result s={state} /><button className="btn b-ln" style={{ marginTop: 14 }} onClick={() => setState(null)}>Done</button></div>
        </div>
      )}
    </>
  );
}
