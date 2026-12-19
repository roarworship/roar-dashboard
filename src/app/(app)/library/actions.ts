"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/me";
import { FOLDERS, SLUG, type Folder } from "@/lib/files";

export async function registerFile(input: { title: string; folder: Folder; subgroup?: string | null; eventId?: string | null; path?: string | null; url?: string | null; mime?: string | null; size?: number | null }) {
  const me = await requireAdmin();
  if (!FOLDERS.includes(input.folder)) return "Pick a folder.";
  if (input.path && !input.path.startsWith(`${SLUG[input.folder]}/`)) return "Upload failed.";
  if (!input.path && !input.url) return "Add a file or a link.";
  const { error } = await me.supabase.from("files").insert({
    title: input.title.trim(), folder: input.folder, subgroup: input.subgroup || null, event_id: input.eventId || null,
    storage_path: input.path || null, url: input.url || null, mime: input.mime || null, size_bytes: input.size || null, created_by: me.user.id,
  });
  if (error) return error.message;
  revalidatePath("/library", "layout");
  if (input.eventId) revalidatePath(`/events/${input.eventId}`);
  return null;
}

export async function deleteFile(id: string) {
  const me = await requireAdmin();
  const { data: f } = await me.supabase.from("files").select("storage_path, event_id").eq("id", id).single();
  if (f?.storage_path) await me.supabase.storage.from("library").remove([f.storage_path]);
  await me.supabase.from("files").delete().eq("id", id);
  revalidatePath("/library", "layout");
  if (f?.event_id) revalidatePath(`/events/${f.event_id}`);
}
