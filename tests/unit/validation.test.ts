import { describe, expect, it } from "vitest";
import {
  changePasswordInput,
  deleteAccountInput,
  loginInput,
  normalizeEmail,
  registerInput,
} from "@/modules/auth/domain/validation";

const good = { email: "  Person@Example.COM ", password: "a-long-enough-password", ageConfirmed: true };

describe("registerInput", () => {
  it("accepts valid input and normalizes email", () => {
    const r = registerInput.parse(good);
    expect(r.email).toBe("person@example.com");
  });
  it("requires the 18+ confirmation to be exactly true", () => {
    expect(registerInput.safeParse({ ...good, ageConfirmed: false }).success).toBe(false);
    expect(registerInput.safeParse({ ...good, ageConfirmed: "true" }).success).toBe(false);
    expect(registerInput.safeParse({ email: good.email, password: good.password }).success).toBe(false);
  });
  it("rejects unknown keys such as role", () => {
    expect(registerInput.safeParse({ ...good, role: "admin" }).success).toBe(false);
  });
  it("rejects short, whitespace-only and overlong passwords", () => {
    expect(registerInput.safeParse({ ...good, password: "short" }).success).toBe(false);
    expect(registerInput.safeParse({ ...good, password: " ".repeat(20) }).success).toBe(false);
    expect(registerInput.safeParse({ ...good, password: "x".repeat(257) }).success).toBe(false);
  });
  it("rejects invalid emails", () => {
    expect(registerInput.safeParse({ ...good, email: "not-an-email" }).success).toBe(false);
    expect(registerInput.safeParse({ ...good, email: `${"a".repeat(250)}@x.com` }).success).toBe(false);
  });
});

describe("other inputs", () => {
  it("login does not apply the new-password policy", () => {
    expect(loginInput.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginInput.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
  it("change password applies the policy to the new password", () => {
    expect(changePasswordInput.safeParse({ currentPassword: "x", newPassword: "short" }).success).toBe(false);
  });
  it("delete requires typing DELETE", () => {
    expect(deleteAccountInput.safeParse({ currentPassword: "x", confirm: "delete" }).success).toBe(false);
    expect(deleteAccountInput.safeParse({ currentPassword: "x", confirm: "DELETE" }).success).toBe(true);
  });
  it("normalizeEmail trims and lower-cases", () => {
    expect(normalizeEmail(" A@B.CO ")).toBe("a@b.co");
  });
});
