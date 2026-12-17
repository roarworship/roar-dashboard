"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

type Nav = { href: string; label: string; icon: string };
type Me = { name: string; role: string; avatar: React.ReactNode; id: string };

function ThemeButton() {
  const [t, setT] = useState("auto");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setT(localStorage.getItem("roar-theme") || "auto"), []);
  const next = () => {
    const n = t === "auto" ? "light" : t === "light" ? "dark" : "auto";
    localStorage.setItem("roar-theme", n);
    setT(n);
    const dark = n === "dark" || (n === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dk", dark);
  };
  return <button type="button" onClick={next}>Theme: {t === "auto" ? "Auto" : t === "light" ? "Light" : "Dark"}</button>;
}

function Menu({ me, mobile }: { me: Me; mobile?: boolean }) {
  return (
    <details className={"who um" + (mobile ? " mob" : "")}>
      <summary>
        {me.avatar}
        {!mobile && (<><span className="wn"><b>{me.name}</b><span>{me.role}</span></span><Icon k="chev" className="chev" /></>)}
      </summary>
      <div className="umenu">
        <Link href={`/team/${me.id}`} className="umi">My Details</Link>
        <ThemeButton />
        <form action="/auth/signout" method="post"><button>Sign Out</button></form>
      </div>
    </details>
  );
}

export function Shell({ nav, me, children }: { nav: Nav[]; me: Me; children: React.ReactNode }) {
  const path = usePathname();
  const on = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const [mini, setMini] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMini(localStorage.getItem("roar-mini") === "1"), []);
  const toggle = () => { localStorage.setItem("roar-mini", mini ? "0" : "1"); setMini(!mini); };
  return (
    <div className={"app" + (mini ? " mini" : "")}>
      <aside className="side">
        <div className="sth">
          <img className="lg" src="/img/logo-light.png" alt="ROAR" />
          <button className="sbt" onClick={toggle} aria-label={mini ? "Expand sidebar" : "Collapse sidebar"}><Icon k="panel" /></button>
        </div>
        <nav className="nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={on(n.href) ? "on" : ""}><Icon k={n.icon} /><span>{n.label}</span></Link>
          ))}
        </nav>
        <Menu me={me} />
      </aside>
      <div>
        <div className="mtop">
          <div className="r"><img src="/img/logo-light.png" alt="ROAR" /><Menu me={me} mobile /></div>
          <div className="tabs">{nav.map((n) => <Link key={n.href} href={n.href} className={on(n.href) ? "on" : ""}>{n.label}</Link>)}</div>
        </div>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
