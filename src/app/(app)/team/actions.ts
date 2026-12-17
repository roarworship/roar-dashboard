"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireMe } from "@/lib/me";
import { createInvite, issueLink, sendInviteEmail } from "@/lib/invite";
import { admin } from "@/lib/supabase/admin";

export type InviteState = { ok?: boolean; err?: string; link?: string; sent?: boolean; name?: string } | null;

export async function invite(_: InviteState, form: FormData): Promise<InviteState> {
  const me = await requireAdmin();
  const fullName = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim();
  if (!fullName || !email) return { err: "Add a name and email." };
  try {
    const r = await createInvite({ email, fullName, role: String(form.get("role") || ""), isAdmin: form.get("admin") === "on", invitedBy: me.user.id });
    revalidatePath("/team");
    return { ok: true, link: r.link, sent: r.sent, name: fullName.split(" ")[0] };
  } catch (e) {
    return { err: (e as Error).message };
  }
}

export async function resend(userId: string): Promise<InviteState> {
  await requireAdmin();
  const db = admin();
  const { data: p } = await db.from("profiles").select("email, full_name").eq("id", userId).single();
  if (!p) return { err: "Not found." };
  const link = await issueLink(userId);
  const sent = await sendInviteEmail(p.email, p.full_name, link);
  revalidatePath("/team");
  return { ok: true, link, sent, name: p.full_name.split(" ")[0] };
}

export async function saveDetails(userId: string, form: FormData) {
  const me = await requireMe();
  if (me.user.id !== userId && !me.profile.is_admin) return;
  const v = (k: string) => String(form.get(k) ?? "").trim() || null;
  await me.supabase.from("profiles").update({ full_name: v("full_name") || "", role_title: v("role_title") || "", city: v("city"), home_airport: v("home_airport") }).eq("id", userId);
  await me.supabase.from("profile_private").upsert({ id: userId, phone: v("phone"), address: v("address"), birthday: v("birthday"), allergies: v("allergies"), emergency_contact: v("emergency_contact"), updated_at: new Date().toISOString() });
  if (me.profile.is_admin && me.user.id !== userId) await me.supabase.from("profiles").update({ is_admin: form.get("is_admin") === "on" }).eq("id", userId);
  revalidatePath("/team");
  revalidatePath(`/team/${userId}`);
}

export async function saveMyDates(days: string[]) {
  const me = await requireMe();
  await me.supabase.from("blocked_dates").delete().eq("user_id", me.user.id);
  const clean = [...new Set(days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))];
  if (clean.length) await me.supabase.from("blocked_dates").insert(clean.map((day) => ({ user_id: me.user.id, day })));
  revalidatePath(`/team/${me.user.id}`);
  revalidatePath("/team/availability");
}

export async function removePerson(userId: string) {
  const me = await requireAdmin();
  if (userId === me.user.id) return;
  await admin().auth.admin.deleteUser(userId); // cascades to profile, details, dates, tasks
  revalidatePath("/team");
  const { redirect } = await import("next/navigation");
  redirect("/team");
}
