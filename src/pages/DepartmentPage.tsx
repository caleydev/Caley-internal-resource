import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import { useAuth } from "@/auth/AuthProvider";
import { listDocumentsByDepartment } from "@/lib/documents";
import { formatDate } from "@/lib/format";
import type { Document } from "@/lib/types";

export default function DepartmentPage() {
  const { slug } = useParams<{ slug: string }>();
  const { departments } = useAuth();

  // Only departments the user belongs to are in context — so this also acts as
  // an authorization check. RLS is still the real gate on the data itself.
  const dept = departments.find((d) => d.slug === slug);

  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dept) return;
    let active = true;
    setLoading(true);
    listDocumentsByDepartment(dept.id)
      .then((d) => {
        if (active) {
          setDocs(d);
          setError(null);
        }
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dept]);

  return (
    <div className="min-h-full flex flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <Link to="/" className="text-sm font-medium text-caley-blue hover:underline">
          ← All departments
        </Link>

        {!dept ? (
          <p className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            You don't have access to this department, or it doesn't exist.
          </p>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-caley-navy">
              {dept.name}
            </h1>

            {loading ? (
              <p className="mt-6 text-sm text-caley-muted">Loading…</p>
            ) : error ? (
              <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : docs.length === 0 ? (
              <p className="mt-6 text-sm text-caley-muted">
                No resources indexed for this department yet.
              </p>
            ) : (
              <ul className="mt-6 space-y-2">
                {docs.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-caley-border bg-caley-surface p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-caley-navy">{doc.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-caley-muted">
                        {doc.folder_path && <span className="truncate">{doc.folder_path}</span>}
                        <span>Last edited {formatDate(doc.last_modified)}</span>
                      </div>
                    </div>
                    {doc.drive_url && (
                      <a
                        href={doc.drive_url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-full border border-caley-border px-3 py-1.5 text-xs font-medium text-caley-navy transition hover:bg-caley-bg"
                      >
                        Open in Drive ↗
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
}
