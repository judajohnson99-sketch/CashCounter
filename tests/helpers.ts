import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { MemoryMailer, setMailer } from "@/modules/mailer/mailer";
import { parseCookies } from "@/server/cookies";
import { GET as csrfGET } from "@/app/api/v1/auth/csrf/route";

export const APP_ORIGIN = "http://localhost:3000";
export const STRONG_PASSWORD = "correct horse battery staple";

export async function resetDb(): Promise<void> {
  await getDb().execute(sql`TRUNCATE users, sessions, password_reset_tokens, rate_limits, platforms, sources, audit_log RESTART IDENTITY CASCADE`);
}

export function installMemoryMailer(): MemoryMailer {
  const mailer = new MemoryMailer();
  setMailer(mailer);
  return mailer;
}

type Handler = (req: Request) => Promise<Response>;

export interface CallOptions {
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
  /** Skip the CSRF header (to test CSRF protection). */
  noCsrf?: boolean;
}

export interface CallResult<T = Record<string, unknown>> {
  status: number;
  body: T;
  headers: Headers;
  setCookies: string[];
}

let ipCounter = 0;

/** A tiny browser stand-in: keeps a cookie jar and sends CSRF tokens like the web client does. */
export class TestClient {
  readonly jar = new Map<string, string>();
  csrfToken: string | undefined;
  readonly ip: string;

  constructor(ip?: string) {
    this.ip = ip ?? `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;
  }

  cookieHeader(): string {
    return [...this.jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ");
  }

  private absorb(setCookies: string[]) {
    for (const c of setCookies) {
      const [pair, ...attrs] = c.split(";").map((s) => s.trim());
      const parsed = parseCookies(pair ?? "");
      const [name, value] = Object.entries(parsed)[0] ?? [];
      if (!name) continue;
      const maxAge = attrs.find((a) => a.toLowerCase().startsWith("max-age="));
      if (value === "" || maxAge === "Max-Age=0") this.jar.delete(name);
      else this.jar.set(name, value ?? "");
    }
  }

  async ensureCsrf(): Promise<string> {
    if (this.csrfToken) return this.csrfToken;
    const res = await this.call(csrfGET, "GET", "/api/v1/auth/csrf");
    this.csrfToken = (res.body as { csrfToken: string }).csrfToken;
    return this.csrfToken;
  }

  async call<T = Record<string, unknown>>(
    handler: Handler,
    method: string,
    path: string,
    opts: CallOptions = {},
  ): Promise<CallResult<T>> {
    const headers = new Headers({ "x-forwarded-for": this.ip, ...opts.headers });
    if (method !== "GET" && !opts.noCsrf && !headers.has("x-csrf-token")) {
      headers.set("x-csrf-token", await this.ensureCsrf());
    }
    if (method !== "GET" && !headers.has("origin")) headers.set("origin", APP_ORIGIN);
    const cookie = this.cookieHeader();
    if (cookie) headers.set("cookie", cookie);
    let body: string | undefined;
    if (opts.rawBody !== undefined) body = opts.rawBody;
    else if (opts.body !== undefined) {
      body = JSON.stringify(opts.body);
      headers.set("content-type", "application/json");
    }
    const res = await handler(new Request(`${APP_ORIGIN}${path}`, { method, headers, body }));
    const setCookies = res.headers.getSetCookie();
    this.absorb(setCookies);
    const text = await res.text();
    return { status: res.status, body: (text ? JSON.parse(text) : {}) as T, headers: res.headers, setCookies };
  }
}
