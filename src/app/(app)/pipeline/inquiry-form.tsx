import { REQUESTS, type Inquiry } from "@/lib/pipeline";

export function InquiryFields({ q }: { q?: Partial<Inquiry> }) {
  return (
    <>
      <div className="g2f">
        <label>Organization<input name="org" defaultValue={q?.org || ""} required /></label>
        <label>Type<input name="org_type" defaultValue={q?.org_type || ""} placeholder="Church, Campus, Conference…" /></label>
        <label>Contact name<input name="contact_name" defaultValue={q?.contact_name || ""} required /></label>
        <label>Their title<input name="contact_title" defaultValue={q?.contact_title || ""} /></label>
        <label>Email<input name="email" type="email" defaultValue={q?.email || ""} /></label>
        <label>Phone<input name="phone" type="tel" defaultValue={q?.phone || ""} /></label>
        <label>City<input name="city" defaultValue={q?.city || ""} /></label>
        <label>State<input name="state" maxLength={2} defaultValue={q?.state || ""} /></label>
        <label>Nearest airport<input name="airport" maxLength={3} defaultValue={q?.airport || ""} placeholder="ATL" /></label>
        <label>Request<select name="request" defaultValue={q?.request || REQUESTS[0]}>{REQUESTS.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>When<input name="timeframe" defaultValue={q?.timeframe || ""} placeholder="March 2027" /></label>
        <label>Room size<input name="room_size" defaultValue={q?.room_size || ""} placeholder="300 to 500" /></label>
        <label>Who&apos;s coming<input name="audience" defaultValue={q?.audience || ""} placeholder="Young adults 18 to 30" /></label>
        <label>Website<input name="website" defaultValue={q?.website || ""} /></label>
        <label>Came in by<select name="source" defaultValue={q?.source || "Email"}><option>Website</option><option>Email</option><option>Instagram</option><option>Referral</option><option>Phone</option></select></label>
      </div>
      <label>Their message<textarea name="message" defaultValue={q?.message || ""} /></label>
    </>
  );
}
