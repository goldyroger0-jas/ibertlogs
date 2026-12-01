import { createServerFn } from "@tanstack/react-start";
import { logScopeMiddleware } from "@/lib/log-scope";
import { getSql } from "@/lib/db";
import {
  ACTIVITY_SEEDS,
  BP_SEEDS,
  CASE_SEEDS,
  DOC_SEEDS,
  IMPORT_KEY,
  SUGAR_SEEDS,
  TRIP_SEEDS,
} from "@/lib/october-report";
import {
  cleanActivity,
  cleanBp,
  cleanCase,
  cleanDoc,
  cleanImages,
  cleanSettings,
  cleanSugar,
  cleanTrip,
  validateActivity,
  validateBp,
  validateCase,
  validateDoc,
  validateSugar,
  validateTrip,
  type ActivityRow,
  type BpRow,
  type CaseRow,
  type DocMeta,
  type DocRow,
  type Mark,
  type PeriodData,
  type SaveResult,
  type Settings,
  type Sex,
  type SugarRow,
  type TripRow,
} from "@/lib/ibert-model";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asRecord(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data as Record<string, unknown>;
}

function str(value: unknown): string {
  return value == null ? "" : String(value);
}

function sexOf(value: string): Sex {
  return value === "M" || value === "F" || value === "U" ? value : "";
}

function markOf(value: string): Mark {
  return value === "N" || value === "BN" || value === "AN" ? value : "";
}

function periodOf(data: unknown): { from: string; to: string } | null {
  const row = asRecord(data);
  if (!row) return null;
  const from = str(row.from);
  const to = str(row.to);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) return null;
  return { from, to };
}

function idOf(data: unknown): string | null {
  const row = asRecord(data);
  const id = row ? str(row.id) : "";
  return UUID.test(id) ? id : null;
}

const CASE_COLS = [
  "case_date",
  "patient_name",
  "address",
  "age",
  "sex",
  "place_visited",
  "focus",
  "data_text",
  "action_text",
  "response_text",
  "history_text",
  "bp",
  "pr",
  "rr",
  "spo2",
  "date_note",
] as const;

function caseValues(input: ReturnType<typeof cleanCase>): string[] {
  return CASE_COLS.map((key) => input[key]);
}

function mapCase(row: Record<string, unknown>): CaseRow {
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    case_date: str(row.case_date),
    patient_name: str(row.patient_name),
    address: str(row.address),
    age: str(row.age),
    sex: sexOf(str(row.sex)),
    place_visited: str(row.place_visited),
    focus: str(row.focus),
    data_text: str(row.data_text),
    action_text: str(row.action_text),
    response_text: str(row.response_text),
    history_text: str(row.history_text),
    bp: str(row.bp),
    pr: str(row.pr),
    rr: str(row.rr),
    spo2: str(row.spo2),
    date_note: str(row.date_note),
  };
}

const BP_COLS = ["reading_date", "patient_name", "age", "sex", "systolic", "diastolic", "classification"] as const;
const SUGAR_COLS = ["reading_date", "patient_name", "age", "sex", "mg_dl"] as const;
const TRIP_COLS = ["trip_date", "place_visited", "time_label", "passenger", "purpose"] as const;
const ACTIVITY_COLS = ["activity_date", "time_label", "details"] as const;

function mapBp(row: Record<string, unknown>): BpRow {
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    reading_date: str(row.reading_date),
    patient_name: str(row.patient_name),
    age: str(row.age),
    sex: sexOf(str(row.sex)),
    systolic: str(row.systolic),
    diastolic: str(row.diastolic),
    classification: markOf(str(row.classification)),
  };
}

function mapSugar(row: Record<string, unknown>): SugarRow {
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    reading_date: str(row.reading_date),
    patient_name: str(row.patient_name),
    age: str(row.age),
    sex: sexOf(str(row.sex)),
    mg_dl: str(row.mg_dl),
  };
}

