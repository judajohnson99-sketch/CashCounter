import { z } from "zod";
import { isValidTimeZone } from "@/modules/platforms/domain/availability";

/** Pure input validation for per-user tracking. No framework or database imports. */

/** Decimal amount as a string: up to 12 integer digits and 4 decimals. Never parsed to a float. */
export const DECIMAL_AMOUNT_RE = /^(0|[1-9]\d{0,11})(\.\d{1,4})?$/;

export const amountSchema = z
  .string()
  .trim()
  .regex(DECIMAL_AMOUNT_RE, "Enter a number like 12 or 12.50 (up to 4 decimals)");

export const currencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2,5}$/, "Currency code must be 2 to 5 letters");

export const stateCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/, "Choose a state");

export const timeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(isValidTimeZone, "Choose a valid time zone");

export const updateProfileInput = z.strictObject({
  homeState: stateCodeSchema.nullable(),
  timeZone: timeZoneSchema.nullable(),
});

export const recordClaimInput = z.strictObject({
  rewardRuleId: z.uuid("Unknown reward"),
});

export const recordBalanceInput = z.strictObject({
  platformId: z.uuid("Unknown platform"),
  currencyCode: currencyCodeSchema,
  amount: amountSchema,
});

export type UpdateProfileInput = z.infer<typeof updateProfileInput>;
export type RecordClaimInput = z.infer<typeof recordClaimInput>;
export type RecordBalanceInput = z.infer<typeof recordBalanceInput>;
