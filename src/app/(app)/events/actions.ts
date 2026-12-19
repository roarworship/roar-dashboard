"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireMe } from "@/lib/me";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const n = (f: FormData, k: string) => { const v = s(f, k); return v === null ? null : Number(v) || 0; };
const done = (id: string) => { revalidatePath(`/events/${id}`); revalidatePath("/events"); revalidatePath("/"); };

export async function createEvent(form: FormData) {
  const me = await requireAdmin();
  const { data, error } = await me.supabase.from("events").insert({
    name: s(form, "name") || "New Event", city: s(form, "city"), kind: s(form, "kind") || "Full ROAR Experience",
    starts_on: s(form, "starts_on"), ends_on: s(form, "ends_on") || s(form, "starts_on"), date_label: s(form, "starts_on") ? null : "Date TBD",
  }).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/events");
  redirect(`/events/${data.id}`);
}

export async function saveEvent(id: string, form: FormData) {
  const me = await requireAdmin();
  const patch: Record<string, unknown> = {};
  for (const k of ["name", "city", "kind", "host", "venue", "hotel", "theme", "verse", "verse_ref", "call_time", "dress_code", "starts_on", "ends_on", "status"]) if (form.has(k)) patch[k] = s(form, k);
  if (form.has("starts_on")) { patch.date_label = patch.starts_on ? null : "Date TBD"; if (!patch.ends_on) patch.ends_on = patch.starts_on; }
  for (const k of ["attendance", "baptisms", "decisions"]) if (form.has(k)) patch[k] = n(form, k);
  await me.supabase.from("events").update(patch).eq("id", id);
  done(id);
}

export async function deleteEvent(id: string) {
  const me = await requireAdmin();
  await me.supabase.from("events").delete().eq("id", id);
  revalidatePath("/events");
  redirect("/events");
}

type Row = "event_flow" | "event_songs" | "event_itinerary" | "event_contacts" | "event_testimonies";
export async function addRow(table: Row, eventId: string, form: FormData) {
  const me = await requireAdmin();
  const row: Record<string, unknown> = { event_id: eventId };
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$")) row[k] = v.trim() || null;
  if (table !== "event_contacts" && table !== "event_testimonies") {
    const { count } = await me.supabase.from(table).select("*", { count: "exact", head: true }).eq("event_id", eventId);
    row.position = count || 0;
  }
  await me.supabase.from(table).insert(row);
  done(eventId);
}

export async function deleteRow(table: Row, eventId: string, rowId: string) {
  const me = await requireAdmin();
  await me.supabase.from(table).delete().eq("id", rowId).eq("event_id", eventId);
  done(eventId);
}

export async function rsvp(eventId: string, answer: "Yes" | "Maybe" | "No") {
  const me = await requireMe();
  await me.supabase.from("event_rsvps").upsert({ event_id: eventId, user_id: me.user.id, answer, updated_at: new Date().toISOString() });
  done(eventId);
}
