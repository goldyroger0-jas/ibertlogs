import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import type { CrewMember, CrewRole } from "@/lib/crew-model";

export const ensureCrewReady = createServerFn({ method: "POST" }).handler(async () => {
  const { ensureAdminAccount } = await import("./crew.server");
  await ensureAdminAccount();
  return { ok: true as const };
});

export const sessionAccess = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { describeAccess } = await import("./crew.server");
    return describeAccess(context.userId);
  });

export const listCrew = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ role: CrewRole; username: string; members: CrewMember[] }> => {
    const { listCrew: load } = await import("./crew.server");
    return load(context.userId);
  });

export const addCrewMember = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const row = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    return {
      username: typeof row.username === "string" ? row.username : "",
      password: typeof row.password === "string" ? row.password : "",
      name: typeof row.name === "string" ? row.name : "",
    };
  })
  .handler(async ({ context, data }) => {
    const { addCrewMember: add } = await import("./crew.server");
    return add(context.userId, data);
  });

export const setCrewActive = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const row = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    const userId = typeof row.userId === "string" ? row.userId : "";
    if (!userId) throw new Error("Choose an account.");
    return { userId, active: row.active === true };
  })
  .handler(async ({ context, data }) => {
    const { setCrewActive: setActive } = await import("./crew.server");
    return setActive(context.userId, data.userId, data.active);
  });
