import { deleteFile } from "@/app/(app)/library/actions";
import { fileType, type FileRow } from "@/lib/files";

export function FileList({ files, admin, sub }: { files: FileRow[]; admin: boolean; sub?: (f: FileRow) => string | null }) {
  if (!files.length) return <div className="empty">Nothing here yet.</div>;
  return (
    <>
      {files.map((f) => (
        <div className="lrow" key={f.id}>
          <span className="ic">{fileType(f)}</span>
          <a className="grow" href={`/files/${f.id}`} target="_blank" rel="noreferrer" style={{ textDecoration: "none", color: "inherit" }}>
            {f.title}{sub?.(f) && <><br /><span className="mut" style={{ fontWeight: 400 }}>{sub(f)}</span></>}
          </a>
          {admin && <form action={deleteFile.bind(null, f.id)}><button className="lnk" style={{ fontSize: 13 }} aria-label={`Delete ${f.title}`}>Delete</button></form>}
        </div>
      ))}
    </>
  );
}
