import Link from "next/link";
import { requireMe } from "@/lib/me";
import { FOLDERS, ADMIN_FOLDERS, SUBGROUPS, type FileRow, type Folder } from "@/lib/files";
import { Icon } from "@/components/icons";
import { Upload } from "@/components/upload";
import { FileList } from "@/components/file-row";

const ICON: Record<Folder, string> = { Team: "team", Worship: "forum", Events: "ev", Brand: "lib", "HR & Legal": "lock", "Media Kit": "img" };

export default async function Library({ searchParams }: { searchParams: Promise<{ folder?: string }> }) {
  const me = await requireMe();
  const isAdmin = me.profile.is_admin;
  const visible = FOLDERS.filter((f) => isAdmin || !ADMIN_FOLDERS.includes(f));
  const want = (await searchParams).folder as Folder | undefined;
  const folder = want && visible.includes(want) ? want : null;
  const { data } = await me.supabase.from("files").select("*").order("created_at", { ascending: false });
  const files = (data || []) as FileRow[];

  if (!folder) {
    return (
      <>
        <div className="head"><h1>Library</h1>{isAdmin && <Upload />}</div>
        <div className="fold">
          {visible.map((f) => {
            const n = files.filter((x) => x.folder === f).length;
            return (
              <Link key={f} href={`/library?folder=${encodeURIComponent(f)}`} className="foldt">
                <Icon k={ICON[f]} />
                <b>{f}</b>
                <small>{n} {n === 1 ? "file" : "files"}</small>
              </Link>
            );
          })}
        </div>
      </>
    );
  }
  const inFolder = files.filter((x) => x.folder === folder);
  const groups = SUBGROUPS[folder];
  return (
    <>
      <Link className="back" href="/library">← Library</Link>
      <div className="head"><h1>{folder}</h1>{isAdmin && <Upload folder={folder} />}</div>
      {isAdmin && folder === "Brand" && (
        <Link href="/brand" className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, textDecoration: "none", marginBottom: 18 }}>
          <span><b style={{ fontWeight: 500 }}>The Heart of ROAR</b><span className="mut" style={{ display: "block" }}>Brand questions and answers</span></span><span>→</span>
        </Link>
      )}
      {groups ? groups.map((g) => (
        <div key={g} style={{ marginBottom: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h2 style={{ margin: 0 }}>{g}</h2>
            {folder === "Media Kit" && inFolder.some((x) => (x.subgroup || groups[0]) === g && x.storage_path) && <a className="btn b-ln" href={`/files/zip?folder=${encodeURIComponent(folder)}&g=${encodeURIComponent(g)}`}>Download All</a>}
          </div>
          <div className="card lcard"><FileList files={inFolder.filter((x) => (x.subgroup || groups[0]) === g)} admin={isAdmin} /></div>
        </div>
      )) : <div className="card lcard"><FileList files={inFolder} admin={isAdmin} /></div>}
    </>
  );
}
