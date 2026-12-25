"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/me";

export async function removeResponse(id: string) {
  const me = await requireAdmin();
  await me.supabase.from("brand_responses").delete().eq("id", id);
  revalidatePath("/brand");
}
