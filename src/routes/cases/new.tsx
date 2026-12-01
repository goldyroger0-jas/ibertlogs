import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthedPage, PageTitle } from "@/components/shell";
import { CaseForm } from "@/components/case-form";
import { defaultDate, emptyCase } from "@/lib/ibert-model";
import { saveCase } from "@/lib/ibert.functions";
import { usePeriod } from "@/lib/period";

export const Route = createFileRoute("/cases/new")({
  component: NewCasePage,
  head: () => ({ meta: [{ title: "New case · IBERT Log" }] }),
});

function NewCasePage() {
  return (
    <AuthedPage>
      <NewCaseBody />
    </AuthedPage>
  );
}

function NewCaseBody() {
  const navigate = useNavigate();
  const from = usePeriod((state) => state.from);
  const to = usePeriod((state) => state.to);
  const bump = usePeriod((state) => state.bump);
  const initial = emptyCase(defaultDate(from, to));

  return (
    <div>
      <PageTitle kicker="Cases handled" title="New case" />
      <CaseForm
        initial={initial}
        onSave={async (input) => {
          const result = await saveCase({ data: input });
          if (result.ok) {
            bump();
            await navigate({ to: "/cases/$caseId", params: { caseId: result.id }, replace: true });
          }
          return result;
        }}
      />
    </div>
  );
}