function mapTrip(row: Record<string, unknown>): TripRow {
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    trip_date: str(row.trip_date),
    place_visited: str(row.place_visited),
    time_label: str(row.time_label),
    passenger: str(row.passenger),
    purpose: str(row.purpose),
  };
}

function mapActivity(row: Record<string, unknown>): ActivityRow {
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    activity_date: str(row.activity_date),
    time_label: str(row.time_label),
    details: str(row.details),
  };
}

function mapDocMeta(row: Record<string, unknown>): DocMeta {
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    doc_date: str(row.doc_date),
    caption: str(row.caption),
    has_images: Number(row.has_images) === 1,
  };
}

function mapDoc(row: Record<string, unknown>): DocRow {
  let images: string[] = [];
  try {
    images = cleanImages(JSON.parse(str(row.images_json) || "[]"));
  } catch {
    images = [];
  }
  return {
    id: str(row.id),
    created_at: str(row.created_at),
    doc_date: str(row.doc_date),
    caption: str(row.caption),
    images,
  };
}

function slots(count: number, start = 1): string {
  return Array.from({ length: count }, (_, index) => `$${index + start}`).join(", ");
}

async function upsert(
  table: string,
  cols: readonly string[],
  values: string[],
  id: string | null,
  userId: string,
): Promise<SaveResult> {
  const sql = await getSql();
  const existing = id && UUID.test(id) ? id : null;
  if (existing) {
    const sets = cols.map((col, index) => `${col} = $${index + 1}`).join(", ");
    const updated = await sql.query<{ id: string }>(
      `update ${table} set ${sets} where id = $${cols.length + 1} and user_id = $${cols.length + 2} returning id`,
      [...values, existing, userId],
    );
    if (updated.length) return { ok: true, id: existing };
    return { ok: false, error: "That entry is not on this account." };
  }
  const newId = crypto.randomUUID();
  await sql.query(
    `insert into ${table} (id, user_id, created_at, ${cols.join(", ")}) values (${slots(cols.length + 3)})`,
    [newId, userId, new Date().toISOString(), ...values],
  );
  return { ok: true, id: newId };
}

async function remove(table: string, id: string, userId: string): Promise<SaveResult> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>(
    `delete from ${table} where id = $1 and user_id = $2 returning id`,
    [id, userId],
  );
  if (!rows.length) return { ok: false, error: "That entry is not on this account." };
  return { ok: true, id };
}

export const loadPeriod = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const period = periodOf(data);
    if (!period) throw new Error("Choose a valid period.");
    return period;
  })
  .handler(async ({ context, data }): Promise<PeriodData> => {
    const sql = await getSql();
    const userId = context.logOwnerId;
    const cases = await sql.query<Record<string, unknown>>(
      `select id, created_at, ${CASE_COLS.join(", ")} from ibert_cases
       where user_id = $1 and case_date >= $2 and case_date <= $3
       order by case_date, created_at`,
      [userId, data.from, data.to],
    );
    const bp = await sql.query<Record<string, unknown>>(
      `select id, created_at, ${BP_COLS.join(", ")} from ibert_bp
       where user_id = $1 and reading_date >= $2 and reading_date <= $3
       order by reading_date, created_at`,
      [userId, data.from, data.to],
    );
    const sugar = await sql.query<Record<string, unknown>>(
      `select id, created_at, ${SUGAR_COLS.join(", ")} from ibert_sugar
       where user_id = $1 and reading_date >= $2 and reading_date <= $3
       order by reading_date, created_at`,
      [userId, data.from, data.to],
    );
    const trips = await sql.query<Record<string, unknown>>(
      `select id, created_at, ${TRIP_COLS.join(", ")} from ibert_trips
       where user_id = $1 and trip_date >= $2 and trip_date <= $3
       order by trip_date, created_at`,
      [userId, data.from, data.to],
    );
    const activities = await sql.query<Record<string, unknown>>(
      `select id, created_at, ${ACTIVITY_COLS.join(", ")} from ibert_activities
       where user_id = $1 and activity_date >= $2 and activity_date <= $3
       order by activity_date, created_at`,
      [userId, data.from, data.to],
    );
    const docs = await sql.query<Record<string, unknown>>(
      `select id, created_at, doc_date, caption,
              case when images_json <> '[]' and images_json <> '' then 1 else 0 end as has_images
       from ibert_docs
       where user_id = $1 and doc_date >= $2 and doc_date <= $3
       order by doc_date, created_at`,
      [userId, data.from, data.to],
    );
    return {
      cases: cases.map(mapCase),
      bp: bp.map(mapBp),
      sugar: sugar.map(mapSugar),
      trips: trips.map(mapTrip),
      activities: activities.map(mapActivity),
      docs: docs.map(mapDocMeta),
    };
  });

