"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(_: string | null, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") || "").trim().toLowerCase(),
    password: String(form.get("password") || ""),
  });
  if (error) return "That email and password don't match.";
  redirect("/");
}
