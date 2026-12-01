const USERNAME = /^[a-z][a-z0-9._-]{1,31}$/;

/** Lowercase crew username, or null when it is not a usable username. */
export function normalizeUsername(value: string): string | null {
  const username = value.trim().toLowerCase();
  if (!USERNAME.test(username)) return null;
  return username;
}

/** Internal mailbox Better Auth stores. The sign-in form never asks for it. */
export function usernameToEmail(username: string): string {
  return `${username}@ibert.example`;
}

export type CrewRole = "admin" | "crew";

export type CrewMember = {
  userId: string;
  username: string;
  name: string;
  role: CrewRole;
  active: boolean;
};