export const getCase = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing case.");
    return { id };
  })
  .handler(async ({ context, data }): Promise<CaseRow | null> => {
    const sql = await getSql();
    const rows = await sql.query<Record<string, unknown>>(
      `select id, created_at, ${CASE_COLS.join(", ")} from ibert_cases where id = $1 and user_id = $2`,
      [data.id, context.logOwnerId],
    );
    return rows[0] ? mapCase(rows[0]) : null;
  });

export const saveCase = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "The case could not be read." };
    const cleaned = cleanCase({
      id: typeof row.id === "string" ? row.id : null,
      case_date: str(row.case_date),
      patient_name: str(row.patient_name),
      address: str(row.address),
      age: str(row.age),
      sex: sexOf(str(row.sex)),
      place_visited: str(row.place_visited),
      focus: str(row.focus),
      data_text: str(row.data_text),
      action_text: str(row.action_text),
      response_text: str(row.response_text),
      history_text: str(row.history_text),
      bp: str(row.bp),
      pr: str(row.pr),
      rr: str(row.rr),
      spo2: str(row.spo2),
      date_note: str(row.date_note),
    });
    const error = validateCase(cleaned);
    if (error) return { ok: false, error };
    try {
      return await upsert("ibert_cases", CASE_COLS, caseValues(cleaned), cleaned.id, context.logOwnerId);
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The case could not be saved." };
    }
  });

export const deleteCase = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing case.");
    return { id };
  })
  .handler(async ({ context, data }) => remove("ibert_cases", data.id, context.logOwnerId));

export const saveBp = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "The reading could not be read." };
    const cleaned = cleanBp({
      id: typeof row.id === "string" ? row.id : null,
      reading_date: str(row.reading_date),
      patient_name: str(row.patient_name),
      age: str(row.age),
      sex: sexOf(str(row.sex)),
      systolic: str(row.systolic),
      diastolic: str(row.diastolic),
      classification: markOf(str(row.classification)),
    });
    const error = validateBp(cleaned);
    if (error) return { ok: false, error };
    try {
      return await upsert(
        "ibert_bp",
        BP_COLS,
        BP_COLS.map((key) => cleaned[key]),
        cleaned.id,
        context.logOwnerId,
      );
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The reading could not be saved." };
    }
  });

export const deleteBp = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing reading.");
    return { id };
  })
  .handler(async ({ context, data }) => remove("ibert_bp", data.id, context.logOwnerId));

export const saveSugar = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "The check could not be read." };
    const cleaned = cleanSugar({
      id: typeof row.id === "string" ? row.id : null,
      reading_date: str(row.reading_date),
      patient_name: str(row.patient_name),
      age: str(row.age),
      sex: sexOf(str(row.sex)),
      mg_dl: str(row.mg_dl),
    });
    const error = validateSugar(cleaned);
    if (error) return { ok: false, error };
    try {
      return await upsert(
        "ibert_sugar",
        SUGAR_COLS,
        SUGAR_COLS.map((key) => cleaned[key]),
        cleaned.id,
        context.logOwnerId,
      );
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The check could not be saved." };
    }
  });

