import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { countDocumentsByDepartment } from "@/lib/documents";

export default function DepartmentGrid() {
  const { departments } = useAuth();
  const [counts, setCounts] = useState<Record<string, number | null>>({});

  useEffect(() => {
    let active = true;
    // Initialize to null (loading) then resolve each count.
    setCounts(Object.fromEntries(departments.map((d) => [d.id, null])));
    departments.forEach(async (d) => {
      const n = await countDocumentsByDepartment(d.id);
      if (active) setCounts((prev) => ({ ...prev, [d.id]: n }));
    });
    return () => {
      active = false;
    };
  }, [departments]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {departments.map((dept) => {
        const count = counts[dept.id];
        return (
          <Link
            key={dept.id}
            to={`/dept/${dept.slug}`}
            className="group rounded-xl border border-caley-border bg-caley-surface p-6 shadow-sm transition hover:border-caley-blue hover:shadow"
          >
            <div className="text-base font-semibold text-caley-navy group-hover:text-caley-blue-dark">
              {dept.name}
            </div>
            <div className="mt-1 text-sm text-caley-muted">
              {count === null || count === undefined
                ? "Counting…"
                : `${count} ${count === 1 ? "resource" : "resources"}`}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
