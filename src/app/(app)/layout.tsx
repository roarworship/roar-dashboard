import { redirect } from "next/navigation";
import { requireMe, stepsDone } from "@/lib/me";
import { Shell } from "@/components/shell";
import { Avatar } from "@/components/avatar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMe();
  if (me.onboarding && stepsDone(me.onboarding) < 4) redirect("/welcome");
  const nav = [
    { href: "/", label: "Home", icon: "home" },
    { href: "/team", label: "Team", icon: "team" },
    { href: "/events", label: "Events", icon: "ev" },
    { href: "/updates", label: "Updates", icon: "forum" },
    { href: "/library", label: "Library", icon: "lib" },
  ];
  return (
    <Shell nav={nav} me={{ id: me.user.id, name: me.profile.full_name.split(" ")[0] || me.profile.email, role: me.profile.is_admin ? "Admin" : me.profile.role_title, avatar: <Avatar p={me.profile} /> }}>
      {children}
    </Shell>
  );
}