export const deleteSugar = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing check.");
    return { id };
  })
  .handler(async ({ context, data }) => remove("ibert_sugar", data.id, context.logOwnerId));

export const saveTrip = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "The trip could not be read." };
    const cleaned = cleanTrip({
      id: typeof row.id === "string" ? row.id : null,
      trip_date: str(row.trip_date),
      place_visited: str(row.place_visited),
      time_label: str(row.time_label),
      passenger: str(row.passenger),
      purpose: str(row.purpose),
    });
    const error = validateTrip(cleaned);
    if (error) return { ok: false, error };
    try {
      return await upsert(
        "ibert_trips",
        TRIP_COLS,
        TRIP_COLS.map((key) => cleaned[key]),
        cleaned.id,
        context.logOwnerId,
      );
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The trip could not be saved." };
    }
  });

export const deleteTrip = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing trip.");
    return { id };
  })
  .handler(async ({ context, data }) => remove("ibert_trips", data.id, context.logOwnerId));

export const saveActivity = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "The activity could not be read." };
    const cleaned = cleanActivity({
      id: typeof row.id === "string" ? row.id : null,
      activity_date: str(row.activity_date),
      time_label: str(row.time_label),
      details: str(row.details),
    });
    const error = validateActivity(cleaned);
    if (error) return { ok: false, error };
    try {
      return await upsert(
        "ibert_activities",
        ACTIVITY_COLS,
        ACTIVITY_COLS.map((key) => cleaned[key]),
        cleaned.id,
        context.logOwnerId,
      );
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The activity could not be saved." };
    }
  });

export const deleteActivity = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing activity.");
    return { id };
  })
  .handler(async ({ context, data }) => remove("ibert_activities", data.id, context.logOwnerId));

export const loadDocs = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const period = periodOf(data);
    if (!period) throw new Error("Choose a valid period.");
    return period;
  })
  .handler(async ({ context, data }): Promise<DocRow[]> => {
    const sql = await getSql();
    const rows = await sql.query<Record<string, unknown>>(
      `select id, created_at, doc_date, caption, images_json from ibert_docs
       where user_id = $1 and doc_date >= $2 and doc_date <= $3
       order by doc_date, created_at`,
      [context.logOwnerId, data.from, data.to],
    );
    return rows.map(mapDoc);
  });

export const saveDoc = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "The documentation could not be read." };
    const cleaned = cleanDoc({
      id: typeof row.id === "string" ? row.id : null,
      doc_date: str(row.doc_date),
      caption: str(row.caption),
      images: cleanImages(row.images),
    });
    const error = validateDoc(cleaned);
    if (error) return { ok: false, error };
    try {
      return await upsert(
        "ibert_docs",
        ["doc_date", "caption", "images_json"],
        [cleaned.doc_date, cleaned.caption, JSON.stringify(cleaned.images)],
        cleaned.id,
        context.logOwnerId,
      );
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The documentation could not be saved." };
    }
  });

export const deleteDoc = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const id = idOf(data);
    if (!id) throw new Error("Missing documentation.");
    return { id };
  })
  .handler(async ({ context, data }) => remove("ibert_docs", data.id, context.logOwnerId));

const SETTING_COLS = [
  "republic_line",
  "region",
  "barangay_line",
  "city",
  "team_name",
  "addressee_name",
  "addressee_title",
  "addressee_place",
  "salutation",
  "plate_number",
  "itinerary_title",
  "approved_by_name",
  "approved_by_title",
  "prepared_by",
  "show_monitor_names",
] as const;

