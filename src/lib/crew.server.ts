import { auth } from "@/lib/auth/server";
import { UnauthorizedError } from "@/lib/auth/verify.server";
import { normalizeUsername, usernameToEmail, type CrewMember, type CrewRole } from "@/lib/crew-model";
import { getSql } from "@/lib/db";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin";

type Access = {
  memberUserId: string;
  ownerUserId: string;
  username: string;
  role: CrewRole;
  active: boolean;
};

const globalCrew = globalThis as typeof globalThis & {
  __ibertAdminReady__?: Promise<void>;
};

function loopbackHeaders(): Headers {
  return new Headers({
    origin: "http://127.0.0.1:8080",
    host: "127.0.0.1:8080",
  });
}

function asRole(value: string): CrewRole {
  return value === "admin" ? "admin" : "crew";
}

async function findUserIdByEmail(email: string): Promise<string | null> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>(`select id from "user" where lower(email) = $1`, [email]);
  return rows[0]?.id ?? null;
}

async function insertCrew(memberUserId: string, ownerUserId: string, username: string, role: CrewRole): Promise<void> {
  const sql = await getSql();
  await sql.query(
    `insert into crew_account (member_user_id, owner_user_id, username, role, active, created_at)
     values ($1, $2, $3, $4, 'yes', $5)
     on conflict (member_user_id) do nothing`,
    [memberUserId, ownerUserId, username, role, new Date().toISOString()],
  );
}

/** Create username admin / password admin the first time the log is opened. */
export function ensureAdminAccount(): Promise<void> {
  globalCrew.__ibertAdminReady__ ??= seedAdmin().catch((error) => {
    globalCrew.__ibertAdminReady__ = undefined;
    throw error;
  });
  return globalCrew.__ibertAdminReady__;
}

async function seedAdmin(): Promise<void> {
  const sql = await getSql();
  const existingCrew = await sql.query<{ member_user_id: string }>(
    `select member_user_id from crew_account where username = $1`,
    [ADMIN_USERNAME],
  );
  if (existingCrew.length) return;

  const email = usernameToEmail(ADMIN_USERNAME);
  let userId = await findUserIdByEmail(email);
  if (!userId) {
    const created = await auth.api.signUpEmail({
      body: { name: "Admin", email, password: ADMIN_PASSWORD },
      headers: loopbackHeaders(),
    });
    userId = created?.user?.id ?? (await findUserIdByEmail(email));
  }
  if (!userId) throw new Error("The admin account could not be created.");
  await insertCrew(userId, userId, ADMIN_USERNAME, "admin");
}

async function lookup(memberUserId: string): Promise<Access | null> {
  const sql = await getSql();
  const rows = await sql.query<{
    member_user_id: string;
    owner_user_id: string;
    username: string;
    role: string;
    active: string;
  }>(
    `select member_user_id, owner_user_id, username, role, active
     from crew_account where member_user_id = $1`,
    [memberUserId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    memberUserId: row.member_user_id,
    ownerUserId: row.owner_user_id,
    username: row.username,
    role: asRole(row.role),
    active: row.active === "yes",
  };
}

export async function describeAccess(memberUserId: string): Promise<
  | { ok: true; username: string; role: CrewRole }
  | { ok: false; reason: string }
> {
  await ensureAdminAccount();
  const access = await lookup(memberUserId);
  if (!access) {
    return {
      ok: false,
      reason: "This sign-in is not a crew account. Use the username and password an administrator gave you.",
    };
  }
  if (!access.active) {
    return { ok: false, reason: "This account is deactivated. Ask an administrator to turn it back on." };
  }
  return { ok: true, username: access.username, role: access.role };
}

/** Shared log owner for an active crew member. */
export async function requireLogOwner(memberUserId: string): Promise<string> {
  await ensureAdminAccount();
  const access = await lookup(memberUserId);
  if (!access?.active) throw new UnauthorizedError();
  return access.ownerUserId;
}

async function requireAdmin(memberUserId: string): Promise<Access> {
  await ensureAdminAccount();
  const access = await lookup(memberUserId);
  if (!access?.active) throw new UnauthorizedError();
  if (access.role !== "admin") {
    throw new Error("Only an administrator can change crew accounts.");
  }
  return access;
}

export async function listCrew(actorId: string): Promise<{
  role: CrewRole;
  username: string;
  members: CrewMember[];
}> {
  await ensureAdminAccount();
  const access = await lookup(actorId);
  if (!access?.active) throw new UnauthorizedError();
  if (access.role !== "admin") {
    return { role: access.role, username: access.username, members: [] };
  }
  const sql = await getSql();
  const rows = await sql.query<{
    member_user_id: string;
    username: string;
    role: string;
    active: string;
    name: string | null;
  }>(
    `select c.member_user_id, c.username, c.role, c.active, u.name
     from crew_account c
     left join "user" u on u.id = c.member_user_id
     where c.owner_user_id = $1
     order by case when c.role = 'admin' then 0 else 1 end, c.username`,
    [access.ownerUserId],
  );
  return {
    role: "admin",
    username: access.username,
    members: rows.map((row) => ({
      userId: row.member_user_id,
      username: row.username,
      name: row.name?.trim() || row.username,
      role: asRole(row.role),
      active: row.active === "yes",
    })),
  };
}

export async function addCrewMember(
  actorId: string,
  input: { username: string; password: string; name: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireAdmin(actorId);
  const username = normalizeUsername(input.username);
  if (!username) {
    return { ok: false, error: "Usernames start with a letter and use letters, numbers, dots, or dashes." };
  }
  if (username === ADMIN_USERNAME) return { ok: false, error: "The admin username is already in use." };
  const password = input.password;
  if (password.trim().length < 4) return { ok: false, error: "Use at least 4 characters for the password." };
  if (password.length > 72) return { ok: false, error: "That password is too long." };
  const name = input.name.trim().slice(0, 80) || username;
  const sql = await getSql();
  const taken = await sql.query<{ username: string }>(`select username from crew_account where username = $1`, [
    username,
  ]);
  if (taken.length) return { ok: false, error: "That username is already in use." };

  try {
    const created = await auth.api.signUpEmail({
      body: { name, email: usernameToEmail(username), password },
      headers: loopbackHeaders(),
    });
    const id = created?.user?.id ?? (await findUserIdByEmail(usernameToEmail(username)));
    if (!id) return { ok: false, error: "The account could not be created." };
    await insertCrew(id, actor.ownerUserId, username, "crew");
    return { ok: true };
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "";
    if (/exist/i.test(message)) return { ok: false, error: "That username is already in use." };
    return { ok: false, error: "The account could not be created." };
  }
}

export async function setCrewActive(
  actorId: string,
  memberUserId: string,
  active: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireAdmin(actorId);
  if (memberUserId === actor.memberUserId) {
    return { ok: false, error: "You cannot deactivate your own account." };
  }
  const sql = await getSql();
  const rows = await sql.query<{ username: string }>(
    `select username from crew_account where member_user_id = $1 and owner_user_id = $2`,
    [memberUserId, actor.ownerUserId],
  );
  const row = rows[0];
  if (!row) return { ok: false, error: "That account is not on this crew." };
  if (row.username === ADMIN_USERNAME && !active) {
    return { ok: false, error: "The admin account stays active." };
  }
  await sql.query(`update crew_account set active = $1 where member_user_id = $2`, [
    active ? "yes" : "no",
    memberUserId,
  ]);
  if (!active) {
    await sql.query(`delete from "session" where "userId" = $1`, [memberUserId]);
  }
  return { ok: true };
}
