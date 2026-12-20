"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/me";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const url = (f: FormData, k: string) => { const v = s(f, k); return v && !/^https?:\/\//i.test(v) ? "https://" + v : v; };

function fields(f: FormData) {
  const date = s(f, "date"), time = s(f, "time") || "19:00";
  // Times are entered in Eastern; store as an instant
  const starts = date ? new Date(`${date}T${time}:00${easternOffset(date)}`).toISOString() : new Date().toISOString();
  return { title: s(f, "title") || "Team Meeting", starts_at: starts, join_link: url(f, "join_link"), agenda: s(f, "agenda"), recording_link: url(f, "recording_link"), notes_link: url(f, "notes_link"), slides_link: url(f, "slides_link") };
}
function easternOffset(date: string) {
  const d = new Date(date + "T12:00:00Z");
  const name = d.toLocaleString("en-US", { timeZone: "America/New_York", timeZoneName: "short" });
  return name.includes("EDT") ? "-04:00" : "-05:00";
}

export async function addMeeting(f: FormData) { const me = await requireAdmin(); await me.supabase.from("meetings").insert(fields(f)); revalidatePath("/meetings"); }
export async function saveMeeting(id: string, f: FormData) { const me = await requireAdmin(); await me.supabase.from("meetings").update(fields(f)).eq("id", id); revalidatePath("/meetings"); }
export async function deleteMeeting(id: string) { const me = await requireAdmin(); await me.supabase.from("meetings").delete().eq("id", id); revalidatePath("/meetings"); }
