import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Navigation, Plus } from "lucide-react";
import { RedirectToSignIn, UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { isUnauthorized, last30, rangeLabel, SAMPLE_PERIOD, thisMonth, thisQuarter, thisYear, type PeriodData } from "@/lib/ibert-model";
import { loadPeriod } from "@/lib/ibert.functions";
import { usePeriod } from "@/lib/period";

const NAV = [
  ["/", "Board"],
  ["/cases", "Cases"],
  ["/crew", "Crew"],
] as const;

export function BootScreen() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6 text-ink">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-md bg-navy text-card">
          <Plus className="size-5" aria-hidden />
        </span>
        <div>
          <p className="font-serif text-xl leading-none">IBERT Log</p>
          <p className="mt-1 text-sm text-muted">Opening the accomplishment log…</p>
        </div>
      </div>
    </main>
  );
}

export function AuthedPage({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  const hydrate = usePeriod((state) => state.hydrate);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    hydrate();
    setMounted(true);
  }, [hydrate]);
  if (!mounted || isPending) return <BootScreen />;
  if (!user) return <RedirectToSignIn />;
  return <AppShell>{children}</AppShell>;
}

function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const from = usePeriod((state) => state.from);
  const to = usePeriod((state) => state.to);
  const setPeriod = usePeriod((state) => state.setPeriod);
  const invalid = Boolean(from && to && from > to);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="h-1 bg-navy" />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-navy text-card">
              <Plus className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-serif text-lg leading-none">IBERT Log</span>
              <span className="mt-1 hidden text-xs text-muted sm:block">Irisan emergency & transport records</span>
            </span>
          </Link>
          <div className="ml-auto">
            <UserButton />
          </div>
          <nav className="order-3 flex w-full gap-1 overflow-x-auto" aria-label="Sections">
            {NAV.map(([href, label]) => {
              const active = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  to={href}
                  className={`inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-semibold ${
                    active ? "border-navy text-ink" : "border-transparent text-muted"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-end sm:px-6">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold uppercase tracking-widest text-muted">
              From
              <input
                className="control control-focus min-h-11 rounded-md border border-line bg-card px-3 text-sm normal-case text-ink"
                type="date"
                value={from}
                onChange={(event) => setPeriod(event.target.value, to)}
              />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold uppercase tracking-widest text-muted">
              To
              <input
                className="control control-focus min-h-11 rounded-md border border-line bg-card px-3 text-sm normal-case text-ink"
                type="date"
                value={to}
                onChange={(event) => setPeriod(from, event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <PeriodChip label="This month" onClick={() => setPeriod(thisMonth().from, thisMonth().to)} />
              <PeriodChip label="30 days" onClick={() => setPeriod(last30().from, last30().to)} />
              <PeriodChip label="This quarter" onClick={() => setPeriod(thisQuarter().from, thisQuarter().to)} />
              <PeriodChip label="This year" onClick={() => setPeriod(thisYear().from, thisYear().to)} />
              <PeriodChip
                label="Oct 24–Nov 25"
                onClick={() => setPeriod(SAMPLE_PERIOD.from, SAMPLE_PERIOD.to)}
              />
            </div>
          </div>
          <p className="mx-auto max-w-6xl px-4 pb-3 text-xs text-muted sm:px-6">
            {invalid ? (
              <span className="text-rescue">The start date is after the end date.</span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Navigation className="size-3.5" aria-hidden />
                Reporting period: {rangeLabel(from, to)}. Every list and the printed report use these dates.
              </span>
            )}
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</div>
    </div>
  );
}

export function usePeriodData() {
  const from = usePeriod((state) => state.from);
  const to = usePeriod((state) => state.to);
  const ready = usePeriod((state) => state.ready);
  const tick = usePeriod((state) => state.tick);
  const [data, setData] = useState<PeriodData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const invalid = ready && from > to;

  useEffect(() => {
    if (!ready || invalid) return;
    let cancel = false;
    setError(null);
    loadPeriod({ data: { from, to } })
      .then((result) => {
        if (!cancel) setData(result);
      })
      .catch((reason: unknown) => {
        if (cancel) return;
        if (isUnauthorized(reason)) setDenied(true);
        else setError("The log could not be loaded.");
      });
    return () => {
      cancel = true;
    };
  }, [ready, from, to, tick, invalid]);

  return { data, error, denied, invalid, from, to, ready };
}

export function PageTitle({
  kicker,
  title,
  action,
}: {
  kicker: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">{kicker}</p>
        <h1 className="mt-1 font-serif text-3xl text-ink">{title}</h1>
      </div>
      {action}
    </div>
  );
}

function PeriodChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center rounded-md border border-line bg-card px-3 text-sm font-semibold text-ink"
    >
      {label}
    </button>
  );
}
