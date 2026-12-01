export const FOCUS_PRESETS = [
  "Safe Transport",
  "Safe Transport (Referral from IHDC)",
  "Safe Transport (Elevated Blood Pressure)",
  "MVA",
  "IV Cannulation and Medication Administration",
  "Epistaxis",
  "Chest Pain",
  "Faint",
] as const;

export const PLACE_PRESETS = [
  "BGHMC",
  "BGHMC – ER",
  "BGHMC – OPD",
  "BGHMC – Cancer Center",
  "BeGH",
  "IHDC",
  "SLU-SHMC",
] as const;

export const PASSENGER_PRESETS = [
  "IBERT",
  "IBERT/IBPAT",
  "IBPAT",
  "IHC staff",
  "CSWD",
  "Senior citizens",
] as const;

export type Sex = "" | "M" | "F" | "U";
export type Mark = "" | "N" | "BN" | "AN";

export type Signatory = { name: string; role: string };

export type Settings = {
  republic_line: string;
  region: string;
  barangay_line: string;
  city: string;
  team_name: string;
  addressee_name: string;
  addressee_title: string;
  addressee_place: string;
  salutation: string;
  plate_number: string;
  itinerary_title: string;
  approved_by_name: string;
  approved_by_title: string;
  prepared_by: Signatory[];
  show_monitor_names: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  republic_line: "Republic of the Philippines",
  region: "Cordillera Administrative Region",
  barangay_line: "IRISAN BARANGAY",
  city: "Baguio City",
  team_name: "IRISAN BARANGAY EMERGENCY RESPONSE TEAM (IBERT)",
  addressee_name: "Hon. ARTHUR D. CARLOS",
  addressee_title: "Punong Barangay",
  addressee_place: "Irisan, Baguio City",
  salutation: "Sir:",
  plate_number: "SYA 2732",
  itinerary_title: "BDRRMC ITINERARY REPORT",
  approved_by_name: "HON. ARTHUR D. CARLOS",
  approved_by_title: "Punong Barangay",
  prepared_by: [
    { name: "TRACY L. DADA-AN", role: "IBERT Team Leader" },
    { name: "MARJORIE D. AYOMEN", role: "Staff" },
    { name: "ARNULFO M. MAGANES", role: "Staff" },
    { name: "JEFFRY C. BINABISE", role: "Staff" },
    { name: "DELIA B. BALONG", role: "Staff" },
    { name: "FERDINAND D. SANTIAGO", role: "Staff" },
    { name: "BRYAN BERT D. BINIAHAN", role: "BDR Driver" },
  ],
  show_monitor_names: false,
};

export type CaseRow = {
  id: string;
  created_at: string;
  case_date: string;
  patient_name: string;
  address: string;
  age: string;
  sex: Sex;
  place_visited: string;
  focus: string;
  data_text: string;
  action_text: string;
  response_text: string;
  history_text: string;
  bp: string;
  pr: string;
  rr: string;
  spo2: string;
  date_note: string;
};

export type CaseInput = Omit<CaseRow, "id" | "created_at"> & { id: string | null };

export type BpRow = {
  id: string;
  created_at: string;
  reading_date: string;
  patient_name: string;
  age: string;
  sex: Sex;
  systolic: string;
  diastolic: string;
  classification: Mark;
};

export type BpInput = Omit<BpRow, "id" | "created_at"> & { id: string | null };

export type SugarRow = {
  id: string;
  created_at: string;
  reading_date: string;
  patient_name: string;
  age: string;
  sex: Sex;
  mg_dl: string;
};

export type SugarInput = Omit<SugarRow, "id" | "created_at"> & { id: string | null };

export type TripRow = {
  id: string;
  created_at: string;
  trip_date: string;
  place_visited: string;
  time_label: string;
  passenger: string;
  purpose: string;
};

export type TripInput = Omit<TripRow, "id" | "created_at"> & { id: string | null };

export type ActivityRow = {
  id: string;
  created_at: string;
  activity_date: string;
  time_label: string;
  details: string;
};

export type ActivityInput = Omit<ActivityRow, "id" | "created_at"> & { id: string | null };

