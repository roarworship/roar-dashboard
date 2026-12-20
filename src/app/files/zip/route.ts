import { NextResponse, type NextRequest } from "next/server";
import { zipSync } from "fflate";
import { createClient } from "@/lib/supabase/server";

// Downloads every uploaded file in one library group as a zip. Row-level security still applies.
export async function GET(request: NextRequest) {
  const folder = request.nextUrl.searchParams.get("folder") || "";
  const group = request.nextUrl.searchParams.get("g") || "";
  const supabase = await createClient();
  const { data: rows } = await supabase.from("files").select("title, storage_path").eq("folder", folder).eq("subgroup", group).not("storage_path", "is", null).is("person_id", null);
  if (!rows?.length) return new NextResponse("Nothing to download", { status: 404 });
  const out: Record<string, Uint8Array> = {};
  for (const r of rows) {
    const { data } = await supabase.storage.from("library").download(r.storage_path!);
    if (!data) continue;
    const ext = r.storage_path!.includes(".") ? r.storage_path!.slice(r.storage_path!.lastIndexOf(".")) : "";
    let name = r.title.replace(/[\\/:*?"<>|]+/g, "_");
    if (ext && !name.toLowerCase().endsWith(ext.toLowerCase())) name += ext;
    while (out[name]) name = "copy-" + name;
    out[name] = new Uint8Array(await data.arrayBuffer());
  }
  const zip = zipSync(out, { level: 0 });
  const file = `ROAR ${group}.zip`.replace(/[^\w .-]/g, "");
  return new NextResponse(Buffer.from(zip), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${file}"` } });
}