export const getSettings = createServerFn({ method: "GET" })
  .middleware([logScopeMiddleware])
  .handler(async ({ context }): Promise<Settings | null> => {
    const sql = await getSql();
    const rows = await sql.query<Record<string, unknown>>(
      `select ${SETTING_COLS.join(", ")} from team_settings where user_id = $1`,
      [context.logOwnerId],
    );
    const row = rows[0];
    if (!row) return null;
    let prepared: { name: string; role: string }[] = [];
    try {
      const parsed = JSON.parse(str(row.prepared_by) || "[]") as unknown;
      if (Array.isArray(parsed)) {
        prepared = parsed
          .map((item) => {
            const person = asRecord(item);
            return person ? { name: str(person.name), role: str(person.role) } : { name: "", role: "" };
          })
          .filter((person) => person.name);
      }
    } catch {
      prepared = [];
    }
    return cleanSettings({
      republic_line: str(row.republic_line),
      region: str(row.region),
      barangay_line: str(row.barangay_line),
      city: str(row.city),
      team_name: str(row.team_name),
      addressee_name: str(row.addressee_name),
      addressee_title: str(row.addressee_title),
      addressee_place: str(row.addressee_place),
      salutation: str(row.salutation),
      plate_number: str(row.plate_number),
      itinerary_title: str(row.itinerary_title),
      approved_by_name: str(row.approved_by_name),
      approved_by_title: str(row.approved_by_title),
      prepared_by: prepared,
      show_monitor_names: str(row.show_monitor_names) === "yes",
    });
  });

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => data)
  .handler(async ({ context, data }): Promise<SaveResult> => {
    const row = asRecord(data);
    if (!row) return { ok: false, error: "Settings could not be read." };
    let prepared: { name: string; role: string }[] = [];
    if (Array.isArray(row.prepared_by)) {
      prepared = row.prepared_by.map((item) => {
        const person = asRecord(item);
        return { name: person ? str(person.name) : "", role: person ? str(person.role) : "" };
      });
    }
    const cleaned = cleanSettings({
      republic_line: str(row.republic_line),
      region: str(row.region),
      barangay_line: str(row.barangay_line),
      city: str(row.city),
      team_name: str(row.team_name),
      addressee_name: str(row.addressee_name),
      addressee_title: str(row.addressee_title),
      addressee_place: str(row.addressee_place),
      salutation: str(row.salutation),
      plate_number: str(row.plate_number),
      itinerary_title: str(row.itinerary_title),
      approved_by_name: str(row.approved_by_name),
      approved_by_title: str(row.approved_by_title),
      prepared_by: prepared,
      show_monitor_names: row.show_monitor_names === true || row.show_monitor_names === "yes",
    });
    const values = [
      cleaned.republic_line,
      cleaned.region,
      cleaned.barangay_line,
      cleaned.city,
      cleaned.team_name,
      cleaned.addressee_name,
      cleaned.addressee_title,
      cleaned.addressee_place,
      cleaned.salutation,
      cleaned.plate_number,
      cleaned.itinerary_title,
      cleaned.approved_by_name,
      cleaned.approved_by_title,
      JSON.stringify(cleaned.prepared_by),
      cleaned.show_monitor_names ? "yes" : "no",
    ];
    try {
      const sql = await getSql();
      const updates = SETTING_COLS.map((col, index) => `${col} = $${index + 2}`).join(", ");
      await sql.query(
        `insert into team_settings (user_id, ${SETTING_COLS.join(", ")})
         values (${slots(SETTING_COLS.length + 1)})
         on conflict (user_id) do update set ${updates}`,
        [context.logOwnerId, ...values],
      );
      return { ok: true, id: context.logOwnerId };
    } catch (error) {
      console.error(error);
      return { ok: false, error: "Settings could not be saved." };
    }
  });

function stampAt(index: number): string {
  return new Date(Date.UTC(2026, 9, 24, 0, 0, index)).toISOString();
}

async function hasSource(table: string, userId: string, sourceKey: string): Promise<boolean> {
  const sql = await getSql();
  const rows = await sql.query<{ source_key: string }>(
    `select source_key from ${table} where user_id = $1 and source_key = $2 limit 1`,
    [userId, sourceKey],
  );
  return rows.length > 0;
}

