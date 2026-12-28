"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMe, requireAdmin } from "@/lib/me";
import { openHeart } from "@/lib/heart";

export async function startHeart() {
  const { user, profile } = await requireMe();
  redirect(await openHeart(user.id, profile.full_name || profile.email, profile.is_admin));
}

export async function addTask(form: FormData) {
  const me = await requireMe();
  const title = String(form.get("title") || "").trim();
  if (!title) return;
  const assignee = me.profile.is_admin ? String(form.get("assignee") || me.user.id) : me.user.id;
  const due = String(form.get("due") || "") || null;
  await me.supabase.from("tasks").insert({ title, assignee, created_by: me.user.id, due_on: due });
  revalidatePath("/");
}

export async function completeTask(id: string) {
  const me = await requireMe();
  await me.supabase.from("tasks").update({ done_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/");
}

export async function ackAnnouncement(id: string) {
  const me = await requireMe();
  await me.supabase.from("announcement_acks").upsert({ announcement_id: id, user_id: me.user.id });
  revalidatePath("/");
  revalidatePath("/updates");
}

export async function postAnnouncement(form: FormData) {
  const me = await requireAdmin();
  const headline = String(form.get("headline") || "").trim();
  const body = String(form.get("body") || "").trim();
  if (!headline) return;
  await me.supabase.from("announcements").insert({ headline, body, created_by: me.user.id });
  revalidatePath("/");
  revalidatePath("/updates");
}

export async function deleteAnnouncement(id: string) {
  const me = await requireAdmin();
  await me.supabase.from("announcements").delete().eq("id", id);
  revalidatePath("/");
  revalidatePath("/updates");
}

export async function askQuestion(form: FormData) {
  const me = await requireMe();
  const body = String(form.get("body") || "").trim();
  if (!body) return;
  await me.supabase.from("questions").insert({ body, category: String(form.get("category") || "General"), author: me.user.id });
  revalidatePath("/updates");
}
export async function answerQuestion(qid: string, form: FormData) {
  const me = await requireMe();
  const body = String(form.get("body") || "").trim();
  if (!body) return;
  await me.supabase.from("answers").insert({ question_id: qid, body, author: me.user.id });
  revalidatePath("/updates");
}
export async function deleteQuestion(id: string) { const me = await requireMe(); await me.supabase.from("questions").delete().eq("id", id); revalidatePath("/updates"); }
export async function deleteAnswer(id: string) { const me = await requireMe(); await me.supabase.from("answers").delete().eq("id", id); revalidatePath("/updates"); }
