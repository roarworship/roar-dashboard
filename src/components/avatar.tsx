/* eslint-disable @next/next/no-img-element */
import { headshotUrl, initials } from "@/lib/me";

export function Avatar({ p, size = 36 }: { p: { full_name: string; email?: string; headshot_path: string | null }; size?: number }) {
  const url = headshotUrl(p.headshot_path);
  const st = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  return url ? <img className="av" src={url} alt="" style={st} /> : <span className="av" style={st}>{initials(p.full_name || p.email || "?")}</span>;
}
