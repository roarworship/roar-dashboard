export const STAGES = ["Inquiry", "Discovery Call", "Proposal", "Booked"] as const;
export type Stage = (typeof STAGES)[number] | "Passed";
export type Inquiry = {
  id: string; stage: Stage; contact_name: string; contact_title: string | null; email: string | null; phone: string | null;
  org: string; org_type: string | null; city: string | null; state: string | null; airport: string | null;
  request: string | null; timeframe: string | null; room_size: string | null; audience: string | null; website: string | null;
  message: string | null; source: string; notes: string | null; checklist: Record<string, boolean>; event_id: string | null;
  proposal: unknown; proposal_sent_at: string | null; created_at: string;
};
export const REQUESTS = ["Host a ROAR Night", "Be Part of Our Event", "Book a Worship Leader", "Not sure yet"];
export const CALL = [
  "Date, times and run of show",
  "Who the room is: ages, roles, expected size",
  "Their budget range and what they can cover",
  "Venue, sound and production on site",
  "Lodging and local transport they can provide",
  "Is Pace preaching? (add-on)",
  "Follow-up plan for decisions and baptisms",
  "Who signs and who pays",
];

/** Fit score. Target audience first; new cities rank above places ROAR has been. */
export function score(q: Pick<Inquiry, "audience" | "city" | "state" | "request" | "room_size">, visited: string[]) {
  const aud = /young|college|youth|leader|student/i.test(q.audience || "") ? 40 : 18;
  const city = (q.city || "").toLowerCase(), st = (q.state || "").toUpperCase();
  const been = visited.some((v) => {
    const x = v.toLowerCase();
    return (city && x.includes(city)) || (x.includes("dmv") && /^(DC|MD|VA)$/.test(st)) || (x.includes("new jersey") && st === "NJ");
  });
  const area = been ? 8 : 30;
  const req = /host|part of/i.test(q.request || "") ? 20 : 10;
  const n = parseInt(String(q.room_size || "").replace(/,/g, "").match(/\d+/g)?.pop() || "0");
  const size = n >= 1000 ? 10 : n >= 300 ? 8 : n >= 150 ? 6 : 4;
  const total = aud + area + req + size;
  return {
    total, been,
    label: total >= 75 ? "Strong fit" : total >= 55 ? "Worth a call" : "Lower priority",
    parts: [["Target audience match", aud, 40], [been ? "ROAR has been here" : "New city for ROAR", area, 30], ["Request type", req, 20], ["Room size", size, 10]] as [string, number, number][],
  };
}
