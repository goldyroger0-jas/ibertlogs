import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { authClient, authEnabled, clearLocalAuthToken, signOut } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { BootScreen } from "@/components/shell";
import { Button } from "@/components/ui";
import { normalizeUsername, usernameToEmail } from "@/lib/crew-model";
import { ensureCrewReady, sessionAccess } from "@/lib/crew.functions";

const NOTICE_KEY = "ibert-login-notice";

export const Route = createFileRoute("/login")({
  component: Login,
  head: () => ({ meta: [{ title: "Sign in · IBERT Log" }] }),
});

function Login() {
  const { user, isPending } = useCurrentUserState();
  const [mounted, setMounted] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [access, setAccess] = useState<"unknown" | "in" | "out">("unknown");

  useEffect(() => {
    setMounted(true);
    const notice = window.sessionStorage.getItem(NOTICE_KEY);
    if (notice) {
      window.sessionStorage.removeItem(NOTICE_KEY);
      setError(notice);
    }
    void ensureCrewReady().catch(() => {
      setError("The crew list is not ready yet. Refresh and try again.");
    });
  }, []);

  useEffect(() => {
    if (!mounted || isPending) return;
    if (!user) {
      setAccess("out");
      return;
    }
    let cancel = false;
    setAccess("unknown");
    sessionAccess()
      .then((result) => {
        if (cancel) return;
        setAccess(result.ok ? "in" : "out");
        if (!result.ok) setError((current) => current ?? result.reason);
      })
      .catch(() => {
        if (!cancel) setAccess("out");
      });
    return () => {
      cancel = true;
    };
  }, [mounted, isPending, user]);

  if (!mounted || isPending || (user && access === "unknown")) return <BootScreen />;
  if (user && access === "in") return <Navigate to="/" />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const normalized = normalizeUsername(username);
    if (!normalized) {
      setError("Enter the username. It starts with a letter.");
      return;
    }
    if (!password) {
      setError("Enter the password.");
      return;
    }
    setPending(true);
    try {
      await ensureCrewReady();
      clearLocalAuthToken();
      const { error: signError } = await authClient.signIn.email({
        email: usernameToEmail(normalized),
        password,
      });
      if (signError) {
        setError(signInMessage(signError.message));
        return;
      }
      await authClient.getSession();
      const result = await sessionAccess();
      if (!result.ok) {
        clearLocalAuthToken();
        window.sessionStorage.setItem(NOTICE_KEY, result.reason);
        try {
          await signOut("/login");
        } catch {
          window.location.href = "/login";
        }
        return;
      }
      window.location.href = "/";
    } catch {
      setError("Sign-in did not complete. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-paper text-ink lg:grid-cols-2">
      <section className="flex flex-col justify-between px-6 py-8 sm:px-12">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-navy text-card">
            <Plus className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-serif text-xl leading-none">IBERT Log</p>
            <p className="mt-1 text-xs text-muted">Irisan Barangay Emergency Response Team</p>
          </div>
        </div>
        <div className="max-w-md py-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">Crew sign-in</p>
          <h1 className="mt-3 font-serif text-4xl">The accomplishment log for emergency and transport.</h1>
          <p className="mt-4 text-pretty text-muted">
            Cases, blood pressure, blood sugar, vehicle trips, and the monthly report stay on this crew account. They
            are not kept in a public database.
          </p>
          {authEnabled ? (
            <form onSubmit={onSubmit} className="mt-8 flex max-w-sm flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted">Username</span>
                <input
                  className="control control-focus min-h-11 rounded-md border border-line bg-card px-3 text-sm text-ink"
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted">Password</span>
                <input
                  className="control control-focus min-h-11 rounded-md border border-line bg-card px-3 text-sm text-ink"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              {error ? (
                <p role="alert" className="text-sm text-rescue">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending}>
                {pending ? "Signing in…" : "Sign in"}
              </Button>
              <p className="text-xs text-pretty text-muted">
                Starting account: username <span className="font-semibold text-ink">admin</span>, password{" "}
                <span className="font-semibold text-ink">admin</span>. After you sign in, add the rest of the crew and
                deactivate anyone who should no longer open the log.
              </p>
            </form>
          ) : (
            <p className="mt-8 text-sm text-muted">Sign-in is turned off.</p>
          )}
        </div>
        <p className="max-w-md text-xs text-pretty text-muted">
          This is an operations log for the barangay report. It is not a certified medical record system.
        </p>
      </section>
      <aside className="hidden flex-col justify-center border-l border-line bg-card px-12 lg:flex">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">In the monthly report</p>
        <ol className="mt-6 space-y-4">
          {[
            ["01", "Cases handled, with data, action, and response"],
            ["02", "Summary of cases by nature, male and female"],
            ["03", "Blood pressure and blood sugar"],
            ["04", "Other activities and documentation"],
            ["05", "BDRRMC itinerary and signatories"],
          ].map(([index, label]) => (
            <li key={index} className="flex gap-4">
              <span className="font-serif text-xl text-navy">{index}</span>
              <span className="pt-1 text-sm text-ink">{label}</span>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}

function signInMessage(message: string | undefined): string {
  const text = (message ?? "").toLowerCase();
  if (text.includes("password") || text.includes("invalid") || text.includes("credential") || text.includes("user")) {
    return "That username or password is not right.";
  }
  if (text.includes("origin")) return "Sign-in was blocked. Refresh the page and try again.";
  return "Sign-in did not complete. Try again.";
}
