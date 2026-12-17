import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role_title: string;
  is_admin: boolean;
  headshot_path: string | null;
  city: string | null;
  home_airport: string | null;
};
export type Onboarding = {
  id: string;
  invited_at: string;
  opened_at: string | null;
  video_done_at: string | null;
  login_done_at: string | null;
  headshot_done_at: string | null;
  dates_done_at: string | null;
};

export const ONBOARDING_STEPS = ["video_done_at", "login_done_at", "headshot_done_at", "dates_done_at"] as const;
export const stepsDone = (o: Onboarding | null) => (o ? ONBOARDING_STEPS.filter((k) => o[k]).length : 0);

export const getMe = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const [{ data: profile }, { data: onboarding }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", data.user.id).single<Profile>(),
    supabase.from("onboarding").select("*").eq("id", data.user.id).maybeSingle<Onboarding>(),
  ]);
  if (!profile) return null;
  return { user: data.user, profile, onboarding, supabase };
});

export async function requireMe() {
  const me = await getMe();
  if (!me) redirect("/sign-in");
  return me;
}

export async function requireAdmin() {
  const me = await requireMe();
  if (!me.profile.is_admin) redirect("/");
  return me;
}

export const headshotUrl = (path: string | null) =>
  path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/headshots/${path}` : null;

export const firstName = (p: Pick<Profile, "full_name" | "email">) =>
  (p.full_name || p.email).split(" ")[0];

export const initials = (n: string) =>
  n.replace(/\(.*?\)/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
