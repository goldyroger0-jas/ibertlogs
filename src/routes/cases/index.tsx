import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { formatMdY, sexLabel } from "@/lib/ibert-model";
import { AuthedPage, PageTitle, usePeriodData } from "@/components/shell";
import { Button } from "@/components/ui";

export const Route = createFileRoute("/cases/")({
  component: CasesPage,
  head: () => ({ meta: [{ title: "Cases · IBERT Log" }] }),
});

function CasesPage() {
  return (
    <AuthedPage>
      <CasesBody />
    </AuthedPage>
  );
}

function CasesBody() {
  const { data, error, denied, invalid } = usePeriodData();
  const [query, setQuery] = useState("");
  const cases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data) return [];
    if (!q) return data.cases;
    return data.cases.filter((row) =>
      [row.patient_name, row.address, row.focus, row.place_visited].join(" ").toLowerCase().includes(q),
    );
  }, [data, query]);

  if (denied) return <RedirectToSignIn />;

  return (
    <div>
      <PageTitle
        kicker="Cases handled"
        title="Patient cases"
        action={
          <Link to="/cases/new">
            <Button>New case</Button>
          </Link>
        }
      />
      <input
        className="control control-focus mb-4 min-h-11 w-full rounded-md border border-line bg-card px-3 text-sm"
        value={query}
        placeholder="Search name, purok, focus, or place"
        onChange={(event) => setQuery(event.target.value)}
      />
      {invalid ? <p className="text-sm text-rescue">Fix the reporting period above.</p> : null}
      {error ? <p className="text-sm text-rescue">{error}</p> : null}
      {!data && !error && !invalid ? <p className="text-sm text-muted">Loading cases…</p> : null}
      {data && cases.length === 0 ? (
        <p className="text-sm text-muted">No cases match this period{query ? " and search" : ""}.</p>
      ) : null}
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
        {cases.map((row) => (
          <li key={row.id}>
            <Link
              to="/cases/$caseId"
              params={{ caseId: row.id }}
              className="block min-h-11 px-4 py-3 hover:bg-navy-soft"
            >
              <span className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{row.patient_name}</span>
                <span className="text-sm tabular-nums text-muted">{formatMdY(row.case_date)}</span>
              </span>
              <span className="mt-1 block text-sm text-muted">
                {row.focus}
                {row.place_visited ? ` · ${row.place_visited}` : ""}
                {row.age ? ` · ${row.age} y/o` : ""} · {sexLabel(row.sex)}
                {row.address ? ` · ${row.address}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
