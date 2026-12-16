import { afterEach, describe, expect, it } from "vitest";
import { getStaleAfterDays } from "@/modules/platforms/config";

describe("getStaleAfterDays", () => {
  afterEach(() => {
    delete process.env.PLATFORM_STALE_AFTER_DAYS;
  });
  it("defaults to 90", () => {
    expect(getStaleAfterDays()).toBe(90);
  });
  it("reads a positive integer", () => {
    process.env.PLATFORM_STALE_AFTER_DAYS = "30";
    expect(getStaleAfterDays()).toBe(30);
  });
  it.each(["0", "-5", "1.5", "abc"])("rejects %s", (v) => {
    process.env.PLATFORM_STALE_AFTER_DAYS = v;
    expect(() => getStaleAfterDays()).toThrow();
  });
});
