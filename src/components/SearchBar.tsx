interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  loading?: boolean;
}

export default function SearchBar({ value, onChange, loading }: SearchBarProps) {
  return (
    <div className="flex items-center rounded-full border border-caley-border bg-caley-surface px-4 py-1 shadow-sm focus-within:border-caley-blue">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-caley-muted" aria-hidden="true">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path d="m20 20-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        autoFocus
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search files and sheet contents…"
        className="flex-1 bg-transparent px-3 py-2.5 text-caley-ink placeholder:text-caley-muted focus:outline-none"
        aria-label="Search resources"
      />
      {loading && (
        <div
          className="h-4 w-4 animate-spin rounded-full border-2 border-caley-border border-t-caley-blue"
          role="status"
          aria-label="Searching"
        />
      )}
    </div>
  );
}
