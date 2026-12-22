"use server";
import { randomBytes } from "node:crypto";
import { admin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/invite";
import { cleanAnswers, type Version } from "@/lib/brand";

const MAX_RESPONSES = 200; // per link, so a leaked link can't fill the database

/** Start a response. The returned token is that person's private link. */
export async function begin(code: string, rawName: string): Promise<{ token?: string; error?: string }> {
  const name = String(rawName ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  if (!name) return { error: "Add your name to begin." };
  const db = admin();
  const { data: link } = await db.from("brand_links").select("version").eq("code", String(code)).maybeSingle();
  if (!link) return { error: "This link isn't working. Ask Salima for a new one." };
  const { count } = await db.from("brand_responses").select("id", { count: "exact", head: true }).eq("version", link.version);
  if ((count ?? 0) >= MAX_RESPONSES) return { error: "This link is closed." };
  const token = randomBytes(18).toString("base64url");
  const { error } = await db.from("brand_responses").insert({ version: link.version, name, token_hash: hashToken(token) });
  return error ? { error: "Something went wrong. Please try again." } : { token };
}

async function open(token: string) {
  const { data } = await admin().from("brand_responses").select("version, submitted_at").eq("token_hash", hashToken(String(token))).maybeSingle();
  return data && !data.submitted_at ? (data.version as Version) : null;
}

export async function save(token: string, answers: unknown): Promise<boolean> {
  const v = await open(token);
  if (!v) return false;
  const { data, error } = await admin().from("brand_responses")
    .update({ answers: cleanAnswers(v, answers), updated_at: new Date().toISOString() })
    .eq("token_hash", hashToken(token)).is("submitted_at", null).select("id");
  return !error && !!data?.length;
}

export async function submit(token: string, answers: unknown): Promise<boolean> {
  const v = await open(token);
  if (!v) return false;
  const all = Object.entries(cleanAnswers(v, answers));
  const named = Object.fromEntries(all.filter(([, e]) => !e.unnamed));
  const unnamed = all.filter(([, e]) => e.unnamed).map(([id, e]) => ({ question: Number(id), answer: e.a }));
  const { data, error } = await admin().rpc("brand_submit", { p_token_hash: hashToken(token), p_answers: named, p_unnamed: unnamed });
  return !error && data === true;
}
