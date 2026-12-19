export type EventRow = {
  id: string; name: string; city: string | null; venue: string | null; host: string | null; kind: string;
  status: "upcoming" | "past"; starts_on: string | null; ends_on: string | null; date_label: string | null;
  theme: string | null; verse: string | null; verse_ref: string | null; call_time: string | null; dress_code: string | null; hotel: string | null;
  attendance: number | null; baptisms: number | null; decisions: number | null; cover_path: string | null;
};
const IMGS = ["/img/ev-group.jpg", "/img/ev-stage.jpg", "/img/ev-pace-stage.jpg", "/img/ev-poster.jpg", "/img/ev-leader.jpg", "/img/room-crowd.jpg"];
export const eventImg = (e: Pick<EventRow, "id">) => IMGS[parseInt(e.id.replace(/-/g, "").slice(0, 6), 16) % IMGS.length];
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T12:00").toLocaleDateString("en-US", o);
export function eventDate(e: Pick<EventRow, "starts_on" | "ends_on" | "date_label">) {
  if (!e.starts_on) return e.date_label || "Date TBD";
  const a = fmt(e.starts_on, { month: "short", day: "numeric", year: "numeric" });
  if (!e.ends_on || e.ends_on === e.starts_on) return fmt(e.starts_on, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const same = e.starts_on.slice(0, 7) === e.ends_on.slice(0, 7);
  return same ? `${fmt(e.starts_on, { month: "short", day: "numeric" })} – ${Number(e.ends_on.slice(8))}, ${e.ends_on.slice(0, 4)}` : `${a} – ${fmt(e.ends_on, { month: "short", day: "numeric", year: "numeric" })}`;
}
export const kindPill = (k: string) => (/pop/i.test(k) ? "Pop-up" : /artist/i.test(k) ? "ROAR Artists" : "ROAR Night");
