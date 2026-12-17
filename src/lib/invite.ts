import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { admin } from "@/lib/supabase/admin";

export const siteUrl = () =>
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const INVITE_DAYS = 7;

/** Issue a fresh 7-day personal setup link for an existing profile. Older links stop working. */
export async function issueLink(userId: string) {
  const db = admin();
  const token = randomBytes(24).toString("base64url");
  await db.from("invites").delete().eq("user_id", userId);
  const { error } = await db.from("invites").insert({
    token_hash: hashToken(token),
    user_id: userId,
    expires_at: new Date(Date.now() + INVITE_DAYS * 864e5).toISOString(),
  });
  if (error) throw error;
  return `${siteUrl()}/join/${token}`;
}

export async function createInvite(input: { email: string; fullName: string; role: string; isAdmin: boolean; invitedBy: string | null }) {
  const db = admin();
  const email = input.email.trim().toLowerCase();
  const { data: created, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw new Error(error.message.includes("already") ? "That email already has an account." : error.message);
  const id = created.user.id;
  try {
    const p = await db.from("profiles").insert({ id, email, full_name: input.fullName.trim(), role_title: input.role.trim(), is_admin: input.isAdmin });
    if (p.error) throw new Error(p.error.message);
    const o = await db.from("onboarding").insert({ id, invited_by: input.invitedBy });
    if (o.error) throw new Error(o.error.message);
    await db.from("profile_private").insert({ id });
  } catch (e) {
    await db.auth.admin.deleteUser(id); // roll back so the invite can be retried
    throw e;
  }
  const link = await issueLink(id);
  const sent = await sendInviteEmail(email, input.fullName, link);
  return { id, link, sent };
}

export async function sendInviteEmail(email: string, fullName: string, link: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const first = fullName.split(" ")[0] || "there";
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1f0800">
  <div style="background:#1f0800;padding:26px;text-align:center"><img src="${siteUrl()}/img/logo-light.png" alt="ROAR" height="40"></div>
  <div style="padding:30px;background:#fbf4ef">
  <h1 style="font-family:Oswald,Impact,sans-serif;font-weight:500;text-transform:uppercase">${first}, you're in</h1>
  <p>You're invited to the ROAR team dashboard. Setup takes about 10 minutes.</p>
  <p><a href="${link}" style="display:inline-block;background:#526352;color:#f4e8e1;padding:14px 24px;border-radius:999px;text-decoration:none">Start Setup</a></p>
  <p style="font-size:12px;color:#6e5a4b">This link is just for you and expires in 7 days.</p></div></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.INVITE_FROM || "ROAR <team@roarworship.com>", to: email, subject: "You're invited to the ROAR dashboard", html }),
  });
  return r.ok;
}
