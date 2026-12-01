import { useState } from "react";
import {
  clockLabel,
  composeData,
  emptyCase,
  FOCUS_PRESETS,
  PLACE_PRESETS,
  type CaseInput,
  type CaseRow,
} from "@/lib/ibert-model";
import { Alert, AreaInput, Button, SelectInput, TextInput } from "@/components/ui";

const SEXES = [
  { value: "M", label: "Male" },
  { value: "F", label: "Female" },
  { value: "U", label: "Unspecified" },
];

export function CaseForm({
  initial,
  onSave,
  onDelete,
}: {
  initial: CaseInput | CaseRow;
  onSave: (input: CaseInput) => Promise<{ ok: true; id: string } | { ok: false; error: string }>;
  onDelete?: () => Promise<void>;
}) {
  const [form, setForm] = useState<CaseInput>(() =>
    "created_at" in initial ? { ...initial, id: initial.id } : { ...emptyCase(), ...initial },
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function patch(partial: Partial<CaseInput>) {
    setSaved(false);
    setForm((current) => ({ ...current, ...partial }));
  }

  function stamp(key: "data_text" | "action_text" | "response_text") {
    const line = `${clockLabel()}: `;
    setForm((current) => {
      const text = current[key].trim();
      return { ...current, [key]: text ? `${text}\n${line}` : line };
    });
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const result = await onSave(form);
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaved(true);
    setForm((current) => ({ ...current, id: result.id }));
  }

  const preview = composeData(form);

  return (
    <form
      autoComplete="off"
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <section className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Date"
          type="date"
          value={form.case_date}
          onChange={(case_date) => patch({ case_date, date_note: "" })}
          hint={form.date_note || undefined}
        />
        <TextInput
          label="Age (years)"
          value={form.age}
          onChange={(age) => patch({ age })}
          placeholder="58"
        />
        <TextInput
          label="Patient name"
          wide
          value={form.patient_name}
          onChange={(patient_name) => patch({ patient_name })}
          placeholder="DELA CRUZ, JUAN"
          hint="Family name first, the way it appears on the accomplishment report."
        />
        <TextInput
          label="Address"
          value={form.address}
          onChange={(address) => patch({ address })}
          placeholder="Purok 1"
        />
        <SelectInput
          label="Sex"
          value={form.sex}
          allowEmpty
          options={SEXES}
          onChange={(sex) => patch({ sex: sex as CaseInput["sex"] })}
        />
      </section>

      <section className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
        <TextInput
          label="Place visited"
          wide
          value={form.place_visited}
          onChange={(place_visited) => patch({ place_visited })}
          placeholder="Purok 24 to BeGH"
          list="place-presets"
        />
        <datalist id="place-presets">
          {PLACE_PRESETS.map((place) => (
            <option key={place} value={place} />
          ))}
        </datalist>
        <TextInput
          label="Focus"
          wide
          value={form.focus}
          onChange={(focus) => patch({ focus })}
          placeholder="Safe Transport"
          list="focus-presets"
          hint="This becomes the nature of case in the summary. You can type a new one."
        />
        <datalist id="focus-presets">
          {FOCUS_PRESETS.map((focus) => (
            <option key={focus} value={focus} />
          ))}
        </datalist>
      </section>

      <section className="grid gap-4 border-t border-line pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl">Data, action, and response</h2>
        </div>
        <AreaInput
          label="Data (D)"
          value={form.data_text}
          onChange={(data_text) => patch({ data_text })}
          placeholder={"08:20 AM: Received a request for transport from Purok 24 to BeGH\nScheduled for follow-up"}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="line" onClick={() => stamp("data_text")}>
            Stamp time in Data
          </Button>
          <Button variant="line" onClick={() => stamp("action_text")}>
            Stamp time in Action
          </Button>
          <Button variant="line" onClick={() => stamp("response_text")}>
            Stamp time in Response
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <TextInput label="BP" value={form.bp} onChange={(bp) => patch({ bp })} placeholder="120/80" />
          <TextInput label="Pulse" value={form.pr} onChange={(pr) => patch({ pr })} placeholder="71" />
          <TextInput label="Resp. rate" value={form.rr} onChange={(rr) => patch({ rr })} placeholder="21" />
          <TextInput label="SpO2" value={form.spo2} onChange={(spo2) => patch({ spo2 })} placeholder="97" />
        </div>
        {preview && (form.bp || form.pr || form.rr || form.spo2) ? (
          <p className="whitespace-pre-wrap rounded-md bg-navy-soft px-3 py-2 text-sm text-ink">
            {preview}
          </p>
        ) : null}
        <AreaInput
          label="Action (A)"
          value={form.action_text}
          onChange={(action_text) => patch({ action_text })}
          placeholder={"Assessed patient\nVital signs taken\nAssisted into the transport vehicle"}
        />
        <AreaInput
          label="Response (R)"
          value={form.response_text}
          onChange={(response_text) => patch({ response_text })}
          placeholder="09:05 AM: Safely transported to BeGH – OPD"
        />
        <AreaInput
          label="History / diagnosis / medication"
          value={form.history_text}
          onChange={(history_text) => patch({ history_text })}
          placeholder="Hx: … Medication: …"
        />
      </section>

      {error ? <Alert>{error}</Alert> : null}
      <div className="sticky bottom-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper/95 p-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : form.id ? "Save case" : "Add case"}
        </Button>
        {saved ? <span className="text-sm text-navy">Saved</span> : null}
        {onDelete && form.id ? (
          confirmDelete ? (
            <>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmDelete(false);
                  void onDelete();
                }}
              >
                Confirm remove
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              Remove case
            </Button>
          )
        ) : null}
      </div>
    </form>
  );
}
