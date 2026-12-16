import { expect } from "vitest";
import { STRONG_PASSWORD, TestClient } from "../helpers";
import * as r from "./routes";

export async function registerUser(email: string, password = STRONG_PASSWORD, client = new TestClient()) {
  const res = await client.call<{ user: { id: string; email: string; role: string } }>(r.register, "POST", "/api/v1/auth/register", {
    body: { email, password, ageConfirmed: true },
  });
  expect(res.status).toBe(201);
  return { client, user: res.body.user };
}

export async function loginUser(email: string, password = STRONG_PASSWORD, client = new TestClient()) {
  const res = await client.call(r.login, "POST", "/api/v1/auth/login", { body: { email, password } });
  expect(res.status).toBe(200);
  return client;
}

export async function whoami(client: TestClient) {
  return client.call<{ user?: { email: string } }>(r.session, "GET", "/api/v1/auth/session");
}
