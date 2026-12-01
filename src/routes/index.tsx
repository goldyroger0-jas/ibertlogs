import { createFileRoute, Link } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { countMarks, formatMdY, rangeLabel } from "@/lib/ibert-model";
import { AuthedPage, PageTitle, usePeriodData } from "@/components/shell";
import { Button } from "@/components/ui";
import { CaseSummary } from "@/components/report-sheet";

export const Route = createFileRoute("/")({
  component: BoardPage,
  head: () => ({ meta: [{ title: "Board · IBERT Log" }] }),
});

function BoardPage() {
  return (
    <AuthedPage>
      <BoardBody />
    </AuthedPage>
  );
}

function BoardBody() {
  const { data, error, denied, invalid, from, to } = usePeriodData();
  if (denied) return <RedirectToSignIn />;
  const marks = data ? countMarks(data.bp) : null;

  return (
    <div>
      <PageTitle
        kicker="Irisan Barangay"
        title="Accomplishment board"
        action={
          <Link to="/cases/new">
            <Button>New case</Button>
          </Link>
        }
      />
      <p className="mb-6 max-w-2xl text-pretty text-muted">
        Enter the cases, vitals, trips, and activities for {rangeLabel(from, to)}. Open the report when it is time to
        print the accomplishment report for the Punong Barangay.
      </p>
      {invalid ? <p className="text-sm text-rescue">Fix the reporting period above.</p> : null}
      {error ? <p className="text-sm text-rescue">{error}</p> : null}
      {!data && !error && !invalid ? <p className="text-sm text-muted">Loading this period…</p> : null}
      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Cases" value={data.cases.length} />
            <Stat label="Blood pressure" value={data.bp.length} />
            <Stat label="Blood sugar" value={data.sugar.length} />
            <Stat label="Vehicle trips" value={data.trips.length} />
          </div>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section>
              <h2 className="font-serif text-xl">Summary of cases</h2>
              <div className="mt-3">
                <CaseSummary cases={data.cases} />
              </div>
            </section>
            <section>
              <h2 className="font-serif text-xl">Blood pressure marks</h2>
              <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line">
                <Mark label="Above normal" value={marks?.AN ?? 0} tone="rescue" />
                <Mark label="Normal" value={marks?.N ?? 0} tone="navy" />
                <Mark label="Below normal" value={marks?.BN ?? 0} tone="ink" />
              </dl>
              <p className="mt-3 text-sm text-muted">
                {data.activities.length} other {data.activities.length === 1 ? "activity" : "activities"} ·{" "}
                {data.docs.length} documentation {data.docs.length === 1 ? "note" : "notes"}
              </p>
              <p className="mt-4 text-sm text-muted">
                The printed accomplishment report uses the cases, vitals, trips, and activities in this period.
              </p>
            </section>
          </div>
          <section className="mt-8">
            <h2 className="font-serif text-xl">Cases this period</h2>
            {data.cases.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No cases yet. Add the first run of the period.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
                {data.cases.slice(0, 8).map((row) => (
                  <li key={row.id}>
                    <Link
                      to="/cases/$caseId"
                      params={{ caseId: row.id }}
                      className="flex min-h-11 flex-col gap-0.5 px-4 py-3 hover:bg-navy-soft sm:flex-row sm:items-baseline sm:justify-between"
                    >
                      <span>
                        <span className="font-semibold">{row.patient_name}</span>
                        <span className="text-muted"> · {row.focus}</span>
                      </span>
                      <span className="text-sm text-muted">
                        {formatMdY(row.case_date)}
                        {row.place_visited ? ` · ${row.place_visited}` : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-card px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</p>
      <p className="mt-1 font-serif text-3xl tabular-nums">{value}</p>
    </div>
  );
}

function Mark({ label, value, tone }: { label: string; value: number; tone: "rescue" | "navy" | "ink" }) {
  const color = tone === "rescue" ? "text-rescue" : tone === "navy" ? "text-navy" : "text-ink";
  return (
    <div className="bg-card px-3 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`font-serif text-2xl tabular-nums ${color}`}>{value}</dd>
    </div>
  );
}
