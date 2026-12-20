"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/me";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const amt = (f: FormData, k: string) => Math.abs(Number(String(f.get(k) ?? "").replace(/[^0-9.]/g, "")) || 0);
const done = () => revalidatePath("/finances", "layout");

export async function addEntry(form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("transactions").insert({
    on_date: s(form, "on_date") || new Date().toISOString().slice(0, 10), direction: s(form, "direction") === "in" ? "in" : "out",
    category: s(form, "category") || "Other", description: s(form, "description") || "Entry", amount: amt(form, "amount"), event_id: s(form, "event_id"),
  });
  done();
}
export async function deleteEntry(id: string) { const me = await requireAdmin(); await me.supabase.from("transactions").delete().eq("id", id); done(); }

export async function addSupporter(form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("supporters").insert({ name: s(form, "name") || "Supporter", kind: s(form, "kind") || "Individual", asked_via: s(form, "asked_via"), status: s(form, "status") || "Asked", pledged: amt(form, "pledged") || null, email: s(form, "email") });
  done();
}
export async function updateSupporter(id: string, form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("supporters").update({ status: s(form, "status") || "Asked", pledged: amt(form, "pledged") || null, notes: s(form, "notes"), email: s(form, "email"), updated_at: new Date().toISOString() }).eq("id", id);
  done();
}
export async function deleteSupporter(id: string) { const me = await requireAdmin(); await me.supabase.from("supporters").delete().eq("id", id); done(); }

export async function logGift(form: FormData) {
  const me = await requireAdmin();
  const sup = s(form, "supporter_id");
  const { data: sp } = sup ? await me.supabase.from("supporters").select("name").eq("id", sup).single() : { data: null };
  await me.supabase.from("transactions").insert({ on_date: s(form, "on_date") || new Date().toISOString().slice(0, 10), direction: "in", category: s(form, "category") || "Donations", description: sp?.name || s(form, "description") || "Gift", amount: amt(form, "amount"), supporter_id: sup });
  if (sup) await me.supabase.from("supporters").update({ status: "Received", updated_at: new Date().toISOString() }).eq("id", sup);
  done();
}

export async function saveGoal(form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("settings").upsert([{ key: "giving_goal", value: String(amt(form, "goal")) }, { key: "giving_campaign", value: s(form, "campaign") || "Giving Goal" }]);
  done();
}

export async function addContract(form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("host_contracts").insert({ event_id: s(form, "event_id"), host: s(form, "host") || "Host", total: amt(form, "total") || null, status: s(form, "status") || "Draft" });
  done();
}
export async function updateContract(id: string, form: FormData) {
  const me = await requireAdmin();
  await me.supabase.from("host_contracts").update({ status: s(form, "status"), deposit: s(form, "deposit"), balance_note: s(form, "balance_note"), total: amt(form, "total") || null }).eq("id", id);
  done();
}
export async function deleteContract(id: string) { const me = await requireAdmin(); await me.supabase.from("host_contracts").delete().eq("id", id); done(); }

export async function addPayout(form: FormData) {
  const me = await requireAdmin();
  const user = s(form, "user_id");
  if (!user) return;
  await me.supabase.from("payouts").insert({ event_id: s(form, "event_id"), user_id: user, amount: amt(form, "amount") });
  done();
}
/** Records that a stipend was paid outside the dashboard. It does not move money. */
export async function markPaid(id: string) {
  const me = await requireAdmin();
  await me.supabase.from("payouts").update({ status: "Paid", paid_on: new Date().toISOString().slice(0, 10) }).eq("id", id);
  done();
}
export async function deletePayout(id: string) { const me = await requireAdmin(); await me.supabase.from("payouts").delete().eq("id", id); done(); }
