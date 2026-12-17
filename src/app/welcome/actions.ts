"use server";
import { revalidatePath } from "next/cache";
import { requireMe } from "@/lib/me";

const now = () => new Date().toISOString();

async function mark(field: "video_done_at" | "login_done_at" | "headshot_done_at" | "dates_done_at") {
  const me = await requireMe();
  await me.supabase.from("onboarding").update({ [field]: now() }).eq("id", me.user.id);
  revalidatePath("/welcome");
}

export async function finishVideo() {
  await mark("video_done_at");
}

export async function setPassword(password: string) {
  const me = await requireMe();
  if (password.length < 8) return "Use at least 8 characters.";
  const { error } = await me.supabase.auth.updateUser({ password });
  if (error && !/different from the old/i.test(error.message)) return error.message;
  await mark("login_done_at");
  return null;
}

export async function saveHeadshot(path: string) {
  const me = await requireMe();
  if (!path.startsWith(`${me.user.id}/`)) return "Upload failed. Try again.";
  await me.supabase.from("profiles").update({ headshot_path: path }).eq("id", me.user.id);
  await mark("headshot_done_at");
  return null;
}

export async function saveDates(days: string[], finish: boolean) {
  const me = await requireMe();
  const clean = [...new Set(days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))];
  await me.supabase.from("blocked_dates").delete().eq("user_id", me.user.id);
  if (clean.length) await me.supabase.from("blocked_dates").insert(clean.map((day) => ({ user_id: me.user.id, day })));
  if (finish) await mark("dates_done_at");
  revalidatePath("/", "layout");
}
