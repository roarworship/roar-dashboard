import { NextResponse, type NextRequest } from "next/server";
import { admin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hashToken } from "@/lib/invite";

export async function GET(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const bad = (why: string) => NextResponse.redirect(new URL(`/sign-in?link=${why}`, request.url));
  const db = admin();
  const { data: inv } = await db.from("invites").select("user_id, expires_at").eq("token_hash", hashToken(token)).maybeSingle();
  if (!inv) return bad("used");
  if (new Date(inv.expires_at) < new Date()) return bad("expired");
  const { data: ob } = await db.from("onboarding").select("login_done_at").eq("id", inv.user_id).single();
  if (ob?.login_done_at) return bad("used");
  const { data: prof } = await db.from("profiles").select("email").eq("id", inv.user_id).single();
  if (!prof) return bad("used");
  // Mint a one-time sign-in and use it right away on the server, so the session cookie is set for this person.
  const { data: link, error } = await db.auth.admin.generateLink({ type: "magiclink", email: prof.email });
  if (error || !link) return bad("error");
  const supabase = await createClient();
  const { error: vErr } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
  if (vErr) return bad("error");
  await db.from("onboarding").update({ opened_at: new Date().toISOString() }).eq("id", inv.user_id).is("opened_at", null);
  return NextResponse.redirect(new URL("/welcome", request.url));
}
