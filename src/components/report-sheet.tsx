import {
  buildSummary,
  composeData,
  countMarks,
  formatLong,
  formatMdY,
  rangeLabel,
  reportKind,
  reportTitle,
  sortByDate,
  sumSummary,
  timeSortKey,
  type ActivityRow,
  type BpRow,
  type CaseRow,
  type DocRow,
  type Settings,
  type SugarRow,
  type TripRow,
} from "@/lib/ibert-model";

export function CaseSummary({ cases }: { cases: Pick<CaseRow, "focus" | "sex">[] }) {
  const rows = buildSummary(cases);
  const totals = sumSummary(rows);
  const showU = totals.unspecified > 0;
  if (!rows.length) return <p className="text-sm text-muted">No cases in this period yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="report-table min-w-[36rem] font-sans">
        <thead>
          <tr>
            <th>Nature of case</th>
            <th>Male</th>
            <th>Female</th>
            {showU ? <th>Unspecified</th> : null}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.focus}>
              <td>{row.focus}</td>
              <td className="text-center tabular-nums">{row.male || ""}</td>
              <td className="text-center tabular-nums">{row.female || ""}</td>
              {showU ? <td className="text-center tabular-nums">{row.unspecified || ""}</td> : null}
              <td className="text-center font-semibold tabular-nums">{row.total}</td>
            </tr>
          ))}
          <tr>
            <td className="font-semibold">Total</td>
            <td className="text-center font-semibold tabular-nums">{totals.male}</td>
            <td className="text-center font-semibold tabular-nums">{totals.female}</td>
            {showU ? <td className="text-center font-semibold tabular-nums">{totals.unspecified}</td> : null}
            <td className="text-center font-semibold tabular-nums">{totals.total}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Letterhead({ settings }: { settings: Settings }) {
  return (
    <header className="text-center">
      <p className="font-serif text-sm">{settings.republic_line}</p>
      <p className="text-sm">{settings.region}</p>
      <p className="mt-1 font-serif text-base font-bold">{settings.barangay_line}</p>
      <p className="text-sm">{settings.city}</p>
    </header>
  );
}

function DarBlock({ label, text }: { label: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="dar">
      <p className="whitespace-pre-wrap">
        <span className="mr-2 font-bold">{label}</span>
        {text}
      </p>
    </div>
  );
}

