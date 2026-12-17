import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "./me";

export type Announcement = { id: string; headline: string; body: string; created_at: string; acks: string[] };

export async function teamList(sb: SupabaseClient) {
  const { data } = await sb.from("profiles").select("*").order("full_name");
  return (data || []) as Profile[];
}

export async function announcements(sb: SupabaseClient, limit?: number) {
  let q = sb.from("announcements").select("id, headline, body, created_at, announcement_acks(user_id)").order("created_at", { ascending: false });
  if (limit) q = q.limit(limit);
  const { data } = await q;
  return (data || []).map((a) => ({ ...a, acks: (a.announcement_acks as { user_id: string }[]).map((x) => x.user_id) })) as Announcement[];
}

export const shortDate = (d: string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
