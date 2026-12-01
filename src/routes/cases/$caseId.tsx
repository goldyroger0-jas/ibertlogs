import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { isUnauthorized, type CaseRow } from "@/lib/ibert-model";
import { deleteCase, getCase, saveCase } from "@/lib/ibert.functions";
import { usePeriod } from "@/lib/period";
import { AuthedPage, PageTitle } from "@/components/shell";
import { CaseForm } from "@/components/case-form";

export const Route = createFileRoute("/cases/$caseId")({
  component: EditCasePage,
  head: () => ({ meta: [{ title: "Case · IBERT Log" }] }),
});

function EditCasePage() {
  return (
    <AuthedPage>
      <EditCaseBody />
    </AuthedPage>
  );
}

function EditCaseBody() {
  const { caseId } = Route.useParams();
  const navigate = useNavigate();
  const bump = usePeriod((state) => state.bump);
  const [row, setRow] = useState<CaseRow | null | undefined>(undefined);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    getCase({ data: { id: caseId } })
      .then((result) => {
        if (!cancel) setRow(result);
      })
      .catch((reason: unknown) => {
        if (cancel) return;
        if (isUnauthorized(reason)) setDenied(true);
        else setError("The case could not be opened.");
      });
    return () => {
      cancel = true;
    };
  }, [caseId]);

  if (denied) return <RedirectToSignIn />;

  return (
    <div>
      <PageTitle
        kicker="Cases handled"
        title={row?.patient_name || "Case"}
        action={
          <Link to="/cases" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy">
            All cases
          </Link>
        }
      />
      {error ? <p className="text-sm text-rescue">{error}</p> : null}
      {row === undefined && !error ? <p className="text-sm text-muted">Loading case…</p> : null}
      {row === null ? <p className="text-sm text-muted">This case is not on this account.</p> : null}
      {row ? (
        <CaseForm
          key={row.id}
          initial={row}
          onSave={async (input) => {
            const result = await saveCase({ data: { ...input, id: row.id } });
            if (result.ok) bump();
            return result;
          }}
          onDelete={async () => {
            const result = await deleteCase({ data: { id: row.id } });
            if (result.ok) {
              bump();
              await navigate({ to: "/cases" });
            }
          }}
        />
      ) : null}
    </div>
  );
}
