import type { z } from "zod";
import { getDb } from "@/db/client";
import { AuthError } from "@/modules/auth/domain/errors";
import { safeEqual } from "@/modules/auth/domain/tokens";
import { validateSession, type AuthDeps, type ValidatedSession } from "@/modules/auth/service";
import { getMailer } from "@/modules/mailer/mailer";
import { getServerConfig } from "./config";
import { csrfCookieName, parseCookies, sessionCookie, sessionCookieName } from "./cookies";

/**
 * Every /api/v1 route is declared through defineRoute and must state its auth policy:
 *  - "public":  no session needed (register, login, password reset). Still CSRF-checked when mutating.
 *  - "user":    a valid session is required.
 *  - "admin":   a valid session with role admin is required.
 *  - "cron":    Authorization: Bearer CRON_SECRET is required; no cookies, no CSRF.
 */
export type AuthPolicy = "public" | "user" | "admin" | "cron";

export interface RouteContext {
  req: Request;
  deps: AuthDeps;
  ip: string;
  cookies: Record<string, string>;
  /** Present for "user" and "admin" routes. */
  session: ValidatedSession | null;
  /** The raw session token from the cookie, when present. */
  sessionToken: string | null;
  /** Set-Cookie values to send with the response. */
  setCookies: string[];
  json<S extends z.ZodType>(schema: S): Promise<z.infer<S>>;
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const MAX_BODY_BYTES = 16 * 1024;

export function clientIp(req: Request, trustProxy: boolean): string {
  if (trustProxy) {
    const xff = req.headers.get("x-forwarded-for");
    const first = xff?.split(",")[0]?.trim();
    if (first) return first;
    const real = req.headers.get("x-real-ip")?.trim();
    if (real) return real;
  }
  return "direct";
}

export function verifyCsrf(req: Request, cookies: Record<string, string>, appOrigin: string): void {
  const origin = req.headers.get("origin");
  if (origin && origin !== appOrigin) throw new AuthError("csrf_failed", "Cross-site request blocked.");
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new AuthError("csrf_failed", "Cross-site request blocked.");
  }
  const header = req.headers.get("x-csrf-token");
  const cookie = cookies[csrfCookieName()];
  if (!header || !cookie || !safeEqual(header, cookie)) {
    throw new AuthError("csrf_failed", "Missing or invalid CSRF token. Reload the page and try again.");
  }
}

async function readJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    throw new AuthError("validation_failed", "Expected an application/json body.");
  }
  const text = await req.text();
  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
    throw new AuthError("validation_failed", "Request body is too large.");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AuthError("validation_failed", "Request body is not valid JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_";
      fields[key] ??= issue.message;
    }
    throw new AuthError("validation_failed", "Some fields are invalid.", { fields });
  }
  return parsed.data;
}

export function errorResponse(err: AuthError, setCookies: string[] = []): Response {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  for (const c of setCookies) headers.append("Set-Cookie", c);
  const details = err.details as { retryAfterSeconds?: number } | undefined;
  if (err.code === "rate_limited" && details?.retryAfterSeconds) {
    headers.set("Retry-After", String(details.retryAfterSeconds));
  }
  return new Response(JSON.stringify({ error: { code: err.code, message: err.message, details: err.details } }), {
    status: err.status,
    headers,
  });
}

export function jsonResponse(body: unknown, status = 200, setCookies: string[] = []): Response {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  for (const c of setCookies) headers.append("Set-Cookie", c);
  return new Response(JSON.stringify(body), { status, headers });
}

/** Builds deps from the environment. Tests replace the mailer through setMailer. */
export function defaultDeps(): AuthDeps {
  return { db: getDb(), mailer: getMailer(), now: () => new Date(), appUrl: getServerConfig().appUrl };
}

export function defineRoute(
  policy: AuthPolicy,
  handler: (ctx: RouteContext) => Promise<unknown>,
  opts: { status?: number } = {},
): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    const setCookies: string[] = [];
    try {
      const config = getServerConfig();
      const deps = defaultDeps();
      const cookies = parseCookies(req.headers.get("cookie"));

      if (policy === "cron") {
        const secret = process.env.CRON_SECRET;
        const auth = req.headers.get("authorization") ?? "";
        if (!secret || secret.length < 32 || !safeEqual(auth, `Bearer ${secret}`)) {
          throw new AuthError("unauthenticated", "Invalid cron credentials.");
        }
      } else if (MUTATING.has(req.method)) {
        verifyCsrf(req, cookies, config.appOrigin);
      }

      const sessionToken = policy === "cron" ? null : (cookies[sessionCookieName()] ?? null);
      let session: ValidatedSession | null = null;
      if (policy === "user" || policy === "admin") {
        session = sessionToken ? await validateSession(deps, sessionToken) : null;
        if (!session) throw new AuthError("unauthenticated", "Please sign in.");
        if (policy === "admin" && session.user.role !== "admin") {
          throw new AuthError("forbidden", "Admins only.");
        }
        if (session.renewed && sessionToken) setCookies.push(sessionCookie(sessionToken, session.expiresAt, deps.now()));
      }

      const ctx: RouteContext = {
        req,
        deps,
        ip: clientIp(req, config.trustProxy),
        cookies,
        session,
        sessionToken,
        setCookies,
        json: (schema) => readJson(req, schema),
      };
      const result = await handler(ctx);
      if (result instanceof Response) {
        for (const c of setCookies) result.headers.append("Set-Cookie", c);
        return result;
      }
      return jsonResponse(result ?? { ok: true }, opts.status ?? 200, setCookies);
    } catch (err) {
      if (err instanceof AuthError) return errorResponse(err, setCookies);
      console.error("[api] unhandled error", err);
      return jsonResponse({ error: { code: "internal_error", message: "Something went wrong." } }, 500);
    }
  };
}
