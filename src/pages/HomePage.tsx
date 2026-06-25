import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import SearchBar from "@/components/SearchBar";
import SearchResults from "@/components/SearchResults";
import DepartmentGrid from "@/components/DepartmentGrid";
import { searchDocuments } from "@/lib/search";
import { useDebounced } from "@/hooks/useDebounced";
import type { SearchResult } from "@/lib/types";

export default function HomePage() {
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query, 250);

  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searching = debounced.trim().length > 0;

  useEffect(() => {
    let active = true;
    const q = debounced.trim();
    if (!q) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    searchDocuments(q)
      .then((r) => {
        if (!active) return;
        setResults(r);
        setError(null);
      })
      .catch((e: Error) => {
        if (!active) return;
        setResults([]);
        setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debounced]);

  return (
    <div className="min-h-full flex flex-col">
      <AppHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-6 pt-16 pb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-caley-navy sm:text-4xl">
            Find any Caley resource, fast.
          </h1>
          <p className="mt-3 text-caley-muted">
            Search Drive files and the contents of Sheets across your department.
          </p>
          <div className="mt-8">
            <SearchBar value={query} onChange={setQuery} loading={loading} />
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-6 pb-24">
          {searching ? (
            <SearchResults
              results={results}
              loading={loading}
              error={error}
              query={debounced.trim()}
            />
          ) : (
            <>
              <h2 className="mb-4 text-center text-lg font-semibold text-caley-navy">
                Browse by department
              </h2>
              <DepartmentGrid />
            </>
          )}
        </section>
      </main>

      <footer className="border-t border-caley-border bg-caley-surface">
        <div className="mx-auto max-w-5xl px-6 py-4 text-sm text-caley-muted">
          Caley Insurance — internal use only.
        </div>
      </footer>
    </div>
  );
}
