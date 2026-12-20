export const FOLDERS = ["Team", "Worship", "Events", "Brand", "HR & Legal", "Media Kit"] as const;
export type Folder = (typeof FOLDERS)[number];
export const ADMIN_FOLDERS: Folder[] = ["HR & Legal", "Media Kit"];
export const SLUG: Record<Folder, string> = { Team: "team", Worship: "worship", Events: "events", Brand: "brand", "HR & Legal": "hr", "Media Kit": "media-kit" };
export const SUBGROUPS: Partial<Record<Folder, string[]>> = {
  "HR & Legal": ["Policies", "Signed Team Agreements", "Host Contracts", "W-9s", "Stipend Records", "Emergency Contacts"],
  "Media Kit": ["Logos", "Photos", "Headshots", "Decks and One-Sheets"],
};
export type FileRow = { id: string; title: string; folder: Folder; subgroup: string | null; event_id: string | null; storage_path: string | null; url: string | null; mime: string | null; created_at: string };
export const fileType = (f: Pick<FileRow, "mime" | "title" | "url" | "storage_path">) => {
  if (!f.storage_path && f.url) return "LINK";
  const ext = (f.storage_path || f.title).split(".").pop()?.toUpperCase() || "";
  return ext.length <= 4 ? ext : (f.mime?.split("/")[1] || "FILE").slice(0, 4).toUpperCase();
};
