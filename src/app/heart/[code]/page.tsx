import { notFound } from "next/navigation";
import { admin } from "@/lib/supabase/admin";
import type { Version } from "@/lib/brand";
import { Heart } from "../heart";

export const metadata = { title: "The Heart of ROAR" };

export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ preview?: string }> }) {
  const { code } = await params;
  const { data } = await admin().from("brand_links").select("version").eq("code", code).maybeSingle();
  if (!data) notFound();
  return <Heart version={data.version as Version} code={code} preview={!!(await searchParams).preview} />;
}