export type DocMeta = {
  id: string;
  created_at: string;
  doc_date: string;
  caption: string;
  has_images: boolean;
};

export type DocRow = {
  id: string;
  created_at: string;
  doc_date: string;
  caption: string;
  images: string[];
};

export type DocInput = {
  id: string | null;
  doc_date: string;
  caption: string;
  images: string[];
};

export type PeriodData = {
  cases: CaseRow[];
  bp: BpRow[];
  sugar: SugarRow[];
  trips: TripRow[];
  activities: ActivityRow[];
  docs: DocMeta[];
};

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function thisMonth(now = new Date()): { from: string; to: string } {
  return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(now) };
}

export function last30(now = new Date()): { from: string; to: string } {
  const start = new Date(now);
  start.setDate(start.getDate() - 29);
  return { from: ymd(start), to: ymd(now) };
}

export function thisQuarter(now = new Date()): { from: string; to: string } {
  const startMonth = Math.floor(now.getMonth() / 3) * 3;
  return {
    from: ymd(new Date(now.getFullYear(), startMonth, 1)),
    to: ymd(new Date(now.getFullYear(), startMonth + 3, 0)),
  };
}

export function thisYear(now = new Date()): { from: string; to: string } {
  const year = now.getFullYear();
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

export const SAMPLE_PERIOD = { from: "2026-10-24", to: "2026-11-25" };

export function reportKind(from: string, to: string): "annual" | "quarterly" | "period" {
  if (!isYmd(from) || !isYmd(to) || from.slice(0, 4) !== to.slice(0, 4)) return "period";
  if (from.endsWith("-01-01") && to.endsWith("-12-31")) return "annual";
  const quarters = [
    ["01-01", "03-31"],
    ["04-01", "06-30"],
    ["07-01", "09-30"],
    ["10-01", "12-31"],
  ];
  const start = from.slice(5);
  const end = to.slice(5);
  if (quarters.some(([a, b]) => a === start && b === end)) return "quarterly";
  return "period";
}

export function reportTitle(from: string, to: string): string {
  const kind = reportKind(from, to);
  if (kind === "annual") return "ANNUAL ACCOMPLISHMENT REPORT";
  if (kind === "quarterly") return "QUARTERLY ACCOMPLISHMENT REPORT";
  return "ACCOMPLISHMENT REPORT";
}

export function defaultDate(from: string, to: string, now = new Date()): string {
  const today = ymd(now);
  if (from && to && today >= from && today <= to) return today;
  return to || today;
}

export function isYmd(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function formatLong(value: string): string {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return value;
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return value;
  return `${month} ${Number(m[3])}, ${m[1]}`;
}

export function formatMdY(value: string): string {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return value;
  return `${m[2]}-${m[3]}-${m[1]}`;
}

export function rangeLabel(from: string, to: string): string {
  if (!from && !to) return "the selected period";
  if (from === to) return formatLong(from);
  return `${formatLong(from)} to ${formatLong(to)}`;
}

export function sexLabel(sex: string): string {
  if (sex === "M") return "Male";
  if (sex === "F") return "Female";
  if (sex === "U") return "Unspecified";
  return "—";
}

export function markLabel(mark: string): string {
  if (mark === "AN") return "Above normal";
  if (mark === "BN") return "Below normal";
  if (mark === "N") return "Normal";
  return "—";
}

export function classifyBp(systolic: string, diastolic: string): Mark {
  const s = Number(systolic);
  const d = Number(diastolic);
  if (!Number.isInteger(s) || !Number.isInteger(d)) return "";
  if (s < 90 || d < 60) return "BN";
  if (s >= 130 || d >= 90) return "AN";
  return "N";
}

export function timeSortKey(label: string): number {
  const m = label.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!m) return 24 * 60 + 1;
  let h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  const ap = (m[3] ?? "").toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (!ap && h <= 11) {
    /* leave morning-looking bare hours as typed */
  }
  return h * 60 + min;
}

export function clockLabel(now = new Date()): string {
  return now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function composeData(row: Pick<CaseRow, "data_text" | "bp" | "pr" | "rr" | "spo2">): string {
  const lines: string[] = [];
  const bp = row.bp.trim();
  const pr = row.pr.trim();
  const rr = row.rr.trim();
  const spo2 = row.spo2.trim();
  if (bp) lines.push(/mmhg/i.test(bp) ? `+ BP – ${bp}` : `+ BP – ${bp} mmHg`);
  if (pr) lines.push(/bpm/i.test(pr) ? `+ PR – ${pr}` : `+ PR – ${pr} bpm`);
  if (rr) lines.push(`+ RR – ${rr}`);
  if (spo2) lines.push(spo2.includes("%") ? `+ SpO2 – ${spo2}` : `+ SpO2 – ${spo2}%`);
  const narrative = row.data_text.trim();
  if (!lines.length) return narrative;
  if (/bp|vital signs|spo2|pulse/i.test(narrative)) return narrative;
  const block = ["Vital signs as follows:", ...lines].join("\n");
  return narrative ? `${narrative}\n${block}` : block;
}

export type SummaryRow = {
  focus: string;
  male: number;
  female: number;
  unspecified: number;
  total: number;
};

export function buildSummary(cases: Pick<CaseRow, "focus" | "sex">[]): SummaryRow[] {
  const map = new Map<string, SummaryRow>();
  for (const item of cases) {
    const focus = item.focus.trim() || "Unspecified focus";
    const row = map.get(focus) ?? { focus, male: 0, female: 0, unspecified: 0, total: 0 };
    if (item.sex === "M") row.male += 1;
    else if (item.sex === "F") row.female += 1;
    else row.unspecified += 1;
    row.total += 1;
    map.set(focus, row);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.focus.localeCompare(b.focus));
}

export function sumSummary(rows: SummaryRow[]) {
  return rows.reduce(
    (acc, row) => ({
      male: acc.male + row.male,
      female: acc.female + row.female,
      unspecified: acc.unspecified + row.unspecified,
      total: acc.total + row.total,
    }),
    { male: 0, female: 0, unspecified: 0, total: 0 },
  );
}

export function countMarks(rows: Pick<BpRow, "classification">[]) {
  return {
    N: rows.filter((row) => row.classification === "N").length,
    BN: rows.filter((row) => row.classification === "BN").length,
    AN: rows.filter((row) => row.classification === "AN").length,
  };
}

export function sortByDate<T extends { created_at: string }>(
  rows: T[],
  dateOf: (row: T) => string,
  extra?: (row: T) => number,
): T[] {
  return [...rows].sort((a, b) => {
    const date = dateOf(a).localeCompare(dateOf(b));
    if (date) return date;
    const timed = (extra?.(a) ?? 0) - (extra?.(b) ?? 0);
    if (timed) return timed;
    return a.created_at.localeCompare(b.created_at);
  });
}

function clip(value: unknown, max: number, multiline = false): string {
  const raw = typeof value === "string" ? value : "";
  const clean = multiline ? raw.replace(/\r/g, "") : raw.replace(/\s+/g, " ");
  return clean.trim().slice(0, max);
}

function oneSex(value: string): Sex {
  return value === "M" || value === "F" || value === "U" ? value : "";
}

function oneMark(value: string): Mark {
  return value === "N" || value === "BN" || value === "AN" ? value : "";
}

export function validateCase(input: CaseInput): string | null {
  if (!isYmd(input.case_date)) return "Enter the date of the case.";
  if (!input.patient_name.trim()) return "Enter the patient's name.";
  if (!input.sex) return "Choose sex so the summary can count male and female.";
  if (!input.focus.trim()) return "Enter the focus, such as Safe Transport or MVA.";
  return null;
}

export function validateBp(input: BpInput): string | null {
  if (!isYmd(input.reading_date)) return "Enter the date of the reading.";
  if (!/^\d{1,3}$/.test(input.age.trim())) return "Enter age in years.";
  if (input.sex !== "M" && input.sex !== "F") return "Choose male or female.";
  const s = Number(input.systolic);
  const d = Number(input.diastolic);
  if (!Number.isInteger(s) || s < 40 || s > 300) return "Enter a systolic reading between 40 and 300.";
  if (!Number.isInteger(d) || d < 20 || d > 200) return "Enter a diastolic reading between 20 and 200.";
  if (d > s) return "The bottom number is higher than the top number. Check the reading.";
  if (!oneMark(input.classification)) return "Choose normal, above normal, or below normal.";
  return null;
}

export function validateSugar(input: SugarInput): string | null {
  if (!isYmd(input.reading_date)) return "Enter the date of the check.";
  if (!/^\d{1,3}$/.test(input.age.trim())) return "Enter age in years.";
  if (input.sex !== "M" && input.sex !== "F") return "Choose male or female.";
  const n = Number(input.mg_dl);
  if (!Number.isInteger(n) || n < 20 || n > 900) return "Enter blood sugar from 20 to 900 mg/dL.";
  return null;
}

export function validateTrip(input: TripInput): string | null {
  if (!isYmd(input.trip_date)) return "Enter the trip date.";
  if (!input.place_visited.trim()) return "Enter the places visited.";
  if (!input.passenger.trim()) return "Enter who rode, such as IBERT.";
  if (!input.purpose.trim()) return "Enter the purpose.";
  return null;
}

export function validateActivity(input: ActivityInput): string | null {
  if (!isYmd(input.activity_date)) return "Enter the activity date.";
  if (!input.details.trim()) return "Write what the team did.";
  return null;
}

export function validateDoc(input: DocInput): string | null {
  if (!isYmd(input.doc_date)) return "Enter the date of the documentation.";
  if (!input.caption.trim()) return "Write a caption.";
  if (input.images.length > 3) return "Attach up to 3 photos.";
  return null;
}

export function cleanCase(input: CaseInput): CaseInput {
  return {
    id: input.id,
    case_date: clip(input.case_date, 10),
    patient_name: clip(input.patient_name, 120),
    address: clip(input.address, 160),
    age: clip(input.age, 16),
    sex: oneSex(clip(input.sex, 1)),
    place_visited: clip(input.place_visited, 160),
    focus: clip(input.focus, 120),
    data_text: clip(input.data_text, 4000, true),
    action_text: clip(input.action_text, 4000, true),
    response_text: clip(input.response_text, 4000, true),
    history_text: clip(input.history_text, 2000, true),
    bp: clip(input.bp, 32),
    pr: clip(input.pr, 32),
    rr: clip(input.rr, 32),
    spo2: clip(input.spo2, 32),
    date_note: clip(input.date_note, 240),
  };
}

export function cleanBp(input: BpInput): BpInput {
  const systolic = clip(input.systolic, 3);
  const diastolic = clip(input.diastolic, 3);
  const classification = oneMark(input.classification) || classifyBp(systolic, diastolic);
  return {
    id: input.id,
    reading_date: clip(input.reading_date, 10),
    patient_name: clip(input.patient_name, 120),
    age: clip(input.age, 3),
    sex: oneSex(input.sex),
    systolic,
    diastolic,
    classification,
  };
}

export function cleanSugar(input: SugarInput): SugarInput {
  return {
    id: input.id,
    reading_date: clip(input.reading_date, 10),
    patient_name: clip(input.patient_name, 120),
    age: clip(input.age, 3),
    sex: oneSex(input.sex),
    mg_dl: clip(input.mg_dl, 3),
  };
}

export function cleanTrip(input: TripInput): TripInput {
  return {
    id: input.id,
    trip_date: clip(input.trip_date, 10),
    place_visited: clip(input.place_visited, 240),
    time_label: clip(input.time_label, 32),
    passenger: clip(input.passenger, 80),
    purpose: clip(input.purpose, 240),
  };
}

export function cleanActivity(input: ActivityInput): ActivityInput {
  return {
    id: input.id,
    activity_date: clip(input.activity_date, 10),
    time_label: clip(input.time_label, 32),
    details: clip(input.details, 4000, true),
  };
}

export function cleanImages(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  const out: string[] = [];
  for (const item of images) {
    if (typeof item !== "string") continue;
    if (!item.startsWith("data:image/jpeg;base64,")) continue;
    if (item.length > 500_000) continue;
    out.push(item);
    if (out.length >= 3) break;
  }
  return out;
}

export function cleanDoc(input: DocInput): DocInput {
  return {
    id: input.id,
    doc_date: clip(input.doc_date, 10),
    caption: clip(input.caption, 300),
    images: cleanImages(input.images),
  };
}

export function cleanSettings(input: Settings): Settings {
  const people = Array.isArray(input.prepared_by) ? input.prepared_by : [];
  return {
    republic_line: clip(input.republic_line, 120) || DEFAULT_SETTINGS.republic_line,
    region: clip(input.region, 120) || DEFAULT_SETTINGS.region,
    barangay_line: clip(input.barangay_line, 120) || DEFAULT_SETTINGS.barangay_line,
    city: clip(input.city, 80) || DEFAULT_SETTINGS.city,
    team_name: clip(input.team_name, 180) || DEFAULT_SETTINGS.team_name,
    addressee_name: clip(input.addressee_name, 120) || DEFAULT_SETTINGS.addressee_name,
    addressee_title: clip(input.addressee_title, 120) || DEFAULT_SETTINGS.addressee_title,
    addressee_place: clip(input.addressee_place, 120) || DEFAULT_SETTINGS.addressee_place,
    salutation: clip(input.salutation, 40) || DEFAULT_SETTINGS.salutation,
    plate_number: clip(input.plate_number, 32) || DEFAULT_SETTINGS.plate_number,
    itinerary_title: clip(input.itinerary_title, 120) || DEFAULT_SETTINGS.itinerary_title,
    approved_by_name: clip(input.approved_by_name, 120) || DEFAULT_SETTINGS.approved_by_name,
    approved_by_title: clip(input.approved_by_title, 120) || DEFAULT_SETTINGS.approved_by_title,
    prepared_by: people
      .slice(0, 12)
      .map((person) => ({
        name: clip(person?.name, 80),
        role: clip(person?.role, 80),
      }))
      .filter((person) => person.name),
    show_monitor_names: Boolean(input.show_monitor_names),
  };
}

export function mergeSettings(raw: Partial<Settings> | null | undefined): Settings {
  if (!raw) return { ...DEFAULT_SETTINGS, prepared_by: DEFAULT_SETTINGS.prepared_by.map((p) => ({ ...p })) };
  return cleanSettings({
    ...DEFAULT_SETTINGS,
    ...raw,
    prepared_by: raw.prepared_by?.length ? raw.prepared_by : DEFAULT_SETTINGS.prepared_by,
  });
}

export function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function casesToCsv(rows: CaseRow[]): string {
  const headers = [
    "Date",
    "Patient",
    "Address",
    "Age",
    "Sex",
    "Place visited",
    "Focus",
    "Data",
    "Action",
    "Response",
    "History / diagnosis / medication",
    "BP",
    "PR",
    "RR",
    "SpO2",
  ];
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.case_date,
        row.patient_name,
        row.address,
        row.age,
        row.sex,
        row.place_visited,
        row.focus,
        composeData(row),
        row.action_text,
        row.response_text,
        row.history_text,
        row.bp,
        row.pr,
        row.rr,
        row.spo2,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

export function isUnauthorized(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { message?: string; status?: number };
  return value.status === 401 || value.message === "Unauthorized";
}

export function emptyCase(date = ""): CaseInput {
  return {
    id: null,
    case_date: date,
    patient_name: "",
    address: "",
    age: "",
    sex: "",
    place_visited: "",
    focus: "",
    data_text: "",
    action_text: "",
    response_text: "",
    history_text: "",
    bp: "",
    pr: "",
    rr: "",
    spo2: "",
    date_note: "",
  };
}

export function emptyBp(date = ""): BpInput {
  return {
    id: null,
    reading_date: date,
    patient_name: "",
    age: "",
    sex: "",
    systolic: "",
    diastolic: "",
    classification: "",
  };
}

export function emptySugar(date = ""): SugarInput {
  return { id: null, reading_date: date, patient_name: "", age: "", sex: "", mg_dl: "" };
}

export function emptyTrip(date = ""): TripInput {
  return { id: null, trip_date: date, place_visited: "", time_label: "", passenger: "", purpose: "" };
}

export function emptyActivity(date = ""): ActivityInput {
  return { id: null, activity_date: date, time_label: "", details: "" };
}

export function emptyDoc(date = ""): DocInput {
  return { id: null, doc_date: date, caption: "", images: [] };
}
