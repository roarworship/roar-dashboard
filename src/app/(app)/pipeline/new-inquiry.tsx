"use client";
import { useState } from "react";
import { createInquiry } from "./actions";

export function NewInquiry({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn b-ol" onClick={() => setOpen(true)}>New Inquiry</button>
      {open && (
        <div className="modal on" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form action={createInquiry} className="card" style={{ display: "grid", gap: 12, width: "min(720px,100%)" }}>
            <h2>New Inquiry</h2>
            {children}
            <div style={{ display: "flex", gap: 10 }}><button className="btn b-ol">Save</button><button type="button" className="btn b-ln" onClick={() => setOpen(false)}>Cancel</button></div>
          </form>
        </div>
      )}
    </>
  );
}
