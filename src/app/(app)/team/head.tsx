import Link from "next/link";

export function TeamHead({ tab, admin }: { tab: "p" | "a"; admin: boolean }) {
  return (
    <div className="head">
      <h1>Team</h1>
      {admin && (
        <div className="seg">
          <Link className={tab === "p" ? "on" : ""} href="/team">People</Link>
          <Link className={tab === "a" ? "on" : ""} href="/team/availability">Availability</Link>
        </div>
      )}
    </div>
  );
}
