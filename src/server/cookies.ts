import { getServerConfig } from "./config";

export function sessionCookieName(): string {
  return getServerConfig().secureCookies ? "__Host-sr_session" : "sr_session";
}

export function csrfCookieName(): string {
  return getServerConfig().secureCookies ? "__Host-sr_csrf" : "sr_csrf";
}

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!name || name in out) continue;
    try {
      out[name] = decodeURIComponent(value);
    } catch {
      out[name] = value;
    }
  }
  return out;
}

interface CookieOptions {
  httpOnly: boolean;
  expires?: Date;
  maxAgeSeconds?: number;
}

export function serializeCookie(name: string, value: string, opts: CookieOptions): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "SameSite=Lax"];
  if (opts.httpOnly) parts.push("HttpOnly");
  if (getServerConfig().secureCookies) parts.push("Secure");
  if (opts.expires) parts.push(`Expires=${opts.expires.toUTCString()}`);
  if (opts.maxAgeSeconds !== undefined) parts.push(`Max-Age=${opts.maxAgeSeconds}`);
  return parts.join("; ");
}

export function sessionCookie(token: string, expiresAt: Date, now: Date): string {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
  return serializeCookie(sessionCookieName(), token, { httpOnly: true, expires: expiresAt, maxAgeSeconds: maxAge });
}

export function clearSessionCookie(): string {
  return serializeCookie(sessionCookieName(), "", { httpOnly: true, expires: new Date(0), maxAgeSeconds: 0 });
}

/** CSRF cookie is readable by our JS only through the /csrf endpoint response; still httpOnly. */
export function csrfCookie(token: string): string {
  return serializeCookie(csrfCookieName(), token, { httpOnly: true });
}