export function ReportSheet({
  settings,
  from,
  to,
  cases,
  bp,
  sugar,
  trips,
  activities,
  docs,
}: {
  settings: Settings;
  from: string;
  to: string;
  cases: CaseRow[];
  bp: BpRow[];
  sugar: SugarRow[];
  trips: TripRow[];
  activities: ActivityRow[];
  docs: DocRow[];
}) {
  const orderedCases = sortByDate(cases, (row) => row.case_date);
  const orderedBp = sortByDate(bp, (row) => row.reading_date);
  const orderedSugar = sortByDate(sugar, (row) => row.reading_date);
  const orderedTrips = sortByDate(trips, (row) => row.trip_date, (row) => timeSortKey(row.time_label));
  const orderedActivities = sortByDate(activities, (row) => row.activity_date);
  const orderedDocs = sortByDate(docs, (row) => row.doc_date);
  const marks = countMarks(orderedBp);
  const period = rangeLabel(from, to);
  const kind = reportKind(from, to);
  const submitting =
    kind === "annual"
      ? `Submitting herewith is the Annual Accomplishment Report of the ${settings.team_name} for ${from.slice(0, 4)}.`
      : kind === "quarterly"
        ? `Submitting herewith is the Quarterly Accomplishment Report of the ${settings.team_name} for the period of ${period}.`
        : `Submitting herewith is the Accomplishment Report of the ${settings.team_name} for the period of ${period}.`;
  let lastTripDate = "";

  return (
    <article className="sheet mx-auto max-w-5xl bg-sheet px-4 py-8 text-ink sm:px-8">
      <Letterhead settings={settings} />
      <h1 className="mt-4 text-center font-serif text-xl font-bold">{reportTitle(from, to)}</h1>
      <div className="mt-6 text-sm leading-6">
        <p>
          To: <span className="font-semibold">{settings.addressee_name}</span>
        </p>
        <p className="pl-8">{settings.addressee_title}</p>
        <p className="pl-8">{settings.addressee_place}</p>
        <p className="mt-4">{settings.salutation}</p>
        <p className="mt-4 text-pretty">{submitting}</p>
      </div>

      <h2 className="mt-8 text-center text-sm font-bold tracking-widest">CASES HANDLED</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="report-table min-w-[52rem]">
          <thead>
            <tr>
              <th className="w-8"> </th>
              <th>Name of patient and address</th>
              <th>Age (y/o)</th>
              <th>Place visited</th>
              <th>Focus</th>
              <th>Data, action and response</th>
              <th>History / diagnosis / medication</th>
            </tr>
          </thead>
          <tbody>
            {orderedCases.length === 0 ? (
              <tr>
                <td colSpan={7}>No cases were recorded in this period.</td>
              </tr>
            ) : (
              orderedCases.map((row, index) => (
                <tr key={row.id}>
                  <td className="text-center tabular-nums">{index + 1}.</td>
                  <td>
                    <p className="font-semibold">{row.patient_name}</p>
                    {row.address ? <p>{row.address}</p> : null}
                    {row.date_note.startsWith("Day not written") ? null : (
                      <p className="text-muted">{formatMdY(row.case_date)}</p>
                    )}
                  </td>
                  <td className="text-center tabular-nums">{row.age}</td>
                  <td>{row.place_visited}</td>
                  <td>{row.focus}</td>
                  <td>
                    <DarBlock label="D" text={composeData(row)} />
                    <DarBlock label="A" text={row.action_text} />
                    <DarBlock label="R" text={row.response_text} />
                  </td>
                  <td className="whitespace-pre-wrap">{row.history_text}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-center text-sm font-bold tracking-widest">SUMMARY OF CASES</h2>
      <div className="mt-3">
        <CaseSummary cases={orderedCases} />
      </div>

      <h2 className="mt-8 text-center text-sm font-bold tracking-widest">OTHER ACTIVITIES</h2>
      {orderedActivities.length === 0 ? (
        <p className="mt-3 text-sm">No other activities were recorded in this period.</p>
      ) : (
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm">
          {orderedActivities.map((row) => (
            <li key={row.id} className="whitespace-pre-wrap text-pretty">
              {row.details}
            </li>
          ))}
        </ol>
      )}

      <h2 className="mt-8 text-center text-sm font-bold tracking-widest">BLOOD PRESSURE</h2>
      <p className="text-center text-xs">{period}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="report-table min-w-[40rem]">
          <thead>
            <tr>
              <th>Patient</th>
              {settings.show_monitor_names ? <th>Name</th> : null}
              <th>Age</th>
              <th>Male (M) or female (F)</th>
              <th>Blood pressure mmHg</th>
              <th>Normal (N), below normal (BN), above normal (AN)</th>
            </tr>
          </thead>
          <tbody>
            {orderedBp.length === 0 ? (
              <tr>
                <td colSpan={settings.show_monitor_names ? 6 : 5}>No blood pressure readings in this period.</td>
              </tr>
            ) : (
              orderedBp.map((row, index) => (
                <tr key={row.id}>
                  <td className="text-center tabular-nums">{index + 1}.</td>
                  {settings.show_monitor_names ? <td>{row.patient_name}</td> : null}
                  <td className="text-center tabular-nums">{row.age}</td>
                  <td className="text-center">{row.sex}</td>
                  <td className="text-center tabular-nums">
                    {row.systolic}/{row.diastolic}
                  </td>
                  <td className="text-center">{row.classification}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {orderedBp.length > 0 ? (
        <p className="mt-2 text-xs">
          Above normal {marks.AN} · Normal {marks.N} · Below normal {marks.BN}. Above normal means the top number is
          130 or more, or the bottom number is 90 or more, unless the mark was overridden.
        </p>
      ) : null}

      <h2 className="mt-8 text-center text-sm font-bold tracking-widest">BLOOD SUGAR</h2>
      <p className="text-center text-xs">{period}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="report-table min-w-[36rem]">
          <thead>
            <tr>
              <th>Patient</th>
              {settings.show_monitor_names ? <th>Name</th> : null}
              <th>Age</th>
              <th>Male (M) or female (F)</th>
              <th>Blood sugar mg/dL</th>
            </tr>
          </thead>
          <tbody>
            {orderedSugar.length === 0 ? (
              <tr>
                <td colSpan={settings.show_monitor_names ? 5 : 4}>No blood sugar checks in this period.</td>
              </tr>
            ) : (
              orderedSugar.map((row, index) => (
                <tr key={row.id}>
                  <td className="text-center tabular-nums">{index + 1}.</td>
                  {settings.show_monitor_names ? <td>{row.patient_name}</td> : null}
                  <td className="text-center tabular-nums">{row.age}</td>
                  <td className="text-center">{row.sex}</td>
                  <td className="text-center tabular-nums">{row.mg_dl}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {orderedDocs.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-center text-sm font-bold tracking-widest">DOCUMENTATION</h2>
          <div className="mt-4 space-y-6">
            {orderedDocs.map((doc) => (
              <figure key={doc.id} className="keep">
                <figcaption className="text-sm font-semibold">{doc.caption}</figcaption>
                {doc.images.length > 0 ? (
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {doc.images.map((src, imageIndex) => (
                      <img
                        key={`${doc.id}-${imageIndex}`}
                        src={src}
                        alt={doc.caption}
                        className="w-full border border-line"
                      />
                    ))}
                  </div>
                ) : null}
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      <section className="itinerary-break mt-10">
        <Letterhead settings={settings} />
        <h2 className="mt-4 text-center font-serif text-lg font-bold">{settings.itinerary_title}</h2>
        <p className="text-center text-sm font-semibold">PLATE NO. {settings.plate_number}</p>
        <p className="text-center text-sm">FOR THE PERIOD OF {formatLong(from).toUpperCase()} TO {formatLong(to).toUpperCase()}.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="report-table min-w-[40rem]">
            <thead>
              <tr>
                <th>Date</th>
                <th>Place visited</th>
                <th>Time</th>
                <th>Passenger</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {orderedTrips.length === 0 ? (
                <tr>
                  <td colSpan={5}>No trips were recorded in this period.</td>
                </tr>
              ) : (
                orderedTrips.map((row) => {
                  const showDate = row.trip_date !== lastTripDate;
                  lastTripDate = row.trip_date;
                  return (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap tabular-nums">{showDate ? formatMdY(row.trip_date) : ""}</td>
                      <td>{row.place_visited}</td>
                      <td className="whitespace-nowrap">{row.time_label}</td>
                      <td>{row.passenger}</td>
                      <td>{row.purpose}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="keep mt-10 text-sm">
        <p className="font-semibold">Prepared by:</p>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {settings.prepared_by.map((person) => (
            <div key={`${person.name}-${person.role}`} className="text-center">
              <p className="border-t border-ink pt-2 font-semibold">{person.name}</p>
              <p className="text-xs">{person.role}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-12 max-w-xs text-center">
          <p className="font-semibold">Approved by:</p>
          <p className="mt-10 border-t border-ink pt-2 font-semibold">{settings.approved_by_name}</p>
          <p className="text-xs">{settings.approved_by_title}</p>
        </div>
      </section>
    </article>
  );
}
