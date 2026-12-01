import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { isUnauthorized } from "@/lib/ibert-model";
import type { CrewMember } from "@/lib/crew-model";
import { addCrewMember, listCrew, setCrewActive } from "@/lib/crew.functions";
import { AuthedPage, PageTitle } from "@/components/shell";
import { Alert, Button, TextInput } from "@/components/ui";

export const Route = createFileRoute("/crew")({
  component: CrewPage,
  head: () => ({ meta: [{ title: "Crew · IBERT Log" }] }),
});

function CrewPage() {
  return (
    <AuthedPage>
      <CrewBody />
    </AuthedPage>
  );
}

function CrewBody() {
  const [role, setRole] = useState<"admin" | "crew" | null>(null);
  const [members, setMembers] = useState<CrewMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancel = false;
    listCrew()
      .then((result) => {
        if (cancel) return;
        setRole(result.role);
        setMembers(result.members);
      })
      .catch((reason: unknown) => {
        if (cancel) return;
        if (isUnauthorized(reason)) setDenied(true);
        else setError("The crew list could not be loaded.");
      });
    return () => {
      cancel = true;
    };
  }, [tick]);

  if (denied) return <RedirectToSignIn />;

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await addCrewMember({ data: { username, password, name } });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setUsername("");
      setPassword("");
      setName("");
      setTick((value) => value + 1);
    } catch {
      setError("The account could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(member: CrewMember) {
    setError(null);
    const result = await setCrewActive({ data: { userId: member.userId, active: !member.active } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTick((value) => value + 1);
  }

  return (
    <div>
      <PageTitle kicker="Accounts" title="Crew" />
      <p className="mb-6 max-w-2xl text-pretty text-muted">
        Everyone on this list opens the same accomplishment log. Deactivate a person when they should no longer sign
        in. Their cases stay in the log.
      </p>
      {error ? (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}
      {role === null ? <p className="text-sm text-muted">Loading the crew…</p> : null}
      {role === "crew" ? (
        <p className="text-sm text-muted">Only the administrator can add or deactivate accounts.</p>
      ) : null}
      {role === "admin" ? (
        <>
          <form onSubmit={onAdd} className="grid gap-3 rounded-lg border border-line bg-card p-4 sm:grid-cols-2">
            <TextInput label="Username" value={username} onChange={setUsername} placeholder="maria" />
            <TextInput label="Password" value={password} onChange={setPassword} type="password" />
            <TextInput label="Name on the log" value={name} onChange={setName} placeholder="Maria Santos" wide />
            <div className="sm:col-span-2">
              <Button type="submit" disabled={busy}>
                {busy ? "Adding…" : "Add account"}
              </Button>
            </div>
          </form>
          <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-card">
            {members.map((member) => (
              <li key={member.userId} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {member.name}{" "}
                    <span className="font-normal text-muted">· {member.username}</span>
                  </p>
                  <p className="text-sm text-muted">
                    {member.role === "admin" ? "Administrator" : "Crew"} · {member.active ? "Active" : "Deactivated"}
                  </p>
                </div>
                {member.username === "admin" ? (
                  <span className="text-sm text-muted">Always on</span>
                ) : (
                  <Button variant={member.active ? "danger" : "line"} onClick={() => void toggle(member)}>
                    {member.active ? "Deactivate" : "Turn back on"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
