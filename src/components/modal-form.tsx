"use client";
import { useState, useTransition } from "react";

/** A button that opens a small form in a modal; closes after the action finishes. */
export function ModalForm({ label, title, action, children, btn = "btn b-ol", submit = "Save" }: {
  label: string; title: string; action: (f: FormData) => Promise<unknown>; children: React.ReactNode; btn?: string; submit?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className={btn} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <div className="modal on" onClick={(e) => e.target === e.currentTarget && !pending && setOpen(false)}>
          <form className="card" style={{ display: "grid", gap: 12 }} action={(f) => start(async () => { await action(f); setOpen(false); })}>
            <h2>{title}</h2>
            {children}
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn b-ol" disabled={pending}>{pending ? "Saving…" : submit}</button>
              <button type="button" className="btn b-ln" disabled={pending} onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