export const importStatus = createServerFn({ method: "GET" })
  .middleware([logScopeMiddleware])
  .handler(async ({ context }): Promise<{ loaded: boolean }> => {
    const sql = await getSql();
    const rows = await sql.query<{ import_key: string }>(
      `select import_key from ibert_imports where user_id = $1 and import_key = $2`,
      [context.logOwnerId, IMPORT_KEY],
    );
    return { loaded: rows.length > 0 };
  });

export const importAccomplishment = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    const userId = context.logOwnerId;
    const existing = await sql.query<{ import_key: string }>(
      `select import_key from ibert_imports where user_id = $1 and import_key = $2`,
      [userId, IMPORT_KEY],
    );
    if (existing.length) return { ok: true as const, already: true };
    let n = 0;
    try {
      for (const row of CASE_SEEDS) {
        n += 1;
        if (await hasSource("ibert_cases", userId, row.key)) continue;
        await sql.query(
          `insert into ibert_cases (
            id, user_id, created_at, case_date, patient_name, address, age, sex, place_visited, focus,
            data_text, action_text, response_text, history_text, bp, pr, rr, spo2, date_note, source_key
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'','','','',$15,$16)`,
          [
            crypto.randomUUID(),
            userId,
            stampAt(n),
            row.case_date,
            row.patient_name,
            row.address,
            row.age,
            row.sex,
            row.place_visited,
            row.focus,
            row.data_text,
            row.action_text,
            row.response_text,
            row.history_text,
            row.date_note,
            row.key,
          ],
        );
      }
      for (let i = 0; i < BP_SEEDS.length; i += 1) {
        const [age, sex, systolic, diastolic, classification] = BP_SEEDS[i];
        const key = `bp-${i + 1}`;
        if (await hasSource("ibert_bp", userId, key)) continue;
        await sql.query(
          `insert into ibert_bp (
            id, user_id, created_at, reading_date, patient_name, age, sex, systolic, diastolic, classification, source_key
          ) values ($1,$2,$3,'2026-11-01','',$4,$5,$6,$7,$8,$9)`,
          [crypto.randomUUID(), userId, stampAt(100 + i), age, sex, systolic, diastolic, classification, key],
        );
      }
      for (let i = 0; i < SUGAR_SEEDS.length; i += 1) {
        const [age, sex, mg] = SUGAR_SEEDS[i];
        const key = `sugar-${i + 1}`;
        if (await hasSource("ibert_sugar", userId, key)) continue;
        await sql.query(
          `insert into ibert_sugar (
            id, user_id, created_at, reading_date, patient_name, age, sex, mg_dl, source_key
          ) values ($1,$2,$3,'2026-11-01','',$4,$5,$6,$7)`,
          [crypto.randomUUID(), userId, stampAt(200 + i), age, sex, mg, key],
        );
      }
      for (let i = 0; i < TRIP_SEEDS.length; i += 1) {
        const [trip_date, place_visited, time_label, passenger, purpose] = TRIP_SEEDS[i];
        const key = `trip-${i + 1}`;
        if (await hasSource("ibert_trips", userId, key)) continue;
        await sql.query(
          `insert into ibert_trips (
            id, user_id, created_at, trip_date, place_visited, time_label, passenger, purpose, source_key
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [crypto.randomUUID(), userId, stampAt(300 + i), trip_date, place_visited, time_label, passenger, purpose, key],
        );
      }
      for (const [key, activity_date, time_label, details] of ACTIVITY_SEEDS) {
        if (await hasSource("ibert_activities", userId, key)) continue;
        await sql.query(
          `insert into ibert_activities (
            id, user_id, created_at, activity_date, time_label, details, source_key
          ) values ($1,$2,$3,$4,$5,$6,$7)`,
          [crypto.randomUUID(), userId, stampAt(400), activity_date, time_label, details, key],
        );
      }
      for (const [key, doc_date, caption] of DOC_SEEDS) {
        if (await hasSource("ibert_docs", userId, key)) continue;
        await sql.query(
          `insert into ibert_docs (
            id, user_id, created_at, doc_date, caption, images_json, source_key
          ) values ($1,$2,$3,$4,$5,'[]',$6)`,
          [crypto.randomUUID(), userId, stampAt(500), doc_date, caption, key],
        );
      }
      await sql.query(`insert into ibert_imports (user_id, import_key) values ($1, $2)`, [userId, IMPORT_KEY]);
      return { ok: true as const, already: false };
    } catch (error) {
      console.error(error);
      return { ok: false as const, error: "The report could not be loaded." };
    }
  });

export type SearchHit = {
  id: string;
  date: string;
  title: string;
  detail: string;
  kind: "case" | "trip" | "activity" | "photo";
};

function likePattern(query: string): string {
  return `%${query.toLowerCase().replace(/[\\%_]/g, "")}%`;
}

export const searchLog = createServerFn({ method: "POST" })
  .middleware([logScopeMiddleware])
  .validator((data: unknown) => {
    const row = asRecord(data);
    const q = row ? str(row.q).trim() : "";
    if (q.length < 2) throw new Error("Type at least 2 letters.");
    return { q: q.slice(0, 80) };
  })
  .handler(async ({ context, data }): Promise<SearchHit[]> => {
    const sql = await getSql();
    const pattern = likePattern(data.q);
    const userId = context.logOwnerId;
    const hits: SearchHit[] = [];
    const cases = await sql.query<Record<string, unknown>>(
      `select id, case_date, patient_name, address, focus, place_visited from ibert_cases
       where user_id = $1 and (
         lower(patient_name) like $2 or lower(address) like $2 or lower(focus) like $2
         or lower(place_visited) like $2 or lower(data_text) like $2 or lower(action_text) like $2
         or lower(response_text) like $2 or lower(history_text) like $2
       )
       order by case_date desc limit 40`,
      [userId, pattern],
    );
    for (const row of cases) {
      hits.push({
        id: str(row.id),
        date: str(row.case_date),
        title: str(row.patient_name),
        detail: [str(row.focus), str(row.address), str(row.place_visited)].filter(Boolean).join(" · "),
        kind: "case",
      });
    }
    const trips = await sql.query<Record<string, unknown>>(
      `select id, trip_date, place_visited, passenger, purpose from ibert_trips
       where user_id = $1 and (
         lower(place_visited) like $2 or lower(passenger) like $2 or lower(purpose) like $2
       )
       order by trip_date desc limit 20`,
      [userId, pattern],
    );
    for (const row of trips) {
      hits.push({
        id: str(row.id),
        date: str(row.trip_date),
        title: str(row.place_visited),
        detail: [str(row.passenger), str(row.purpose)].filter(Boolean).join(" · "),
        kind: "trip",
      });
    }
    const activities = await sql.query<Record<string, unknown>>(
      `select id, activity_date, details from ibert_activities
       where user_id = $1 and lower(details) like $2
       order by activity_date desc limit 20`,
      [userId, pattern],
    );
    for (const row of activities) {
      hits.push({
        id: str(row.id),
        date: str(row.activity_date),
        title: "Activity",
        detail: str(row.details).slice(0, 180),
        kind: "activity",
      });
    }
    const docs = await sql.query<Record<string, unknown>>(
      `select id, doc_date, caption from ibert_docs
       where user_id = $1 and lower(caption) like $2
       order by doc_date desc limit 20`,
      [userId, pattern],
    );
    for (const row of docs) {
      hits.push({
        id: str(row.id),
        date: str(row.doc_date),
        title: str(row.caption),
        detail: "Documentation",
        kind: "photo",
      });
    }
    return hits;
  });

