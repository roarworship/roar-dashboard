import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createInvite } from "@/lib/invite";

// One-time setup helper for creating the first accounts. Disabled unless BOOTSTRAP_TOKEN is set in Vercel.
export async function GET(req: NextRequest) {
  const secret = process.env.BOOTSTRAP_TOKEN;
  const given = req.nextUrl.searchParams.get("token") || "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret)))
    return new NextResponse("Not found", { status: 404 });
  const q = req.nextUrl.searchParams;
  try {
    const r = await createInvite({ email: q.get("email") || "", fullName: q.get("name") || "", role: q.get("role") || "", isAdmin: q.get("admin") === "1", invitedBy: null });
    return NextResponse.json({ link: r.link }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
