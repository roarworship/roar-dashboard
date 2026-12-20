"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registerFile } from "@/app/(app)/library/actions";
import { FOLDERS, SLUG, SUBGROUPS, type Folder } from "@/lib/files";

export function Upload({ folder, subgroup, eventId, personId, label = "Upload", btn = "btn b-ol" }: { folder?: Folder; subgroup?: string; eventId?: string; personId?: string; label?: string; btn?: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Folder>(folder || "Team");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const submit = async (form: FormData) => {
    setBusy(true); setErr(null);
    const picked = files.current?.files ? [...files.current.files] : [];
    const sub = String(form.get("subgroup") || "") || subgroup || null;
    const link = String(form.get("url") || "").trim();
    const title = String(form.get("title") || "").trim();
    try {
      if (link) {
        const r = await registerFile({ title: title || link, folder: f, subgroup: sub, eventId, personId, url: link });
        if (r) throw new Error(r);
      }
      for (const file of picked) {
        const path = `${SLUG[f]}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
        const { error } = await createClient().storage.from("library").upload(path, file, { contentType: file.type || undefined });
        if (error) throw new Error("Upload failed. Try again.");
        const r = await registerFile({ title: picked.length === 1 && title ? title : file.name, folder: f, subgroup: sub, eventId, personId, path, mime: file.type, size: file.size });
        if (r) throw new Error(r);
      }
      if (!link && !picked.length) throw new Error("Choose a file or paste a link.");
      setOpen(false);
      router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <>
      <button className={btn} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <div className="modal on" onClick={(e) => e.target === e.currentTarget && !busy && setOpen(false)}>
          <form action={submit} className="card" style={{ display: "grid", gap: 12 }}>
            <h2>{label}</h2>
            <label>Files<input ref={files} type="file" multiple /></label>
            <label>Or paste a link<input name="url" type="url" placeholder="Google Drive, YouTube…" /></label>
            <label>Name (optional)<input name="title" /></label>
            {!folder && <label>Folder<select value={f} onChange={(e) => setF(e.target.value as Folder)}>{FOLDERS.map((x) => <option key={x}>{x}</option>)}</select></label>}
            {!subgroup && SUBGROUPS[f] && <label>Group<select name="subgroup">{SUBGROUPS[f]!.map((x) => <option key={x}>{x}</option>)}</select></label>}
            {err && <p className="err">{err}</p>}
            <div style={{ display: "flex", gap: 10 }}><button className="btn b-ol" disabled={busy}>{busy ? "Uploading…" : "Save"}</button><button type="button" className="btn b-ln" disabled={busy} onClick={() => setOpen(false)}>Cancel</button></div>
          </form>
        </div>
      )}
    </>
  );
}
