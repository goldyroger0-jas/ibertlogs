import { createMiddleware } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";

/**
 * Auth plus the shared crew log. Every record stays under the administrator's
 * user id, and only an active crew member of that log can read or write it.
 */
export const logScopeMiddleware = createMiddleware({ type: "function" })
  .middleware([authMiddleware])
  .server(async ({ next, context }) => {
    const { requireLogOwner } = await import("./crew.server");
    const logOwnerId = await requireLogOwner(context.userId);
    return next({ context: { logOwnerId } });
  });
