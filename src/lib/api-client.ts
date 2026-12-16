"use client";

import { API_V1, type CsrfResponse, type ErrorResponse } from "@/contracts/v1";

let csrfToken: string | undefined;

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch(API_V1.csrf, { credentials: "same-origin" });
  const body = (await res.json()) as CsrfResponse;
  csrfToken = body.csrfToken;
  return csrfToken;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: ErrorResponse["error"] };

export async function api<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (method !== "GET") headers["x-csrf-token"] = await getCsrfToken();
  if (body !== undefined) headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers,
      credentials: "same-origin",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: 0, error: { code: "network_error", message: "Network error. Check your connection." } };
  }
  const json = (await res.json().catch(() => ({}))) as T | ErrorResponse;
  if (!res.ok) {
    const error = (json as ErrorResponse).error ?? { code: "unknown", message: "Request failed." };
    if (error.code === "csrf_failed") csrfToken = undefined;
    return { ok: false, status: res.status, error };
  }
  return { ok: true, data: json as T };
}
