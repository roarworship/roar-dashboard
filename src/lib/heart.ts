import "server-only";
import { createHmac } from "node:crypto";
import { admin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/invite";
import type { Version } from "@/lib/brand";

/** A signed-in person's own questionnaire link. It is worked out from who they are, so it is the same on every device and never stored. */
export const heartToken = (userId: string) => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!).update(`heart:${userId}`).digest("base64url");

const plain = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");

/** Where someone is with The Heart of ROAR. Sending it in through the shared link under the same name counts too. */
export async function heartStatus(userId: string, fullName: string): Promise<"new" | "started" | "done"> {
  const { data } = await admin().from("brand_responses").select("name, token_hash, submitted_at");
  if (!data) return "new";
  const mine = data.find((r) => r.token_hash === hashToken(heartToken(userId)));
  if (mine?.submitted_at || data.some((r) => r.submitted_at && plain(r.name) === plain(fullName))) return "done";
  return mine ? "started" : "new";
}

/** Make sure this person has a response to fill in, then give back their link. Admins get the Leadership version. */
export async function openHeart(userId: string, name: string, isAdmin: boolean) {
  const token = heartToken(userId);
  const db = admin();
  const { data: mine } = await db.from("brand_responses").select("id").eq("token_hash", hashToken(token)).maybeSingle();
  if (!mine) {
    const version: Version = isAdmin ? "leadership" : "team";
    const { error } = await db.from("brand_responses").insert({ version, name: name.trim().slice(0, 80), token_hash: hashToken(token) });
    if (error && error.code !== "23505") throw error; // 23505: a double tap already made it
  }
  return `/heart/r/${token}`;
}
