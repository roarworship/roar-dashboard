"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/me";
import { STAGES, type Stage } from "@/lib/pipeline";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const FIELDS = ["contact_name", "contact_title", "email", "phone", "org", "org_type", "city", "state", "airport", "request", "timeframe", "room_size", "audience", "website", "message", "source"];
const done = (id?: string) => { revalidatePath("/pipeline"); if (id) revalidatePath(`/pipeline/${id}`); revalidatePath("/"); };

export async function createInquiry(form: FormData) {
  const me = await requireAdmin();
  const row: Record<string, unknown> = {};
  for (const k of FIELDS) row[k] = s(form, k);
  row.source = row.source || "Email";
  if (row.state) row.state = String(row.state).toUpperCase();
  if (row.airport) row.airport = String(row.airport).toUpperCase();
  const { data, error } = await me.supabase.from("inquiries").insert(row).select("id").single();
  if (error) throw new Error(error.message);
  done();
  redirect(`/pipeline/${data.id}`);
}

export async function updateInquiry(id: string, form: FormData) {
  const me = await requireAdmin();
  const row: Record<string, unknown> = {};
  for (const k of FIELDS) if (form.has(k)) row[k] = s(form, k);
  if (row.state) row.state = String(row.state).toUpperCase();
  if (row.airport) row.airport = String(row.airport).toUpperCase();
  await me.supabase.from("inquiries").update(row).eq("id", id);
  done(id);
}

export async function setStage(id: string, stage: Stage) {
  const me = await requireAdmin();
  if (![...STAGES, "Passed"].includes(stage)) return;
  if (stage === "Booked") return markBooked(id);
  await me.supabase.from("inquiries").update({ stage }).eq("id", id);
  done(id);
}

export async function saveCall(id: string, form: FormData) {
  const me = await requireAdmin();
  const checklist: Record<string, boolean> = {};
  for (const [k] of form.entries()) if (k.startsWith("c")) checklist[k.slice(1)] = true;
  await me.supabase.from("inquiries").update({ checklist, notes: s(form, "notes") }).eq("id", id);
  done(id);
}

/** Booked creates the event hub (once) and links it. */
export async function markBooked(id: string) {
  const me = await requireAdmin();
  const { data: q } = await me.supabase.from("inquiries").select("*").eq("id", id).single();
  if (!q) return;
  let eventId = q.event_id as string | null;
  if (!eventId) {
    const tier = (q.proposal as { tier?: string } | null)?.tier;
    const kind = tier === "pop" ? "Pop-up" : tier === "art" ? "ROAR Artists" : /worship leader/i.test(q.request || "") ? "ROAR Artists" : /part of/i.test(q.request || "") ? "Pop-up" : "Full ROAR Experience";
    const city = q.city ? `${q.city}${q.state ? ", " + q.state : ""}` : null;
    const { data: ev } = await me.supabase.from("events").insert({ name: `ROAR ${q.city || q.org}`, city, host: q.org, kind, date_label: q.timeframe || "Date TBD" }).select("id").single();
    eventId = ev?.id || null;
  }
  await me.supabase.from("inquiries").update({ stage: "Booked", event_id: eventId }).eq("id", id);
  revalidatePath("/events");
  done(id);
}

export async function saveProposal(id: string, proposal: unknown, sent: boolean) {
  const me = await requireAdmin();
  const patch: Record<string, unknown> = { proposal };
  if (sent) { patch.proposal_sent_at = new Date().toISOString(); patch.stage = "Proposal"; }
  await me.supabase.from("inquiries").update(patch).eq("id", id);
  done(id);
}

export async function deleteInquiry(id: string) {
  const me = await requireAdmin();
  await me.supabase.from("inquiries").delete().eq("id", id);
  done();
  redirect("/pipeline");
}
