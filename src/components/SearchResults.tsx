import type { SearchResult } from "@/lib/types";
import { formatDate } from "@/lib/format";
import Highlight from "./Highlight";

interface Props {
  results: SearchResult[];
  loading: boolean;
  error: string | null;
  query: string;
}

export default function SearchResults({ results, loading, error, query }: Props) {
  if (error) {
    return (
      <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
    );
  }

  if (loading && results.length === 0) {
    return <p className="text-sm text-caley-muted">Searching…</p>;
  }

  if (!loading && results.length === 0) {
    return (
      <p className="text-sm text-caley-muted">
        No results for “{query}”.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {results.map((r, i) => (
        <li
          key={`${r.document_id}-${r.tab_name ?? "name"}-${i}`}
          className="rounded-xl border border-caley-border bg-caley-surface p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold text-caley-navy">{r.name}</span>
                {r.tab_name && (
                  <span className="shrink-0 rounded-full bg-caley-blue/10 px-2 py-0.5 text-xs font-medium text-caley-blue-dark">
                    {r.tab_name}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-caley-ink/90">
                <Highlight text={r.snippet} />
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-caley-muted">
                {r.owner_email && <span>{r.owner_email}</span>}
                <span>Last edited {formatDate(r.last_modified)}</span>
              </div>
            </div>
            {r.drive_url && (
              <a
                href={r.drive_url}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-full border border-caley-border px-3 py-1.5 text-xs font-medium text-caley-navy transition hover:bg-caley-bg"
              >
                Open in Drive ↗
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
