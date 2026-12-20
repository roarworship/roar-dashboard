"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireMe } from "@/lib/me";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const done = () => { revalidatePath("/community"); revalidatePath("/"); };

export async function setCaller(form: FormData) {
  const me = await requireAdmin();
  const id = s(form, "caller");
  if (!id) return;
  await me.supabase.from("settings").upsert({ key: "prayer_caller", value: id });
  // Open calls move to the new person
  await me.supabase.from("prayer_requests").update({ assignee: id }).eq("status", "To Call").eq("wants_call", true);
  done();
}

export async function addRequest(form: FormData) {
  const me = await requireAdmin();
  const wants = form.get("wants_call") === "on";
  const { data: c } = await me.supabase.from("settings").select("value").eq("key", "prayer_caller").maybeSingle();
  const { data: pace } = c?.value ? { data: null } : await me.supabase.from("profiles").select("id").ilike("full_name", "Pace %").limit(1).maybeSingle();
  await me.supabase.from("prayer_requests").insert({
    name: s(form, "name") || "Anonymous", request: s(form, "request") || "", city: s(form, "city"), phone: s(form, "phone"),
    wants_call: wants, status: wants ? "To Call" : "Called", assignee: wants ? (c?.value || pace?.id || me.user.id) : null,
  });
  done();
}

export async function markCalled(id: string, called: boolean) {
  const me = await requireMe();
  await me.supabase.from("prayer_requests").update({ status: called ? "Called" : "To Call" }).eq("id", id);
  done();
}

export async function reassign(id: string, form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("prayer_requests").update({ assignee: s(form, "assignee") }).eq("id", id);
  done();
}

export async function deleteRequest(id: string) {
  const me = await requireAdmin();
  await me.supabase.from("prayer_requests").delete().eq("id", id);
  done();
}
