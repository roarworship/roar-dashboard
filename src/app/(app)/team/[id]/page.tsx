/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMe, headshotUrl, initials, type Profile } from "@/lib/me";
import { saveDetails, removePerson } from "../actions";
import { MyDates } from "./dates";
import { Upload } from "@/components/upload";
import { FileList } from "@/components/file-row";
import type { FileRow } from "@/lib/files";

export default async function Person({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireMe();
  const { data: p } = await me.supabase.from("profiles").select("*").eq("id", id).maybeSingle<Profile>();
  if (!p) notFound();
  const isSelf = me.user.id === id;
  const canEdit = isSelf || me.profile.is_admin;
  const [{ data: priv }, { data: days }] = canEdit
    ? await Promise.all([
        me.supabase.from("profile_private").select("*").eq("id", id).maybeSingle(),
        isSelf ? me.supabase.from("blocked_dates").select("day").eq("user_id", id) : Promise.resolve({ data: null }),
      ])
    : [{ data: null }, { data: null }];
  const url = headshotUrl(p.headshot_path);
  const { data: hr } = me.profile.is_admin ? await me.supabase.from("files").select("*").eq("person_id", id).order("created_at", { ascending: false }) : { data: null };

  return (
    <>
      <Link className="back" href="/team">← Team</Link>
      <div className="pd">
        <div className="ph">{url ? <img src={url} alt="" /> : initials(p.full_name || p.email)}</div>
        <div style={{ display: "grid", gap: 18 }}>
          <div>
            <h1>{p.full_name || p.email}</h1>
            {p.role_title && <span className="pill" style={{ marginTop: 10 }}>{p.role_title}</span>}
          </div>
          {canEdit && (
            <form action={saveDetails.bind(null, id)} className="card">
              <h2>Details</h2>
              <div className="g2f">
                <label>Full name<input name="full_name" defaultValue={p.full_name} /></label>
                <label>Role<input name="role_title" defaultValue={p.role_title} /></label>
                <label>Email<input value={p.email} readOnly /></label>
                <label>Phone<input name="phone" type="tel" defaultValue={priv?.phone || ""} /></label>
                <label>Birthday<input name="birthday" type="date" defaultValue={priv?.birthday || ""} /></label>
                <label>City<input name="city" defaultValue={p.city || ""} /></label>
                <label>Home airport<input name="home_airport" defaultValue={p.home_airport || ""} placeholder="HSV" /></label>
                <label>Allergies<input name="allergies" defaultValue={priv?.allergies || ""} /></label>
              </div>
              <label>Address<input name="address" defaultValue={priv?.address || ""} /></label>
              <label>Emergency contact<input name="emergency_contact" defaultValue={priv?.emergency_contact || ""} /></label>
              {me.profile.is_admin && !isSelf && (
                <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" name="is_admin" defaultChecked={p.is_admin} style={{ width: 20, minHeight: 0 }} /> Admin</label>
              )}
              <button className="btn b-ol" style={{ justifySelf: "start" }}>Save</button>
            </form>
          )}
          {me.profile.is_admin && (
            <div className="card lcard">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
                <h2 style={{ margin: 0 }}>Files</h2>
                <Upload folder="HR & Legal" personId={id} label="Add File" btn="btn b-ln" />
              </div>
              {hr?.length ? <FileList files={hr as FileRow[]} admin /> : <p className="mut" style={{ paddingBottom: 14 }}>Team agreement, W-9, stipend records and emergency contact go here.</p>}
            </div>
          )}
          {me.profile.is_admin && !isSelf && (
            <details className="more"><summary>Remove from Team</summary>
              <form action={removePerson.bind(null, id)} style={{ marginTop: 10 }}><p className="mut" style={{ marginBottom: 10 }}>This deletes {p.full_name.split(" ")[0] || "their"} account and details. It can&apos;t be undone.</p><button className="btn b-sa">Yes, Remove</button></form>
            </details>
          )}
          {isSelf && <MyDates initial={(days || []).map((d: { day: string }) => d.day)} />}
        </div>
      </div>
    </>
  );
}
