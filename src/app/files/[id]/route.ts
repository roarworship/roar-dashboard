import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Opens a library file. Row-level security decides whether this person may see it.
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const { data: f } = await supabase.from("files").select("storage_path, url, title").eq("id", id).maybeSingle();
  if (!f) return new NextResponse("Not found", { status: 404 });
  if (!f.storage_path) return NextResponse.redirect(f.url!);
  const { data } = await supabase.storage.from("library").createSignedUrl(f.storage_path, 300, { download: request.nextUrl.searchParams.has("dl") ? f.title : undefined });
  if (!data) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
