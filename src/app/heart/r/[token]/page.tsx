import { notFound } from "next/navigation";
import { admin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/invite";
import type { Answers, Version } from "@/lib/brand";
import { Heart } from "../../heart";

export const metadata = { title: "The Heart of ROAR", referrer: "no-referrer" as const };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { data } = await admin().from("brand_responses").select("version, name, answers, submitted_at").eq("token_hash", hashToken(token)).maybeSingle();
  if (!data) notFound();
  return <Heart version={data.version as Version} token={token} name={data.name} initial={data.submitted_at ? {} : (data.answers as Answers)} sent={!!data.submitted_at} />;
}
