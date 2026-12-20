import { redirect } from "next/navigation";
import { requireMe, stepsDone } from "@/lib/me";
import { Shell } from "@/components/shell";
import { Avatar } from "@/components/avatar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMe();
  if (me.onboarding && stepsDone(me.onboarding) < 4) redirect("/welcome");
  const admin = me.profile.is_admin;
  // Team members only see Prayer when calls have been given to them
  const { count } = admin ? { count: 0 } : await me.supabase.from("prayer_requests").select("id", { count: "exact", head: true });
  const nav = admin ? [
    { href: "/", label: "Home", icon: "home" },
    { href: "/pipeline", label: "Pipeline", icon: "inbox" },
    { href: "/events", label: "Events", icon: "ev" },
    { href: "/team", label: "Team", icon: "team" },
    { href: "/updates", label: "Updates", icon: "forum" },
    { href: "/meetings", label: "Meetings", icon: "meet" },
    { href: "/community", label: "Community", icon: "give" },
    { href: "/finances", label: "Finances", icon: "money" },
    { href: "/library", label: "Library", icon: "lib" },
  ] : [
    { href: "/", label: "Home", icon: "home" },
    { href: "/events", label: "Events", icon: "ev" },
    { href: "/team", label: "Team", icon: "team" },
    { href: "/updates", label: "Updates", icon: "forum" },
    { href: "/meetings", label: "Meetings", icon: "meet" },
    ...(count ? [{ href: "/community", label: "Prayer Calls", icon: "give" }] : []),
    { href: "/library", label: "Library", icon: "lib" },
  ];
  return (
    <Shell nav={nav} me={{ id: me.user.id, name: me.profile.full_name.split(" ")[0] || me.profile.email, role: me.profile.is_admin ? "Admin" : me.profile.role_title, avatar: <Avatar p={me.profile} /> }}>
      {children}
    </Shell>
  );
}
