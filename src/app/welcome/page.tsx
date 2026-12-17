import { redirect } from "next/navigation";
import { requireMe, headshotUrl, firstName, stepsDone } from "@/lib/me";
import Onboarding from "./onboarding";

export default async function Welcome() {
  const me = await requireMe();
  if (!me.onboarding || stepsDone(me.onboarding) === 4) redirect("/");
  const [{ data: video }, { data: days }] = await Promise.all([
    me.supabase.from("settings").select("value").eq("key", "training_video_url").maybeSingle(),
    me.supabase.from("blocked_dates").select("day").eq("user_id", me.user.id),
  ]);
  return (
    <Onboarding
      userId={me.user.id}
      name={firstName(me.profile)}
      email={me.profile.email}
      videoUrl={video?.value || null}
      done={{
        video: !!me.onboarding.video_done_at,
        login: !!me.onboarding.login_done_at,
        headshot: !!me.onboarding.headshot_done_at,
        dates: !!me.onboarding.dates_done_at,
      }}
      headshot={headshotUrl(me.profile.headshot_path)}
      days={(days || []).map((d) => d.day)}
    />
  );
}
