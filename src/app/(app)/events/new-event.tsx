"use client";
import { useState } from "react";
import { createEvent } from "./actions";

export function NewEvent() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn b-ol" onClick={() => setOpen(true)}>New Event</button>
      {open && (
        <div className="modal on" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form action={createEvent} className="card" style={{ display: "grid", gap: 12 }}>
            <h2>New Event</h2>
            <label>Name<input name="name" placeholder="ROAR Atlanta" required /></label>
            <label>City<input name="city" /></label>
            <label>Type<select name="kind" defaultValue="Full ROAR Experience"><option>Full ROAR Experience</option><option>Pop-up</option><option>ROAR Artists</option></select></label>
            <div className="g2f"><label>Starts<input name="starts_on" type="date" /></label><label>Ends<input name="ends_on" type="date" /></label></div>
            <div style={{ display: "flex", gap: 10 }}><button className="btn b-ol">Create</button><button type="button" className="btn b-ln" onClick={() => setOpen(false)}>Cancel</button></div>
          </form>
        </div>
      )}
    </>
  );
}
